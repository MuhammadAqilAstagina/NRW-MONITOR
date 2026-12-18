import { describe, expect, it } from "vitest";
import { buildRuntimeConfig } from "../../config/runtime-config.ts";

describe("buildRuntimeConfig", () => {
  it("uses same-origin defaults", () => {
    expect(buildRuntimeConfig({})).toEqual({ apiUrl: "", socketUrl: "" });
  });

  it("uses public URL overrides", () => {
    expect(buildRuntimeConfig({ PUBLIC_API_URL: "http://api.local/api", PUBLIC_SOCKET_URL: "ws://api.local" })).toEqual({
      apiUrl: "http://api.local/api",
      socketUrl: "ws://api.local",
    });
  });
});
