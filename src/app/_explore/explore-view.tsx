"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { QueueType } from "@/db/schema";
import { ListRow, VenueTile } from "@/components/list-row";
import { Map, MapButton, type MapPin } from "@/components/map";
import { Pill, PillRow } from "@/components/pill";
import { ScrollFade } from "@/components/scroll-fade";
import { QuietLink, Section, Shell } from "@/components/shell";
import { areaLabel } from "@/lib/area-label";
import type { ExploreQueue } from "@/lib/explore";
import { DEFAULT_CENTRE, distanceKm, distanceLabel, type LatLng } from "@/lib/geo";
import { opensLabel } from "@/lib/queue/availability";
import { QUEUE_TYPES, typeLabel } from "@/lib/queue-type";

/** Pan this far from the last search before "Search this area" appears. */
const SEARCH_AGAIN_KM = 0.15;

type Row = ExploreQueue & { km: number };

/** What a row and its pin say about the Queue right now. */
function status(q: ExploreQueue): { value: string; caption: string; muted: boolean } {
  const a = q.availability;
  if (a.kind === "paused") return { value: "Paused", caption: `${q.waiting} waiting`, muted: true };
  if (a.kind === "opens") {
    return { value: `Opens ${a.at}`, caption: a.day === "today" ? "later today" : a.day, muted: true };
  }
  return { value: q.waitMinutes === 0 ? "No wait" : `${q.waitMinutes} min`, caption: `${q.waiting} waiting`, muted: false };
}

function pinLabel(q: ExploreQueue): string {
  const a = q.availability;
  if (a.kind === "paused") return "Paused";
  if (a.kind === "opens") return opensLabel(a);
  return status(q).value;
}

/** Explore: find a Queue on the Map or in the list, nearest first. */
export function ExploreView({ queues }: { queues: ExploreQueue[] }) {
  const [searchCentre, setSearchCentre] = useState<LatLng>(DEFAULT_CENTRE);
  const [mapCentre, setMapCentre] = useState<LatLng>(DEFAULT_CENTRE);
  const [area, setArea] = useState<string | null>(null);
  const [type, setType] = useState<QueueType | "all">("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    // A stale lookup is just ignored; aborting it surfaces as a dev-overlay AbortError.
    let current = true;
    areaLabel(searchCentre).then((label) => {
      if (current) setArea(label);
    });
    return () => {
      current = false;
    };
  }, [searchCentre]);

  const rows = useMemo<Row[]>(() => {
    const q = query.trim().toLowerCase();
    return queues
      .filter((x) => type === "all" || x.type === type)
      .filter((x) => !q || x.name.toLowerCase().includes(q))
      .map((x) => ({ ...x, km: distanceKm(searchCentre, x) }))
      .sort((a, b) => a.km - b.km);
  }, [queues, type, query, searchCentre]);

  const pins = useMemo<MapPin[]>(
    () =>
      rows.map((q) => ({
        id: q.id,
        lat: q.lat,
        lng: q.lng,
        label: pinLabel(q),
        desktopLabel: `${q.name} · ${pinLabel(q)}`,
        tone: q.availability.kind === "open" ? "cobalt" : "paused",
        href: `/q/${q.slug}`,
      })),
    [rows],
  );

  const moved = distanceKm(mapCentre, searchCentre) > SEARCH_AGAIN_KM;

  return (
    <ExploreShell
      query={query}
      onQuery={setQuery}
      area={area}
      filters={
        <PillRow wrap>
          <Pill selected={type === "all"} onClick={() => setType("all")}>
            All
          </Pill>
          {QUEUE_TYPES.map((t) => (
            <Pill key={t.type} selected={type === t.type} onClick={() => setType(t.type)}>
              {t.many}
            </Pill>
          ))}
        </PillRow>
      }
      map={
        <Map
          center={DEFAULT_CENTRE}
          zoom={14}
          pins={pins}
          onMoveEnd={setMapCentre}
          overlay={moved ? <MapButton onClick={() => setSearchCentre(mapCentre)}>Search this area</MapButton> : null}
        />
      }
    >
      <ScrollFade hiddenLabel={(n) => `${n} more ${n === 1 ? "queue" : "queues"} below`}>
        {rows.length === 0 && (
          <p className="py-8 text-center text-base text-muted" data-fade-ignore="1">
            {query ? `No queues called “${query.trim()}”` : "No queues here yet"}
          </p>
        )}
        {rows.map((q) => {
          const s = status(q);
          return (
            <ListRow
              key={q.id}
              href={`/q/${q.slug}`}
              lead={<VenueTile name={q.name} photoUrl={q.photoUrl} muted={s.muted} />}
              title={q.name}
              subtitle={`${typeLabel(q.type)} · ${distanceLabel(q.km)}`}
              value={s.value}
              caption={s.caption}
              muted={s.muted}
            />
          );
        })}
      </ScrollFade>
    </ExploreShell>
  );
}

/** Explore's shell: search, title row with the area label, filters, then the list. Also the loading state. */
export function ExploreShell({
  map,
  query = "",
  onQuery,
  area,
  filters,
  children,
}: {
  map?: ReactNode;
  query?: string;
  onQuery?: (q: string) => void;
  area?: string | null;
  filters?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Shell
      headerRight={<QuietLink href="/h/new">For hosts</QuietLink>}
      top={
        <div className="border-b border-line px-5 pt-1 pb-3 md:px-6 md:pb-4">
          <label className="flex items-center gap-2.5 rounded-xl border border-edge bg-white px-3.5 py-2.75 focus-within:border-cobalt">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5A5B66" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              type="search"
              aria-label="Search queues by name"
              placeholder="Search queues by name"
              value={query}
              onChange={(e) => onQuery?.(e.target.value)}
              disabled={!onQuery}
              className="grow bg-transparent text-base text-ink outline-none placeholder:text-faint [&::-webkit-search-cancel-button]:hidden"
            />
          </label>
        </div>
      }
      map={map ?? <div className="absolute inset-0 bg-map" />}
    >
      <Section className="flex flex-col gap-3 border-b-0 pt-3.5 pb-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="text-lg font-medium tracking-[-0.015em]">Queues near you</h1>
          <span className="max-w-40 truncate text-xs font-medium text-muted">{area ?? ""}</span>
        </div>
        {filters ?? <div className="h-7.5" />}
      </Section>
      {children}
    </Shell>
  );
}
