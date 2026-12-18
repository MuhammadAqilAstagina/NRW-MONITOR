import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const target = env.VITE_PROXY_TARGET || "http://localhost:3001";
  return {
    plugins: [react()],
    server: {
      host: true,
      port: 5174,
      proxy: {
        "/api": {
          target,
          changeOrigin: true,
          configure: (proxy) => {
            proxy.on("error", (err) => console.log("Vite Proxy Error:", err.message));
          },
        },
        "/config.js": { target, changeOrigin: true },
        "/socket.io": {
          target,
          ws: true,
          secure: false,
          changeOrigin: true,
        },
      },
    },
  };
});
