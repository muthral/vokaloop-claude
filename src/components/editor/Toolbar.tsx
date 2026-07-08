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
  { code: 'de-DE', label: 'Deutsch' },
  { code: 'zh-CN', label: '中文' },
  { code: 'ja-JP', label: '日本語' },
  { code: 'id-ID', label: 'Indonesia' },
  { code: 'es-ES', label: 'Español' },
  { code: 'fr-FR', label: 'Français' },
  { code: 'it-IT', label: 'Italiano' },
  { code: 'ru-RU', label: 'Русский' },
  { code: 'ar-SA', label: 'العربية' },
  { code: 'ko-KR', label: '한국어' },
  { code: 'pt-BR', label: 'Português' },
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
  const [showLangPicker, setShowLangPicker] = useState(false);

  const updateAllBlocksOfType = useCallback(
    (type: string, lang: string) => {
      if (!editor) return;
      editor.state.doc.descendants((node, pos) => {
        if (node.type.name === 'audioBlock' && node.attrs.audioType === type) {
          editor.commands.updateAttributes('audioBlock', { lang });
        }
      });
    },
    [editor]
  );

  if (!editor) return null;

  const insertWithLang = (audioType: string) => {
    if (mode === 'custom') {
      setShowLangPicker(true);
    } else if (mode === 'translate') {
      editor.chain().focus().insertAudioBlock(audioType, audioType === 'translation' ? targetLang : sourceLang).run();
    } else {
      editor.chain().focus().insertAudioBlock(audioType, globalLang).run();
    }
  };

  const handleCustomLangSelect = (lang: string) => {
    editor.chain().focus().insertAudioBlock('custom', lang).run();
    setShowLangPicker(false);
  };

  const handleGlobalLangChange = (v: string) => {
    onGlobalLangChange?.(v);
    if (mode === 'focus') {
      updateAllBlocksOfType('vocabulary', v);
    }
  };

  const handleSourceLangChange = (v: string) => {
    onSourceLangChange?.(v);
    updateAllBlocksOfType('vocabulary', v);
  };

  const handleTargetLangChange = (v: string) => {
    onTargetLangChange?.(v);
    updateAllBlocksOfType('translation', v);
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

      {/* Focus Mode */}
      {mode === 'focus' && (
        <>
          <Button variant="outline" size="sm" onClick={() => insertWithLang('vocabulary')} className="text-xs dark:border-[#5a4a3a] dark:text-gray-300 dark:hover:bg-[#3a2f28]">
            <Plus className="h-3 w-3 mr-1" /> Vocab
          </Button>
          <Select value={globalLang} onValueChange={(v) => handleGlobalLangChange(v || 'en-US')}>
            <SelectTrigger className="w-28 h-8 text-xs ml-1"><SelectValue /></SelectTrigger>
            <SelectContent>{LANGUAGES.map((l) => <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>)}</SelectContent>
          </Select>
        </>
      )}

      {/* Translate Mode */}
      {mode === 'translate' && (
        <>
          <Button variant="outline" size="sm" onClick={() => insertWithLang('vocabulary')} className="text-xs border-blue-300 text-blue-700 dark:border-blue-700 dark:text-blue-300">
            <Plus className="h-3 w-3 mr-1" /> Source
          </Button>
          <Button variant="outline" size="sm" onClick={() => insertWithLang('translation')} className="text-xs border-green-300 text-green-700 dark:border-green-700 dark:text-green-300">
            <Plus className="h-3 w-3 mr-1" /> Translation
          </Button>
          <Select value={sourceLang} onValueChange={(v) => handleSourceLangChange(v || 'en-US')}>
            <SelectTrigger className="w-28 h-8 text-xs ml-1"><SelectValue /></SelectTrigger>
            <SelectContent>{LANGUAGES.map((l) => <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>)}</SelectContent>
          </Select>
          <span className="text-xs text-muted-foreground">→</span>
          <Select value={targetLang} onValueChange={(v) => handleTargetLangChange(v || 'id-ID')}>
            <SelectTrigger className="w-28 h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>{LANGUAGES.map((l) => <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>)}</SelectContent>
          </Select>
        </>
      )}

      {/* Custom Mode */}
      {mode === 'custom' && (
        <>
          <Button variant="outline" size="sm" onClick={() => setShowLangPicker(!showLangPicker)} className="text-xs dark:border-[#5a4a3a] dark:text-gray-300 dark:hover:bg-[#3a2f28]">
            <Plus className="h-3 w-3 mr-1" /> Vocab
          </Button>
          {showLangPicker && (
            <div className="flex gap-1 ml-1">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  onClick={() => handleCustomLangSelect(l.code)}
                  className="text-xs px-2 py-1 rounded border hover:bg-muted"
                  title={l.label}
                >
                  {l.label}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}