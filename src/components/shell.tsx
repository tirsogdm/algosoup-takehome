import Link from "next/link";
import type { ReactNode } from "react";

/**
 * The shared page shell from Paper. The page itself never scrolls.
 * Mobile stacks header, `top`, the map strip and the panel; desktop puts header, `top`
 * and the panel in a 440px left column and lets the map fill the rest.
 */
export function Shell({
  tag,
  headerRight,
  top,
  map,
  mapHeight = "h-51",
  children,
}: {
  /** Small grey tag beside the wordmark ("Host", "New queue"). */
  tag?: string;
  headerRight?: ReactNode;
  /** Sections above the map on mobile (e.g. Explore's search). */
  top?: ReactNode;
  map?: ReactNode;
  /** Mobile map strip height (Tailwind class). */
  mapHeight?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={
        "grid h-dvh grid-cols-1 overflow-hidden " +
        (map
          ? "grid-rows-[auto_auto_auto_minmax(0,1fr)] md:grid-cols-[440px_minmax(0,1fr)] md:grid-rows-[auto_auto_minmax(0,1fr)]"
          : "grid-rows-[auto_auto_minmax(0,1fr)] md:mx-auto md:w-[440px] md:border-x md:border-line")
      }
    >
      <Header tag={tag} right={headerRight} className="md:col-start-1" />
      <div className="md:col-start-1">{top}</div>
      {map && (
        <div
          className={`relative ${mapHeight} border-y border-line md:col-start-2 md:row-span-3 md:row-start-1 md:h-auto md:border-y-0 md:border-l`}
        >
          {map}
        </div>
      )}
      <main className="flex min-h-0 flex-col md:col-start-1">{children}</main>
    </div>
  );
}

export function Header({ tag, right, className = "" }: { tag?: string; right?: ReactNode; className?: string }) {
  return (
    <header className={`flex items-center justify-between px-5 pt-3 pb-3 md:px-6 md:pt-5 md:pb-4 ${className}`}>
      <div className="flex items-center gap-2.5">
        <Link href="/" className="flex items-center gap-2">
          <span className="size-2.5 shrink-0 rounded-full bg-cobalt" />
          <span className="text-lg font-bold tracking-[-0.03em] text-ink">nextup</span>
        </Link>
        {tag && <span className="rounded-md bg-surface px-2 py-1 text-xs font-medium text-muted">{tag}</span>}
      </div>
      {right}
    </header>
  );
}

/** Low-priority link: grey and underlined. */
export function QuietLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="text-xs text-muted underline decoration-1 underline-offset-[3px]">
      {children}
    </Link>
  );
}

/** A panel section divided from the next by a hairline. */
export function Section({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`border-b border-line px-5 md:px-6 ${className}`}>{children}</section>;
}
