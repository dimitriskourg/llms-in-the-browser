// Session 3 — Browser runtime:
// Drop in a photo → alt-text + tags, entirely on-device:
//   1. caption the image with an on-device vision model (Florence-2).
//   2. enrich that caption with an on-device language model (Qwen2.5) into the
//      same `AltTextResult` shape the cloud (01) and local (02) runtimes emit.
// Nothing is uploaded once weights are cached it runs offline (see OfflineBanner).

import type { JSX } from "preact";
import { signal } from "@preact/signals";
import type { AltTextResult } from "./schema.js";
import { createImageDescriber, DEFAULT_VISION_MODEL } from "./describe-image.js";
import { createOnDeviceEnricher, DEFAULT_ON_DEVICE_MODEL } from "./on-device-llm.js";
import { OfflineBanner } from "./offline-banner.js";

type Stage = "idle" | "describing" | "enriching" | "done";

const imageUrl = signal<string | null>(null);
const imageBlob = signal<Blob | null>(null);
const description = signal("");
const status = signal("Upload an image to begin.");
const progress = signal<number | null>(null);
const result = signal<AltTextResult | null>(null);
const stage = signal<Stage>("idle");

const busy = () => stage.value === "describing" || stage.value === "enriching";

// One vision and one language model, reused so each downloads only once.
const describer = createImageDescriber({
  onProgress: (info) => reportProgress(info, "vision model"),
});
const enricher = createOnDeviceEnricher({
  onProgress: (info) => reportProgress(info, "language model"),
});

function reportProgress(info: { status: string; progress?: number }, label: string): void {
  if (info.status === "progress" && typeof info.progress === "number") {
    progress.value = info.progress;
    status.value = `Downloading ${label}… ${Math.round(info.progress)}%`;
  } else if (info.status === "ready" || info.status === "done") {
    progress.value = null;
  }
}

function setImage(blob: Blob): void {
  if (imageUrl.value) URL.revokeObjectURL(imageUrl.value);
  imageUrl.value = URL.createObjectURL(blob);
  imageBlob.value = blob;
  description.value = "";
  result.value = null;
  stage.value = "idle";
  status.value = "Image loaded. Click “Describe + enrich” to run the pipeline.";
}

async function onFile(event: JSX.TargetedEvent<HTMLInputElement>): Promise<void> {
  const file = event.currentTarget.files?.[0];
  if (file) setImage(file);
}

async function run(): Promise<void> {
  const blob = imageBlob.value;
  if (!blob) {
    status.value = "Choose an image first.";
    return;
  }

  result.value = null;
  try {
    // Perception: caption the uploaded image on-device (the describer resizes it).
    stage.value = "describing";
    status.value = "Describing the image on-device (first run downloads the vision model)…";
    description.value = await describer.describe(blob);

    // Language: enrich the caption into structured metadata.
    stage.value = "enriching";
    status.value = "Enriching into alt-text + tags on-device…";
    result.value = await enricher.enrich(description.value);

    stage.value = "done";
    status.value = "Done — perception → language, all on-device. No server call.";
  } catch (error) {
    stage.value = "idle";
    status.value = `Error: ${error instanceof Error ? error.message : String(error)}`;
  }
}

export function App() {
  return (
    <main>
      <header>
        <h1>Drop in a photo → accessibility alt-text + tags</h1>
        <p>
          The full session-3 pipeline running entirely in your browser:{" "}
          <strong>perception</strong> (image → description, via <code>transformers.js</code>) then{" "}
          <strong>language</strong> (description → metadata). Same{" "}
          <code>AltTextResult</code> output as the cloud and local examples — only the runtime
          changed.
        </p>
        <span class="badge">On-device · no upload · no API key · no server call</span>
      </header>

      <OfflineBanner />

      <section class="card">
        <div class="controls">
          <label class="file-button">
            <input type="file" accept="image/*" onChange={onFile} disabled={busy()} />
            Upload image
          </label>
        </div>

        {imageUrl.value && (
          <img class="preview" src={imageUrl.value} alt="The image to be described on-device" />
        )}

        <button type="button" onClick={run} disabled={busy() || !imageUrl.value}>
          {stage.value === "describing"
            ? "Describing…"
            : stage.value === "enriching"
              ? "Enriching…"
              : "Describe + enrich"}
        </button>

        <p class="status">{status.value}</p>
        {progress.value !== null && <progress max={100} value={progress.value} />}
        <p class="models">
          Vision: <code>{DEFAULT_VISION_MODEL}</code> · Language: <code>{DEFAULT_ON_DEVICE_MODEL}</code>
        </p>
      </section>

      {description.value && (
        <section class="card">
          <div class="field">
            <h3>On-device description (perception step)</h3>
            <p>{description.value}</p>
          </div>
        </section>
      )}

      {result.value && <Result data={result.value} />}
    </main>
  );
}

function Result({ data }: { data: AltTextResult }) {
  return (
    <section class="card">
      <Field label="Title" value={data.title} />
      <Field label="Alt text" value={data.alt_text} />

      <div class="field">
        <h3>Tags</h3>
        <div class="tags">
          {data.tags.map((tag) => (
            <span class="tag" key={tag}>
              {tag}
            </span>
          ))}
        </div>
      </div>

      <details class="field">
        <summary>Validated JSON</summary>
        <pre>{JSON.stringify(data, null, 2)}</pre>
      </details>
    </section>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div class="field">
      <h3>{label}</h3>
      <p>{value}</p>
    </div>
  );
}
