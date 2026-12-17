import { defineConfig } from "vite";

export default defineConfig(({ mode }) => ({
  base: "./",
  build: {
    target: "es2022",
    assetsInlineLimit: 0,
    modulePreload: false,
    rollupOptions: {
      output: mode === "offline" ? { inlineDynamicImports: true } : {
        manualChunks(id) {
          if (id.includes("/node_modules/three/")) return "three";
          if (id.endsWith("/scene/portraits.json")) return "portraits";
          if (id.endsWith("/scene/campus.json")) return "campus";
        }
      }
    }
  }
}));
