// Renders the validated AltTextResult: title, alt text, tags, and the raw JSON.

import type { AltTextResult } from "../pipeline/schema";

const fieldHeading = "mb-1.5 font-mono text-xs font-medium uppercase tracking-widest text-accent";

export function Result({ data }: { data: AltTextResult }) {
  return (
    <section class="rise-in mt-5 rounded-2xl border border-line bg-panel p-5 sm:p-6">
      <h2 class="mb-5 font-mono text-xs font-medium uppercase tracking-widest text-muted">
        Language · validated output
      </h2>

      <Field label="Title" value={data.title} />
      <Field label="Alt text" value={data.alt_text} />

      <div class="mt-5">
        <h3 class={fieldHeading}>Tags</h3>
        <div class="flex flex-wrap gap-2">
          {data.tags.map((tag) => (
            <span
              class="rounded-full border border-accent/20 bg-accent-soft px-2.5 py-0.5 font-mono text-sm text-accent-strong"
              key={tag}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      <details class="mt-5">
        <summary class="cursor-pointer font-mono text-xs font-medium uppercase tracking-widest text-muted hover:text-ink">
          Validated JSON
        </summary>
        <pre class="mt-2.5 overflow-x-auto rounded-xl border border-line bg-screen p-4 font-mono text-sm leading-relaxed text-ink">
          {JSON.stringify(data, null, 2)}
        </pre>
      </details>
    </section>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div class="mt-4">
      <h3 class={fieldHeading}>{label}</h3>
      <p class="m-0 text-ink">{value}</p>
    </div>
  );
}
