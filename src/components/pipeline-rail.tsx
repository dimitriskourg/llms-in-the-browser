import type { RunState } from "../hooks/use-ai-pipeline";
import type { RuntimeKind } from "../pipeline/runtime";

type PipelineStatus = "pending" | "working" | "done";
type StageProps = { badge: string; name: string; sub: string; status: PipelineStatus };

export function PipelineRail({
  runtime,
  hasImage,
  runState,
}: {
  runtime: RuntimeKind;
  hasImage: boolean;
  runState: RunState;
}) {
  const activeStage = runState.status === "running" ? runState.stage : "";
  const complete = runState.status === "success";
  const stages =
    runtime === "app-managed"
      ? [
          { badge: "01", name: "Perception", sub: "Florence-2", key: "perception" },
          { badge: "02", name: "Language", sub: "Qwen 2.5", key: "language" },
        ]
      : [{ badge: "01", name: "Browser model", sub: "Gemini Nano", key: "browser" }];

  const stageStatus = (key: string, index: number): PipelineStatus => {
    if (complete) return "done";
    if (activeStage === key) return "working";
    const activeIndex = stages.findIndex((stage) => stage.key === activeStage);
    return activeIndex > index ? "done" : "pending";
  };

  return (
    <div className="flex flex-col gap-1 md:flex-row md:items-stretch">
      <Stage badge="IN" name="Input" sub="your image" status={hasImage ? "done" : "pending"} />
      {stages.map((stage, index) => (
        <div className="contents" key={stage.key}>
          <Connector status={stageStatus(stage.key, index)} />
          <Stage {...stage} status={stageStatus(stage.key, index)} />
        </div>
      ))}
      <Connector status={complete ? "done" : "pending"} />
      <Stage
        badge="OUT"
        name="Validated output"
        sub="AltTextResult"
        status={complete ? "done" : "pending"}
      />
    </div>
  );
}

function Stage({ badge, name, sub, status }: StageProps) {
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
      className={`flex-1 rounded-xl border px-4 py-3.5 transition-colors duration-300 ${stageColor}`}
    >
      <div className="flex items-center justify-between">
        <span className={`font-mono text-xs font-medium tracking-wider ${textColor}`}>{badge}</span>
        <span className={`size-2 rounded-full ${dotColor}`} aria-hidden />
      </div>
      <p className="mt-2 font-display text-base leading-none font-semibold text-ink">{name}</p>
      <p className="mt-1.5 truncate font-mono text-[0.7rem] text-muted" title={sub}>
        {sub}
      </p>
      <p className={`mt-2 font-mono text-[0.65rem] tracking-widest uppercase ${textColor}`}>
        {status === "working" ? "running" : status === "done" ? "ready" : "idle"}
      </p>
    </div>
  );
}

function Connector({ status }: { status: PipelineStatus }) {
  const color =
    status === "working" ? "bg-signal" : status === "done" ? "bg-accent" : "bg-line-strong";
  return (
    <div className="flex items-center justify-center px-1 md:px-0">
      <div className={`h-4 w-px md:h-px md:w-7 ${color}`} />
    </div>
  );
}
