import { describe, it, expect } from "vitest";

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
