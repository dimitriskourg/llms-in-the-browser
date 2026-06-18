// On-device perception step: image Blob → text description. Runs Florence-2-base
// in the tab via transformers.js (WebGPU, WASM fallback); weights are cached and
// never leave the page. The description feeds the on-device language step,
import {
  AutoProcessor,
  AutoTokenizer,
  Florence2ForConditionalGeneration,
  type Florence2Processor,
  type ProgressInfo,
  RawImage,
} from "@huggingface/transformers";

export const DEFAULT_VISION_MODEL = "onnx-community/Florence-2-base-ft";

const CAPTION_TASK = "<MORE_DETAILED_CAPTION>";

type VisionModel = Awaited<ReturnType<typeof Florence2ForConditionalGeneration.from_pretrained>>;
type VisionProcessor = Florence2Processor;
type VisionTokenizer = Awaited<ReturnType<typeof AutoTokenizer.from_pretrained>>;
type FromPretrainedOptions = NonNullable<
  Parameters<typeof Florence2ForConditionalGeneration.from_pretrained>[1]
>;

type LoadedPipeline = {
  model: VisionModel;
  processor: VisionProcessor;
  tokenizer: VisionTokenizer;
};

export type ImageDescriberParams = {
  model?: string;
  maxImageSize?: number;
  /** Called with download/compile progress so the UI can show a loading bar. */
  onProgress?: (info: ProgressInfo) => void;
};

export type ImageDescriber = {
  /** Caption an image Blob on-device; resizes it first, loads the model on first call. */
  describe(blob: Blob): Promise<string>;
};

export function createImageDescriber(params: ImageDescriberParams = {}): ImageDescriber {
  const model = params.model ?? DEFAULT_VISION_MODEL;
  const maxImageSize = params.maxImageSize ?? 768;
  const onProgress = params.onProgress;

  let pipelinePromise: Promise<LoadedPipeline> | undefined;

  async function loadOn(device: "webgpu" | "wasm"): Promise<LoadedPipeline> {
    // q4 decoder to keep the download small, fp16 elsewhere on WebGPU; WASM wants fp32.
    const dtype: FromPretrainedOptions["dtype"] =
      device === "webgpu"
        ? {
            embed_tokens: "fp16",
            vision_encoder: "fp16",
            encoder_model: "fp16",
            decoder_model_merged: "q4",
          }
        : "fp32";

    const options: FromPretrainedOptions = { device, dtype, progress_callback: onProgress };

    const [loadedModel, processor, tokenizer] = await Promise.all([
      Florence2ForConditionalGeneration.from_pretrained(model, options),
      AutoProcessor.from_pretrained(model, options),
      AutoTokenizer.from_pretrained(model, options),
    ]);

    return { model: loadedModel, processor: processor as VisionProcessor, tokenizer };
  }

  // Lazily load (and cache) the pipeline; try WebGPU, fall back to WASM.
  function load(): Promise<LoadedPipeline> {
    pipelinePromise ??= loadOn("webgpu").catch(() => loadOn("wasm"));
    return pipelinePromise;
  }

  async function describe(blob: Blob): Promise<string> {
    const { model: visionModel, processor, tokenizer } = await load();

    let image = await RawImage.fromBlob(blob);
    const longestEdge = Math.max(image.width, image.height);
    if (longestEdge > maxImageSize) {
      const scale = maxImageSize / longestEdge;
      image = await image.resize(Math.round(image.width * scale), Math.round(image.height * scale));
    }

    // Task prompt (text) + image → decoded caption.
    const prompts = processor.construct_prompts(CAPTION_TASK);
    const textInputs = tokenizer(prompts);
    const visionInputs = await processor(image);

    const generated = await visionModel.generate({
      ...textInputs,
      ...visionInputs,
      max_new_tokens: 256,
      num_beams: 1,
      do_sample: false,
    });

    const decoded = tokenizer.batch_decode(
      generated as Parameters<VisionTokenizer["batch_decode"]>[0],
      {
        skip_special_tokens: false,
      },
    )[0];

    const parsed = processor.post_process_generation(decoded ?? "", CAPTION_TASK, image.size);
    const caption = parsed[CAPTION_TASK];
    return (typeof caption === "string" ? caption : JSON.stringify(caption)).trim();
  }

  return { describe };
}
