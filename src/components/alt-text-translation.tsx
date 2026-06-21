import { useEffect, useState } from "react";

import {
  isTranslatorSupported,
  TRANSLATION_TARGETS,
  translateAltText,
} from "../pipeline/translate-alt-text";

type State =
  | { status: "idle" }
  | { status: "working"; message: string }
  | { status: "done"; text: string }
  | { status: "error"; message: string };

const control =
  "rounded-lg border border-line bg-panel-soft px-3 py-1.5 font-mono text-sm text-ink transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40";

export function AltTextTranslation({ text }: { text: string }) {
  const [target, setTarget] = useState<string>(TRANSLATION_TARGETS[0].code);
  const [state, setState] = useState<State>({ status: "idle" });

  // Clear any previous translation when a new run replaces the alt text.
  useEffect(() => setState({ status: "idle" }), [text]);

  if (!isTranslatorSupported()) {
    return (
      <p className="mt-3 font-mono text-xs text-muted">
        Chrome's Translator API isn't available in this browser.
      </p>
    );
  }

  const translate = async () => {
    setState({ status: "working", message: "Preparing on-device translator..." });
    try {
      const translated = await translateAltText(text, target, (percent) =>
        setState({
          status: "working",
          message:
            percent >= 100
              ? "Preparing the downloaded translator..."
              : `Downloading translator... ${percent}%`,
        }),
      );
      setState({ status: "done", text: translated });
    } catch (error) {
      setState({
        status: "error",
        message: error instanceof Error ? error.message : "Translation failed.",
      });
    }
  };

  const working = state.status === "working";

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs text-muted">Translate on-device · Chrome built-in</span>
        <select
          className={`${control} cursor-pointer hover:border-line-strong`}
          value={target}
          disabled={working}
          aria-label="Target language"
          onChange={(event) => {
            setTarget(event.currentTarget.value);
            setState({ status: "idle" });
          }}
        >
          {TRANSLATION_TARGETS.map((language) => (
            <option key={language.code} value={language.code}>
              {language.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={`${control} cursor-pointer font-medium hover:border-line-strong disabled:cursor-not-allowed`}
          disabled={working}
          onClick={() => void translate()}
        >
          {working ? "Translating..." : "Translate"}
        </button>
      </div>

      {state.status === "working" && (
        <p className="mt-2 font-mono text-xs text-muted" role="status" aria-live="polite">
          {state.message}
        </p>
      )}
      {state.status === "done" && (
        <p
          className="mt-2 rounded-lg border border-line bg-screen px-3 py-2 text-ink"
          lang={target}
        >
          {state.text}
        </p>
      )}
      {state.status === "error" && (
        <p className="mt-2 font-mono text-xs text-signal" role="status" aria-live="polite">
          {state.message}
        </p>
      )}
    </div>
  );
}
