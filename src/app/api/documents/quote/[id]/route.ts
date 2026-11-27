import { actor } from "@/server/auth";
import { collection } from "@/server/db";
import { brandedQuoteSnapshot, buildQuotePdf } from "@/server/quote-pdf";
import { quoteAccess } from "@/server/quotes";
import { getActiveInvoiceTemplate } from "@/server/invoices";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  try {
    const user = await actor(request.headers);
    const { id } = await params;
    const proof = new URL(request.url).searchParams.get("preview") === "1";
    const quote = await quoteAccess(user, id, undefined, proof);
    if (proof && ["Requested", "Draft", "Needs information"].includes(quote.status)) {
      const [company, customer] = await Promise.all([
        getActiveInvoiceTemplate(user),
        collection("customers").then(rows => rows.findOne({ _id: quote.customerId, org: user.org }, { projection: { name: 1 } })),
      ]);
      const snapshot = {
        content: quote.content,
        quoteNumber: quote.quoteNumber,
        quoteVersion: quote.quoteVersion,
        approvedAt: quote.updatedAt || new Date().toISOString(),
        pricedPackage: true,
        draftProof: true,
        customer,
        company: {
          legalName: company.legalName,
          address: company.address,
          phone: company.phone,
          email: company.email,
          logoTemplateId: company.logoDataUrl ? company._id : undefined,
        },
      };
      const bytes = await buildQuotePdf(await brandedQuoteSnapshot(snapshot, user.org));
      return new Response(Buffer.from(bytes), { headers: { ...headers, "Content-Type": "application/pdf", "Content-Disposition": "inline" } });
    }
    if (proof) return Response.json({ error: "Open the approved PDF download for this quotation." }, { status: 404, headers });
    if (!quote.snapshot || !quote.pdfDocumentId || quote.pdfStatus !== "Ready")
      return Response.json({ error: "Quotation PDF not available." }, { status: 404, headers });
    const document = await (await collection("documents")).findOne({ _id: quote.pdfDocumentId, org: user.org, quoteId: quote._id });
    if (!document) return Response.json({ error: "Quotation PDF not available." }, { status: 404, headers });
    const bytes = document.layoutVersion === 2 && document.data
      ? new Uint8Array(document.data.buffer)
      : await buildQuotePdf(await brandedQuoteSnapshot(quote.snapshot, user.org));
    const filename = `${quote.quoteNumber}-v${quote.quoteVersion}.pdf`.replace(/[^A-Za-z0-9._-]/g, "-");
    return new Response(Buffer.from(bytes), { headers: { ...headers, "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${filename}"` } });
  } catch (error) {
    const status = error instanceof Error ? Number(error.message.match(/^(401|403|404):/)?.[1] || 500) : 500;
    return Response.json({ error: status === 500 ? "Could not generate the quotation. Try again." : "Quotation not available." }, { status, headers });
  }
}

