// DEMO 2 — let the browser own the model.
// Chrome runs its built-in multimodal Gemini Nano through the Prompt API. We
// hand it the image and our system prompt, constrain the output to our schema,
// and validate the reply — same AltTextResult contract as demo 1.

import { z } from "zod";

import { AltTextSchema, type AltTextResult, SYSTEM_PROMPT } from "./contract";
import type { AiRuntime, Availability, RuntimeRun } from "./runtime";

const SESSION_OPTIONS: LanguageModelCreateCoreOptions = {
  expectedInputs: [{ type: "text", languages: ["en"] }, { type: "image" }],
  expectedOutputs: [{ type: "text", languages: ["en"] }],
};

async function checkAvailability(): Promise<Availability> {
  if (!("LanguageModel" in globalThis)) {
    return { status: "unavailable", reason: "This browser does not expose Chrome's Prompt API." };
  }
  try {
    return mapAvailability(await LanguageModel.availability(SESSION_OPTIONS));
  } catch (error) {
    return { status: "unavailable", reason: readableError(error) };
  }
}

// ---------------------------------------------------------------------------
// Run: prompt Gemini Nano with the image and validate its JSON reply.
// ---------------------------------------------------------------------------

async function run({ image, signal, report }: RuntimeRun): Promise<AltTextResult> {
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
      // responseConstraint asks Chrome to emit JSON matching our schema...
      { responseConstraint: z.toJSONSchema(AltTextSchema), signal },
    );
    // ...and Zod is still the final word before we trust the output.
    return AltTextSchema.parse(JSON.parse(response));
  } catch (error) {
    if (signal.aborted) throw error;
    throw new Error(readableError(error));
  } finally {
    session?.destroy();
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function mapAvailability(value: globalThis.Availability): Availability {
  if (value === "available") return { status: "ready" };
  if (value === "downloadable") return { status: "downloadable" };
  if (value === "downloading") return { status: "downloading" };
  return {
    status: "unavailable",
    reason: "Chrome's Prompt API does not support image input on this device or profile.",
  };
}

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

// ---------------------------------------------------------------------------
// Full pipeline: hand the image to the browser's own model.
// ---------------------------------------------------------------------------

export const chromeManagedRuntime: AiRuntime = {
  kind: "browser-managed",
  checkAvailability,
  run,
};
