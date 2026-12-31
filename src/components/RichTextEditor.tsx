'use client';

import { useEffect, useRef, useState } from 'react';
import { sanitizeRichHtml } from '@/lib/sanitizeHtml';

type Props = {
  label: string;
  helperText?: string;
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
};

/**
 * Clean, dependency-free HTML Rich Text Editor with formatting toolbar
 * (Bold, Italic, Underline, H2, H3, Bullet/Numbered Lists, Quote, Link, Clear)
 * and a Visual / HTML Source toggle. Output is sanitized before save and display.
 */
export function RichTextEditor({
  label,
  helperText,
  value,
  onChange,
  placeholder = 'Write detailed overview, departments, treatments, certifications, or experience…',
  minHeight = 200,
}: Props) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [sourceMode, setSourceMode] = useState(false);

  useEffect(() => {
    if (
      !sourceMode &&
      editorRef.current &&
      editorRef.current.innerHTML !== (value || '')
    ) {
      editorRef.current.innerHTML = value || '';
    }
  }, [value, sourceMode]);

  function exec(cmd: string, arg?: string) {
    if (sourceMode || !editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(cmd, false, arg);
    onChange(sanitizeRichHtml(editorRef.current.innerHTML));
  }

  function insertLink() {
    if (sourceMode) return;
    const url = window.prompt('Enter full link URL (https://…):', 'https://');
    if (!url) return;
    const trimmed = url.trim();
    if (
      !trimmed.startsWith('https://') &&
      !trimmed.startsWith('http://') &&
      !trimmed.startsWith('mailto:') &&
      !trimmed.startsWith('/')
    ) {
      return;
    }
    exec('createLink', trimmed);
  }

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-bold uppercase tracking-wider text-slate-800">
          {label}
        </label>
        <div className="flex rounded-full border bg-slate-50 p-0.5 text-[11px] font-semibold" style={{ borderColor: 'var(--cms-border)' }}>
          <button
            type="button"
            onClick={() => setSourceMode(false)}
            className={`rounded-full px-2.5 py-0.5 transition ${
              !sourceMode ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
            }`}
          >
            Visual
          </button>
          <button
            type="button"
            onClick={() => setSourceMode(true)}
            className={`rounded-full px-2.5 py-0.5 transition ${
              sourceMode ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
            }`}
          >
            HTML Source
          </button>
        </div>
      </div>

      {helperText ? (
        <p className="text-xs" style={{ color: 'var(--cms-muted)' }}>
          {helperText}
        </p>
      ) : null}

      <div
        className="overflow-hidden rounded-2xl border bg-white"
        style={{ borderColor: 'var(--cms-border)' }}
      >
        {!sourceMode ? (
          <div
            className="flex flex-wrap items-center gap-1 border-b bg-slate-50 px-2.5 py-1.5 text-xs"
            style={{ borderColor: 'var(--cms-border)' }}
          >
            <button type="button" title="Bold" onClick={() => exec('bold')} className="rounded px-2 py-1 font-bold hover:bg-white">B</button>
            <button type="button" title="Italic" onClick={() => exec('italic')} className="rounded px-2 py-1 italic hover:bg-white">I</button>
            <button type="button" title="Underline" onClick={() => exec('underline')} className="rounded px-2 py-1 underline hover:bg-white">U</button>
            <span className="mx-1 h-4 w-px bg-slate-300" />
            <button type="button" title="Heading 2" onClick={() => exec('formatBlock', '<h2>')} className="rounded px-2 py-1 font-semibold hover:bg-white">H2</button>
            <button type="button" title="Heading 3" onClick={() => exec('formatBlock', '<h3>')} className="rounded px-2 py-1 font-semibold hover:bg-white">H3</button>
            <button type="button" title="Paragraph" onClick={() => exec('formatBlock', '<p>')} className="rounded px-2 py-1 hover:bg-white">P</button>
            <span className="mx-1 h-4 w-px bg-slate-300" />
            <button type="button" title="Bullet list" onClick={() => exec('insertUnorderedList')} className="rounded px-2 py-1 hover:bg-white">• List</button>
            <button type="button" title="Numbered list" onClick={() => exec('insertOrderedList')} className="rounded px-2 py-1 hover:bg-white">1. List</button>
            <button type="button" title="Quote" onClick={() => exec('formatBlock', '<blockquote>')} className="rounded px-2 py-1 hover:bg-white">“Quote”</button>
            <span className="mx-1 h-4 w-px bg-slate-300" />
            <button type="button" title="Insert link" onClick={insertLink} className="rounded px-2 py-1 font-medium text-blue-700 hover:bg-white">Link</button>
            <button type="button" title="Clear formatting" onClick={() => exec('removeFormat')} className="rounded px-2 py-1 text-slate-500 hover:bg-white">Clear</button>
          </div>
        ) : null}

        {sourceMode ? (
          <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onBlur={(e) => onChange(sanitizeRichHtml(e.target.value))}
            placeholder="<h2>About</h2><p>Write clean HTML…</p>"
            style={{ minHeight }}
            className="w-full resize-y bg-slate-950 p-4 font-mono text-xs leading-relaxed text-emerald-200 outline-none"
          />
        ) : (
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            data-placeholder={placeholder}
            onInput={(e) => onChange((e.currentTarget as HTMLDivElement).innerHTML)}
            onBlur={(e) =>
              onChange(sanitizeRichHtml((e.currentTarget as HTMLDivElement).innerHTML))
            }
            style={{ minHeight }}
            className="prose prose-sm max-w-none p-4 text-sm leading-relaxed text-slate-900 outline-none empty:before:text-slate-400 empty:before:content-[attr(data-placeholder)]"
          />
        )}
      </div>
    </div>
  );
}
