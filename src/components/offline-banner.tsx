import { useEffect, useState } from "react";

const bannerStyles =
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[0.7rem] font-medium tracking-wide";

export function OfflineBanner() {
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  return online ? (
    <span className={`${bannerStyles} border-accent/30 bg-accent-soft text-accent-strong`}>
      <span className="size-1.5 rounded-full bg-accent" aria-hidden />
      online · inference stays local
    </span>
  ) : (
    <span className={`${bannerStyles} border-signal/40 bg-signal-soft text-signal`}>
      <span className="size-1.5 rounded-full bg-signal" aria-hidden />
      offline · cached models only
    </span>
  );
}
