import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// transformers.js pulls in onnxruntime-web (WASM + WebGPU). Letting Vite
// pre-bundle it breaks those assets, so we exclude it from depsoptimization and
// let it load as-is.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    exclude: ["@huggingface/transformers"],
  },
  server: {
    port: 5173,
  },
});
