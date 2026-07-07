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
    <div className="flex items-center gap-1 p-2 border-b bg-white/60 dark:bg-[#2a221f] dark:border-[#4a3f35] flex-wrap">
      <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleBold().run()} className={editor.isActive('bold') ? 'bg-accent' : 'dark:text-gray-300'}>
        <Bold className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleItalic().run()} className={editor.isActive('italic') ? 'bg-accent' : 'dark:text-gray-300'}>
        <Italic className="h-4 w-4" />
      </Button>
      <div className="w-px h-6 bg-border dark:bg-[#4a3f35] mx-1" />

      <Button variant="outline" size="sm" onClick={() => editor.chain().focus().insertAudioBlock(mode === 'custom' ? 'custom' : 'vocabulary').run()} className="text-xs dark:border-[#4a3f35] dark:text-gray-300 dark:hover:bg-[#3a2f28]">
        <Plus className="h-3 w-3 mr-1" /> Vocab
      </Button>
      {mode === 'translation' && (
        <Button variant="outline" size="sm" onClick={() => editor.chain().focus().insertAudioBlock('translation').run()} className="text-xs dark:border-[#4a3f35] dark:text-gray-300 dark:hover:bg-[#3a2f28]">
          <Plus className="h-3 w-3 mr-1" /> Translation
        </Button>
      )}
    </div>
  );
}