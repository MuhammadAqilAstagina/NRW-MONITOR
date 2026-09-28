import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import type { User } from "@prisma/client";
import { UnauthorizedError, ValidationError, NotFoundError } from "../utils/errors.ts";
import { user as userRepository } from "../repositories/index.ts";

// session expiry in days
const SESSION_EXPIRY_DAYS = 7;

interface LoginPayload {
  username: string;
  password: string;
}

interface PasswordChangePayload {
  oldPassword: string;
  newPassword: string;
}

function generateSessionId() {
  return crypto.randomBytes(32).toString("hex");
}

async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

function hasRole(userRole: string, ...allowedRoles: string[]): boolean {
  const hierarchy: Record<string, number> = { ADMIN: 3 };
  const userLevel = hierarchy[userRole] || 0;
  return allowedRoles.some((role) => userLevel >= (hierarchy[role] || 0));
}

// login function that returns user info and session id
async function login({ username, password }: LoginPayload, _req: unknown = {}) {
  const user = await userRepository.findByUsername(username);
  if (!user) {
    throw new UnauthorizedError("Invalid credentials");
  }

  if (!user.isActive) {
    throw new UnauthorizedError("Account is deactivated");
  }

  const isValid = await verifyPassword(password, user.passwordHash);
  if (!isValid) {
    throw new UnauthorizedError("Invalid credentials");
  }

  const sessionId = generateSessionId();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + SESSION_EXPIRY_DAYS);

  await userRepository.createSession(user.id, sessionId, expiresAt);
  await userRepository.updateLastLogin(user.id);

  return {
    user: sanitizeUser(user),
    sessionId,
    forcePasswordChange: user.isFirstLogin,
  };
}

//validate session function that returns user info if session is valid
async function validateSession(sessionId: string) {
  if (!sessionId) throw new UnauthorizedError("Session ID required");

  const session = await userRepository.findSessionByToken(sessionId);

  if (!session) {
    throw new UnauthorizedError("Session not found or expired");
  }

  if (!session.user.isActive) {
    await userRepository.deleteSession(sessionId);
    throw new UnauthorizedError("Account is deactivated");
  }

  return session;
}

// change password function that returns user info and new session id
async function changePassword(
  userId: number | string,
  { oldPassword, newPassword }: PasswordChangePayload
) {
  const user = await userRepository.findById<User>(userId);
  if (!user) {
    throw new NotFoundError("User", userId);
  }

  const isValid = await verifyPassword(oldPassword, user.passwordHash);
  if (!isValid) {
    throw new UnauthorizedError("Current password is incorrect");
  }

  if (oldPassword === newPassword) {
    throw new ValidationError("New password must be different from current password");
  }

  if (newPassword.length < 6) {
    throw new ValidationError("New password must be at least 6 characters");
  }

  const passwordHash = await hashPassword(newPassword);

  await userRepository.update(userId, {
    passwordHash,
    isFirstLogin: false,
    lastPasswordChangeAt: new Date(),
  });

  await userRepository.deleteAllUserSessions(userId);

  const sessionId = generateSessionId();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + SESSION_EXPIRY_DAYS);
  await userRepository.createSession(user.id, sessionId, expiresAt);

  return {
    user: sanitizeUser({ ...user, isFirstLogin: false }),
    sessionId,
  };
}

// logout function that deletes the session
async function logout(sessionId?: string | null) {
  if (sessionId) {
    await userRepository.deleteSession(sessionId);
  }
  return { success: true };
}

async function getMe(userId: number | string) {
  const user = await userRepository.findById<User>(userId);
  if (!user) {
    throw new NotFoundError("User", userId);
  }
  return sanitizeUser(user);
}

interface AdminResetOptions {
  forceChange?: boolean;
  currentUserId?: number | string;
}

async function adminResetPassword(
  targetUserId: number | string,
  newPassword: string,
  options: AdminResetOptions = {}
): Promise<{ success: boolean; message: string; sessionId?: string }> {
  if (!newPassword || newPassword.length < 6) {
    throw new ValidationError("Password must be at least 6 characters");
  }

  const user = await userRepository.findById<User>(targetUserId);
  if (!user) {
    throw new NotFoundError("User", targetUserId);
  }

  const passwordHash = await hashPassword(newPassword);

  await userRepository.update(targetUserId, {
    passwordHash,
    isFirstLogin: options.forceChange === true,
    lastPasswordChangeAt: new Date(),
  });

  await userRepository.deleteAllUserSessions(targetUserId);

  // Self-reset: sesi admin sendiri ikut terhapus di atas — terbitkan sesi baru
  // agar tetap login (pola sama dengan changePassword).
  const isSelf =
    options.currentUserId !== undefined && String(options.currentUserId) === String(targetUserId);

  if (isSelf) {
    const sessionId = generateSessionId();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + SESSION_EXPIRY_DAYS);
    await userRepository.createSession(user.id, sessionId, expiresAt);
    return {
      success: true,
      message: `Password for ${user.username} has been reset`,
      sessionId,
    };
  }

  return { success: true, message: `Password for ${user.username} has been reset` };
}

async function getUsers() {
  const users = await userRepository.findMany<User>();
  return users.map(sanitizeUser);
}

function sanitizeUser(user: User) {
  const { passwordHash, ...safe } = user;
  return safe;
}

export {
  hasRole,
  login,
  validateSession,
  changePassword,
  adminResetPassword,
  getUsers,
  logout,
  getMe,
};
