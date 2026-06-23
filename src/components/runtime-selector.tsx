import { LANGUAGE_MODEL, VISION_MODEL } from "../pipeline/app-managed";
import type { Availability, RuntimeKind } from "../pipeline/runtime";

const choices: Array<{ kind: RuntimeKind; title: string; owner: string; models: string }> = [
  {
    kind: "app-managed",
    title: "App-managed models",
    owner: "The app downloads, caches, and orchestrates two models.",
    models: `${VISION_MODEL.split("/").at(-1)} + ${LANGUAGE_MODEL.split("/").at(-1)}`,
  },
  {
    kind: "browser-managed",
    title: "Chrome-managed model",
    owner: "Chrome downloads, runs, and manages its built-in model.",
    models: "Gemini Nano · Prompt API",
  },
];

export function RuntimeSelector({
  selected,
  availability,
  disabled,
  onChange,
}: {
  selected: RuntimeKind;
  availability: Record<RuntimeKind, Availability>;
  disabled: boolean;
  onChange: (kind: RuntimeKind) => void;
}) {
  const active = choices.find((choice) => choice.kind === selected);
  const unavailable = choices.filter((choice) => availability[choice.kind].status === "unavailable");

  return (
    <fieldset disabled={disabled}>
      <legend className="mb-2 font-mono text-xs font-medium tracking-widest text-muted uppercase">
        Choose who manages the model
      </legend>

      <div role="radiogroup" className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-panel-soft p-1">
        {choices.map((choice) => {
          const state = availability[choice.kind];
          const isUnavailable = state.status === "unavailable";
          const isSelected = selected === choice.kind;
          return (
            <label
              key={choice.kind}
              className={`rounded-lg border px-4 py-2.5 transition-colors ${
                isSelected
                  ? "border-accent bg-accent-soft/60"
                  : "border-transparent hover:bg-panel"
              } ${isUnavailable ? "cursor-not-allowed opacity-55" : "cursor-pointer"}`}
            >
              <input
                className="sr-only"
                type="radio"
                name="runtime"
                value={choice.kind}
                checked={isSelected}
                disabled={isUnavailable}
                onChange={() => onChange(choice.kind)}
              />
              <span
                className={`block font-display text-base font-semibold ${isSelected ? "text-ink" : "text-muted"}`}
              >
                {choice.title}
              </span>
              <span className="mt-1 flex items-center gap-1.5 font-mono text-xs">
                <span className={`size-1.5 rounded-full ${dotColor(state.status)}`} aria-hidden />
                <span className={statusColor(state.status)}>{statusLabel(state)}</span>
              </span>
            </label>
          );
        })}
      </div>

      {active && (
        <p className="mt-3 font-mono text-xs text-muted">
          {active.owner} · <code>{active.models}</code>
        </p>
      )}
      {unavailable.map((choice) => {
        const state = availability[choice.kind];
        return state.status === "unavailable" ? (
          <p key={choice.kind} className="mt-1.5 font-mono text-xs text-muted">
            {choice.title} unavailable — {state.reason}
          </p>
        ) : null;
      })}
    </fieldset>
  );
}

function statusLabel(state: Availability): string {
  if (state.status === "checking") return "checking capability…";
  if (state.status === "ready") return "ready";
  if (state.status === "downloadable") return "first run downloads the model";
  if (state.status === "downloading") return "downloading…";
  return "unavailable";
}

function statusColor(status: Availability["status"]): string {
  if (status === "ready") return "text-accent-strong";
  if (status === "downloadable" || status === "downloading") return "text-signal";
  return "text-muted";
}

function dotColor(status: Availability["status"]): string {
  if (status === "ready") return "bg-accent";
  if (status === "downloadable" || status === "downloading") return "bg-signal";
  return "bg-line-strong";
}
