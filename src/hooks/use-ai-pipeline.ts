import { useEffect, useRef, useState } from "react";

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

// A run can start once the model is ready, or will download on first use.
function isRunnable(status: Availability["status"]): boolean {
  return status === "ready" || status === "downloadable";
}

export function useAiPipeline() {
  // ── State ──────────────────────────────────────────────────────────────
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
  const activeRun = useRef<AbortController | null>(null);

  // ── Derived ────────────────────────────────────────────────────────────
  const isRunning = runState.status === "loading" || runState.status === "running";
  const canRun = Boolean(image) && !isRunning && isRunnable(availability[runtime].status);

  // ── Actions ────────────────────────────────────────────────────────────

  // Route a progress update from the running pipeline into the right state.
  function applyProgress(progress: RuntimeProgress) {
    if (progress.type === "loading")
      setRunState({ status: "loading", message: progress.message, progress: progress.progress });
    else if (progress.type === "stage")
      setRunState({ status: "running", stage: progress.stage, message: progress.message });
    else if (progress.type === "caption") setCaption(progress.caption);
    else if (progress.type === "backend") setBackend(progress.backend);
  }

  // Cancel the in-flight run (if any) and clear its output.
  function resetOutput() {
    activeRun.current?.abort();
    setRunState({ status: "idle" });
    setResult(null);
    setCaption("");
  }

  function setImage(next: File | null) {
    setImageState(next);
    resetOutput();
  }

  function setRuntime(next: RuntimeKind) {
    setRuntimeState(next);
    resetOutput();
  }

  async function run() {
    if (!image || isRunning) return;

    // One run at a time: abort the previous one, then track this one's controller.
    // Its signal both cancels in-flight work and tells us to ignore stale updates.
    activeRun.current?.abort();
    const controller = new AbortController();
    activeRun.current = controller;
    const isStale = () => controller.signal.aborted;

    setResult(null);
    setCaption("");
    setRunState({ status: "loading", message: "Preparing the on-device runtime..." });
    const startedAt = performance.now();

    try {
      const output = await runtimes[runtime].run({
        image,
        signal: controller.signal,
        report: (progress) => {
          if (!isStale()) applyProgress(progress);
        },
      });
      if (isStale()) return;
      setResult(output);
      setRunState({ status: "success", durationMs: performance.now() - startedAt });
      setAvailability((current) => ({ ...current, [runtime]: { status: "ready" } }));
    } catch (error) {
      if (isStale()) return;
      setRunState({
        status: "error",
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  // ── Lifecycle ──────────────────────────────────────────────────────────

  // On mount, ask each runtime whether its model is ready.
  useEffect(() => {
    let active = true;
    void Promise.all(
      Object.values(runtimes).map(async (rt) => {
        const next = await rt.checkAvailability();
        if (active) setAvailability((current) => ({ ...current, [rt.kind]: next }));
      }),
    );
    return () => {
      active = false;
      activeRun.current?.abort();
    };
  }, []);

  // While Chrome is downloading its model, re-check until it's ready.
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
