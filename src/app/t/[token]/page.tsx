import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Shell } from "@/components/shell";
import { getTicketView } from "@/lib/views";
import { TicketLive } from "./ticket-live";

export default function TicketPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<Shell map={<div className="absolute inset-0 bg-map" />} mapHeight="h-42">{null}</Shell>}>
      <TicketLoader params={params} />
    </Suspense>
  );
}

async function TicketLoader({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  const view = await getTicketView(token);
  if (!view) notFound();
  return <TicketLive token={token} initial={view} />;
}
