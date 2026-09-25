import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    exclude: ["**/node_modules/**", "**/.git/**", "src/test/integration/**"],
    setupFiles: ["./src/test/setup.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      exclude: [
        "src/config/**",
        "src/routes/**",
        "src/workers/**",
        "src/middleware/**",
        "src/lib/**",
        "src/utils/**",
        "src/index.ts",
        "src/app.ts",
        "src/test/**",
      ],
    },
    testTimeout: 30000,
    hookTimeout: 30000,
    fileParallelism: false,
  },
});
