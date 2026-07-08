// src/components/editor/NotebookPage.tsx
import { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useNotebook } from '@/hooks/useNotebook';
import { parseAudioBlocks } from '@/utils/parseAudioBlocks';
import NotebookEditor from './NotebookEditor';
import type { Notebook, NotebookMode } from '@/types';

interface NotebookPageProps {
  notebookId: string | null;
  userId: string;
  onBack: () => void;
  onSavePrompt: () => void;
  isPremium?: boolean;
  onUpgrade?: () => void;
  onPlay: (words: string[]) => void;
  onNotebookCreated?: (id: string) => void;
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

function getDefaultContent(mode: NotebookMode) {
  const block = (word = '', audioType = 'vocabulary') =>
    ({ type: 'audioBlock', attrs: { word, audioType } });

  if (mode === 'translate') {
    const pairs: any[] = [];
    for (let i = 0; i < 5; i++) {
      pairs.push({ type: 'audioBlock', attrs: { word: '', audioType: 'vocabulary' } });
      pairs.push({ type: 'text', text: ' — ' });
      pairs.push({ type: 'audioBlock', attrs: { word: '', audioType: 'translation' } });
      if (i < 4) pairs.push({ type: 'text', text: '   ' });
    }
    return { type: 'doc', content: [{ type: 'paragraph', content: pairs }] };
  }

  const blocks = Array.from({ length: 5 }, () => block());
  const content: any[] = [];
  content.push({ type: 'text', text: '  ' });
  blocks.forEach((b, i) => {
    content.push(b);
    if (i < blocks.length - 1) content.push({ type: 'text', text: '   ' });
  });
  content.push({ type: 'text', text: '  ' });

  return { type: 'doc', content: [{ type: 'paragraph', content }] };
}

export default function NotebookPage({
  notebookId,
  userId,
  onBack,
  onSavePrompt,
  isPremium = false,
  onUpgrade,
  onPlay,
  onNotebookCreated,
}: NotebookPageProps) {
  const { loadNotebooks, updateNotebook, createNotebook, notebooks } = useNotebook(userId || undefined);
  const [notebook, setNotebook] = useState<Notebook | null>(null);
  const [title, setTitle] = useState('Untitled Notebook');
  const [mode, setMode] = useState<NotebookMode>('focus');
  const [content, setContent] = useState<any>(getDefaultContent('focus'));
  const [sourceLang, setSourceLang] = useState('en-US');
  const [targetLang, setTargetLang] = useState('id-ID');
  const [globalLang, setGlobalLang] = useState('en-US');
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Panggil loadNotebooks sekali saat mount
  useEffect(() => {
    loadNotebooks();
  }, []); // hanya sekali

  // Inisialisasi data notebook
  useEffect(() => {
    if (!notebookId) {
      // Membuat notebook baru
      setTitle('Untitled Notebook');
      setMode('focus');
      setContent(getDefaultContent('focus'));
      setNotebook(null);
      setLoaded(true);
      return;
    }

    const found = notebooks.find((nb) => nb.id === notebookId);
    if (found) {
      setNotebook(found);
      setTitle(found.title);
      setMode(found.mode);
      setSourceLang(found.sourceLang || 'en-US');
      setTargetLang(found.targetLang || 'id-ID');
      setContent(found.content || getDefaultContent(found.mode));
      setLoaded(true);
    } else if (notebooks.length > 0) {
      // Hanya panggil onBack jika benar-benar tidak ada dan daftar sudah dimuat
      onBack();
    }
  }, [notebookId, notebooks, onBack]);

  const handleModeChange = (newMode: NotebookMode) => {
    if (newMode === 'custom' && !isPremium) {
      onUpgrade?.();
      return;
    }
    setMode(newMode);
    setContent(getDefaultContent(newMode));
  };

  const save = useCallback(async () => {
    if (saving || !loaded) return;
    setSaving(true);
    try {
      const updates = { title, content, mode, sourceLang, targetLang } as any;
      if (notebook) {
        await updateNotebook(notebook.id, updates);
      } else {
        const nb = await createNotebook(title, mode);
        setNotebook(nb);
        onNotebookCreated?.(nb.id); // ⬅️ beri tahu parent
        await updateNotebook(nb.id, updates);
      }
    } catch (err) {
      console.error('Save failed:', err);
    } finally {
      setSaving(false);
    }
  }, [saving, loaded, notebook, title, content, mode, sourceLang, targetLang, updateNotebook, createNotebook, onNotebookCreated]);

  // Auto-save setiap 2 detik jika ada perubahan
  useEffect(() => {
    if (!loaded) return;
    const timer = setTimeout(save, 2000);
    return () => clearTimeout(timer);
  }, [title, content, mode, sourceLang, targetLang, save, loaded]);

  const words = parseAudioBlocks(content);
  const modeLabel = mode === 'focus' ? 'Focus' : mode === 'translate' ? 'Translate' : 'Custom';

  if (!loaded) {
    return <div className="text-center py-8 text-muted-foreground">Loading...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onBack}><ArrowLeft className="h-5 w-5" /></Button>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="text-xl font-bold bg-transparent border-b border-gray-300 dark:border-gray-600 outline-none px-1 py-0.5 w-full max-w-[300px] text-foreground"
            placeholder="Notebook title"
            spellCheck={false}
          />
        </div>
        <div className="flex items-center gap-2">
          <Select value={mode} onValueChange={(v) => handleModeChange(v as NotebookMode)}>
            <SelectTrigger className="w-36"><SelectValue>{modeLabel}</SelectValue></SelectTrigger>
            <SelectContent>
              <SelectItem value="focus">Focus</SelectItem>
              <SelectItem value="translate">Translate</SelectItem>
              <SelectItem value="custom" disabled={!isPremium}>Custom {!isPremium && '⭐'}</SelectItem>
            </SelectContent>
          </Select>

          {mode === 'translate' && (
            <div className="flex items-center gap-1">
              <Select value={sourceLang} onValueChange={(v) => setSourceLang(v || 'en-US')}>
                <SelectTrigger className="w-28 h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>{LANGUAGES.map((l) => <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>)}</SelectContent>
              </Select>
              <span className="text-xs text-muted-foreground">→</span>
              <Select value={targetLang} onValueChange={(v) => setTargetLang(v || 'id-ID')}>
                <SelectTrigger className="w-28 h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>{LANGUAGES.map((l) => <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}

          {notebook && (
            <Button size="sm" onClick={() => onPlay(words)}>
              <Play className="h-4 w-4 mr-1" /> Play
            </Button>
          )}
          {!userId && <Button size="sm" variant="secondary" onClick={onSavePrompt}>Sign in to save</Button>}
          <span className="text-xs text-muted-foreground">{saving ? 'Saving...' : userId ? 'Saved' : 'Saved locally'}</span>
        </div>
      </div>

      <NotebookEditor
        content={content}
        onChange={setContent}
        mode={mode}
        sourceLang={sourceLang}
        targetLang={targetLang}
        onSourceLangChange={setSourceLang}
        onTargetLangChange={setTargetLang}
        globalLang={globalLang}
        onGlobalLangChange={setGlobalLang}
      />
    </div>
  );
}