import { computed, signal } from "@preact/signals";
import type { JSX } from "preact";

import { createImageDescriber } from "./pipeline/describe-image";
import { createAltTextGenerator } from "./pipeline/on-device-llm";
import type { AltTextResult } from "./types/pipeline";
import type { PipelineStage } from "./types/store";

export const imagePreviewUrl = signal<string | null>(null);
export const selectedImage = signal<Blob | null>(null);
export const imageDescription = signal("");
export const statusMessage = signal("Upload an image to begin.");
export const downloadProgress = signal<number | null>(null);
export const pipelineResult = signal<AltTextResult | null>(null);
export const currentStage = signal<PipelineStage>("idle");

export const hasImage = computed(() => selectedImage.value !== null);
export const isRunning = computed(
  () => currentStage.value === "describing" || currentStage.value === "enriching",
);

const describer = createImageDescriber({
  onProgress: (progress) => updateDownloadProgress(progress, "vision model"),
});
const altTextGenerator = createAltTextGenerator({
  onProgress: (progress) => updateDownloadProgress(progress, "language model"),
});

function updateDownloadProgress(
  update: { status: string; progress?: number },
  modelName: string,
): void {
  if (update.status === "progress" && typeof update.progress === "number") {
    downloadProgress.value = update.progress;
    statusMessage.value = `Downloading ${modelName}… ${Math.round(update.progress)}%`;
  } else if (update.status === "ready" || update.status === "done") {
    downloadProgress.value = null;
  }
}

function setImage(image: Blob): void {
  if (imagePreviewUrl.value) URL.revokeObjectURL(imagePreviewUrl.value);
  imagePreviewUrl.value = URL.createObjectURL(image);
  selectedImage.value = image;
  imageDescription.value = "";
  pipelineResult.value = null;
  currentStage.value = "idle";
  statusMessage.value = "Image loaded. Click “Run pipeline” to start.";
}

export function selectImage(event: JSX.TargetedEvent<HTMLInputElement>): void {
  const file = event.currentTarget.files?.[0];
  if (file) setImage(file);
}

export async function runPipeline(): Promise<void> {
  const image = selectedImage.value;
  if (!image) {
    statusMessage.value = "Choose an image first.";
    return;
  }

  pipelineResult.value = null;
  try {
    currentStage.value = "describing";
    statusMessage.value = "Describing the image on-device (first run downloads the vision model)…";
    imageDescription.value = await describer.describe(image);

    currentStage.value = "enriching";
    statusMessage.value = "Enriching into alt-text + tags on-device…";
    pipelineResult.value = await altTextGenerator.generate(imageDescription.value);

    currentStage.value = "done";
    statusMessage.value = "Done — perception → language, all on-device. No server call.";
  } catch (error) {
    currentStage.value = "idle";
    statusMessage.value = `Error: ${error instanceof Error ? error.message : String(error)}`;
  }
}
