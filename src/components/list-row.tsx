import Link from "next/link";
import type { ReactNode } from "react";
import { initials } from "@/lib/format";

const TONES = [
  "bg-[#E9E1D6] text-[#6B5B45]",
  "bg-[#F1E4D3] text-[#8A5A2B]",
  "bg-[#E4E6F7] text-[#3B42A0]",
] as const;

function toneFor(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return TONES[h % TONES.length];
}

/** The square venue tile: a photo, or initials on a warm tone (grey when muted). */
export function VenueTile({ name, photoUrl, muted = false }: { name: string; photoUrl?: string | null; muted?: boolean }) {
  if (photoUrl) {
    return <div className="size-11 shrink-0 rounded-[10px] bg-cover bg-center" style={{ backgroundImage: `url(${photoUrl})` }} />;
  }
  return (
    <div
      className={`flex size-11 shrink-0 items-center justify-center rounded-[10px] text-base font-medium ${
        muted ? "bg-line text-faint" : toneFor(name)
      }`}
    >
      {initials(name)}
    </div>
  );
}

/**
 * The Explore row, reused by the host's waiting list: leading slot, title and subtitle,
 * and a fixed-width trailing column (value over caption).
 */
export function ListRow({
  href,
  lead,
  title,
  subtitle,
  value,
  caption,
  valueTone = "cobalt",
  muted = false,
}: {
  href?: string;
  lead?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  value?: ReactNode;
  caption?: ReactNode;
  valueTone?: "cobalt" | "ink" | "muted";
  muted?: boolean;
}) {
  const valueColor = muted ? "text-muted" : { cobalt: "text-cobalt", ink: "text-ink", muted: "text-muted" }[valueTone];
  const body = (
    <>
      {lead}
      <div className="flex min-w-0 grow basis-0 flex-col">
        <span className={`truncate text-base font-medium ${muted ? "text-muted" : "text-ink"}`}>{title}</span>
        {subtitle && <span className="truncate text-xs text-muted">{subtitle}</span>}
      </div>
      {(value || caption) && (
        <div className="flex w-24 shrink-0 flex-col items-end text-right">
          {value && <span className={`text-base font-medium ${valueColor}`}>{value}</span>}
          {caption && <span className="whitespace-nowrap text-xs text-muted">{caption}</span>}
        </div>
      )}
    </>
  );
  const cls = "flex items-center gap-3 border-b border-line py-2.25";
  return href ? (
    <Link href={href} className={`${cls} hover:[&_span:first-child]:underline`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
