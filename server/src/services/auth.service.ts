import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import type { User } from "@prisma/client";
import { UnauthorizedError, ValidationError, NotFoundError, ConflictError } from "../utils/errors.ts";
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
  const hierarchy: Record<string, number> = { ADMIN: 3, OPERATOR: 2 };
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

interface CreateUserPayload {
  username: string;
  name: string;
  password: string;
  forceChange?: boolean;
}

async function createOperator({ username, name, password, forceChange = true }: CreateUserPayload) {
  const normalizedUsername = username.trim().toLowerCase();
  const normalizedName = name.trim();
  if (!/^[a-z0-9._-]{3,50}$/.test(normalizedUsername)) {
    throw new ValidationError("Username must be 3-50 characters using letters, numbers, dot, underscore, or hyphen");
  }
  if (!normalizedName || normalizedName.length > 100) throw new ValidationError("Name is required and must be at most 100 characters");
  if (password.length < 6) throw new ValidationError("Password must be at least 6 characters");
  if (await userRepository.findByUsername(normalizedUsername)) throw new ConflictError("Username already exists");

  const user = await userRepository.create<User>({
    username: normalizedUsername,
    name: normalizedName,
    passwordHash: await hashPassword(password),
    role: "OPERATOR",
    isActive: true,
    isFirstLogin: forceChange,
  });
  return sanitizeUser(user);
}

async function updateOwnProfile(userId: number | string, username: string, currentPassword: string, newPassword?: string) {
  const currentUser = await userRepository.findById<User>(userId);
  if (!currentUser || !(await verifyPassword(currentPassword, currentUser.passwordHash))) {
    throw new UnauthorizedError("Current password is incorrect");
  }
  const normalizedUsername = username.trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,50}$/.test(normalizedUsername)) throw new ValidationError("Invalid username");
  const existing = await userRepository.findByUsername(normalizedUsername);
  if (existing && String(existing.id) !== String(userId)) throw new ConflictError("Username already exists");
  if (newPassword !== undefined && newPassword.length < 6) throw new ValidationError("Password must be at least 6 characters");
  const data: Record<string, unknown> = { username: normalizedUsername };
  if (newPassword !== undefined) {
    data.passwordHash = await hashPassword(newPassword);
    data.isFirstLogin = false;
    data.lastPasswordChangeAt = new Date();
  }
  const user = await userRepository.update<User>(userId, data);
  let sessionId: string | undefined;
  if (newPassword !== undefined) {
    await userRepository.deleteAllUserSessions(userId);
    sessionId = generateSessionId();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + SESSION_EXPIRY_DAYS);
    await userRepository.createSession(userId, sessionId, expiresAt);
  }
  return { user: sanitizeUser(user), sessionId };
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
  createOperator,
  updateOwnProfile,
  getUsers,
  logout,
  getMe,
};
