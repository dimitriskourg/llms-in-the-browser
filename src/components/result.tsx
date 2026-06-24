import type { AltTextResult } from "../pipeline/contract";
import { AltTextTranslation } from "./alt-text-translation";

type ResultProps = {
  data: AltTextResult;
  canTranslate: boolean;
};

type FieldProps = {
  label: string;
  value: string;
};

const fieldHeading = "mb-1.5 font-mono text-xs font-medium uppercase tracking-widest text-accent";

export function Result({ data, canTranslate }: ResultProps) {
  return (
    <section className="rise-in mt-5 rounded-2xl border border-line bg-panel p-5 sm:p-6">
      <h2 className="mb-5 font-mono text-xs font-medium tracking-widest text-muted uppercase">
        Zod · validated output
      </h2>

      <Field label="Title" value={data.title} />
      <Field label="Alt text" value={data.alt_text} />
      {canTranslate && <AltTextTranslation text={data.alt_text} />}

      <div className="mt-5">
        <h3 className={fieldHeading}>Tags</h3>
        <div className="flex flex-wrap gap-2">
          {data.tags.map((tag) => (
            <span
              className="rounded-full border border-accent/20 bg-accent-soft px-2.5 py-0.5 font-mono text-sm text-accent-strong"
              key={tag}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      <details className="mt-5">
        <summary className="cursor-pointer font-mono text-xs font-medium tracking-widest text-muted uppercase hover:text-ink">
          Validated JSON
        </summary>
        <pre className="mt-2.5 overflow-x-auto rounded-xl border border-line bg-screen p-4 font-mono text-sm leading-relaxed text-ink">
          {JSON.stringify(data, null, 2)}
        </pre>
      </details>
    </section>
  );
}

function Field({ label, value }: FieldProps) {
  return (
    <div className="mt-4">
      <h3 className={fieldHeading}>{label}</h3>
      <p className="m-0 text-ink">{value}</p>
    </div>
  );
}
