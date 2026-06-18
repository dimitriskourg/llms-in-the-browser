import { OfflineBanner } from "./components/offline-banner";
import { PipelineRail } from "./components/pipeline-rail";
import { Result } from "./components/result";
import { DEFAULT_VISION_MODEL } from "./pipeline/describe-image";
import { DEFAULT_LANGUAGE_MODEL } from "./pipeline/generate-alt-text";
import {
  currentStage,
  downloadProgress,
  hasImage,
  imageDescription,
  imagePreviewUrl,
  isRunning,
  pipelineResult,
  runPipeline,
  selectImage,
  statusMessage,
} from "./store";
import type { PipelineStage } from "./types/pipeline";

const panel = "rounded-2xl border border-line bg-panel p-5 sm:p-6";
const fieldHeading = "mb-1.5 font-mono text-xs font-medium uppercase tracking-widest text-accent";
const RUN_BUTTON_LABEL: Record<PipelineStage, string> = {
  idle: "Run pipeline",
  describing: "Describing…",
  enriching: "Enriching…",
  done: "Run pipeline",
};

export function App() {
  return (
    <main class="mx-auto max-w-4xl px-5 pb-20">
      <header class="flex items-center justify-between border-b border-line py-4 font-mono text-xs tracking-wide text-muted">
        <span class="flex items-center gap-2">
          <span class="size-1.5 rounded-full bg-accent" aria-hidden />
          llms-in-the-browser
        </span>
        <span class="hidden sm:inline">session 03 · perception → language</span>
        <OfflineBanner />
      </header>

      <section class="rise-in pt-12 pb-9">
        <p class="font-mono text-xs font-medium tracking-[0.2em] text-accent uppercase">
          On-device inference · no server · no API key
        </p>
        <h1 class="mt-4 max-w-3xl font-display text-4xl leading-[1.05] font-bold tracking-tight text-ink sm:text-5xl">
          Two models, running <span class="text-accent">in your browser</span>.
        </h1>
        <p class="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
          Drop in a photo. A Florence-2 vision model captions it, then a Qwen2.5 language model
          turns that caption into validated alt-text and tags — both executing on your own hardware
          via WebGPU. Same <code>AltTextResult</code> the cloud and local examples emit; only the
          runtime changed.
        </p>
      </section>

      <section aria-label="Pipeline" class="mb-8">
        <PipelineRail />
      </section>

      <section class={panel}>
        <div class="flex flex-wrap items-center gap-3">
          <label class="relative inline-flex cursor-pointer items-center overflow-hidden rounded-lg border border-line bg-panel-soft px-5 py-2.5 font-medium text-ink transition-colors hover:border-line-strong has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
            <input
              type="file"
              accept="image/*"
              onChange={selectImage}
              disabled={isRunning.value}
              class="absolute inset-0 cursor-pointer opacity-0"
            />
            {hasImage.value ? "Replace image" : "Upload image"}
          </label>

          <button
            type="button"
            onClick={() => void runPipeline()}
            disabled={isRunning.value || !hasImage.value}
            class="cursor-pointer rounded-lg border-0 bg-accent px-6 py-2.5 font-semibold text-white transition-colors hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            {RUN_BUTTON_LABEL[currentStage.value]}
          </button>
        </div>

        {imagePreviewUrl.value && (
          <img
            class="mt-5 block max-h-80 max-w-full rounded-xl border border-line"
            src={imagePreviewUrl.value}
            alt="The image to be described on-device"
          />
        )}

        <div class="mt-5 rounded-xl border border-line bg-screen px-4 py-3.5 font-mono text-sm text-ink">
          <p class="m-0 flex items-baseline gap-2">
            <span class="text-accent" aria-hidden>
              &gt;
            </span>
            <span class="min-w-0 flex-1">{statusMessage.value}</span>
            {!isRunning.value && (
              <span class="cursor-blink text-accent" aria-hidden>
                ▌
              </span>
            )}
          </p>
          {downloadProgress.value !== null && (
            <div class="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/10">
              <div
                class="h-full rounded-full bg-signal transition-[width] duration-200"
                style={{ width: `${downloadProgress.value}%` }}
              />
            </div>
          )}
        </div>

        <p class="mt-4 font-mono text-xs text-muted">
          vision <code>{DEFAULT_VISION_MODEL}</code> · language{" "}
          <code>{DEFAULT_LANGUAGE_MODEL}</code>
        </p>
      </section>

      {imageDescription.value && (
        <section class={`${panel} rise-in mt-5`}>
          <h2 class={fieldHeading}>Perception · on-device description</h2>
          <p class="m-0 text-ink">{imageDescription.value}</p>
        </section>
      )}

      {pipelineResult.value && <Result data={pipelineResult.value} />}
    </main>
  );
}
