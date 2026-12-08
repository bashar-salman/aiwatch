import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Relative base so the same build works on the web, in a .deb install and
// inside the Android WebView (file:///android_asset/www/index.html).
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    outDir: "dist",
    assetsDir: "assets",
    sourcemap: false,
    target: "es2019",
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
  },
});
