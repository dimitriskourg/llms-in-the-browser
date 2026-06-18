// App state + actions for the on-device pipeline. Think of this as the "store":
// the signals are the reactive state, the exported functions are the actions
// the UI in app.tsx calls. Keeping it out of the component lets app.tsx stay
// purely presentational.

import { signal } from "@preact/signals";
import type { JSX } from "preact";

import { createImageDescriber } from "./pipeline/describe-image";
import { createOnDeviceEnricher } from "./pipeline/on-device-llm";
import type { AltTextResult } from "./pipeline/schema";

type Stage = "idle" | "describing" | "enriching" | "done";

export const imageUrl = signal<string | null>(null);
export const imageBlob = signal<Blob | null>(null);
export const description = signal("");
export const status = signal("Upload an image to begin.");
export const progress = signal<number | null>(null);
export const result = signal<AltTextResult | null>(null);
export const stage = signal<Stage>("idle");

export const busy = () => stage.value === "describing" || stage.value === "enriching";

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

export async function onFile(event: JSX.TargetedEvent<HTMLInputElement>): Promise<void> {
  const file = event.currentTarget.files?.[0];
  if (file) setImage(file);
}

export async function run(): Promise<void> {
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
