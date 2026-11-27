import { mkdir, mkdtemp, rmdir, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, it, vi } from "vitest";

const { insertOne, findOne } = vi.hoisted(() => ({
  insertOne: vi.fn(),
  findOne: vi.fn(),
}));
vi.mock("../src/server/db", () => ({
  collection: async () => ({ insertOne, findOne }),
}));

it("stores a development cover on disk and keeps only its reference in MongoDB", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "earlybird-cover-"));
  const coverDirectory = path.join(directory, ".earlybird", "quotation-covers");
  const cwd = vi.spyOn(process, "cwd").mockReturnValue(directory);
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("BLOB_READ_WRITE_TOKEN", "");
  let filename: string | undefined;
  try {
    await mkdir(coverDirectory, { recursive: true });
    const { saveQuoteCover, openQuoteCover } = await import("../src/server/quote-cover");
    cwd.mockRestore();
    const photo = new Uint8Array(Buffer.from(
      "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAADAAMDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABAb/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCHALkZ/9k=",
      "base64",
    ));
    const user = { id: "owner", authId: "owner", name: "Owner", org: "test", role: "owner" } as const;
    const id = await saveQuoteCover(user, "sample-quote", new File([photo], "cover.jpg", { type: "image/jpeg" }));
    filename = path.join(coverDirectory, id + ".jpg");
    const record = insertOne.mock.calls[0][0];
    expect(record).toEqual({ _id: id, org: "test", quoteId: "sample-quote", pathname: "local:" + id, version: 1, createdAt: expect.any(String) });
    findOne.mockResolvedValue(record);
    const stream = await openQuoteCover(user.org, id);
    expect(new Uint8Array(await new Response(stream).arrayBuffer())).toEqual(photo);
  } finally {
    cwd.mockRestore();
    vi.unstubAllEnvs();
    if (filename) await unlink(filename);
    await rmdir(coverDirectory);
    await rmdir(path.dirname(coverDirectory));
    await rmdir(directory);
  }
});
