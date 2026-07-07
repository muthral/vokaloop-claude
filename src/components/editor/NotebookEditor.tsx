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

export default function NotebookEditor({ content, onChange, editable = true, lang = 'en-US', mode = 'vocabulary' }: NotebookEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: 'Start writing...' }),
      AudioBlock.extend({
        addNodeView() {
          return ({ node }) => {
            const dom = document.createElement('span');
            dom.setAttribute('data-type', 'audio-block');
            dom.setAttribute('data-word', node.attrs.word || '');
            dom.setAttribute('data-audio-type', node.attrs.audioType || 'vocabulary');
            const type = node.attrs.audioType || 'vocabulary';
            const colors: Record<string, string> = {
              vocabulary: 'bg-rose-50 border-rose-300 text-rose-800',
              translation: 'bg-blue-50 border-blue-300 text-blue-800',
              custom: 'bg-purple-50 border-purple-300 text-purple-800',
            };
            dom.className = `inline-flex items-center gap-1 mx-0.5 border rounded px-2 py-0.5 text-sm cursor-pointer select-none ${colors[type] || colors.vocabulary}`;

            const input = document.createElement('input');
            input.type = 'text';
            input.value = node.attrs.word || '';
            input.className = 'bg-transparent border-none outline-none w-20 text-center text-sm text-inherit';
            input.placeholder = type === 'translation' ? 'translation' : 'word';
            input.addEventListener('click', (e) => e.stopPropagation());
            input.addEventListener('input', (e) => { dom.setAttribute('data-word', (e.target as HTMLInputElement).value); });

            const btn = document.createElement('button');
            btn.innerHTML = '▶';
            btn.className = 'text-current opacity-50 hover:opacity-100 text-xs';
            btn.addEventListener('click', (e) => {
              e.stopPropagation(); e.preventDefault();
              const w = input.value || node.attrs.word || '';
              if (!w) return;
              window.speechSynthesis.cancel();
              const u = new SpeechSynthesisUtterance(w);
              u.lang = lang;
              window.speechSynthesis.speak(u);
            });

            dom.appendChild(input);
            dom.appendChild(btn);
            return { dom };
          };
        },
      }),
    ],
    content,
    editable,
    onUpdate: ({ editor }) => onChange(editor.getJSON()),
    editorProps: { attributes: { class: 'prose prose-sm max-w-none p-4 min-h-[300px] focus:outline-none' } },
  });

  return (
    <div className="border rounded-lg overflow-hidden">
      {editable && <Toolbar editor={editor} mode={mode} />}
      <EditorContent editor={editor} />
    </div>
  );
}