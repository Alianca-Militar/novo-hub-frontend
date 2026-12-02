import { fileURLToPath, URL } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: {
    port: 5173,
    strictPort: true,
    // Em dev, /api vai para o Django: o navegador vê tudo na mesma origem (sem CORS).
    proxy: {
      "/api": "http://127.0.0.1:8000",
    },
  },
});
