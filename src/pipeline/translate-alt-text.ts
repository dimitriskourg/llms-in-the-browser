// Chrome's built-in Translator API — a task-specific counterpart to the general
// Prompt API used by the chrome-managed runtime. It localizes the generated alt
// text entirely on-device, reusing the same availability and download-progress
// patterns. The generated metadata is always English (see prompt.ts), so the
// source language is fixed and no language detection is needed.

export const SOURCE_LANGUAGE = "en";

export const TRANSLATION_TARGETS = [
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "el", label: "Greek" },
  { code: "ja", label: "Japanese" },
] as const;

export function isTranslatorSupported(): boolean {
  return "Translator" in globalThis;
}

export async function translateAltText(
  text: string,
  targetLanguage: string,
  onDownloadProgress?: (percent: number) => void,
): Promise<string> {
  if (!isTranslatorSupported()) {
    throw new Error("Chrome's Translator API is unavailable in this browser.");
  }

  const options = { sourceLanguage: SOURCE_LANGUAGE, targetLanguage };
  if ((await Translator.availability(options)) === "unavailable") {
    throw new Error("On-device translation to this language isn't available.");
  }

  const translator = await Translator.create({
    ...options,
    monitor(monitor) {
      monitor.addEventListener("downloadprogress", (event) => {
        onDownloadProgress?.(Math.round(event.loaded * 100));
      });
    },
  });
  try {
    return await translator.translate(text);
  } finally {
    translator.destroy();
  }
}
