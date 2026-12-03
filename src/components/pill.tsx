import type { ReactNode } from "react";

/**
 * A selectable pill (filters, choices). Selected is light cobalt with a cobalt outline;
 * unselected is white with a grey outline. `size="field"` is the slightly larger pill used inside form fields.
 */
export function Pill({
  selected = false,
  size = "filter",
  onClick,
  children,
}: {
  selected?: boolean;
  size?: "filter" | "field";
  onClick?: () => void;
  children: ReactNode;
}) {
  const sizing = size === "field" ? "px-3 py-1 text-sm" : "px-3 py-1.5 text-xs";
  const look = selected
    ? "border-cobalt bg-cobalt-soft font-medium text-cobalt"
    : "border-edge bg-white text-ink hover:border-muted";
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`shrink-0 whitespace-nowrap rounded-full border ${sizing} ${look}`}
    >
      {children}
    </button>
  );
}

/** A non-interactive info tag ("Up to 2 people", "Join remotely"). */
export function Tag({ children }: { children: ReactNode }) {
  return <span className="shrink-0 whitespace-nowrap rounded-full bg-surface px-2.5 py-1.5 text-xs text-ink">{children}</span>;
}

/**
 * A row of pills or tags. By default one row that scrolls sideways, bleeding off the right edge
 * (info tags); `wrap` lets them flow onto more lines instead (Explore's type filters).
 */
export function PillRow({ wrap = false, children }: { wrap?: boolean; children: ReactNode }) {
  if (wrap) return <div className="flex flex-wrap gap-1.5">{children}</div>;
  return (
    <div className="-mr-5 flex gap-1.5 overflow-x-auto pr-5 [scrollbar-width:none] md:-mr-6 md:pr-6 [&::-webkit-scrollbar]:hidden">
      {children}
    </div>
  );
}
