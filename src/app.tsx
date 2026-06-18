// Session 3 — Browser runtime:
// Drop in a photo → alt-text + tags, entirely on-device:
//   1. caption the image with an on-device vision model (Florence-2).
//   2. enrich that caption with an on-device language model (Qwen2.5) into the
//      same `AltTextResult` shape the cloud (01) and local (02) runtimes emit.
// Nothing is uploaded once weights are cached it runs offline (see OfflineBanner).
//
// This file is just the UI; the state and pipeline actions live in ./store.ts.

import { OfflineBanner } from "./components/offline-banner";
import { Result } from "./components/result";
import { DEFAULT_VISION_MODEL } from "./pipeline/describe-image";
import { DEFAULT_ON_DEVICE_MODEL } from "./pipeline/on-device-llm";
import { busy, description, imageUrl, onFile, progress, result, run, stage, status } from "./store";

// Shared class strings for the few repeated building blocks.
const card = "mt-6 rounded-xl border border-sky-100 bg-white p-5";
const button =
  "mt-4 cursor-pointer rounded-lg border-0 bg-sky-700 px-6 py-2.5 font-semibold text-white disabled:cursor-progress disabled:opacity-50";
const fieldHeading = "mb-1 text-sm font-semibold uppercase tracking-wide text-sky-700";

export function App() {
  return (
    <main class="mx-auto max-w-2xl px-5 pt-10 pb-16">
      <header>
        <h1 class="mb-1 text-2xl font-bold">Drop in a photo → accessibility alt-text + tags</h1>
        <p class="m-0 text-slate-500">
          The full session-3 pipeline running entirely in your browser: <strong>perception</strong>{" "}
          (image → description, via <code>transformers.js</code>) then <strong>language</strong>{" "}
          (description → metadata). Same <code>AltTextResult</code> output as the cloud and local
          examples — only the runtime changed.
        </p>
        <span class="mt-3 inline-block rounded-full bg-linear-to-r from-cyan-500 to-sky-700 px-2.5 py-0.5 text-xs font-semibold text-white">
          On-device · no upload · no API key · no server call
        </span>
      </header>

      <OfflineBanner />

      <section class={card}>
        <div class="flex flex-wrap items-center gap-2.5">
          <label class="relative inline-flex cursor-pointer items-center overflow-hidden rounded-lg bg-sky-700 px-6 py-2.5 font-semibold text-white">
            <input
              type="file"
              accept="image/*"
              onChange={(event) => void onFile(event)}
              disabled={busy()}
              class="absolute inset-0 cursor-pointer opacity-0"
            />
            Upload image
          </label>
        </div>

        {imageUrl.value && (
          <img
            class="mt-4 block max-h-80 max-w-full rounded-lg border border-sky-100"
            src={imageUrl.value}
            alt="The image to be described on-device"
          />
        )}

        <button
          type="button"
          onClick={() => void run()}
          disabled={busy() || !imageUrl.value}
          class={button}
        >
          {stage.value === "describing"
            ? "Describing…"
            : stage.value === "enriching"
              ? "Enriching…"
              : "Describe + enrich"}
        </button>

        <p class="mt-4 min-h-6 text-slate-500">{status.value}</p>
        {progress.value !== null && (
          <progress max={100} value={progress.value} class="mt-2 w-full" />
        )}
        <p class="mt-2.5 text-xs text-slate-500">
          Vision: <code>{DEFAULT_VISION_MODEL}</code> · Language:{" "}
          <code>{DEFAULT_ON_DEVICE_MODEL}</code>
        </p>
      </section>

      {description.value && (
        <section class={card}>
          <div class="mt-4">
            <h3 class={fieldHeading}>On-device description (perception step)</h3>
            <p class="m-0">{description.value}</p>
          </div>
        </section>
      )}

      {result.value && <Result data={result.value} />}
    </main>
  );
}
