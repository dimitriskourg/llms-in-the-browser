import type { ChangeEvent } from "react";

import { OfflineBanner } from "./components/offline-banner";
import { PipelineRail } from "./components/pipeline-rail";
import { Result } from "./components/result";
import { RuntimeSelector } from "./components/runtime-selector";
import { useAiPipeline } from "./hooks/use-ai-pipeline";
import { useObjectUrl } from "./hooks/use-object-url";

const panel = "rounded-2xl border border-line bg-panel p-5 sm:p-6";

export function App() {
  const pipeline = useAiPipeline();
  const previewUrl = useObjectUrl(pipeline.image);
  const status = statusView(pipeline.runState);
  const showBackend = pipeline.runtime === "app-managed" && Boolean(pipeline.backend);

  const selectImage = (event: ChangeEvent<HTMLInputElement>) => {
    pipeline.setImage(event.currentTarget.files?.[0] ?? null);
    event.currentTarget.value = "";
  };

  return (
    <main className="mx-auto max-w-3xl px-6 pb-24">
      <header className="flex items-center justify-between border-b border-line py-4 font-mono text-xs tracking-wide text-muted">
        <span className="flex items-center gap-2 text-ink">
          <span className="size-1.5 rounded-full bg-accent" aria-hidden />
          AI Went Client-Side
        </span>
        <OfflineBanner />
      </header>

      <section className="rise-in pt-14 pb-10">
        <p className="font-mono text-xs font-medium tracking-[0.2em] text-accent uppercase">
          On-device inference · no backend · no API key
        </p>
        <h1 className="mt-4 font-display text-4xl leading-[1.05] font-bold tracking-tight text-ink sm:text-5xl">
          Same task. Two ways to run AI <span className="text-accent">client-side</span>.
        </h1>
      </section>

      <RuntimeSelector
        selected={pipeline.runtime}
        availability={pipeline.availability}
        disabled={pipeline.isRunning}
        onChange={pipeline.setRuntime}
      />

      <section aria-label="Active pipeline" className="mt-8 mb-8">
        <PipelineRail
          runtime={pipeline.runtime}
          hasImage={Boolean(pipeline.image)}
          runState={pipeline.runState}
        />
      </section>

      <section className={panel}>
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative inline-flex cursor-pointer items-center overflow-hidden rounded-lg border border-line bg-panel-soft px-5 py-2.5 font-medium text-ink transition-colors hover:border-line-strong has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
            <input
              type="file"
              accept="image/*"
              onChange={selectImage}
              disabled={pipeline.isRunning}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
            {pipeline.image ? "Replace image" : "Upload image"}
          </label>
          <button
            type="button"
            onClick={() => void pipeline.run()}
            disabled={!pipeline.canRun}
            className="cursor-pointer rounded-lg border-0 bg-accent px-6 py-2.5 font-semibold text-white transition-colors hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            {pipeline.isRunning ? "Running on-device..." : "Run selected path"}
          </button>
        </div>

        {previewUrl && (
          <img
            className="mt-5 block max-h-72 max-w-full rounded-xl border border-line"
            src={previewUrl}
            alt="Preview of the image selected for on-device analysis"
          />
        )}

        <div className="mt-5 rounded-xl border border-line bg-screen px-4 py-3.5" role="status" aria-live="polite">
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-[0.65rem] tracking-widest text-muted uppercase">
              Live status
            </span>
            {showBackend && (
              <span className="rounded-full border border-accent/30 bg-accent-soft px-2 py-0.5 font-mono text-[0.65rem] tracking-wide text-accent-strong">
                {pipeline.backend}
              </span>
            )}
          </div>
          <p className="mt-2 flex items-baseline gap-2 font-mono text-sm text-ink">
            <span className="text-accent" aria-hidden>
              ›
            </span>
            <span className="min-w-0 flex-1">{status.message}</span>
          </p>
          {status.progress !== undefined && (
            <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-signal transition-[width] duration-200"
                style={{ width: `${status.progress}%` }}
              />
            </div>
          )}
        </div>
      </section>

      {pipeline.caption && (
        <section className={`${panel} rise-in mt-5`}>
          <h2 className="mb-1.5 font-mono text-xs font-medium tracking-widest text-accent uppercase">
            Intermediate · Florence-2 caption
          </h2>
          <p className="m-0 text-ink">{pipeline.caption}</p>
        </section>
      )}
      {pipeline.result && (
        <Result data={pipeline.result} canTranslate={pipeline.runtime === "browser-managed"} />
      )}
    </main>
  );
}

function statusView(state: ReturnType<typeof useAiPipeline>["runState"]): {
  message: string;
  progress?: number;
} {
  if (state.status === "idle")
    return { message: "Upload an image, choose a path, then run the pipeline." };
  if (state.status === "loading") return { message: state.message, progress: state.progress };
  if (state.status === "running") return { message: state.message };
  if (state.status === "success")
    return {
      message: `Done on-device in ${(state.durationMs / 1000).toFixed(1)}s · output passed AltTextSchema.`,
    };
  return { message: `Error: ${state.message}` };
}
