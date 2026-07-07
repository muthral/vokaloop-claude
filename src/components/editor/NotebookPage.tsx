// src/components/editor/NotebookPage.tsx
import { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
}

function getDefaultContent(mode: NotebookMode) {
  const block = (word = '', audioType = mode === 'translation' ? 'translation' : mode === 'custom' ? 'custom' : 'vocabulary') =>
    ({ type: 'audioBlock', attrs: { word, audioType } });

  if (mode === 'translation') {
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
  // 2 spasi di depan
  content.push({ type: 'text', text: '  ' });
  blocks.forEach((b, i) => {
  content.push(b);
  if (i < blocks.length - 1) {
    // 3 spasi antar blok
    content.push({ type: 'text', text: '   ' });
  }
});
// 2 spasi di belakang
content.push({ type: 'text', text: '  ' });
  return { type: 'doc', content: [{ type: 'paragraph', content }] };
}

export default function NotebookPage({ notebookId, userId, onBack, onSavePrompt, isPremium = false, onUpgrade, onPlay }: NotebookPageProps) {
  const { loadNotebooks, updateNotebook, createNotebook, notebooks } = useNotebook(userId || undefined);
  const [notebook, setNotebook] = useState<Notebook | null>(null);
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState<NotebookMode>('vocabulary');
  const [content, setContent] = useState<any>(getDefaultContent('vocabulary'));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!notebookId) {
      setTitle('Untitled Notebook');
      setMode('vocabulary');
      setContent(getDefaultContent('vocabulary'));
      setNotebook(null);
      return;
    }
    const found = notebooks.find((nb) => nb.id === notebookId);
    if (found) {
      setNotebook(found);
      setTitle(found.title);
      setMode(found.mode);
      setContent(found.content || getDefaultContent(found.mode));
    } else {
      loadNotebooks();
    }
  }, [notebookId, notebooks, loadNotebooks]);

  const handleModeChange = (newMode: NotebookMode) => {
    if (newMode === 'custom' && !isPremium) { onUpgrade?.(); return; }
    setMode(newMode);
    setContent(getDefaultContent(newMode));
  };

  const save = useCallback(async () => {
    if (saving) return; setSaving(true);
    try {
      if (notebook) await updateNotebook(notebook.id, { title, content, mode });
      else { const nb = await createNotebook(title, mode); setNotebook(nb); await updateNotebook(nb.id, { title, content, mode }); }
    } catch { /* fail silently */ }
    finally { setSaving(false); }
  }, [notebook, title, content, mode, updateNotebook, createNotebook, saving]);

  useEffect(() => { const timer = setTimeout(save, 2000); return () => clearTimeout(timer); }, [title, content, mode]);

  const words = parseAudioBlocks(content);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onBack}><ArrowLeft className="h-5 w-5" /></Button>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} className="text-xl font-bold border-none shadow-none bg-transparent px-1 h-auto" placeholder="Notebook title" />
        </div>
        <div className="flex items-center gap-2">
          <Select value={mode} onValueChange={(v) => handleModeChange(v as NotebookMode)}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="vocabulary">Vocabulary Loop</SelectItem>
              <SelectItem value="translation">Vocab + Translation</SelectItem>
              <SelectItem value="custom" disabled={!isPremium}>Custom Loop {!isPremium && '⭐'}</SelectItem>
            </SelectContent>
          </Select>
          {notebook && (
            <Button size="sm" onClick={() => onPlay(words)}>
              <Play className="h-4 w-4 mr-1" /> Play
            </Button>
          )}
          {!userId && <Button size="sm" variant="secondary" onClick={onSavePrompt}>Sign in to save</Button>}
          <span className="text-xs text-muted-foreground">{saving ? 'Saving...' : userId ? 'Saved' : 'Saved locally'}</span>
        </div>
      </div>

      <NotebookEditor content={content} onChange={setContent} mode={mode} />
    </div>
  );
}