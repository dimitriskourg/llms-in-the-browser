import { z } from "zod";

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
