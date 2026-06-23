// The shared interface both demos implement. Same input, same validated output —
// the only difference is who owns the model (us vs. the browser).

import type { AltTextResult } from "./contract";

export type RuntimeKind = "app-managed" | "browser-managed";

export type Availability =
  | { status: "checking" }
  | { status: "ready" }
  | { status: "downloadable" }
  | { status: "downloading" }
  | { status: "unavailable"; reason: string };

// Progress updates a running pipeline streams back to the UI.
export type RuntimeProgress =
  | { type: "loading"; message: string; progress?: number } // model download progress
  | { type: "stage"; stage: string; message: string } // which step we're on
  | { type: "caption"; caption: string } // Florence-2's intermediate caption (demo 1)
  | { type: "backend"; backend: string }; // WebGPU vs Wasm (demo 1)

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
