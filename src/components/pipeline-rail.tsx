import { DEFAULT_VISION_MODEL } from "../pipeline/describe-image";
import { DEFAULT_ON_DEVICE_MODEL } from "../pipeline/on-device-llm";
import { currentStage, hasImage } from "../store";
import type {
  PipelineConnectorProps,
  PipelineStageProps,
  PipelineStatus,
} from "../types/components";

const modelName = (modelId: string) => modelId.split("/").pop() ?? modelId;

export function PipelineRail() {
  const stage = currentStage.value;

  const input: PipelineStatus = hasImage.value ? "done" : "pending";
  const perception: PipelineStatus =
    stage === "describing"
      ? "working"
      : stage === "enriching" || stage === "done"
        ? "done"
        : "pending";
  const language: PipelineStatus =
    stage === "enriching" ? "working" : stage === "done" ? "done" : "pending";
  const output: PipelineStatus = stage === "done" ? "done" : "pending";

  return (
    <div class="flex flex-col gap-1 md:flex-row md:items-stretch">
      <Stage badge="IN" name="Input" sub="your image" status={input} />
      <Connector status={perception} />
      <Stage
        badge="01"
        name="Perception"
        sub={modelName(DEFAULT_VISION_MODEL)}
        status={perception}
      />
      <Connector status={language} />
      <Stage
        badge="02"
        name="Language"
        sub={modelName(DEFAULT_ON_DEVICE_MODEL)}
        status={language}
      />
      <Connector status={output} />
      <Stage badge="OUT" name="Output" sub="AltTextResult" status={output} />
    </div>
  );
}

const STATUS_LABEL: Record<PipelineStatus, string> = {
  pending: "idle",
  working: "running",
  done: "ready",
};

function Stage({ badge, name, sub, status }: PipelineStageProps) {
  const stageColor =
    status === "working"
      ? "border-signal bg-signal-soft stage-working"
      : status === "done"
        ? "border-accent/40 bg-accent-soft/50"
        : "border-line bg-panel";

  const dotColor =
    status === "working" ? "bg-signal" : status === "done" ? "bg-accent" : "bg-line-strong";

  const textColor =
    status === "working" ? "text-signal" : status === "done" ? "text-accent-strong" : "text-muted";

  return (
    <div
      class={`flex-1 rounded-xl border px-4 py-3.5 transition-colors duration-300 ${stageColor}`}
    >
      <div class="flex items-center justify-between">
        <span class={`font-mono text-xs font-medium tracking-wider ${textColor}`}>{badge}</span>
        <span class="flex items-center gap-1.5">
          {status === "working" && (
            <span class="size-1.5 animate-ping rounded-full bg-signal" aria-hidden />
          )}
          <span class={`size-2 rounded-full ${dotColor}`} aria-hidden />
        </span>
      </div>
      <p class="mt-2 font-display text-base leading-none font-semibold text-ink">{name}</p>
      <p class="mt-1.5 truncate font-mono text-[0.7rem] text-muted" title={sub}>
        {sub}
      </p>
      <p class={`mt-2 font-mono text-[0.65rem] tracking-widest uppercase ${textColor}`}>
        {STATUS_LABEL[status]}
      </p>
    </div>
  );
}

function Connector({ status }: PipelineConnectorProps) {
  const color =
    status === "working" ? "bg-signal" : status === "done" ? "bg-accent" : "bg-line-strong";

  return (
    <div class="flex items-center justify-center px-1 md:px-0">
      <div class={`relative h-4 w-px md:h-px md:w-7 ${color}`}>
        {status === "working" && (
          <div class="rail-link-active absolute inset-0 hidden md:block" aria-hidden />
        )}
      </div>
    </div>
  );
}
