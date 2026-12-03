import { connection } from "next/server";
import { Suspense } from "react";
import { listExploreQueues } from "@/lib/explore";
import { ExploreShell, ExploreView } from "./_explore/explore-view";

export default function ExplorePage() {
  return (
    <Suspense fallback={<ExploreShell />}>
      <Explore />
    </Suspense>
  );
}

async function Explore() {
  await connection();
  const queues = await listExploreQueues();
  return <ExploreView queues={queues} />;
}
