// src/components/editor/Toolbar.tsx
import { useState, useCallback } from 'react';
import { Bold, Italic, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Editor } from '@tiptap/react';

interface ToolbarProps {
  editor: Editor | null;
  mode?: 'focus' | 'translate' | 'custom';
  sourceLang?: string;
  targetLang?: string;
  onSourceLangChange?: (lang: string) => void;
  onTargetLangChange?: (lang: string) => void;
  globalLang?: string;
  onGlobalLangChange?: (lang: string) => void;
}

const LANGUAGES = [
  { code: 'en-US', label: 'English' },
  { code: 'de-DE', label: 'German' },
  { code: 'zh-CN', label: 'Mandarin' },
  { code: 'ja-JP', label: 'Japanese' },
  { code: 'id-ID', label: 'Indonesian' },
  { code: 'es-ES', label: 'Spanish' },
  { code: 'fr-FR', label: 'French' },
  { code: 'it-IT', label: 'Italian' },
  { code: 'ru-RU', label: 'Russian' },
  { code: 'ar-SA', label: 'Arabic' },
  { code: 'ko-KR', label: 'Korean' },
  { code: 'pt-BR', label: 'Portuguese' },
];

export default function Toolbar({
  editor,
  mode = 'focus',
  sourceLang = 'en-US',
  targetLang = 'id-ID',
  onSourceLangChange,
  onTargetLangChange,
  globalLang = 'en-US',
  onGlobalLangChange,
}: ToolbarProps) {
  const [customLang, setCustomLang] = useState('en-US');

  const handleGlobalLangChange = useCallback(
    (v: string) => {
      if (!v || !editor) return;
      onGlobalLangChange?.(v);
      const { state, view } = editor;
      const { tr } = state;
      let changed = false;
      state.doc.descendants((node, pos) => {
        if (node.type.name === 'audioBlock') {
          tr.setNodeAttribute(pos, 'lang', v);
          changed = true;
        }
      });
      if (changed) view.dispatch(tr);
    },
    [editor, onGlobalLangChange]
  );

  const handleSourceLangChange = useCallback(
    (v: string) => {
      if (!v || !editor) return;
      onSourceLangChange?.(v);
      const { state, view } = editor;
      const { tr } = state;
      let changed = false;
      state.doc.descendants((node, pos) => {
        if (node.type.name === 'audioBlock' && node.attrs.audioType === 'vocabulary') {
          tr.setNodeAttribute(pos, 'lang', v);
          changed = true;
        }
      });
      if (changed) view.dispatch(tr);
    },
    [editor, onSourceLangChange]
  );

  const handleTargetLangChange = useCallback(
    (v: string) => {
      if (!v || !editor) return;
      onTargetLangChange?.(v);
      const { state, view } = editor;
      const { tr } = state;
      let changed = false;
      state.doc.descendants((node, pos) => {
        if (node.type.name === 'audioBlock' && node.attrs.audioType === 'translation') {
          tr.setNodeAttribute(pos, 'lang', v);
          changed = true;
        }
      });
      if (changed) view.dispatch(tr);
    },
    [editor, onTargetLangChange]
  );

  if (!editor) return null;

  const insertPair = () => {
    const pairId = `pair-${Date.now()}`;
    editor
      .chain()
      .focus()
      .insertContent([
        { type: 'text', text: ' ' },
        { type: 'audioBlock', attrs: { word: '', audioType: 'vocabulary', lang: sourceLang, pairId } },
        { type: 'text', text: ' ' },
        { type: 'audioBlock', attrs: { word: '', audioType: 'translation', lang: targetLang, pairId } },
        { type: 'text', text: ' ' },
      ])
      .run();
  };

  const insertCustomBlock = () => {
    editor.chain().focus().insertAudioBlock('custom', customLang).run();
  };

  return (
    <div className="flex items-center gap-1 p-2 border-b bg-white/60 dark:bg-[#2a221f] dark:border-[#5a4a3a] flex-wrap">
      <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleBold().run()} className={editor.isActive('bold') ? 'bg-accent' : 'dark:text-gray-300'}>
        <Bold className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleItalic().run()} className={editor.isActive('italic') ? 'bg-accent' : 'dark:text-gray-300'}>
        <Italic className="h-4 w-4" />
      </Button>
      <div className="w-px h-6 bg-border dark:bg-[#5a4a3a] mx-1" />

      {mode === 'focus' && (
        <>
          <Button variant="outline" size="sm" onClick={() => editor.chain().focus().insertAudioBlock('vocabulary', globalLang).run()} className="text-xs dark:border-[#5a4a3a] dark:text-gray-300 dark:hover:bg-[#3a2f28]">
            <Plus className="h-3 w-3 mr-1" /> Vocab
          </Button>
          <Select value={globalLang} onValueChange={(v) => handleGlobalLangChange(v || 'en-US')}>
            <SelectTrigger className="w-28 h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>{LANGUAGES.map((l) => <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>)}</SelectContent>
          </Select>
        </>
      )}

      {mode === 'translate' && (
        <>
          <Button variant="outline" size="sm" onClick={insertPair} className="text-xs border-blue-300 text-blue-700 dark:border-blue-700 dark:text-blue-300">
            <Plus className="h-3 w-3 mr-1" /> Pair
          </Button>
          <Select value={sourceLang} onValueChange={(v) => handleSourceLangChange(v || 'en-US')}>
            <SelectTrigger className="w-28 h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>{LANGUAGES.map((l) => <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>)}</SelectContent>
          </Select>
          <span className="text-xs text-muted-foreground">→</span>
          <Select value={targetLang} onValueChange={(v) => handleTargetLangChange(v || 'id-ID')}>
            <SelectTrigger className="w-28 h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>{LANGUAGES.map((l) => <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>)}</SelectContent>
          </Select>
        </>
      )}

      {mode === 'custom' && (
        <>
          <Select value={customLang} onValueChange={(v) => setCustomLang(v || 'en-US')}>
            <SelectTrigger className="w-28 h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>{LANGUAGES.map((l) => <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>)}</SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={insertCustomBlock} className="text-xs dark:border-[#5a4a3a] dark:text-gray-300 dark:hover:bg-[#3a2f28]">
            <Plus className="h-3 w-3 mr-1" /> Vocab
          </Button>
        </>
      )}
    </div>
  );
}