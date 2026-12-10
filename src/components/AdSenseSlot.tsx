import { useEffect, useRef, useState } from "react";

export const ADSENSE_CLIENT = "ca-pub-8547281058968485";

export const AD_SLOTS = {
  home: "7094509383",
  feed: "8912034268",
  article: "9069936036",
  footer: "6477442612",
  systemDesign: "2346625910",
  prep: "6606415069",
  bookChapter: "9249899437",
} as const;

export type AdSlotKey = keyof typeof AD_SLOTS;
export type AdVariant = "card" | "wide" | "tall" | "loading";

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
 * Theme-aware smart AdSense placement:
 * - "card": compact native card inside Bento/Project grids (250px)
 * - "wide": large high-RPM responsive unit between sections
 * - "tall": vertical/multiplex unit for sidebars & feature showcases
 * - "loading": auto-shows during loading/skeleton states and auto-hides when done
 * Stays 0px until filled so there are never empty placeholders.
 */
export function AdSenseSlot({
  slot = "home",
  className = "",
  variant = "card",
  active = true,
}: {
  slot?: AdSlotKey;
  className?: string;
  variant?: AdVariant;
  active?: boolean;
}) {
  const insRef = useRef<HTMLModElement>(null);
  const [filled, setFilled] = useState(false);
  const [hidden, setHidden] = useState(false);

  const path = typeof window !== "undefined" ? window.location.pathname : "/";
  const blocked = EXCLUDED_PATH.test(path);
  const slotId = AD_SLOTS[slot];

  useEffect(() => {
    if (blocked || !slotId || !active) return;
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
  }, [blocked, slotId, active]);

  if (blocked || !slotId || hidden || !active) return null;

  const isCard = variant === "card";
  const isTall = variant === "tall";
  const isWide = variant === "wide" || variant === "loading";

  const frameClass = filled
    ? isCard
      ? `rounded-2xl overflow-hidden bg-[var(--surface,rgba(255,255,255,0.03))] border border-[var(--border,rgba(128,128,128,0.14))] p-2 max-h-[270px] ${className}`
      : isTall
        ? `rounded-2xl overflow-hidden bg-[var(--surface,rgba(255,255,255,0.03))] border border-[var(--border,rgba(128,128,128,0.14))] p-2 max-h-[600px] ${className}`
        : `rounded-2xl overflow-hidden bg-[var(--surface,rgba(255,255,255,0.03))] border border-[var(--border,rgba(128,128,128,0.14))] p-3 ${className}`
    : className;

  return (
    <div
      className={frameClass}
      style={
        filled
          ? { opacity: 1, transition: "opacity 220ms ease" }
          : { maxHeight: 0, padding: 0, margin: 0, border: 0, overflow: "hidden", opacity: 0, pointerEvents: "none", position: "absolute" }
      }
    >
      <ins
        ref={insRef}
        className="adsbygoogle block w-full overflow-hidden"
        style={
          isCard
            ? { display: "block", width: "100%", height: "250px", maxHeight: "250px" }
            : isTall
              ? { display: "block", width: "100%", minHeight: "420px", maxHeight: "580px" }
              : { display: "block", width: "100%" }
        }
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slotId}
        data-ad-format={isCard ? "rectangle" : isWide ? "auto" : "vertical"}
        data-full-width-responsive={isWide ? "true" : "false"}
      />
    </div>
  );
}
