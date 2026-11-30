"use client";

import React, { useEffect, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import LinkExtension from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Link as LinkIcon,
  Undo2,
  Redo2,
  Code2,
} from "lucide-react";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
}

export function RichTextEditor({ value, onChange }: RichTextEditorProps) {
  const [htmlMode, setHtmlMode] = useState(false);
  const [linkInputOpen, setLinkInputOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("https://");

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      LinkExtension.configure({
        openOnClick: false,
        HTMLAttributes: {
          rel: "noopener noreferrer nofollow",
          target: "_blank",
        },
      }),
      Placeholder.configure({
        placeholder: "সংবাদের বিস্তারিত বিবরণ এখানে লিখুন...",
      }),
    ],
    content: value,
    immediatelyRender: false,
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML());
    },
    editorProps: {
      attributes: {
        class:
          "article-prose min-h-[280px] max-w-none px-4 py-3 focus:outline-none",
      },
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (value !== editor.getHTML()) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [editor, value]);

  function applyLink(e?: React.SyntheticEvent) {
    e?.preventDefault();
    if (!editor) return;
    const trimmed = linkUrl.trim();
    if (!trimmed || trimmed === "https://") {
      editor.chain().focus().unsetLink().run();
    } else if (/^https?:\/\//i.test(trimmed)) {
      editor.chain().focus().setLink({ href: trimmed }).run();
    }
    setLinkInputOpen(false);
  }

  const toolButtonClass = (active = false) =>
    `rounded-lg p-2 text-slate-700 hover:bg-slate-200 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-700 ${
      active
        ? "bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300"
        : ""
    }`;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-800/80">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            disabled={htmlMode || !editor}
            onClick={() => editor?.chain().focus().toggleBold().run()}
            className={toolButtonClass(editor?.isActive("bold"))}
            title="বোল্ড"
            aria-label="বোল্ড"
          >
            <Bold className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={htmlMode || !editor}
            onClick={() => editor?.chain().focus().toggleItalic().run()}
            className={toolButtonClass(editor?.isActive("italic"))}
            title="ইটালিক"
            aria-label="ইটালিক"
          >
            <Italic className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={htmlMode || !editor}
            onClick={() =>
              editor?.chain().focus().toggleHeading({ level: 2 }).run()
            }
            className={toolButtonClass(
              editor?.isActive("heading", { level: 2 })
            )}
            title="উপ-শিরোনাম H2"
            aria-label="উপ-শিরোনাম H2"
          >
            <Heading2 className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={htmlMode || !editor}
            onClick={() =>
              editor?.chain().focus().toggleHeading({ level: 3 }).run()
            }
            className={toolButtonClass(
              editor?.isActive("heading", { level: 3 })
            )}
            title="উপ-শিরোনাম H3"
            aria-label="উপ-শিরোনাম H3"
          >
            <Heading3 className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={htmlMode || !editor}
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
            className={toolButtonClass(editor?.isActive("bulletList"))}
            title="বুলেট তালিকা"
            aria-label="বুলেট তালিকা"
          >
            <List className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={htmlMode || !editor}
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
            className={toolButtonClass(editor?.isActive("orderedList"))}
            title="নম্বর তালিকা"
            aria-label="নম্বর তালিকা"
          >
            <ListOrdered className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={htmlMode || !editor}
            onClick={() => editor?.chain().focus().toggleBlockquote().run()}
            className={toolButtonClass(editor?.isActive("blockquote"))}
            title="উদ্ধৃতি (Quote)"
            aria-label="উদ্ধৃতি"
          >
            <Quote className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={htmlMode || !editor}
            onClick={() => {
              const current = editor?.getAttributes("link").href || "https://";
              setLinkUrl(current);
              setLinkInputOpen((v) => !v);
            }}
            className={toolButtonClass(editor?.isActive("link"))}
            title="লিংক যোগ করুন"
            aria-label="লিংক যোগ করুন"
          >
            <LinkIcon className="h-4 w-4" aria-hidden="true" />
          </button>

          <span className="mx-1 h-5 w-px bg-slate-300 dark:bg-slate-700" aria-hidden="true" />

          <button
            type="button"
            disabled={htmlMode || !editor}
            onClick={() => editor?.chain().focus().undo().run()}
            className={toolButtonClass()}
            title="পূর্বাবস্থায় ফিরুন"
            aria-label="পূর্বাবস্থায় ফিরুন"
          >
            <Undo2 className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={htmlMode || !editor}
            onClick={() => editor?.chain().focus().redo().run()}
            className={toolButtonClass()}
            title="আবার করুন"
            aria-label="আবার করুন"
          >
            <Redo2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            if (htmlMode && editor) {
              editor.commands.setContent(value);
            }
            setHtmlMode((v) => !v);
          }}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
            htmlMode
              ? "bg-slate-900 text-white dark:bg-orange-600"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          }`}
        >
          <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{htmlMode ? "ভিজ্যুয়াল এডিটর" : "HTML"}</span>
        </button>
      </div>

      {/* Inline link popover bar (no window.prompt) */}
      {linkInputOpen && !htmlMode && (
        <div className="flex flex-wrap items-center gap-2 border-b border-orange-200 bg-orange-50 px-3 py-2 dark:border-orange-800/60 dark:bg-orange-950/40">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyLink();
              }
            }}
            placeholder="https://example.com"
            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          <button
            type="button"
            onClick={applyLink}
            className="rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-bold text-white"
          >
            সেট করুন
          </button>
          <button
            type="button"
            onClick={() => setLinkInputOpen(false)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            বাতিল
          </button>
        </div>
      )}

      {htmlMode ? (
        <textarea
          rows={14}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-slate-950 p-4 font-mono text-xs leading-relaxed text-emerald-300 focus:outline-none"
        />
      ) : (
        <EditorContent editor={editor} />
      )}
    </div>
  );
}
