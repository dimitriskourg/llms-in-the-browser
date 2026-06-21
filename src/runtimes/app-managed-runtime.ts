import type { ProgressInfo } from "@huggingface/transformers";

import { createImageDescriber } from "../pipeline/describe-image";
import { createAltTextGenerator } from "../pipeline/generate-alt-text";
import type { AiRuntime, RuntimeProgress } from "./runtime";

let activeReporter: ((progress: RuntimeProgress) => void) | undefined;

function reportDownload(info: ProgressInfo, model: string): void {
  if (info.status === "progress" && typeof info.progress === "number") {
    activeReporter?.({
      type: "loading",
      message: `Downloading ${model}... ${Math.round(info.progress)}%`,
      progress: info.progress,
    });
  }
}

const describer = createImageDescriber({
  onProgress: (info) => reportDownload(info, "vision model"),
  onBackend: (backend) => activeReporter?.({ type: "backend", backend }),
});
const generator = createAltTextGenerator({
  onProgress: (info) => reportDownload(info, "language model"),
});

export const appManagedRuntime: AiRuntime = {
  kind: "app-managed",
  async checkAvailability() {
    return { status: "ready" };
  },
  async run({ image, signal, report }) {
    activeReporter = report;
    try {
      signal.throwIfAborted();
      report({
        type: "stage",
        stage: "perception",
        message: "Florence-2 is describing the image on-device.",
      });
      const caption = await describer.describe(image);
      signal.throwIfAborted();
      report({ type: "caption", caption });
      report({
        type: "stage",
        stage: "language",
        message: "Qwen is generating accessibility metadata.",
      });
      const result = await generator.generate(caption);
      signal.throwIfAborted();
      return result;
    } finally {
      activeReporter = undefined;
    }
  },
};
