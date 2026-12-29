import { publicErrorMessage } from "@/lib/public-error";
import { actor } from "@/server/auth";
import { collection } from "@/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const person = await actor(request.headers);
    if (person.role === "operations")
      throw new Error(
        "403: Private traveller documents are not available to Operations.",
      );
    const { id } = await context.params;
    const document = await (
      await collection("travelDocuments")
    ).findOne({ _id: id, org: person.org });
    if (!document) throw new Error("404: Travel document not found.");
    const booking = await (
      await collection("bookings")
    ).findOne({ _id: document.bookingId, org: person.org });
    if (
      !booking ||
      (person.role !== "owner" && booking.salesAssigneeId !== person.id)
    )
      throw new Error("403: Document is not assigned to you.");
    return new Response(document.bytes.buffer, {
      headers: {
        "Content-Type": document.mimeType,
        "Content-Disposition": `inline; filename="${String(document.fileName).replace(/["\\/\r\n]/g, "-")}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    const message = publicErrorMessage(error);
    const status = Number(message.match(/^(401|403|404|503):/)?.[1] || 400);
    return Response.json({ error: message }, { status });
  }
}
