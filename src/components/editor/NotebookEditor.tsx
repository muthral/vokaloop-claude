// src/components/editor/NotebookEditor.tsx
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import { AudioBlock } from './AudioBlock';
import Toolbar from './Toolbar';

interface NotebookEditorProps {
  content: any;
  onChange: (json: any) => void;
  editable?: boolean;
  lang?: string;
  mode?: 'vocabulary' | 'translation' | 'custom';
}

export default function NotebookEditor({ content, onChange, editable = true, mode = 'vocabulary' }: NotebookEditorProps) {
  const editor = useEditor({
    extensions: [StarterKit, Placeholder.configure({ placeholder: 'Start writing...' }), AudioBlock],
    content,
    editable,
    onUpdate: ({ editor }) => onChange(editor.getJSON()),
    editorProps: {
      attributes: {
        class: 'prose prose-sm max-w-none p-4 min-h-[300px] focus:outline-none leading-[32px] pt-[0px]',
      },
    },
  });

  return (
    <div className="border rounded-lg overflow-hidden">
      {editable && <Toolbar editor={editor} mode={mode} />}
      <div className="max-h-[60vh] overflow-y-auto paper-lines bg-[#fdf6e3] dark:bg-[#1e1b18]">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}