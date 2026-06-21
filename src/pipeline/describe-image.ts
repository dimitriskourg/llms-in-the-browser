import {
  AutoProcessor,
  AutoTokenizer,
  Florence2ForConditionalGeneration,
  RawImage,
} from "@huggingface/transformers";

import type {
  ImageDescriber,
  ImageDescriberOptions,
  LoadedVisionPipeline,
  VisionModelOptions,
  VisionProcessor,
  VisionTokenizer,
} from "../types/pipeline";

export const DEFAULT_VISION_MODEL = "onnx-community/Florence-2-base-ft";

const CAPTION_TASK = "<MORE_DETAILED_CAPTION>";

export function createImageDescriber(options: ImageDescriberOptions = {}): ImageDescriber {
  const modelId = options.model ?? DEFAULT_VISION_MODEL;
  const maxImageSize = options.maxImageSize ?? 768;
  const onProgress = options.onProgress;
  const onBackend = options.onBackend;

  let modelsPromise: Promise<LoadedVisionPipeline> | undefined;

  async function loadModels(device: "webgpu" | "wasm"): Promise<LoadedVisionPipeline> {
    // WebGPU supports mixed precision; WASM requires fp32.
    const dtype: VisionModelOptions["dtype"] =
      device === "webgpu"
        ? {
            embed_tokens: "fp16",
            vision_encoder: "fp16",
            encoder_model: "fp16",
            decoder_model_merged: "q4",
          }
        : "fp32";

    const modelOptions: VisionModelOptions = { device, dtype, progress_callback: onProgress };

    const [model, processor, tokenizer] = await Promise.all([
      Florence2ForConditionalGeneration.from_pretrained(modelId, modelOptions),
      AutoProcessor.from_pretrained(modelId, modelOptions),
      AutoTokenizer.from_pretrained(modelId, modelOptions),
    ]);

    return { model, processor: processor as VisionProcessor, tokenizer };
  }

  function getModels(): Promise<LoadedVisionPipeline> {
    modelsPromise ??= loadModels("webgpu")
      .then((models) => {
        onBackend?.("WebGPU");
        return models;
      })
      .catch(() =>
        loadModels("wasm").then((models) => {
          onBackend?.("Wasm");
          return models;
        }),
      )
      .catch((error: unknown) => {
        modelsPromise = undefined;
        throw error;
      });
    return modelsPromise;
  }

  async function describe(imageFile: Blob): Promise<string> {
    const { model, processor, tokenizer } = await getModels();

    let image = await RawImage.fromBlob(imageFile);
    const longestEdge = Math.max(image.width, image.height);
    if (longestEdge > maxImageSize) {
      const scale = maxImageSize / longestEdge;
      image = await image.resize(Math.round(image.width * scale), Math.round(image.height * scale));
    }

    const prompts = processor.construct_prompts(CAPTION_TASK);
    const textInputs = tokenizer(prompts);
    const imageInputs = await processor(image);

    const tokens = await model.generate({
      ...textInputs,
      ...imageInputs,
      max_new_tokens: 256,
      num_beams: 1,
      do_sample: false,
    });

    const text = tokenizer.batch_decode(tokens as Parameters<VisionTokenizer["batch_decode"]>[0], {
      skip_special_tokens: false,
    })[0];

    const result = processor.post_process_generation(text ?? "", CAPTION_TASK, image.size);
    const caption = result[CAPTION_TASK];
    return (typeof caption === "string" ? caption : JSON.stringify(caption)).trim();
  }

  return { describe };
}
