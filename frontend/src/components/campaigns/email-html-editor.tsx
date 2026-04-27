import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyle } from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import { useEffect, useState, useRef } from 'react';
import { EditorToolbar } from './editor-toolbar';

interface Props {
  value: string;
  onChange: (html: string) => void;
}

export function EmailHtmlEditor({ value, onChange }: Props) {
  const [mode, setMode] = useState<'visual' | 'source'>('visual');
  const [sourceValue, setSourceValue] = useState(value);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Link.configure({ openOnClick: false }),
      Image,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TextStyle,
      Color,
    ],
    content: value,
    onUpdate: ({ editor: e }) => {
      const html = e.getHTML();
      onChange(html);
      setSourceValue(html);
    },
  });

  useEffect(() => {
    if (editor && value !== editor.getHTML() && mode === 'visual') {
      editor.commands.setContent(value, { emitUpdate: false });
    }
    if (mode === 'source') {
      setSourceValue(value);
    }
  }, [value, editor]);

  /** Switch from source mode → visual mode: push source HTML into TipTap. */
  const switchToVisual = () => {
    if (editor) {
      editor.commands.setContent(sourceValue, { emitUpdate: false });
    }
    onChange(sourceValue);
    setMode('visual');
  };

  /** Switch from visual → source: sync TipTap HTML to textarea. */
  const switchToSource = () => {
    if (editor) {
      setSourceValue(editor.getHTML());
    }
    setMode('source');
    // Auto focus textarea
    setTimeout(() => textareaRef.current?.focus(), 100);
  };

  const handleSourceChange = (html: string) => {
    setSourceValue(html);
    onChange(html);
  };

  if (!editor) return null;

  return (
    <div className="border border-border rounded-lg overflow-hidden bg-surface">
      {/* Mode Toggle */}
      <div className="flex items-center justify-between border-b border-border bg-surface-secondary/30 px-3 py-1.5">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => mode === 'source' ? switchToVisual() : null}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              mode === 'visual'
                ? 'bg-primary-600 text-white shadow-sm'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-secondary'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Soạn thảo
            </span>
          </button>
          <button
            type="button"
            onClick={() => mode === 'visual' ? switchToSource() : null}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              mode === 'source'
                ? 'bg-primary-600 text-white shadow-sm'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-secondary'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
              </svg>
              HTML Code
            </span>
          </button>
        </div>

        {mode === 'source' && (
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-text-secondary bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">
              Paste HTML template ở đây
            </span>
          </div>
        )}
      </div>

      {/* Visual Editor */}
      {mode === 'visual' && (
        <>
          <EditorToolbar editor={editor} />
          <EditorContent
            editor={editor}
            className="prose prose-sm max-w-none p-4 min-h-[300px] text-text-primary [&_.ProseMirror]:outline-none [&_.ProseMirror]:min-h-[280px]"
          />
        </>
      )}

      {/* Source Code Editor */}
      {mode === 'source' && (
        <div className="relative">
          <textarea
            ref={textareaRef}
            value={sourceValue}
            onChange={(e) => handleSourceChange(e.target.value)}
            spellCheck={false}
            className="w-full min-h-[400px] p-4 text-sm font-mono bg-[#1e1e2e] text-[#cdd6f4] border-0 outline-none resize-y"
            style={{ tabSize: 2 }}
            placeholder="Paste mã HTML email template vào đây..."
          />
          {/* Preview button */}
          <div className="absolute top-3 right-3">
            <button
              type="button"
              onClick={() => {
                const win = window.open('', '_blank', 'width=650,height=800');
                if (win) {
                  win.document.write(sourceValue);
                  win.document.close();
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 text-white/70 text-xs font-medium hover:bg-white/20 hover:text-white transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
              </svg>
              Preview
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
