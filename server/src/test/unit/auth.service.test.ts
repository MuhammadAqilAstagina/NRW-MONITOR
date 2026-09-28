import { describe, it, expect, vi, beforeEach } from "vitest";

const repositoryMocks = vi.hoisted(() => ({
  findById: vi.fn(),
  findMany: vi.fn(),
  update: vi.fn(),
  deleteAllUserSessions: vi.fn(),
  createSession: vi.fn(),
}));

vi.mock("../../repositories/index.ts", () => ({
  user: repositoryMocks,
}));

describe("auth.service", () => {
  const getAuthService = async () => {
    const module = await import("../../services/auth.service.ts");
    return module;
  };

  it("should export hasRole function", async () => {
    const { hasRole } = await import("../../services/auth.service.ts");
    expect(typeof hasRole).toBe("function");
  });

  it("should have hasRole function that works", async () => {
    const { hasRole } = await import("../../services/auth.service.ts");
    expect(hasRole("ADMIN", "ADMIN")).toBe(true);
    expect(hasRole("GUEST", "ADMIN")).toBe(false);
    expect(hasRole("ADMIN")).toBe(false);
  });

  it("should export session-based auth functions", async () => {
    const auth: Record<string, unknown> = await getAuthService();
    expect(typeof auth.login).toBe("function");
    expect(typeof auth.validateSession).toBe("function");
    expect(typeof auth.changePassword).toBe("function");
    expect(typeof auth.logout).toBe("function");
    expect(typeof auth.getMe).toBe("function");
  });

  it("should NOT export JWT functions", async () => {
    const auth: Record<string, unknown> = await getAuthService();
    expect(auth.generateAccessToken).toBeUndefined();
    expect(auth.verifyAccessToken).toBeUndefined();
    expect(auth.generateRefreshToken).toBeUndefined();
    expect(auth.verifyRefreshToken).toBeUndefined();
  });
});

describe("auth.service adminResetPassword", () => {
  const getAuthService = async () => {
    const module = await import("../../services/auth.service.ts");
    return module;
  };

  const mockUser = {
    id: 1,
    username: "admin",
    name: "Administrator",
    role: "ADMIN",
    isActive: true,
    isFirstLogin: true,
    lastLoginAt: null,
    passwordHash: "hashed-secret",
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects password shorter than 6 characters", async () => {
    const { adminResetPassword } = await getAuthService();
    await expect(adminResetPassword(1, "abc")).rejects.toThrow("at least 6 characters");
    expect(repositoryMocks.findById).not.toHaveBeenCalled();
  });

  it("throws NotFound when target user does not exist", async () => {
    repositoryMocks.findById.mockResolvedValue(null);
    const { adminResetPassword } = await getAuthService();
    await expect(adminResetPassword(99, "newsecret")).rejects.toThrow("User not found");
  });

  it("does not force password change by default", async () => {
    repositoryMocks.findById.mockResolvedValue(mockUser);
    repositoryMocks.update.mockResolvedValue({});
    repositoryMocks.deleteAllUserSessions.mockResolvedValue({ count: 1 });

    const { adminResetPassword } = await getAuthService();
    const result = await adminResetPassword(1, "newsecret123");

    expect(result.success).toBe(true);
    expect(result.sessionId).toBeUndefined();
    expect(repositoryMocks.update).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ isFirstLogin: false })
    );
    expect(repositoryMocks.deleteAllUserSessions).toHaveBeenCalledWith(1);
    expect(repositoryMocks.createSession).not.toHaveBeenCalled();
  });

  it("forces password change when forceChange is true", async () => {
    repositoryMocks.findById.mockResolvedValue(mockUser);
    repositoryMocks.update.mockResolvedValue({});
    repositoryMocks.deleteAllUserSessions.mockResolvedValue({ count: 1 });

    const { adminResetPassword } = await getAuthService();
    await adminResetPassword(1, "newsecret123", { forceChange: true });

    expect(repositoryMocks.update).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ isFirstLogin: true })
    );
  });

  it("issues a new session when admin resets own password", async () => {
    repositoryMocks.findById.mockResolvedValue(mockUser);
    repositoryMocks.update.mockResolvedValue({});
    repositoryMocks.deleteAllUserSessions.mockResolvedValue({ count: 1 });
    repositoryMocks.createSession.mockResolvedValue({});

    const { adminResetPassword } = await getAuthService();
    const result = await adminResetPassword(1, "newsecret123", { currentUserId: 1 });

    expect(result.sessionId).toMatch(/^[a-f0-9]{64}$/);
    expect(repositoryMocks.createSession).toHaveBeenCalledWith(
      1,
      result.sessionId,
      expect.any(Date)
    );
  });

  it("does not issue a session when resetting another user", async () => {
    repositoryMocks.findById.mockResolvedValue(mockUser);
    repositoryMocks.update.mockResolvedValue({});
    repositoryMocks.deleteAllUserSessions.mockResolvedValue({ count: 1 });

    const { adminResetPassword } = await getAuthService();
    const result = await adminResetPassword(1, "newsecret123", { currentUserId: 2 });

    expect(result.sessionId).toBeUndefined();
    expect(repositoryMocks.createSession).not.toHaveBeenCalled();
  });
});

describe("auth.service getUsers", () => {
  const getAuthService = async () => {
    const module = await import("../../services/auth.service.ts");
    return module;
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns users without passwordHash", async () => {
    repositoryMocks.findMany.mockResolvedValue([
      {
        id: 1,
        username: "admin",
        name: "Administrator",
        role: "ADMIN",
        isActive: true,
        isFirstLogin: false,
        lastLoginAt: null,
        passwordHash: "hashed-secret",
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      },
    ]);

    const { getUsers } = await getAuthService();
    const users = await getUsers();

    expect(users).toHaveLength(1);
    expect(users[0].username).toBe("admin");
    expect(users[0]).not.toHaveProperty("passwordHash");
  });
});
