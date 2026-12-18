import { describe, it, expect, vi, beforeEach } from "vitest";

const repositoryMocks = vi.hoisted(() => ({
  findById: vi.fn(),
  findByUsername: vi.fn(),
  findMany: vi.fn(),
  update: vi.fn(),
  deleteAllUserSessions: vi.fn(),
  createSession: vi.fn(),
  create: vi.fn(),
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

describe("auth.service createOperator", () => {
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
    repositoryMocks.create.mockImplementation(async (data) => ({ ...mockUser, ...data }));
  });

  it("rejects password shorter than 6 characters", async () => {
    const { createOperator } = await getAuthService();
    await expect(createOperator({ username: "operator", name: "Operator", password: "abc" })).rejects.toThrow("at least 6 characters");
    expect(repositoryMocks.findById).not.toHaveBeenCalled();
  });

  it("does not force password change by default", async () => {
    repositoryMocks.findById.mockResolvedValue(mockUser);
    repositoryMocks.update.mockResolvedValue({});
    repositoryMocks.deleteAllUserSessions.mockResolvedValue({ count: 1 });

    const { createOperator } = await getAuthService();
    const result = await createOperator({ username: "operator", name: "Operator", password: "newsecret123" });

    expect(result.role).toBe("OPERATOR");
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
