"use client";

import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { quoteTextDocument, quoteTextFromDocument } from "@/lib/quote-rich-text";

export default function QuoteInlineEditor({ label, value, change, done }: {
  label: string;
  value: string;
  change: (value: string) => void;
  done: () => void;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit.configure({
      heading: false, code: false, codeBlock: false, blockquote: false,
      horizontalRule: false, strike: false, link: false, underline: false,
      dropcursor: false,
      bulletList: { HTMLAttributes: {} },
    })],
    editorProps: {
      attributes: { "aria-label": label, role: "textbox", "aria-multiline": "true" },
      transformPastedHTML: () => "",
      handleDOMEvents: {
        paste(view, event) {
          const plain = event.clipboardData?.getData("text/plain");
          if (plain === undefined) return false;
          event.preventDefault();
          if (plain) view.pasteText(plain);
          return true;
        },
      },
      handleKeyDown(_view, event) {
        if (event.key !== "Escape") return false;
        done();
        return true;
      },
    },
    content: quoteTextDocument(value),
    autofocus: "end",
    onUpdate: ({ editor }) => change(quoteTextFromDocument(editor.getJSON())),
  });
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor?.isActive("bold"), italic: editor?.isActive("italic"),
      bullets: editor?.isActive("bulletList"), numbers: editor?.isActive("orderedList"),
      undo: editor?.can().undo(), redo: editor?.can().redo(),
    }),
  });
  if (!editor) return <p role="status">Opening editor…</p>;
  const actions = [
    ["Bold", state?.bold, () => editor.chain().focus().toggleBold().run()],
    ["Italic", state?.italic, () => editor.chain().focus().toggleItalic().run()],
    ["Bullets", state?.bullets, () => editor.chain().focus().toggleBulletList().run()],
    ["Numbering", state?.numbers, () => editor.chain().focus().toggleOrderedList().run()],
  ] as const;
  return <div className="quote-rich-edit">
    <div className="quote-rich-tools" role="group" aria-label={`${label} formatting`}>
      {actions.map(([name, active, run]) => <button key={name} type="button" aria-pressed={Boolean(active)}
        onMouseDown={event => event.preventDefault()} onClick={run}>{name}</button>)}
      <button type="button" disabled={!state?.undo} onClick={() => editor.chain().focus().undo().run()}>Undo</button>
      <button type="button" disabled={!state?.redo} onClick={() => editor.chain().focus().redo().run()}>Redo</button>
    </div>
    <EditorContent editor={editor} />
    <button type="button" className="text-button" onClick={done}>Done</button>
  </div>;
}
