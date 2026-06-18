// Tracks `navigator.onLine` to show the pipeline is on-device: pull the network
// and the demo keeps working. Either state makes the same point — nothing leaves
// your machine.

import { signal } from "@preact/signals";

const online = signal(navigator.onLine);
window.addEventListener("online", () => (online.value = true));
window.addEventListener("offline", () => (online.value = false));

const banner = "flex items-start gap-2.5 mt-5 rounded-lg border px-4 py-3 text-sm";
const dot = "mt-1.5 size-2.5 flex-none rounded-full";

export function OfflineBanner() {
  return online.value ? (
    <div class={`${banner} border-green-200 bg-green-50 text-green-800`}>
      <span class={`${dot} bg-green-500`} />
      <span>
        <strong>Runs on-device.</strong> Load the models once, then disable your network — the whole
        perception → language pipeline keeps working, fully private.
      </span>
    </div>
  ) : (
    <div class={`${banner} border-amber-200 bg-amber-50 text-amber-800`}>
      <span class={`${dot} bg-amber-500`} />
      <span>
        <strong>Network is off — still working.</strong> Every step runs in this tab. Nothing is
        uploaded; nothing leaves your machine.
      </span>
    </div>
  );
}
