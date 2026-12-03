import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Shell } from "@/components/shell";
import { ticketCookieName } from "@/lib/ticket-cookie";
import { getQueueView, liveTicketToken } from "@/lib/views";
import { QueueJoin } from "./queue-join";

export default function QueuePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<Shell map={<div className="absolute inset-0 bg-map" />} mapHeight="h-42">{null}</Shell>}>
      <QueueLoader params={params} />
    </Suspense>
  );
}

async function QueueLoader({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const view = await getQueueView(slug);
  if (!view) notFound();
  const token = (await cookies()).get(ticketCookieName(view.queue.id))?.value;
  const live = await liveTicketToken(view.queue.id, token);
  if (live) redirect(`/t/${live}`);
  return <QueueJoin view={view} />;
}
