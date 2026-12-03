"use client";

import { useMemo } from "react";
import { ListRow, VenueTile } from "@/components/list-row";
import { Map, type MapPin } from "@/components/map";
import { ScrollFade } from "@/components/scroll-fade";
import { QuietLink, Section, Shell } from "@/components/shell";
import type { ExploreQueue } from "@/lib/explore";
import { DEFAULT_CENTRE, distanceKm, distanceLabel } from "@/lib/geo";
import { typeLabel } from "@/lib/queue-type";

/** Explore: the Map with a pin per Queue, and the list nearest first. */
export function ExploreView({ queues }: { queues: ExploreQueue[] }) {
  const centre = DEFAULT_CENTRE;
  const rows = useMemo(
    () =>
      queues
        .map((q) => ({ ...q, km: distanceKm(centre, q) }))
        .sort((a, b) => a.km - b.km),
    [queues, centre],
  );
  const pins = useMemo<MapPin[]>(
    () =>
      rows.map((q) => ({
        id: q.id,
        lat: q.lat,
        lng: q.lng,
        label: q.name,
        tone: q.state === "paused" ? "paused" : "cobalt",
        href: `/q/${q.slug}`,
      })),
    [rows],
  );

  return (
    <ExploreShell map={<Map center={centre} zoom={14} pins={pins} />}>
      <ScrollFade hiddenLabel={(n) => `${n} more ${n === 1 ? "queue" : "queues"} below`}>
        {rows.map((q) => {
          const paused = q.state === "paused";
          return (
            <ListRow
              key={q.id}
              href={`/q/${q.slug}`}
              lead={<VenueTile name={q.name} photoUrl={q.photoUrl} muted={paused} />}
              title={q.name}
              subtitle={`${typeLabel(q.type)} · ${distanceLabel(q.km)}`}
              value={paused ? "Paused" : undefined}
              caption={`${q.waiting} waiting`}
              muted={paused}
            />
          );
        })}
      </ScrollFade>
    </ExploreShell>
  );
}

/** Explore's shell without data, also used as the loading state. */
export function ExploreShell({ map, children }: { map?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <Shell
      headerRight={<QuietLink href="/h/new">For hosts</QuietLink>}
      top={
        <div className="border-b border-line px-5 pt-1 pb-3 md:px-6 md:pb-4">
          <div className="flex items-center gap-2.5 rounded-xl border border-edge bg-white px-3.5 py-2.75">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5A5B66" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              aria-label="Search queues"
              placeholder="Search an area or a place"
              className="grow bg-transparent text-base text-ink outline-none placeholder:text-faint"
            />
          </div>
        </div>
      }
      map={map ?? <div className="absolute inset-0 bg-map" />}
    >
      <Section className="flex flex-col gap-3 border-b-0 pt-3.5 pb-1.5">
        <div className="flex items-baseline justify-between">
          <h1 className="text-lg font-medium tracking-[-0.015em]">Queues near you</h1>
        </div>
      </Section>
      {children}
    </Shell>
  );
}
