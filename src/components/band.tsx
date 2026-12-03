import type { ReactNode } from "react";

/**
 * The coloured band that appears once you're in the queue: cobalt while waiting,
 * green when it's your turn (and for the Host's Called Ticket).
 */
export function Band({
  tone,
  lead,
  figure,
  note,
  children,
  compact = false,
}: {
  tone: "cobalt" | "green";
  /** The small line above the figure; wrap the key phrase in <BandKey>. */
  lead: ReactNode;
  /** The hero figure ("14 min", "4:32"). */
  figure: ReactNode;
  /** Beside the figure ("around 10:52", "left to arrive"). */
  note?: ReactNode;
  children?: ReactNode;
  /** One-line version, e.g. while typing. */
  compact?: boolean;
}) {
  const bg = tone === "cobalt" ? "bg-cobalt" : "bg-green";
  const tint = tone === "cobalt" ? "text-cobalt-tint" : "text-green-tint";
  if (compact) {
    return (
      <div className={`flex items-baseline gap-2 px-5 py-3 md:px-6 ${bg}`}>
        <span className={`text-base ${tint}`}>{lead}</span>
        <span className="text-lg font-semibold text-white">{figure}</span>
      </div>
    );
  }
  return (
    <div className={`flex flex-col gap-2.5 px-5 py-3.5 md:gap-3.5 md:p-5 md:px-6 ${bg}`}>
      <div className="flex flex-col gap-0.5">
        <div className={`text-base ${tint}`}>{lead}</div>
        <div className="flex items-baseline gap-2.5">
          <span className="text-[44px] leading-12 font-semibold tracking-[-0.035em] text-white tabular-nums md:text-[72px] md:leading-18">
            {figure}
          </span>
          {note && <span className={`text-sm ${tint}`}>{note}</span>}
        </div>
      </div>
      {children}
    </div>
  );
}

/** The lifted key phrase inside a band's lead line ("you're up in"). */
export function BandKey({ children }: { children: ReactNode }) {
  return <span className="text-lg font-medium text-white">{children}</span>;
}

/**
 * Dots for the line: served (mint), ahead (white), you (ringed), behind (outlined).
 */
export function DotStrip({ ahead, behind, served = 1 }: { ahead: number; behind: number; served?: number }) {
  const cap = (n: number, max: number) => Math.min(n, max);
  return (
    <div className="flex items-center gap-1.5" aria-hidden>
      {Array.from({ length: cap(served, 1) }, (_, i) => (
        <span key={`s${i}`} className="size-2.5 rounded-full bg-mint" />
      ))}
      {Array.from({ length: cap(ahead, 4) }, (_, i) => (
        <span key={`a${i}`} className="size-2.5 rounded-full bg-white/75" />
      ))}
      <span className="size-3.5 rounded-full bg-white shadow-[0_0_0_3px_rgba(255,255,255,0.3)]" />
      {Array.from({ length: cap(behind, 3) }, (_, i) => (
        <span key={`b${i}`} className="size-2.5 rounded-full border-[1.5px] border-white/45" />
      ))}
    </div>
  );
}
