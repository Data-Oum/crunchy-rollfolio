import { useEffect, useRef, useState } from "react";

export const ADSENSE_CLIENT = "ca-pub-8547281058968485";

export const AD_SLOTS = {
  home: "7094509383",
  feed: "8912034268",
  article: "9069936036",
  footer: "6477442612",
  systemDesign: "2346625910",
  bookChapter: "9249899437",
} as const;

export type AdSlotKey = keyof typeof AD_SLOTS;

const EXCLUDED_PATH = /^\/(admin|login|auth|\.lovable\/oauth)(\/|$)/;

type AdWindow = Window & { adsbygoogle?: unknown[] };

function ensureAdScript() {
  if (typeof document === "undefined") return;
  if (document.querySelector('script[src*="pagead2.googlesyndication.com"]')) return;
  const s = document.createElement("script");
  s.id = "adsbygoogle-js";
  s.async = true;
  s.crossOrigin = "anonymous";
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;
  document.head.appendChild(s);
}

/**
 * Zero-footprint AdSense placement: stays collapsed until Google fills the slot,
 * never renders empty placeholders or borders.
 */
export function AdSenseSlot({
  slot = "footer",
  className = "",
}: {
  slot?: AdSlotKey;
  className?: string;
}) {
  const insRef = useRef<HTMLModElement>(null);
  const [filled, setFilled] = useState(false);
  const [hidden, setHidden] = useState(false);

  const path = typeof window !== "undefined" ? window.location.pathname : "/";
  const blocked = EXCLUDED_PATH.test(path);
  const slotId = AD_SLOTS[slot];

  useEffect(() => {
    if (blocked || !slotId) return;
    ensureAdScript();
    const ins = insRef.current;
    if (!ins || ins.dataset.pushed) return;
    ins.dataset.pushed = "1";
    try {
      ((window as AdWindow).adsbygoogle = (window as AdWindow).adsbygoogle || []).push({});
    } catch {
      setHidden(true);
      return;
    }

    const check = () => {
      const status = ins.dataset.adStatus;
      if (status === "filled" || ins.querySelector("iframe")) {
        setFilled(true);
      } else if (status === "unfilled") {
        setHidden(true);
      }
    };

    check();
    const mo = new MutationObserver(check);
    mo.observe(ins, { childList: true, attributes: true, attributeFilter: ["data-ad-status"] });
    return () => mo.disconnect();
  }, [blocked, slotId]);

  if (blocked || !slotId || hidden) return null;

  return (
    <div
      className={className}
      aria-label="Sponsored content"
      style={
        filled
          ? { opacity: 1, transition: "opacity 200ms ease" }
          : { maxHeight: 0, overflow: "hidden", opacity: 0, pointerEvents: "none" }
      }
    >
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
