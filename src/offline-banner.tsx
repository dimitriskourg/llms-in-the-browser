// Tracks `navigator.onLine` to show the pipeline is on-device: pull the network
// and the demo keeps working. Either state makes the same point — nothing leaves
// your machine.

import { signal } from "@preact/signals";

const online = signal(navigator.onLine);
window.addEventListener("online", () => (online.value = true));
window.addEventListener("offline", () => (online.value = false));

export function OfflineBanner() {
  return online.value ? (
    <div class="offline-banner online">
      <span class="dot" />
      <span>
        <strong>Runs on-device.</strong> Load the models once, then disable your network — the whole
        perception → language pipeline keeps working, fully private.
      </span>
    </div>
  ) : (
    <div class="offline-banner offline">
      <span class="dot" />
      <span>
        <strong>Network is off — still working.</strong> Every step runs in this tab. Nothing is
        uploaded; nothing leaves your machine.
      </span>
    </div>
  );
}
