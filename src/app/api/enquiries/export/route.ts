import { Readable } from "node:stream";
import { actor } from "@/server/auth";
import { exportEnquiries } from "@/server/enquiry-export";
import { publicErrorMessage } from "@/lib/public-error";
import { indiaInput } from "@/lib/workspace-time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await actor(request.headers);
    const params = new URL(request.url).searchParams;
    const stream = await exportEnquiries(user, {
      query: params.get("q") || "", status: params.get("status") || "", source: params.get("source") || "",
      assigneeId: params.get("assigneeId") || "", from: params.get("from") || "", to: params.get("to") || "",
    });
    return new Response(Readable.toWeb(stream) as ReadableStream, { headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="earlybird-enquiries-${indiaInput(new Date().toISOString()).slice(0, 10)}.xlsx"`,
      "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    } });
  } catch (error) {
    const message = publicErrorMessage(error);
    const status = Number(message.match(/^(401|403|429):/)?.[1] || 400);
    return Response.json({ error: message }, { status, headers: { "Cache-Control": "private, no-store" } });
  }
}
