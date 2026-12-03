import type { ReactNode } from "react";

export type FeedItem = {
  id: string;
  /** "10:41" */
  time: string;
  /** host: a message from the Host (cobalt); called: you're up (green); self: about this Ticket; quiet: greyed. */
  tone: "host" | "called" | "self" | "quiet";
  /** Small label above the body ("From Margin Books", "You're up"). */
  label?: string;
  body: ReactNode;
};

/** The Updates feed, newest first. Shared by the customer Ticket and the host console. */
export function UpdatesFeed({ items }: { items: FeedItem[] }) {
  return (
    <ol className="flex flex-col">
      {items.map((u) => {
        const rule = u.tone === "host" ? "border-cobalt" : u.tone === "called" ? "border-green" : "border-edge-soft";
        const labelColor = u.tone === "called" ? "text-green" : "text-cobalt";
        return (
          <li key={u.id} className="flex gap-3 py-2.5">
            <span className="w-11 shrink-0 pt-0.5 text-xs text-muted tabular-nums">{u.time}</span>
            <div className={`flex grow basis-0 flex-col gap-0.5 border-l-2 pl-3 ${rule}`}>
              {u.label && <span className={`text-xs font-medium ${labelColor}`}>{u.label}</span>}
              <span className={`text-base leading-5.25 ${u.tone === "quiet" ? "text-muted" : "text-ink"}`}>{u.body}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** "Updates · Newest first" heading row. */
export function FeedHeading({ children = "Updates" }: { children?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between pb-2.5" data-fade-ignore="1">
      <span className="text-sm font-medium text-muted">{children}</span>
      <span className="text-xs text-muted">Newest first</span>
    </div>
  );
}
