import { signal } from "@preact/signals";

const online = signal(navigator.onLine);
window.addEventListener("online", () => (online.value = true));
window.addEventListener("offline", () => (online.value = false));

const bannerStyles =
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[0.7rem] font-medium tracking-wide";

export function OfflineBanner() {
  return online.value ? (
    <span class={`${bannerStyles} border-accent/30 bg-accent-soft text-accent-strong`}>
      <span class="size-1.5 rounded-full bg-accent" aria-hidden />
      online · runs local
    </span>
  ) : (
    <span class={`${bannerStyles} border-signal/40 bg-signal-soft text-signal`}>
      <span class="size-1.5 rounded-full bg-signal" aria-hidden />
      offline · still working
    </span>
  );
}
