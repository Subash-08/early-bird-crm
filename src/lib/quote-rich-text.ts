// A small text format keeps quotations compatible with existing plain-text drafts.
type Node = {
  type?: string;
  text?: string;
  marks?: { type: string }[];
  attrs?: Record<string, unknown>;
  content?: Node[];
};

export type QuoteTextRun = { text: string; bold?: boolean; italic?: boolean };

export function quoteTextRuns(text: string): QuoteTextRun[] {
  const runs: QuoteTextRun[] = [];
  const tokens = /(?<!\\)(\*{1,3})((?:\\[\\*]|[^*\\\n])+?)\1/g;
  const unescape = (value: string) => value.replace(/\\([\\*])/g, "$1");
  let cursor = 0;
  for (const match of text.matchAll(tokens)) {
    const start = match.index!;
    if (start > cursor) runs.push({ text: unescape(text.slice(cursor, start)) });
    runs.push({ text: unescape(match[2]), bold: match[1].length > 1, italic: match[1].length % 2 === 1 });
    cursor = start + match[0].length;
  }
  if (cursor < text.length) runs.push({ text: unescape(text.slice(cursor)) });
  return runs;
}

export function quoteTextDocument(value: string): Node {
  const content: Node[] = [];
  let list: Node | undefined;
  for (const line of value.split(/\r?\n/)) {
    const bullet = /^(?:•|[-*])\s+/.exec(line);
    const number = /^(\d+)\.\s+/.exec(line);
    const prefix = bullet || number;
    const paragraph: Node = {
      type: "paragraph",
      content: quoteTextRuns(prefix ? line.slice(prefix[0].length) : line).map(run => ({
        type: "text",
        text: run.text,
        marks: [...(run.bold ? [{ type: "bold" }] : []), ...(run.italic ? [{ type: "italic" }] : [])],
      })),
    };
    if (!prefix) {
      content.push(paragraph);
      list = undefined;
      continue;
    }
    const type = bullet ? "bulletList" : "orderedList";
    if (list?.type !== type) {
      list = { type, ...(number ? { attrs: { start: Number(number[1]) } } : {}), content: [] };
      content.push(list);
    }
    list.content!.push({ type: "listItem", content: [paragraph] });
  }
  return { type: "doc", content };
}

export function quoteTextFromDocument(doc: Node): string {
  function inline(node: Node): string {
    return (node.content || []).map(child => {
      if (child.type === "hardBreak") return "\n";
      if (child.type !== "text") return "";
      const bold = child.marks?.some(mark => mark.type === "bold");
      const italic = child.marks?.some(mark => mark.type === "italic");
      const marker = bold && italic ? "***" : bold ? "**" : italic ? "*" : "";
      return marker + (child.text || "").replace(/[\\*]/g, "\\$&") + marker;
    }).join("");
  }
  return (doc.content || []).flatMap(node => {
    if (node.type === "paragraph") return [inline(node)];
    if (node.type !== "bulletList" && node.type !== "orderedList") return [];
    const start = Number(node.attrs?.start || 1);
    return (node.content || []).filter(item => item.type === "listItem").flatMap((item, index) => {
      const paragraphs = (item.content || []).filter(block => block.type === "paragraph");
      const prefix = node.type === "bulletList" ? "• " : `${start + index}. `;
      return [prefix + paragraphs.map(inline).join("\n")];
    });
  }).join("\n");
}
