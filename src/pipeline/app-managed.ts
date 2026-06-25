// DEMO 1 — bring your own models.
// We download two models and run them ourselves, entirely in the browser:
//   Florence-2 turns the image into a caption, then Qwen 2.5 turns that caption
//   into the validated accessibility metadata. Transformers.js does the heavy
//   lifting; we just orchestrate the two stages.

import {
  AutoProcessor,
  AutoTokenizer,
  Florence2ForConditionalGeneration,
  type Florence2Processor,
  pipeline,
  type ProgressInfo,
  RawImage,
  type TextGenerationPipeline,
} from "@huggingface/transformers";
import { z } from "zod";

import { AltTextSchema, type AltTextResult, SYSTEM_PROMPT } from "./contract";
import type { AiRuntime, RuntimeProgress } from "./runtime";

export const VISION_MODEL = "onnx-community/Florence-2-base-ft"; //    image   -> caption
export const LANGUAGE_MODEL = "onnx-community/Qwen2.5-0.5B-Instruct"; // caption -> metadata

type Report = (progress: RuntimeProgress) => void;

// Streams model-download percentages to the UI while weights are being fetched.
function downloadProgress(report: Report, label: string) {
  return (info: ProgressInfo) => {
    if (info.status === "progress" && typeof info.progress === "number") {
      report({
        type: "loading",
        message: `Downloading ${label}... ${Math.round(info.progress)}%`,
        progress: info.progress,
      });
    }
  };
}

// ---------------------------------------------------------------------------
// Stage 1 — perception: Florence-2 describes the image
// ---------------------------------------------------------------------------
type VisionModel = Awaited<ReturnType<typeof Florence2ForConditionalGeneration.from_pretrained>>;
type VisionTokenizer = Awaited<ReturnType<typeof AutoTokenizer.from_pretrained>>;
type VisionOptions = NonNullable<
  Parameters<typeof Florence2ForConditionalGeneration.from_pretrained>[1]
>;
type VisionModels = {
  model: VisionModel;
  processor: Florence2Processor;
  tokenizer: VisionTokenizer;
  backend: "WebGPU" | "Wasm";
};

const CAPTION_TASK = "<MORE_DETAILED_CAPTION>";
const MAX_IMAGE_SIZE = 768; // longest edge; keeps inference fast
let visionModels: Promise<VisionModels> | undefined;

async function downscaleImage(image: Blob): Promise<RawImage> {
  let raw = await RawImage.fromBlob(image);
  const longestEdge = Math.max(raw.width, raw.height);
  if (longestEdge <= MAX_IMAGE_SIZE) return Promise.resolve(raw);

  const scale = MAX_IMAGE_SIZE / longestEdge;
  return raw.resize(Math.round(raw.width * scale), Math.round(raw.height * scale));
}

function getVisionModels(report: Report): Promise<VisionModels> {
  visionModels ??= loadVisionModels(report).catch((error: unknown) => {
    visionModels = undefined;
    throw error;
  });
  return visionModels;
}

async function loadVisionModels(report: Report): Promise<VisionModels> {
  // Try the GPU first (WebGPU)
  // fall back to the CPU (Wasm) if it isn't available.
  try {
    return { ...(await fromPretrained("webgpu", report)), backend: "WebGPU" };
  } catch {
    return { ...(await fromPretrained("wasm", report)), backend: "Wasm" };
  }
}

async function fromPretrained(device: "webgpu" | "wasm", report: Report) {
  // Quantization: WebGPU runs mixed fp16/q4 weights; the Wasm (CPU) path needs fp32.
  // Quantization is when the model weights are stored in a lower-precision format to reduce memory usage and speed up inference.
  const dtype: VisionOptions["dtype"] =
    device === "webgpu"
      ? {
          embed_tokens: "fp16",
          vision_encoder: "fp16",
          encoder_model: "fp16",
          decoder_model_merged: "q4",
        }
      : "fp32";

  const options: VisionOptions = {
    device,
    dtype,
    progress_callback: downloadProgress(report, "vision model"),
  };
  const [model, processor, tokenizer] = await Promise.all([
    Florence2ForConditionalGeneration.from_pretrained(VISION_MODEL, options),
    AutoProcessor.from_pretrained(VISION_MODEL, options),
    AutoTokenizer.from_pretrained(VISION_MODEL, options),
  ]);
  return { model, processor: processor as Florence2Processor, tokenizer };
}

async function describeImage(image: Blob, report: Report): Promise<string> {
  const { model, processor, tokenizer, backend } = await getVisionModels(report);
  report({ type: "backend", backend });

  // Downscale large images so the vision encoder stays fast.
  const downscaledImage = await downscaleImage(image);

  const textInputs = tokenizer(processor.construct_prompts(CAPTION_TASK));
  const imageInputs = await processor(downscaledImage);

  const tokens = await model.generate({
    ...textInputs,
    ...imageInputs,
    max_new_tokens: 256,
    num_beams: 1,
    do_sample: false,
  });

  const decoded = tokenizer.batch_decode(tokens as Parameters<VisionTokenizer["batch_decode"]>[0], {
    skip_special_tokens: false,
  })[0];

  const caption = processor.post_process_generation(
    decoded ?? "",
    CAPTION_TASK,
    downscaledImage.size,
  )[CAPTION_TASK];

  return (typeof caption === "string" ? caption : JSON.stringify(caption)).trim();
}

// ---------------------------------------------------------------------------
// Stage 2 — language: Qwen 2.5 writes the accessibility metadata
// ---------------------------------------------------------------------------

let languageModel: Promise<TextGenerationPipeline> | undefined;
function getLanguageModel(report: Report): Promise<TextGenerationPipeline> {
  languageModel ??= loadLanguageModel(report).catch((error: unknown) => {
    languageModel = undefined;
    throw error;
  });
  return languageModel;
}

async function loadLanguageModel(report: Report): Promise<TextGenerationPipeline> {
  const progress_callback = downloadProgress(report, "language model");
  // Quantization: 4-bit (q4) weights
  // Try the GPU first (WebGPU)
  // fall back to the CPU (Wasm) if it isn't available.
  try {
    return await pipeline("text-generation", LANGUAGE_MODEL, {
      dtype: "q4",
      device: "webgpu",
      progress_callback,
    });
  } catch {
    return await pipeline("text-generation", LANGUAGE_MODEL, { progress_callback });
  }
}

async function writeMetadata(caption: string, report: Report): Promise<AltTextResult> {
  const model = await getLanguageModel(report);

  // Qwen has no JSON mode, so we ask for the schema in the prompt and validate the reply.
  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    {
      role: "user",
      content: [
        `Image description:\n${caption}`,
        "",
        "Reply with ONE JSON object and nothing else — no markdown, no code fences, no commentary.",
        "It must conform to this JSON schema:",
        JSON.stringify(z.toJSONSchema(AltTextSchema)),
      ].join("\n"),
    },
  ];

  // max tokens: The maximum numbers of tokens to generate, ignoring the number of tokens in the prompt.
  // do_sample: false: Disable sampling; use greedy decoding.
  const output = await model(messages, { max_new_tokens: 512, do_sample: false });
  const reply = output[0]?.generated_text?.at(-1)?.content;
  const replyText = typeof reply === "string" ? reply : "";

  // Zod is the contract: parse throws if the model strayed from the schema.
  return AltTextSchema.parse(JSON.parse(extractJsonObject(replyText)));
}

function extractJsonObject(text: string): string {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) {
    throw new Error(`Model did not return a JSON object: ${text.slice(0, 200)}`);
  }
  return text.slice(start, end + 1);
}

// ---------------------------------------------------------------------------
// Full pipeline: describe the image, then write the metadata.
// ---------------------------------------------------------------------------

export const appManagedRuntime: AiRuntime = {
  kind: "app-managed",
  async checkAvailability() {
    return { status: "ready" }; // we download on demand, so this path is always available
  },
  async run({ image, signal, report }) {
    signal.throwIfAborted();
    report({
      type: "stage",
      stage: "perception",
      message: "Florence-2 is describing the image on-device.",
    });
    const caption = await describeImage(image, report);

    signal.throwIfAborted();
    report({ type: "caption", caption });
    report({
      type: "stage",
      stage: "language",
      message: "Qwen is generating accessibility metadata.",
    });
    const result = await writeMetadata(caption, report);

    signal.throwIfAborted();
    return result;
  },
};
