# LLMs in the Browser

A standalone Vite + React 19 demo for presenting two ways modern AI pipelines can run entirely in the browser.

The same image-to-accessibility-metadata task can run through either path:

1. **App-managed models:** Florence-2 captions the image, then Qwen2.5 creates accessibility metadata through [`@huggingface/transformers`](https://github.com/huggingface/transformers.js). Transformers.js attempts WebGPU first and falls back to Wasm.
2. **Chrome-managed model:** Chrome's built-in multimodal Gemini Nano model produces the same metadata contract through the Prompt API.

Both paths run on-device, require no API key or backend, and validate their output against the same Zod schema. Model availability and first-use downloads depend on the selected path and browser profile; the app never falls back to a cloud service.

## Run locally

```sh
pnpm install
pnpm dev
```

## Build

```sh
pnpm build
```

The app-managed path works in modern browsers and uses Wasm when WebGPU is unavailable. The browser-managed path requires a Chrome profile with the multimodal Prompt API available; capability is detected at runtime rather than inferred from the user agent.
