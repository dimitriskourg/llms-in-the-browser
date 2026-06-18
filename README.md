# LLMs in the Browser

A standalone Vite + Preact demo for presenting how modern LLM-style pipelines can run entirely in the browser.

The app runs two on-device steps with [`@huggingface/transformers`](https://github.com/huggingface/transformers.js):

1. A Florence-2 vision model captions an uploaded image.
2. A Qwen2.5 language model turns that caption into validated accessibility metadata.

No API key or backend is required. Model weights are downloaded by the browser on first use and cached by the browser afterward.

## Run locally

```sh
pnpm install
pnpm dev
```

## Build

```sh
pnpm build
```

The demo works best in a modern Chromium-based browser with WebGPU enabled. It falls back to WASM when WebGPU is unavailable, which is slower.
