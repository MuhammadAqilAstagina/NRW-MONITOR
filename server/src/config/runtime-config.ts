export type RuntimeConfig = {
  apiUrl: string;
  socketUrl: string;
};

export function buildRuntimeConfig(env: NodeJS.ProcessEnv): RuntimeConfig {
  return {
    apiUrl: env.PUBLIC_API_URL || "",
    socketUrl: env.PUBLIC_SOCKET_URL || "",
  };
}
