import { z } from "zod";

import { SYSTEM_PROMPT } from "../pipeline/prompt";
import { AltTextSchema } from "../pipeline/schema";
import type { Availability } from "../types/pipeline";
import type { AiRuntime } from "./runtime";

const SESSION_OPTIONS: LanguageModelCreateCoreOptions = {
  expectedInputs: [{ type: "text", languages: ["en"] }, { type: "image" }],
  expectedOutputs: [{ type: "text", languages: ["en"] }],
};

function mapAvailability(value: globalThis.Availability): Availability {
  if (value === "available") return { status: "ready" };
  if (value === "downloadable") return { status: "downloadable" };
  if (value === "downloading") return { status: "downloading" };
  return {
    status: "unavailable",
    reason: "Chrome's Prompt API does not support image input on this device or profile.",
  };
}

export const chromeManagedRuntime: AiRuntime = {
  kind: "browser-managed",
  async checkAvailability() {
    if (!("LanguageModel" in globalThis)) {
      return {
        status: "unavailable",
        reason: "This browser does not expose Chrome's Prompt API.",
      };
    }

    try {
      return mapAvailability(await LanguageModel.availability(SESSION_OPTIONS));
    } catch (error) {
      return { status: "unavailable", reason: readableError(error) };
    }
  },
  async run({ image, signal, report }) {
    if (!("LanguageModel" in globalThis)) throw new Error("Chrome's Prompt API is unavailable.");

    report({ type: "stage", stage: "browser", message: "Chrome is preparing Gemini Nano." });
    let session: LanguageModel | undefined;
    try {
      session = await LanguageModel.create({
        ...SESSION_OPTIONS,
        signal,
        initialPrompts: [{ role: "system", content: SYSTEM_PROMPT }],
        monitor(monitor) {
          monitor.addEventListener("downloadprogress", (event) => {
            const progress = Math.round(event.loaded * 100);
            report({
              type: "loading",
              message:
                progress >= 100
                  ? "Preparing the downloaded model..."
                  : `Chrome is downloading Gemini Nano... ${progress}%`,
              progress,
            });
          });
        },
      });

      report({
        type: "stage",
        stage: "browser",
        message: "Gemini Nano is analyzing the image and generating metadata.",
      });
      const response = await session.prompt(
        [
          {
            role: "user",
            content: [
              {
                type: "text",
                value:
                  "Create accessibility metadata for this image. Return only the requested JSON object.",
              },
              { type: "image", value: image },
            ],
          },
        ],
        { responseConstraint: z.toJSONSchema(AltTextSchema), signal },
      );
      return AltTextSchema.parse(JSON.parse(response));
    } catch (error) {
      if (signal.aborted) throw error;
      throw new Error(readableError(error));
    } finally {
      session?.destroy();
    }
  },
};

function readableError(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === "NotSupportedError")
      return "The built-in model does not support this image or output schema.";
    if (error.name === "QuotaExceededError")
      return "The image and prompt exceed the model's context window.";
  }
  return error instanceof Error
    ? error.message
    : "The browser-managed model could not complete the request.";
}
