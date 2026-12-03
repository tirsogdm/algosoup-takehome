"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * A section that scrolls inside itself behind a white fade, with a grey count of what's
 * hidden below ("4 more queues below"). Each direct child counts as one item.
 */
export function ScrollFade({
  children,
  hiddenLabel,
  className = "",
  desktopOnly = false,
}: {
  children: ReactNode;
  /** Builds the hint from the number of items hidden below, e.g. n => `${n} more queues below`. */
  hiddenLabel: (hidden: number) => string;
  className?: string;
  /** Scroll inside itself only from md up; on mobile it's part of a page that scrolls as one. */
  desktopOnly?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const count = () => {
      const bottom = el.getBoundingClientRect().bottom - 24;
      let n = 0;
      for (const child of Array.from(el.children)) {
        if ((child as HTMLElement).dataset.fadeIgnore) continue;
        if (child.getBoundingClientRect().top > bottom) n++;
      }
      setHidden(n);
    };
    count();
    el.addEventListener("scroll", count, { passive: true });
    const ro = new ResizeObserver(count);
    ro.observe(el);
    const mo = new MutationObserver(count);
    mo.observe(el, { childList: true });
    return () => {
      el.removeEventListener("scroll", count);
      ro.disconnect();
      mo.disconnect();
    };
  }, []);

  return (
    <div className={`relative flex flex-col ${desktopOnly ? "md:min-h-0 md:grow" : "min-h-0 grow"} ${className}`}>
      <div
        ref={ref}
        className={`px-5 [scrollbar-width:none] md:px-6 [&::-webkit-scrollbar]:hidden ${
          desktopOnly ? "pb-4 md:min-h-0 md:grow md:overflow-y-auto md:pb-12" : "min-h-0 grow overflow-y-auto pb-12"
        }`}
      >
        {children}
      </div>
      {hidden > 0 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-16 items-end justify-center bg-linear-to-b from-white/0 via-white to-white pb-2.5">
          <span className="text-xs text-muted tabular-nums">{hiddenLabel(hidden)}</span>
        </div>
      )}
    </div>
  );
}
