// On-device language step: image description → validated AltTextResult.
// Runs Qwen2.5-0.5B-Instruct in the tab via transformers.js (WebGPU, WASM
// fallback); weights are cached and never leave the page.

import {
  pipeline,
  type ProgressInfo,
  type TextGenerationPipeline,
} from "@huggingface/transformers";
import { z } from "zod";

import { SYSTEM_PROMPT } from "./prompt.js";
import { AltTextSchema, type AltTextResult } from "./schema.js";

export const DEFAULT_ON_DEVICE_MODEL = "onnx-community/Qwen2.5-0.5B-Instruct";

export type OnDeviceEnricherParams = {
  /** transformers.js model id (must have ONNX weights). */
  model?: string;
  temperature?: number;
  topP?: number;
  maxTokens?: number;
  /** Called with download/compile progress so the UI can show a loading bar. */
  onProgress?: (info: ProgressInfo) => void;
};

export type OnDeviceEnricher = {
  /** Turn an image description into validated alt-text + tags, on-device. */
  enrich(description: string): Promise<AltTextResult>;
};

export function createOnDeviceEnricher(params: OnDeviceEnricherParams = {}): OnDeviceEnricher {
  const model = params.model ?? DEFAULT_ON_DEVICE_MODEL;
  const temperature = params.temperature ?? 0;
  const topP = params.topP ?? 0.9;
  const maxTokens = params.maxTokens ?? 512;
  const onProgress = params.onProgress;

  let generatorPromise: Promise<TextGenerationPipeline> | undefined;

  // Lazily load (and cache) the pipeline; try WebGPU, fall back to WASM.
  function load(): Promise<TextGenerationPipeline> {
    generatorPromise ??= pipeline("text-generation", model, {
      dtype: "q4",
      device: "webgpu",
      progress_callback: onProgress,
    }).catch(() => pipeline("text-generation", model, { progress_callback: onProgress }));
    return generatorPromise;
  }

  async function enrich(description: string): Promise<AltTextResult> {
    const generator = await load();
    const jsonSchema = z.toJSONSchema(AltTextSchema);

    // No native JSON mode: ask the small model for a JSON object matching the
    // schema, then parse and validate it ourselves.
    const chat = [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          `Image description:\n${description}`,
          "",
          "Reply with ONE JSON object and nothing else — no markdown, no code fences, no commentary.",
          "It must conform to this JSON schema:",
          JSON.stringify(jsonSchema),
        ].join("\n"),
      },
    ];

    const output = await generator(chat, {
      max_new_tokens: maxTokens,
      do_sample: temperature > 0,
      temperature,
      top_p: topP,
    });

    // transformers.js returns the full conversation; the last turn's text is the reply.
    const conversation = output[0]?.generated_text ?? [];
    const reply = conversation.at(-1)?.content;
    const text = typeof reply === "string" ? reply : "";

    // The small model sometimes wraps JSON in prose/fences — grab the object,
    return AltTextSchema.parse(JSON.parse(extractJsonObject(text)));
  }

  return { enrich };
}

// Pull the first {...} block out of the model's reply
function extractJsonObject(text: string): string {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) {
    throw new Error(`Model did not return a JSON object: ${text.slice(0, 200)}`);
  }
  return text.slice(start, end + 1);
}
