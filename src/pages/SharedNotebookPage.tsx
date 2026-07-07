// src/pages/SharedNotebookPage.tsx
import { useEffect, useState } from 'react';
import { ArrowLeft, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import * as notebookService from '@/services/notebook';
import { useSpeechPlayer } from '@/hooks/useSpeechPlayer';
import { useWakeLock } from '@/hooks/useWakeLock';
import { parseAudioBlocks } from '@/utils/parseAudioBlocks';
import PlaybackControls from '@/components/player/PlaybackControls';
import CurrentWord from '@/components/player/CurrentWord';
import Progress from '@/components/player/Progress';
import SettingsPanel from '@/components/SettingsPanel';
import type { Notebook } from '@/types';

interface SharedNotebookPageProps {
  shareId: string;
  onSave: (notebookId: string) => void;
  onClose: () => void;
}

export default function SharedNotebookPage({ shareId, onSave, onClose }: SharedNotebookPageProps) {
  const [notebook, setNotebook] = useState<Notebook | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    notebookService.fetchNotebookByShareId(shareId).then(setNotebook).catch(() => setError('Notebook not found.')).finally(() => setLoading(false));
  }, [shareId]);

  const words = notebook ? parseAudioBlocks(notebook.content) : [];
  const player = useSpeechPlayer(words);
  useWakeLock(player.status);

  if (loading) return <div className="flex items-center justify-center py-20"><p className="text-muted-foreground">Loading...</p></div>;
  if (error || !notebook) return <div className="flex flex-col items-center justify-center py-20 space-y-4"><p className="text-muted-foreground">{error}</p><Button variant="link" onClick={onClose}>Go back</Button></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onClose}><ArrowLeft className="h-5 w-5" /></Button>
          <div><h2 className="text-xl font-bold">{notebook.title}</h2><p className="text-xs text-muted-foreground">Shared notebook • Read only</p></div>
        </div>
        <Button onClick={() => onSave(notebook.id)}><Download className="h-4 w-4 mr-1" /> Save to Library</Button>
      </div>
      <div className="border rounded-lg p-4 space-y-3 bg-muted/30">
        <div className="flex items-center justify-between"><span className="text-sm font-medium">Player</span><span className="text-xs text-muted-foreground">{words.length} audio blocks</span></div>
        <PlaybackControls status={player.status} onPlay={player.play} onPause={player.pause} onResume={player.resume} onStop={player.stop} onPrevious={player.previous} onNext={player.next} />
        <CurrentWord word={player.currentWord} />
        <Progress currentIndex={player.currentIndex} totalWords={words.length} />
        <SettingsPanel settings={player.settings} updateSettings={player.updateSettings} />
      </div>
    </div>
  );
}