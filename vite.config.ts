import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// `vite build --mode demo` собирает одну HTML-страницу без сервера (для показа владельцу)
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === "demo" ? [viteSingleFile()] : [])],
  define: mode === "demo" ? { "import.meta.env.VITE_DEMO": JSON.stringify("1") } : {},
  build: mode === "demo" ? { outDir: "dist-demo", assetsInlineLimit: 100_000_000 } : {},
  server: { proxy: { "/api": "http://localhost:8787" } },
  preview: { proxy: { "/api": "http://localhost:8787" } },
}));
