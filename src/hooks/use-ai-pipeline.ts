import { useCallback, useEffect, useRef, useState } from "react";

import { appManagedRuntime } from "../pipeline/app-managed";
import { chromeManagedRuntime } from "../pipeline/chrome-managed";
import type { AltTextResult } from "../pipeline/contract";
import type { Availability, RuntimeKind, RuntimeProgress } from "../pipeline/runtime";

// UI state for one pipeline run — owned by the hook, not the AI code.
export type RunState =
  | { status: "idle" }
  | { status: "loading"; message: string; progress?: number }
  | { status: "running"; stage: string; message: string }
  | { status: "success"; durationMs: number }
  | { status: "error"; message: string };

const runtimes = { "app-managed": appManagedRuntime, "browser-managed": chromeManagedRuntime };

export function useAiPipeline() {
  const [runtime, setRuntimeState] = useState<RuntimeKind>("app-managed");
  const [image, setImageState] = useState<File | null>(null);
  const [availability, setAvailability] = useState<Record<RuntimeKind, Availability>>({
    "app-managed": { status: "checking" },
    "browser-managed": { status: "checking" },
  });
  const [runState, setRunState] = useState<RunState>({ status: "idle" });
  const [result, setResult] = useState<AltTextResult | null>(null);
  const [caption, setCaption] = useState("");
  const [backend, setBackend] = useState<string | null>(null);
  const runId = useRef(0);
  const abortController = useRef<AbortController | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all(
      Object.values(runtimes).map(async (adapter) => {
        const next = await adapter.checkAvailability();
        if (active) setAvailability((current) => ({ ...current, [adapter.kind]: next }));
      }),
    );
    return () => {
      active = false;
      abortController.current?.abort();
    };
  }, []);

  const browserStatus = availability["browser-managed"].status;
  useEffect(() => {
    if (browserStatus !== "downloading") return;
    const timer = window.setInterval(() => {
      void chromeManagedRuntime.checkAvailability().then((next) => {
        setAvailability((current) => ({ ...current, "browser-managed": next }));
      });
    }, 2_000);
    return () => window.clearInterval(timer);
  }, [browserStatus]);

  const resetOutput = useCallback(() => {
    runId.current += 1;
    abortController.current?.abort();
    setRunState({ status: "idle" });
    setResult(null);
    setCaption("");
  }, []);

  const setImage = useCallback(
    (next: File | null) => {
      setImageState(next);
      resetOutput();
    },
    [resetOutput],
  );

  const setRuntime = useCallback(
    (next: RuntimeKind) => {
      setRuntimeState(next);
      resetOutput();
    },
    [resetOutput],
  );

  const run = useCallback(async () => {
    if (!image || runState.status === "loading" || runState.status === "running") return;
    const id = ++runId.current;
    const controller = new AbortController();
    abortController.current = controller;
    setResult(null);
    setCaption("");
    setRunState({ status: "loading", message: "Preparing the on-device runtime..." });
    const start = performance.now();

    const report = (progress: RuntimeProgress) => {
      if (id !== runId.current || controller.signal.aborted) return;
      if (progress.type === "loading")
        setRunState({ status: "loading", message: progress.message, progress: progress.progress });
      if (progress.type === "stage")
        setRunState({ status: "running", stage: progress.stage, message: progress.message });
      if (progress.type === "caption") setCaption(progress.caption);
      if (progress.type === "backend") setBackend(progress.backend);
    };

    try {
      const output = await runtimes[runtime].run({ image, signal: controller.signal, report });
      if (id !== runId.current) return;
      setResult(output);
      setRunState({ status: "success", durationMs: performance.now() - start });
      setAvailability((current) => ({ ...current, [runtime]: { status: "ready" } }));
    } catch (error) {
      if (id !== runId.current || controller.signal.aborted) return;
      setRunState({
        status: "error",
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }, [image, runState.status, runtime]);

  const selectedAvailability = availability[runtime];
  const isRunning = runState.status === "loading" || runState.status === "running";
  const canRun =
    Boolean(image) &&
    !isRunning &&
    selectedAvailability.status !== "checking" &&
    selectedAvailability.status !== "unavailable" &&
    selectedAvailability.status !== "downloading";

  return {
    runtime,
    setRuntime,
    image,
    setImage,
    availability,
    runState,
    result,
    caption,
    backend,
    run,
    canRun,
    isRunning,
  };
}
