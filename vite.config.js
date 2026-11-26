import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  clearScreen: false,
  server: {
    strictPort: true,
    proxy: {
      "/api/opencode": {
        target: "https://opencode.ai/inference/go/openai/v1",
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api\/opencode/, "")
      },
      "/api/cf": {
        // api.cloudflare.com rejects CORS preflight (405 on OPTIONS), so
        // browser calls must be proxied; api.cloudflare.com sees the dev
        // server as the origin and answers normally.
        target: "https://api.cloudflare.com/client/v4",
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api\/cf/, "")
      }
    }
  },
  build: {
    target: "es2022"
  }
});
