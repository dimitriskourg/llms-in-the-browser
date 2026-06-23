// The shared contract for both demos: what we ask the model for, and what we
// require back. Both pipelines validate their output against this one schema.

import { z } from "zod";

// What we ask the model for, in plain language.
export const SYSTEM_PROMPT = [
  "You are an accessibility assistant for an image upload form.",
  "Given a plain-text description of an image, produce structured accessibility metadata:",
  "- alt_text: a concise, screen-reader-friendly description (1-2 sentences).",
  "- title: a short, human-friendly title or caption.",
  "- tags: 3-8 lowercase keywords useful for search and auto-tagging.",
  "Base everything strictly on the provided description. Do not invent details that are not present.",
].join("\n");

// What we require back. Every path runs its output through this before we trust it.
export const AltTextSchema = z.object({
  alt_text: z
    .string()
    .min(1)
    .describe("A concise, screen-reader-friendly description of the image (1-2 sentences)."),
  title: z.string().min(1).describe("A short human-friendly title or caption for the image."),
  tags: z
    .array(
      z
        .string()
        .min(1)
        .regex(/^[^A-Z]*$/, "Tags must be lowercase"),
    )
    .min(3)
    .max(8)
    .describe("3-8 lowercase keywords for searching and auto-tagging the image."),
});

export type AltTextResult = z.infer<typeof AltTextSchema>;
