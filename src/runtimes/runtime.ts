import type { AltTextResult, Availability, RuntimeKind } from "../types/pipeline";

export type RuntimeProgress =
  | { type: "loading"; message: string; progress?: number }
  | { type: "stage"; stage: string; message: string }
  | { type: "caption"; caption: string }
  | { type: "backend"; backend: string };

export type RuntimeRun = {
  image: Blob;
  signal: AbortSignal;
  report: (progress: RuntimeProgress) => void;
};

export type AiRuntime = {
  kind: RuntimeKind;
  checkAvailability(): Promise<Availability>;
  run(input: RuntimeRun): Promise<AltTextResult>;
};
