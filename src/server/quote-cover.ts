import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { get, put, del } from "@vercel/blob";
import { PDFDocument } from "pdf-lib";
import { collection } from "./db";
import type { Actor } from "@/lib/domain";

const localPrefix = "local:";
const coverDirectory = path.join(process.cwd(), ".earlybird", "quotation-covers");

function coverToken() {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  if (!token) throw new Error("503: Cover photo storage is not connected.");
  return token;
}

export async function saveQuoteCover(actor: Actor, quoteId: string, file: File) {
  if (!file.size || file.type !== "image/jpeg" || file.size > 1_000_000) {
    throw new Error("400: Choose a photo under 1 MB after compression.");
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const image = await PDFDocument.create().then(doc => doc.embedJpg(bytes))
    .catch(() => { throw new Error("400: This photo could not be opened."); });
  if (image.width < 1 || image.height < 1 || image.width > 1600 || image.height > 1600) {
    throw new Error("400: Resize the photo to 1600 pixels or less.");
  }
  const id = randomUUID();
  const useLocal = process.env.NODE_ENV === "development" && !process.env.BLOB_READ_WRITE_TOKEN?.trim();
  const filename = path.join(coverDirectory, `${id}.jpg`);
  const token = useLocal ? undefined : coverToken();
  const pathname = useLocal ? localPrefix + id : `quotation-covers/${id}.jpg`;
  if (useLocal) {
    await mkdir(coverDirectory, { recursive: true });
    await writeFile(filename, bytes, { flag: "wx" });
  } else {
    await put(pathname, bytes, { access: "private", contentType: "image/jpeg", token });
  }
  try {
    await (await collection("quoteCovers")).insertOne({
      _id: id, org: actor.org, version: 1, quoteId, pathname, createdAt: new Date().toISOString(),
    });
  } catch (error) {
    await (useLocal ? unlink(filename) : del(pathname, { token })).catch(() => undefined);
    throw error;
  }
  return id;
}

export async function openQuoteCover(org: string, id: string) {
  const cover = await (await collection("quoteCovers")).findOne({ _id: id, org });
  if (!cover) throw new Error("404: Cover photo not found.");
  if (cover.pathname.startsWith(localPrefix)) {
    if (process.env.NODE_ENV !== "development" || cover.pathname !== localPrefix + id ||
      !/^[a-f0-9-]{36}$/i.test(id)) throw new Error("404: Cover photo not available.");
    const file = await readFile(path.join(coverDirectory, `${id}.jpg`)).catch(error => {
      if (error.code === "ENOENT") throw new Error("404: Cover photo not available on this computer. Choose the photo again.");
      throw error;
    });
    return new Blob([new Uint8Array(file)]).stream();
  }
  const result = await get(cover.pathname, { access: "private", token: coverToken() });
  if (!result || result.statusCode !== 200) throw new Error("404: Cover photo not available.");
  return result.stream;
}
