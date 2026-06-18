// The signature element: the pipeline drawn as a signal chain.
//
//   INPUT ─→ ① PERCEPTION ─→ ② LANGUAGE ─→ OUTPUT
//
// It is not decoration — it *is* the progress indicator. The active stage
// glows warm (the "signal" hue: work happening right now), finished stages
// settle into the accent, and the connector feeding the active stage shows
// the signal travelling down the rail. State comes straight from the store.

import { DEFAULT_VISION_MODEL } from "../pipeline/describe-image";
import { DEFAULT_ON_DEVICE_MODEL } from "../pipeline/on-device-llm";
import { imageUrl, stage } from "../store";

type Status = "pending" | "working" | "done";

// Strip the org prefix so the rail shows "Florence-2-base-ft", not the full id.
const shortModel = (id: string) => id.split("/").pop() ?? id;

export function PipelineRail() {
  const s = stage.value;
  const hasImage = Boolean(imageUrl.value);

  const input: Status = hasImage ? "done" : "pending";
  const perception: Status =
    s === "describing" ? "working" : s === "enriching" || s === "done" ? "done" : "pending";
  const language: Status = s === "enriching" ? "working" : s === "done" ? "done" : "pending";
  const output: Status = s === "done" ? "done" : "pending";

  return (
    <div class="flex flex-col gap-1 md:flex-row md:items-stretch">
      <Stage badge="IN" name="Input" sub="your image" status={input} />
      <Connector status={perception} />
      <Stage
        badge="01"
        name="Perception"
        sub={shortModel(DEFAULT_VISION_MODEL)}
        status={perception}
      />
      <Connector status={language} />
      <Stage
        badge="02"
        name="Language"
        sub={shortModel(DEFAULT_ON_DEVICE_MODEL)}
        status={language}
      />
      <Connector status={output} />
      <Stage badge="OUT" name="Output" sub="AltTextResult" status={output} />
    </div>
  );
}

const WORD: Record<Status, string> = { pending: "idle", working: "running", done: "ready" };

function Stage({
  badge,
  name,
  sub,
  status,
}: {
  badge: string;
  name: string;
  sub: string;
  status: Status;
}) {
  // Tone the whole module by its state: warm + breathing while working,
  // accent once done, quiet graphite while it waits its turn.
  const tone =
    status === "working"
      ? "border-signal bg-signal-soft stage-working"
      : status === "done"
        ? "border-accent/40 bg-accent-soft/50"
        : "border-line bg-panel";

  const dot =
    status === "working" ? "bg-signal" : status === "done" ? "bg-accent" : "bg-line-strong";

  const badgeTone =
    status === "working" ? "text-signal" : status === "done" ? "text-accent-strong" : "text-muted";

  return (
    <div class={`flex-1 rounded-xl border px-4 py-3.5 transition-colors duration-300 ${tone}`}>
      <div class="flex items-center justify-between">
        <span class={`font-mono text-xs font-medium tracking-wider ${badgeTone}`}>{badge}</span>
        <span class="flex items-center gap-1.5">
          {status === "working" && (
            <span class="size-1.5 animate-ping rounded-full bg-signal" aria-hidden />
          )}
          <span class={`size-2 rounded-full ${dot}`} aria-hidden />
        </span>
      </div>
      <p class="mt-2 font-display text-base leading-none font-semibold text-ink">{name}</p>
      <p class="mt-1.5 truncate font-mono text-[0.7rem] text-muted" title={sub}>
        {sub}
      </p>
      <p class={`mt-2 font-mono text-[0.65rem] tracking-widest uppercase ${badgeTone}`}>
        {WORD[status]}
      </p>
    </div>
  );
}

// The wire between two stages. `status` is the state of the stage it feeds.
function Connector({ status }: { status: Status }) {
  const tone =
    status === "working" ? "bg-signal" : status === "done" ? "bg-accent" : "bg-line-strong";

  return (
    <div class="flex items-center justify-center px-1 md:px-0">
      <div class={`relative h-4 w-px md:h-px md:w-7 ${tone}`}>
        {status === "working" && (
          <div class="rail-link-active absolute inset-0 hidden md:block" aria-hidden />
        )}
      </div>
    </div>
  );
}
