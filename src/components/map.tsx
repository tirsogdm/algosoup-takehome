"use client";

import type * as Leaflet from "leaflet";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { LatLng } from "@/lib/geo";

export type MapPin = {
  id: string;
  lat: number;
  lng: number;
  /** Text on the pin; `desktopLabel` replaces it from md up (Paper shows "name · wait" on desktop, the wait on mobile). */
  label: string;
  desktopLabel?: string;
  tone?: "cobalt" | "paused";
  href?: string;
};

/**
 * Tile source. CARTO's keyless basemaps now return an "API key required" placeholder, so the
 * default is Esri's World Light Gray Canvas; set NEXT_PUBLIC_MAP_TILE_URL (and _ATTRIBUTION) to switch,
 * e.g. to a keyed CARTO light_all URL.
 */
const TILES =
  process.env.NEXT_PUBLIC_MAP_TILE_URL ??
  "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}";
const ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_TILE_ATTRIBUTION ??
  'Tiles &copy; <a href="https://www.esri.com">Esri</a>, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

function escape(s: string) {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function pinHtml(pin: MapPin) {
  const paused = pin.tone === "paused";
  const look = paused
    ? "bg-white border border-edge text-muted"
    : "bg-cobalt border-2 border-white text-white shadow-[0_3px_10px_rgba(11,11,18,0.22)]";
  const dot = paused ? "bg-faint" : "bg-white";
  const text = pin.desktopLabel
    ? `<span class="md:hidden">${escape(pin.label)}</span><span class="hidden md:inline">${escape(pin.desktopLabel)}</span>`
    : escape(pin.label);
  return `<div class="absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 whitespace-nowrap rounded-full py-1.25 pl-1.75 pr-2.5 text-xs font-medium cursor-pointer ${look}"><span class="size-2 shrink-0 rounded-full ${dot}"></span>${text}</div>`;
}

const YOU_HTML =
  '<div class="absolute -translate-x-1/2 -translate-y-1/2 size-4 rounded-full border-[3px] border-white bg-ink shadow-[0_0_0_6px_rgba(11,11,18,0.1)]"></div>';

/**
 * The shared Leaflet map (CARTO light tiles). Each page renders its own with its own pins.
 * Controls follow Paper: Directions bottom-left, locate-me bottom-right, zoom on desktop.
 */
export function Map({
  center,
  zoom = 14,
  pins = [],
  you,
  directionsTo,
  onMoveEnd,
  overlay,
}: {
  center: LatLng;
  zoom?: number;
  pins?: MapPin[];
  /** Where the Customer is, if known. */
  you?: LatLng | null;
  /** Shows the Directions pill, opening walking directions to here. */
  directionsTo?: LatLng;
  onMoveEnd?: (center: LatLng) => void;
  /** Floating content at the top centre (e.g. "Search this area"). */
  overlay?: ReactNode;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<Leaflet.Map | null>(null);
  const L = useRef<typeof Leaflet | null>(null);
  const pinLayer = useRef<Leaflet.LayerGroup | null>(null);
  const youMarker = useRef<Leaflet.Marker | null>(null);
  const moveEnd = useRef(onMoveEnd);
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [located, setLocated] = useState<LatLng | null>(null);

  useEffect(() => {
    moveEnd.current = onMoveEnd;
  }, [onMoveEnd]);

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    import("leaflet").then((leaflet) => {
      if (cancelled || !el.current) return;
      L.current = leaflet;
      const m = leaflet.map(el.current, { zoomControl: false, attributionControl: true }).setView([center.lat, center.lng], zoom);
      leaflet.tileLayer(TILES, { subdomains: "abcd", maxZoom: 16, detectRetina: true, attribution: ATTRIBUTION }).addTo(m);
      m.attributionControl.setPrefix(false);
      m.on("moveend", () => {
        const c = m.getCenter();
        moveEnd.current?.({ lat: c.lat, lng: c.lng });
      });
      pinLayer.current = leaflet.layerGroup().addTo(m);
      map.current = m;
      setReady(true);
    });
    return () => {
      cancelled = true;
      // Stop any pan/zoom animation first: removing mid-animation throws "_leaflet_pos" errors.
      const m = map.current;
      if (m) {
        m.stop();
        m.off();
        m.remove();
      }
      map.current = null;
      pinLayer.current = null;
      youMarker.current = null;
      setReady(false);
    };
    // The map is created once; later centre changes go through the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready || !map.current) return;
    const c = map.current.getCenter();
    if (Math.abs(c.lat - center.lat) > 1e-6 || Math.abs(c.lng - center.lng) > 1e-6) {
      map.current.setView([center.lat, center.lng], map.current.getZoom());
    }
  }, [ready, center.lat, center.lng]);

  // Pins.
  useEffect(() => {
    const leaflet = L.current;
    const layer = pinLayer.current;
    if (!ready || !leaflet || !layer) return;
    layer.clearLayers();
    for (const pin of pins) {
      const marker = leaflet.marker([pin.lat, pin.lng], {
        icon: leaflet.divIcon({ html: pinHtml(pin), className: "", iconSize: [0, 0] }),
        keyboard: false,
        title: pin.desktopLabel ?? pin.label,
        zIndexOffset: pin.tone === "paused" ? 0 : 100,
      });
      if (pin.href) marker.on("click", () => router.push(pin.href!));
      marker.addTo(layer);
    }
  }, [ready, pins, router]);

  // The "you" dot.
  const youAt = located ?? you ?? null;
  useEffect(() => {
    const leaflet = L.current;
    if (!ready || !leaflet || !map.current) return;
    youMarker.current?.remove();
    youMarker.current = null;
    if (youAt) {
      youMarker.current = leaflet
        .marker([youAt.lat, youAt.lng], {
          icon: leaflet.divIcon({ html: YOU_HTML, className: "", iconSize: [0, 0] }),
          interactive: false,
          zIndexOffset: 200,
        })
        .addTo(map.current);
    }
  }, [ready, youAt?.lat, youAt?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  function locate() {
    navigator.geolocation?.getCurrentPosition(
      (p) => {
        const here = { lat: p.coords.latitude, lng: p.coords.longitude };
        setLocated(here);
        map.current?.flyTo([here.lat, here.lng], Math.max(map.current.getZoom(), 15), { duration: 0.6 });
      },
      () => {},
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  return (
    <div className="absolute inset-0 bg-map">
      <div ref={el} className="absolute inset-0" />
      {overlay && <div className="pointer-events-none absolute inset-x-0 top-3 z-[500] flex justify-center [&>*]:pointer-events-auto">{overlay}</div>}
      {directionsTo && (
        <a
          href={`https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=${directionsTo.lat},${directionsTo.lng}`}
          target="_blank"
          rel="noreferrer"
          className="absolute bottom-3 left-3 z-[500] flex h-9 items-center gap-1.5 rounded-full border border-edge-soft bg-white pr-3.5 pl-3 text-sm font-medium text-cobalt shadow-[0_1px_4px_rgba(11,11,18,0.08)]"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M3 11 21 3l-8 18-2-8-8-2Z" />
          </svg>
          Directions
        </a>
      )}
      <div className="absolute right-3 bottom-3 z-[500] flex flex-col items-end gap-2">
        <div className="hidden flex-col overflow-hidden rounded-[10px] border border-edge-soft bg-white shadow-[0_1px_4px_rgba(11,11,18,0.08)] md:flex">
          <button type="button" aria-label="Zoom in" onClick={() => map.current?.zoomIn()} className="size-10 text-xl text-ink">
            +
          </button>
          <button type="button" aria-label="Zoom out" onClick={() => map.current?.zoomOut()} className="size-10 border-t border-line text-xl text-ink">
            −
          </button>
        </div>
        <button
          type="button"
          aria-label="Show where I am"
          onClick={locate}
          className="flex size-9 items-center justify-center rounded-[10px] border border-edge-soft bg-white shadow-[0_1px_4px_rgba(11,11,18,0.08)] md:size-10"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0B0B12" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
            <circle cx="12" cy="12" r="7" />
          </svg>
        </button>
      </div>
    </div>
  );
}

/** A floating white pill button on the map ("Search this area"). */
export function MapButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-1.5 rounded-full border border-edge-soft bg-white px-3.5 py-2 text-xs font-medium text-ink shadow-[0_2px_8px_rgba(11,11,18,0.12)]"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0B0B12" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
        <path d="M21 3v5h-5" />
      </svg>
      {children}
    </button>
  );
}
