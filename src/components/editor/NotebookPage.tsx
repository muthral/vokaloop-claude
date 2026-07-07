// src/components/editor/NotebookPage.tsx
import { useState, useEffect, useCallback } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useNotebook } from '@/hooks/useNotebook';
import { useSpeechPlayer } from '@/hooks/useSpeechPlayer';
import { useWakeLock } from '@/hooks/useWakeLock';
import { parseAudioBlocks } from '@/utils/parseAudioBlocks';
import NotebookEditor from './NotebookEditor';
import PlaybackControls from '@/components/player/PlaybackControls';
import CurrentWord from '@/components/player/CurrentWord';
import Progress from '@/components/player/Progress';
import SettingsPanel from '@/components/SettingsPanel';
import PremiumBanner from '@/components/premium/PremiumBanner';
import type { Notebook, NotebookMode } from '@/types';

interface NotebookPageProps {
  notebookId: string | null;
  userId: string;
  onBack: () => void;
  onSavePrompt: () => void;
  isPremium?: boolean;
  onUpgrade?: () => void;
}

function getDefaultContent(mode: NotebookMode) {
  const block = (word = '', audioType = 'vocabulary') => ({ type: 'audioBlock', attrs: { word, audioType } });
  const blocks = mode === 'translation'
    ? [block('', 'vocabulary'), block('', 'translation'), block('', 'vocabulary'), block('', 'translation'), block('', 'vocabulary'), block('', 'translation'), block('', 'vocabulary'), block('', 'translation'), block('', 'vocabulary'), block('', 'translation')]
    : mode === 'custom'
    ? [block('', 'custom'), block('', 'custom'), block('', 'custom'), block('', 'custom'), block('', 'custom')]
    : [block('', 'vocabulary'), block('', 'vocabulary'), block('', 'vocabulary'), block('', 'vocabulary'), block('', 'vocabulary')];

  const content: any[] = [];
  blocks.forEach((b, i) => { content.push(b); if (i < blocks.length - 1) content.push({ type: 'text', text: ' ' }); });

  return { type: 'doc', content: [{ type: 'paragraph', content }] };
}

export default function NotebookPage({ notebookId, userId, onBack, onSavePrompt, isPremium = false, onUpgrade }: NotebookPageProps) {
  const { loadNotebooks, updateNotebook, createNotebook, notebooks } = useNotebook(userId || undefined);
  const [notebook, setNotebook] = useState<Notebook | null>(null);
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState<NotebookMode>('vocabulary');
  const [content, setContent] = useState<any>(getDefaultContent('vocabulary'));
  const [saving, setSaving] = useState(false);

  const words = parseAudioBlocks(content);
  const player = useSpeechPlayer(words);
  useWakeLock(player.status);

  useEffect(() => {
    if (!notebookId) { setTitle('Untitled Notebook'); setMode('vocabulary'); setContent(getDefaultContent('vocabulary')); setNotebook(null); return; }
    const found = notebooks.find((nb) => nb.id === notebookId);
    if (found) { setNotebook(found); setTitle(found.title); setMode(found.mode); setContent(found.content || getDefaultContent(found.mode)); }
    else loadNotebooks();
  }, [notebookId, notebooks, loadNotebooks]);

  const handleModeChange = (newMode: NotebookMode) => {
    if (newMode === 'custom' && !isPremium) { onUpgrade?.(); return; }
    setMode(newMode); setContent(getDefaultContent(newMode));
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

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable) return;
    if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); if (player.status === 'idle') player.play(); else if (player.status === 'playing') player.pause(); else if (player.status === 'paused') player.resume(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); player.previous(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); player.next(); }
    else if (e.key === 'Escape') { e.preventDefault(); player.stop(); }
  }, [player]);

  useEffect(() => { window.addEventListener('keydown', handleKeyDown); return () => window.removeEventListener('keydown', handleKeyDown); }, [handleKeyDown]);

  return (
    <div className="space-y-4">
      {!isPremium && <PremiumBanner onUpgrade={onUpgrade || (() => {})} />}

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
              <SelectItem value="custom" disabled={!isPremium}>Custom Loop {!isPremium && '(Premium)'}</SelectItem>
            </SelectContent>
          </Select>
          {!userId && <Button size="sm" variant="secondary" onClick={onSavePrompt}>Sign in to save</Button>}
          <span className="text-xs text-muted-foreground">{saving ? 'Saving...' : userId ? 'Saved to cloud' : 'Saved locally'}</span>
        </div>
      </div>

      <NotebookEditor content={content} onChange={setContent} mode={mode} />

      <div className="border rounded-lg p-4 space-y-3 bg-muted/30">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Player</span>
          <span className="text-xs text-muted-foreground">{words.length} audio blocks</span>
        </div>
        <PlaybackControls status={player.status} onPlay={player.play} onPause={player.pause} onResume={player.resume} onStop={player.stop} onPrevious={player.previous} onNext={player.next} />
        <CurrentWord word={player.currentWord} />
        <Progress currentIndex={player.currentIndex} totalWords={words.length} />
        <SettingsPanel settings={player.settings} updateSettings={player.updateSettings} isPremium={isPremium} onUpgrade={onUpgrade} sleepRemaining={player.sleepRemaining} />
      </div>
    </div>
  );
}