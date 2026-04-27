import { useState } from 'react';
import type { Editor } from '@tiptap/react';
import { PromptDialog } from '../prompt-dialog';

interface Props {
  editor: Editor;
}

function ToolbarButton({ active, onClick, title, children }: {
  active?: boolean; onClick: () => void; title: string; children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`p-1.5 rounded transition-colors ${active ? 'bg-primary-600 text-white' : 'text-text-secondary hover:bg-surface-secondary'}`}
    >
      {children}
    </button>
  );
}

export function EditorToolbar({ editor }: Props) {
  const [promptType, setPromptType] = useState<'link' | 'image' | null>(null);

  const handlePromptConfirm = (url: string) => {
    if (promptType === 'link') {
      editor.chain().focus().setLink({ href: url }).run();
    } else if (promptType === 'image') {
      editor.chain().focus().setImage({ src: url }).run();
    }
    setPromptType(null);
  };

  return (
    <div className="flex flex-wrap items-center gap-0.5 px-3 py-2 border-b border-border bg-surface-secondary">
      <ToolbarButton active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()} title="Bold">
        <span className="font-bold text-sm w-5 h-5 flex items-center justify-center">B</span>
      </ToolbarButton>
      <ToolbarButton active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()} title="Italic">
        <span className="italic text-sm w-5 h-5 flex items-center justify-center">I</span>
      </ToolbarButton>
      <ToolbarButton active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()} title="Strikethrough">
        <span className="line-through text-sm w-5 h-5 flex items-center justify-center">S</span>
      </ToolbarButton>

      <div className="w-px h-5 bg-border mx-1" />

      <ToolbarButton active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} title="Heading">
        <span className="font-bold text-xs w-5 h-5 flex items-center justify-center">H2</span>
      </ToolbarButton>
      <ToolbarButton active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Bullet list">
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
        </svg>
      </ToolbarButton>
      <ToolbarButton active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Ordered list">
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.242 5.992h12m-12 6.003h12m-12 5.999h12M4.117 7.495v-3.75H2.99m1.125 3.75H2.99m1.125 0H4.372m-3.279 7.5h2.25c.621 0 1.125-.504 1.125-1.125 0-.621-.504-1.125-1.125-1.125H2.99" />
        </svg>
      </ToolbarButton>

      <div className="w-px h-5 bg-border mx-1" />

      <ToolbarButton active={editor.isActive({ textAlign: 'left' })} onClick={() => editor.chain().focus().setTextAlign('left').run()} title="Align left">
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h10.5m-10.5 5.25h16.5" />
        </svg>
      </ToolbarButton>
      <ToolbarButton active={editor.isActive({ textAlign: 'center' })} onClick={() => editor.chain().focus().setTextAlign('center').run()} title="Align center">
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M6.75 12h10.5M3.75 17.25h16.5" />
        </svg>
      </ToolbarButton>

      <div className="w-px h-5 bg-border mx-1" />

      <ToolbarButton active={editor.isActive('link')} onClick={() => setPromptType('link')} title="Link">
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m9.86-2.54a4.5 4.5 0 00-1.242-7.244l-4.5-4.5a4.5 4.5 0 00-6.364 6.364L4.34 8.798" />
        </svg>
      </ToolbarButton>
      <ToolbarButton onClick={() => setPromptType('image')} title="Image">
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 21h16.5a1.5 1.5 0 0 0 1.5-1.5V4.5a1.5 1.5 0 0 0-1.5-1.5H3.75a1.5 1.5 0 0 0-1.5 1.5v15a1.5 1.5 0 0 0 1.5 1.5Z" />
        </svg>
      </ToolbarButton>

      <div className="w-px h-5 bg-border mx-1" />

      <input
        type="color"
        title="Text color"
        className="w-6 h-6 rounded cursor-pointer border-0"
        onInput={(e) => editor.chain().focus().setColor((e.target as HTMLInputElement).value).run()}
      />

      <PromptDialog
        open={promptType !== null}
        title={promptType === 'link' ? 'Thêm liên kết' : 'Thêm hình ảnh'}
        label={promptType === 'link' ? 'Nhập URL liên kết' : 'Nhập URL hình ảnh'}
        placeholder="https://"
        confirmLabel={promptType === 'link' ? 'Thêm liên kết' : 'Thêm hình ảnh'}
        onConfirm={handlePromptConfirm}
        onCancel={() => setPromptType(null)}
      />
    </div>
  );
}
