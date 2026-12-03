import { VenueTile } from "./list-row";

/** The venue row under the map: tile, Queue name, address. */
export function VenueRow({
  name,
  address,
  photoUrl,
  divided = true,
}: {
  name: string;
  address: string;
  photoUrl?: string | null;
  /** Hairline below; the Queue page runs straight on into the description instead. */
  divided?: boolean;
}) {
  return (
    <div className={`flex items-center gap-3 px-5 py-3.5 md:px-6 ${divided ? "border-b border-line" : ""}`}>
      <VenueTile name={name} photoUrl={photoUrl} />
      <div className="flex min-w-0 grow basis-0 flex-col">
        <span className="truncate text-lg font-medium tracking-[-0.015em]">{name}</span>
        <span className="truncate text-sm text-muted">{address}</span>
      </div>
    </div>
  );
}

/** "Reconnecting…", shown only while polling fails. */
export function Reconnecting({ show }: { show: boolean }) {
  return show ? <span className="text-xs text-muted">Reconnecting…</span> : null;
}
