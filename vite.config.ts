import { defineConfig } from "vite";

export default defineConfig({
  root: ".",
  build: {
    outDir: "public",
    emptyOutDir: true,
  },
  server: {
    port: 4001,
    proxy: {
      "/api": "http://127.0.0.1:4000",
      "/internal": "http://127.0.0.1:4000",
    },
  },
});
