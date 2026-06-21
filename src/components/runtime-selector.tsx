import { DEFAULT_VISION_MODEL } from "../pipeline/describe-image";
import { DEFAULT_LANGUAGE_MODEL } from "../pipeline/generate-alt-text";
import type { Availability, RuntimeKind } from "../types/pipeline";

const choices: Array<{ kind: RuntimeKind; title: string; owner: string; models: string }> = [
  {
    kind: "app-managed",
    title: "App-managed models",
    owner: "The application downloads, caches, and orchestrates two models.",
    models: `${DEFAULT_VISION_MODEL.split("/").at(-1)} + ${DEFAULT_LANGUAGE_MODEL.split("/").at(-1)}`,
  },
  {
    kind: "browser-managed",
    title: "Chrome-managed model",
    owner: "Chrome downloads, runs, and manages its built-in multimodal model.",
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
  return (
    <fieldset disabled={disabled} className="mb-8">
      <legend className="mb-3 font-mono text-xs font-medium tracking-widest text-muted uppercase">
        Choose who manages the model
      </legend>
      <div className="grid gap-3 md:grid-cols-2">
        {choices.map((choice) => {
          const state = availability[choice.kind];
          const unavailable = state.status === "unavailable";
          return (
            <label
              key={choice.kind}
              className={`rounded-xl border p-4 transition-colors ${selected === choice.kind ? "border-accent bg-accent-soft/50" : "border-line bg-panel"} ${unavailable ? "cursor-not-allowed opacity-55" : "cursor-pointer hover:border-line-strong"}`}
            >
              <span className="flex items-start gap-3">
                <input
                  className="mt-1 accent-accent"
                  type="radio"
                  name="runtime"
                  value={choice.kind}
                  checked={selected === choice.kind}
                  disabled={unavailable}
                  onChange={() => onChange(choice.kind)}
                />
                <span>
                  <span className="block font-display text-lg font-semibold text-ink">
                    {choice.title}
                  </span>
                  <span className="mt-1 block text-sm text-muted">{choice.owner}</span>
                  <code className="mt-3 inline-block text-[0.7rem]">{choice.models}</code>
                  <span className="mt-2 block font-mono text-xs text-accent-strong">
                    {availabilityLabel(state)}
                  </span>
                  {unavailable && (
                    <span className="mt-1 block text-xs text-muted">{state.reason}</span>
                  )}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function availabilityLabel(state: Availability): string {
  if (state.status === "checking") return "checking capability...";
  if (state.status === "ready") return "ready · no new download needed";
  if (state.status === "downloadable") return "available · first run downloads the model";
  if (state.status === "downloading")
    return state.progress === undefined
      ? "model download in progress"
      : `downloading · ${state.progress}%`;
  return "unavailable";
}
