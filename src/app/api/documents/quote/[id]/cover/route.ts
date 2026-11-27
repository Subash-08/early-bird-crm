import { actor } from "@/server/auth";
import { collection } from "@/server/db";
import { openQuoteCover, saveQuoteCover } from "@/server/quote-cover";
import { quoteAccess } from "@/server/quotes";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };
const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const editable = ["Requested", "Needs information", "Draft"];

function failure(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  const status = Number(message.match(/^(400|401|403|404|409|503):/)?.[1]);
  return Response.json(
    { error: status ? message.replace(/^\d{3}: /, "") : "Could not load or save the cover photo. Try again, or continue without it." },
    { status: status || 503, headers },
  );
}

export async function POST(request: Request, { params }: Context) {
  try {
    const user = await actor(request.headers);
    const { id } = await params;
    const quote = await quoteAccess(user, id, undefined, true);
    if (!editable.includes(quote.status)) throw new Error("409: Open an editable draft to change the cover.");
    const form = await request.formData();
    const file = form.get("photo");
    if (!(file instanceof File)) throw new Error("400: Select one cover photo.");
    return Response.json({ coverId: await saveQuoteCover(user, quote._id, file) }, { headers });
  } catch (error) {
    return failure(error);
  }
}

export async function GET(request: Request, { params }: Context) {
  try {
    const user = await actor(request.headers);
    const { id } = await params;
    const quote = await quoteAccess(user, id, undefined, true);
    const coverId = z.uuid().safeParse(new URL(request.url).searchParams.get("cover"));
    if (!coverId.success) throw new Error("404: Cover photo not found.");
    const savedId = quote.snapshot?.content?.coverId || quote.content?.coverId;
    if (savedId !== coverId.data && (!editable.includes(quote.status) ||
        !await (await collection("quoteCovers")).findOne({ _id: coverId.data, org: user.org, quoteId: quote._id }))) {
      throw new Error("404: Cover photo not found.");
    }
    return new Response(await openQuoteCover(user.org, coverId.data), { headers: { ...headers, "Content-Type": "image/jpeg" } });
  } catch (error) {
    return failure(error);
  }
}
