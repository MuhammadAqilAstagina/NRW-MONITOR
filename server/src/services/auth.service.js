const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const { UnauthorizedError, ValidationError, ConflictError, NotFoundError } = require('../utils/errors');
const { user: userRepository } = require('../repositories');

const SESSION_EXPIRY_DAYS = 7;

function generateSessionId() {
  return crypto.randomBytes(32).toString('hex');
}

async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

function hasRole(userRole, ...allowedRoles) {
  const hierarchy = { ADMIN: 3 };
  const userLevel = hierarchy[userRole] || 0;
  return allowedRoles.some((role) => userLevel >= (hierarchy[role] || 0));
}

async function login({ username, password }, req = {}) {
  const user = await userRepository.findByUsername(username);
  if (!user) {
    throw new UnauthorizedError('Invalid credentials');
  }

  if (!user.isActive) {
    throw new UnauthorizedError('Account is deactivated');
  }

  const isValid = await verifyPassword(password, user.passwordHash);
  if (!isValid) {
    throw new UnauthorizedError('Invalid credentials');
  }

  const sessionId = generateSessionId();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + SESSION_EXPIRY_DAYS);

  const userAgent = req.headers?.['user-agent'] || null;
  const ipAddress = req.ip || req.connection?.remoteAddress || null;

  await userRepository.createSession(user.id, sessionId, expiresAt, userAgent, ipAddress);
  await userRepository.updateLastLogin(user.id);

  return {
    user: sanitizeUser(user),
    sessionId,
    forcePasswordChange: user.isFirstLogin,
  };
}

async function validateSession(sessionId) {
  if (!sessionId) throw new UnauthorizedError('Session ID required');

  const session = await userRepository.findSessionByToken(sessionId);

  if (!session) {
    const revokedSession = await userRepository.findRevokedSession(sessionId);
    if (revokedSession) {
      await userRepository.revokeAllUserSessions(revokedSession.userId);
      console.warn(`[SECURITY] Session reuse detected for user ${revokedSession.userId}. All sessions revoked.`);
    }
    throw new UnauthorizedError('Session not found or expired');
  }

  if (!session.user.isActive) {
    await userRepository.revokeSession(sessionId);
    throw new UnauthorizedError('Account is deactivated');
  }

  return session;
}

async function changePassword(userId, { oldPassword, newPassword }) {
  const user = await userRepository.findById(userId);
  if (!user) {
    throw new NotFoundError('User', userId);
  }

  const isValid = await verifyPassword(oldPassword, user.passwordHash);
  if (!isValid) {
    throw new UnauthorizedError('Current password is incorrect');
  }

  if (oldPassword === newPassword) {
    throw new ValidationError('New password must be different from current password');
  }

  if (newPassword.length < 6) {
    throw new ValidationError('New password must be at least 6 characters');
  }

  const passwordHash = await hashPassword(newPassword);

  await userRepository.update(userId, {
    passwordHash,
    isFirstLogin: false,
    lastPasswordChangeAt: new Date(),
  });

  await userRepository.revokeAllUserSessions(userId);

  const sessionId = generateSessionId();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + SESSION_EXPIRY_DAYS);
  await userRepository.createSession(user.id, sessionId, expiresAt);

  return {
    user: sanitizeUser({ ...user, isFirstLogin: false }),
    sessionId,
  };
}

async function logout(sessionId) {
  if (sessionId) {
    await userRepository.revokeSession(sessionId);
  }
  return { success: true };
}

async function getMe(userId) {
  const user = await userRepository.findById(userId);
  if (!user) {
    throw new NotFoundError('User', userId);
  }
  return sanitizeUser(user);
}

async function adminResetPassword(targetUserId, newPassword) {
  if (!newPassword || newPassword.length < 6) {
    throw new ValidationError('Password must be at least 6 characters');
  }

  const user = await userRepository.findById(targetUserId);
  if (!user) {
    throw new NotFoundError('User', targetUserId);
  }

  const passwordHash = await hashPassword(newPassword);

  await userRepository.update(targetUserId, {
    passwordHash,
    isFirstLogin: true,
    lastPasswordChangeAt: new Date(),
  });

  await userRepository.revokeAllUserSessions(targetUserId);

  return { success: true, message: `Password for ${user.username} has been reset` };
}

function sanitizeUser(user) {
  const { passwordHash, sessions, ...safe } = user;
  return safe;
}

module.exports = {
  hashPassword,
  verifyPassword,
  hasRole,
  login,
  validateSession,
  changePassword,
  adminResetPassword,
  logout,
  getMe,
  sanitizeUser,
};
