import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8081,
    // In development, proxy /api/* to the backend so you don't need CORS.
    // Set VITE_BACKEND_URL to override (e.g. if backend runs on a different host).
    proxy: mode === 'development' ? {
      '/api': {
        target: process.env.VITE_BACKEND_URL ?? 'http://localhost:3011',
        changeOrigin: true,
      },
    } : undefined,
  },
  plugins: [react()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
