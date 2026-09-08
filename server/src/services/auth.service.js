const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { UnauthorizedError, ValidationError, ConflictError, NotFoundError } = require('../utils/errors');
const { user: userRepository } = require('../repositories');

const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET || 'nrw-access-secret-change-in-production';
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET || 'nrw-refresh-secret-change-in-production';
const ACCESS_TOKEN_EXPIRY = process.env.ACCESS_TOKEN_EXPIRY || '15m';
const REFRESH_TOKEN_EXPIRY = process.env.REFRESH_TOKEN_EXPIRY || '7d';

const ROLE_HIERARCHY = {
  ADMIN: 3,
};

async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

function generateAccessToken(user) {
  return jwt.sign(
    { sub: user.id, username: user.username, role: user.role },
    ACCESS_TOKEN_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRY }
  );
}

function generateRefreshToken(user) {
  return jwt.sign(
    { sub: user.id, type: 'refresh', jti: require('crypto').randomBytes(16).toString('hex') },
    REFRESH_TOKEN_SECRET,
    { expiresIn: REFRESH_TOKEN_EXPIRY }
  );
}

function verifyAccessToken(token) {
  try {
    return jwt.verify(token, ACCESS_TOKEN_SECRET);
  } catch (err) {
    throw new UnauthorizedError('Invalid or expired access token');
  }
}

function verifyRefreshToken(token) {
  try {
    return jwt.verify(token, REFRESH_TOKEN_SECRET);
  } catch (err) {
    throw new UnauthorizedError('Invalid or expired refresh token');
  }
}

function hasRole(userRole, requiredRole) {
  const userLevel = ROLE_HIERARCHY[userRole] || 0;
  const requiredLevel = ROLE_HIERARCHY[requiredRole] || 0;
  return userLevel >= requiredLevel;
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

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  const refreshExpiry = new Date();
  refreshExpiry.setDate(refreshExpiry.getDate() + 7);

  const userAgent = req.headers?.['user-agent'] || null;
  const ipAddress = req.ip || req.connection?.remoteAddress || null;

  await userRepository.createSession(user.id, refreshToken, refreshExpiry, userAgent, ipAddress);
  await userRepository.updateLastLogin(user.id);

  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken,
    forcePasswordChange: user.isFirstLogin,
  };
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

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  const refreshExpiry = new Date();
  refreshExpiry.setDate(refreshExpiry.getDate() + 7);

  await userRepository.createSession(user.id, refreshToken, refreshExpiry);

  return {
    user: sanitizeUser({ ...user, isFirstLogin: false }),
    accessToken,
    refreshToken,
  };
}

async function refreshAccessToken(refreshToken) {
  const payload = verifyRefreshToken(refreshToken);

  const session = await userRepository.findSessionByToken(refreshToken);
  if (!session) {
    throw new UnauthorizedError('Session not found or revoked');
  }

  const user = session.user;
  if (!user.isActive) {
    throw new UnauthorizedError('Account is deactivated');
  }

  const newAccessToken = generateAccessToken(user);
  const newRefreshToken = generateRefreshToken(user);

  const refreshExpiry = new Date();
  refreshExpiry.setDate(refreshExpiry.getDate() + 7);

  await userRepository.revokeSession(refreshToken);
  await userRepository.createSession(user.id, newRefreshToken, refreshExpiry);

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
}

async function logout(refreshToken) {
  await userRepository.revokeSession(refreshToken);
  return { success: true };
}

async function getMe(userId) {
  const user = await userRepository.findById(userId);
  if (!user) {
    throw new NotFoundError('User', userId);
  }
  return sanitizeUser(user);
}

function sanitizeUser(user) {
  const { passwordHash, sessions, ...safe } = user;
  return safe;
}

module.exports = {
  hashPassword,
  verifyPassword,
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hasRole,
  login,
  changePassword,
  refreshAccessToken,
  logout,
  getMe,
  sanitizeUser,
};
