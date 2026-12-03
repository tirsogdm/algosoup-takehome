import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getHostView } from "@/lib/views";
import { HostConsole } from "./host-console";

export default function HostPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<div className="h-dvh" />}>
      <HostLoader params={params} />
    </Suspense>
  );
}

async function HostLoader({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  const view = await getHostView(token);
  if (!view) notFound();
  return <HostConsole token={token} initial={view} />;
}
