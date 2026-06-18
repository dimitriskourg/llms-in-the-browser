// Renders the validated AltTextResult: title, alt text, tags, and the raw JSON.

import type { AltTextResult } from "../pipeline/schema";

const card = "mt-6 rounded-xl border border-sky-100 bg-white p-5";
const fieldHeading = "mb-1 text-sm font-semibold uppercase tracking-wide text-sky-700";

export function Result({ data }: { data: AltTextResult }) {
  return (
    <section class={card}>
      <Field label="Title" value={data.title} />
      <Field label="Alt text" value={data.alt_text} />

      <div class="mt-4">
        <h3 class={fieldHeading}>Tags</h3>
        <div class="flex flex-wrap gap-1.5">
          {data.tags.map((tag) => (
            <span class="rounded-full bg-sky-100 px-2.5 py-0.5 text-sm text-sky-700" key={tag}>
              {tag}
            </span>
          ))}
        </div>
      </div>

      <details class="mt-4">
        <summary class="cursor-pointer font-semibold text-sky-700">Validated JSON</summary>
        <pre class="mt-2 overflow-x-auto rounded-lg bg-slate-900 p-3 text-sm text-sky-100">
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
      <p class="m-0">{value}</p>
    </div>
  );
}
