import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    // host: true,
    port: 5174,
    proxy: {
      "/api": {
        target: "http://localhost:3001",
        changeOrigin: true,
        configure: (proxy, _options) => {
          proxy.on("error", (err, _req, _res) => {
            console.log("Vite Proxy Error:", err.message);
          });
          proxy.on("close", (_res, _socket, _head) => {
            // Opsional: Handle saat koneksi proxy tertutup
          });
        },
      },
      "/socket.io": {
        target: "http://localhost:3001",
        ws: true,
        secure: false,
        changeOrigin: true,
      },
    },
  },
});
