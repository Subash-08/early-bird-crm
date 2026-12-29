import { publicErrorMessage } from "@/lib/public-error";
import { actor } from "@/server/auth";
import { serviceVoucherPdf, serviceVoucherWorkspace } from "@/server/service-vouchers";

export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store" };

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const account = await actor(req.headers);
    const { id } = await ctx.params;
    const query = new URL(req.url).searchParams;
    const document = query.get("pdf");
    if (!document) return Response.json(await serviceVoucherWorkspace(account, id), { headers });
    const { bytes, filename } = await serviceVoucherPdf(account, id, document);
    const disposition = query.has("download") ? "attachment" : "inline";
    return new Response(Buffer.from(bytes), {
      headers: { ...headers, "Content-Type": "application/pdf", "Content-Disposition": disposition + '; filename="' + filename + '"' },
    });
  } catch (error) {
    const message = publicErrorMessage(error);
    return Response.json({ error: message.replace(/^\d{3}:\s*/, "") }, {
      headers, status: Number(message.match(/^(401|403|404|409|503):/)?.[1] || 400),
    });
  }
}
