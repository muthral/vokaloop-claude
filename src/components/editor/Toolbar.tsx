// src/components/editor/Toolbar.tsx
import { Bold, Italic, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Editor } from '@tiptap/react';

interface ToolbarProps {
  editor: Editor | null;
  mode?: 'vocabulary' | 'translation' | 'custom';
}

export default function Toolbar({ editor, mode = 'vocabulary' }: ToolbarProps) {
  if (!editor) return null;

  return (
    <div className="flex items-center gap-1 p-2 border-b bg-muted/50 flex-wrap">
      <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleBold().run()} className={editor.isActive('bold') ? 'bg-accent' : ''}>
        <Bold className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleItalic().run()} className={editor.isActive('italic') ? 'bg-accent' : ''}>
        <Italic className="h-4 w-4" />
      </Button>
      <div className="w-px h-6 bg-border mx-1" />

      {mode === 'vocabulary' && (
        <Button variant="outline" size="sm" onClick={() => editor.chain().focus().insertAudioBlock('', 'vocabulary').run()} className="border-rose-300 text-rose-700 hover:bg-rose-50 text-xs">
          <Plus className="h-3 w-3 mr-1" /> Vocab
        </Button>
      )}
      {mode === 'translation' && (
        <>
          <Button variant="outline" size="sm" onClick={() => editor.chain().focus().insertAudioBlock('', 'vocabulary').run()} className="border-rose-300 text-rose-700 hover:bg-rose-50 text-xs">
            <Plus className="h-3 w-3 mr-1" /> Vocab
          </Button>
          <Button variant="outline" size="sm" onClick={() => editor.chain().focus().insertAudioBlock('', 'translation').run()} className="border-blue-300 text-blue-700 hover:bg-blue-50 text-xs">
            <Plus className="h-3 w-3 mr-1" /> Translation
          </Button>
        </>
      )}
      {mode === 'custom' && (
        <Button variant="outline" size="sm" onClick={() => editor.chain().focus().insertAudioBlock('', 'custom').run()} className="border-purple-300 text-purple-700 hover:bg-purple-50 text-xs">
          <Plus className="h-3 w-3 mr-1" /> Block
        </Button>
      )}
    </div>
  );
}