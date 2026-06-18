import { defineConfig } from "vite";
import preact from "@preact/preset-vite";
import tailwindcss from "@tailwindcss/vite";

// transformers.js pulls in onnxruntime-web (WASM + WebGPU). Letting Vite
// pre-bundle it breaks those assets, so we exclude it from depsoptimization and
// let it load as-is.
export default defineConfig({
  plugins: [preact(), tailwindcss()],
  optimizeDeps: {
    exclude: ["@huggingface/transformers"],
  },
  server: {
    port: 5173,
  },
});
