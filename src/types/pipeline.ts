import type {
  AutoTokenizer,
  Florence2ForConditionalGeneration,
  Florence2Processor,
  ProgressInfo,
} from "@huggingface/transformers";
import type { z } from "zod";

import type { AltTextSchema } from "../pipeline/schema";

export type AltTextResult = z.infer<typeof AltTextSchema>;

export type PipelineStage = "idle" | "describing" | "enriching" | "done";

export type ImageDescriberOptions = {
  model?: string;
  maxImageSize?: number;
  onProgress?: (info: ProgressInfo) => void;
};

export type ImageDescriber = {
  describe(image: Blob): Promise<string>;
};

export type AltTextGeneratorOptions = {
  model?: string;
  temperature?: number;
  topP?: number;
  maxTokens?: number;
  onProgress?: (info: ProgressInfo) => void;
};

export type AltTextGenerator = {
  generate(description: string): Promise<AltTextResult>;
};

export type VisionModel = Awaited<
  ReturnType<typeof Florence2ForConditionalGeneration.from_pretrained>
>;
export type VisionProcessor = Florence2Processor;
export type VisionTokenizer = Awaited<ReturnType<typeof AutoTokenizer.from_pretrained>>;
export type VisionModelOptions = NonNullable<
  Parameters<typeof Florence2ForConditionalGeneration.from_pretrained>[1]
>;

export type LoadedVisionPipeline = {
  model: VisionModel;
  processor: VisionProcessor;
  tokenizer: VisionTokenizer;
};
