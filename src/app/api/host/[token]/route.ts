import { connection, NextResponse } from "next/server";
import { getHostView } from "@/lib/views";

/** Polled by the host console every ~5s. Live data: never cached. */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  const view = await getHostView(token);
  return NextResponse.json(view ?? { error: "not_found" }, {
    status: view ? 200 : 404,
    headers: { "Cache-Control": "no-store" },
  });
}
