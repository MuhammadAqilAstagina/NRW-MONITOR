export function validateEnvironment(env: NodeJS.ProcessEnv): void {
  const missing = ["DATABASE_URL", "REDIS_URL"].filter((name) => !env[name]);
  const port = Number(env.PORT);
  if (!env.PORT || !Number.isInteger(port) || port < 1 || port > 65535) {
    missing.push("PORT (valid integer 1-65535)");
  }
  if (missing.length > 0) {
    throw new Error(`Invalid environment: ${missing.join(", ")}`);
  }
}
