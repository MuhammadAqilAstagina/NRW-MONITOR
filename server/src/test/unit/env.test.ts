import { describe, expect, it } from "vitest";
import { validateEnvironment } from "../../config/env.ts";

describe("validateEnvironment", () => {
  it("accepts required server settings", () => {
    expect(() => validateEnvironment({ PORT: "3001", DATABASE_URL: "mysql://db", REDIS_URL: "redis://cache" })).not.toThrow();
  });

  it("rejects missing or invalid settings", () => {
    expect(() => validateEnvironment({ PORT: "0", DATABASE_URL: "" })).toThrow("Invalid environment");
  });
});
