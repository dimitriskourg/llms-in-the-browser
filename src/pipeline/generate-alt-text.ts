import { pipeline, type TextGenerationPipeline } from "@huggingface/transformers";
import { z } from "zod";

import type { AltTextGenerator, AltTextGeneratorOptions, AltTextResult } from "../types/pipeline";
import { SYSTEM_PROMPT } from "./prompt";
import { AltTextSchema } from "./schema";

export const DEFAULT_LANGUAGE_MODEL = "onnx-community/Qwen2.5-0.5B-Instruct";

export function createAltTextGenerator(options: AltTextGeneratorOptions = {}): AltTextGenerator {
  const modelId = options.model ?? DEFAULT_LANGUAGE_MODEL;
  const temperature = options.temperature ?? 0;
  const topP = options.topP ?? 0.9;
  const maxTokens = options.maxTokens ?? 512;
  const onProgress = options.onProgress;

  let modelPromise: Promise<TextGenerationPipeline> | undefined;

  function getModel(): Promise<TextGenerationPipeline> {
    modelPromise ??= pipeline("text-generation", modelId, {
      dtype: "q4",
      device: "webgpu",
      progress_callback: onProgress,
    })
      .catch(() => pipeline("text-generation", modelId, { progress_callback: onProgress }))
      .catch((error: unknown) => {
        modelPromise = undefined;
        throw error;
      });
    return modelPromise;
  }

  async function generate(description: string): Promise<AltTextResult> {
    const model = await getModel();
    const schema = z.toJSONSchema(AltTextSchema);

    // The model has no JSON mode, so include the schema in the prompt and validate its reply.
    const messages = [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          `Image description:\n${description}`,
          "",
          "Reply with ONE JSON object and nothing else — no markdown, no code fences, no commentary.",
          "It must conform to this JSON schema:",
          JSON.stringify(schema),
        ].join("\n"),
      },
    ];

    const output = await model(messages, {
      max_new_tokens: maxTokens,
      do_sample: temperature > 0,
      temperature,
      top_p: topP,
    });

    const generatedMessages = output[0]?.generated_text ?? [];
    const reply = generatedMessages.at(-1)?.content;
    const replyText = typeof reply === "string" ? reply : "";

    return AltTextSchema.parse(JSON.parse(extractJsonObject(replyText)));
  }

  return { generate };
}

function extractJsonObject(text: string): string {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) {
    throw new Error(`Model did not return a JSON object: ${text.slice(0, 200)}`);
  }
  return text.slice(start, end + 1);
}
