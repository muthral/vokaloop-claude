// src/App.tsx
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { parseVocabulary } from '@/utils/parser';
import { useSpeechPlayer } from '@/hooks/useSpeechPlayer';
import { useWakeLock } from '@/hooks/useWakeLock';
import { Button } from '@/components/ui/button';
import PlaybackControls from '@/components/player/PlaybackControls';
import CurrentWord from '@/components/player/CurrentWord';
import Progress from '@/components/player/Progress';
import SettingsPanel from '@/components/SettingsPanel';
import AuthModal from '@/components/AuthModal';
import LibraryPage from '@/components/library/LibraryPage';
import NotebookPage from '@/components/editor/NotebookPage';
import SharedNotebookPage from '@/pages/SharedNotebookPage';
import DarkModeToggle from '@/components/DarkModeToggle';

type Page = 'player' | 'library' | 'editor' | 'shared';

export default function App() {
  const { user, loading, signOut } = useAuth();
  const [vocabText, setVocabText] = useState('');
  const [showAuth, setShowAuth] = useState(false);
  const [page, setPage] = useState<Page>('player');
  const [activeNotebookId, setActiveNotebookId] = useState<string | null>(null);
  const [sharedNotebookId, setSharedNotebookId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shareId = params.get('share');
    if (shareId) { setSharedNotebookId(shareId); setPage('shared'); }
  }, []);

  const words = parseVocabulary(vocabText);
  const { play, pause, resume, stop, next, previous, currentIndex, currentWord, status, settings, updateSettings } = useSpeechPlayer(words);
  useWakeLock(status);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable) return;
    if (e.key === ' ') { e.preventDefault(); if (status === 'idle') play(); else if (status === 'playing') pause(); else if (status === 'paused') resume(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); previous(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    else if (e.key === 'Escape') { e.preventDefault(); stop(); }
  }, [status, play, pause, resume, previous, next, stop]);

  useEffect(() => { window.addEventListener('keydown', handleKeyDown); return () => window.removeEventListener('keydown', handleKeyDown); }, [handleKeyDown]);

  if (loading) return <main className="min-h-screen flex items-center justify-center"><p className="text-muted-foreground">Loading...</p></main>;

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-bold">LingoLoop</h1>
            <DarkModeToggle />
          </div>
          <div className="flex items-center gap-3">
            {page !== 'library' && page !== 'shared' && <Button variant="link" onClick={() => setPage('library')}>Library</Button>}
            {user ? (
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">{user.username || user.email}</span>
                <Button variant="link" size="sm" className="text-destructive" onClick={signOut}>Logout</Button>
              </div>
            ) : (
              <Button variant="link" size="sm" onClick={() => setShowAuth(true)}>Sign In</Button>
            )}
          </div>
        </div>

        {page === 'shared' && sharedNotebookId ? (
          <SharedNotebookPage shareId={sharedNotebookId} onSave={(id) => { if (!user) setShowAuth(true); else { setActiveNotebookId(id); setPage('library'); } }} onClose={() => setPage('player')} />
        ) : page === 'library' ? (
          <LibraryPage userId={user?.id ?? ''} onPlayNotebook={(id) => { setActiveNotebookId(id); setPage('editor'); }} onEditNotebook={(id) => { setActiveNotebookId(id); setPage('editor'); }} onClose={() => setPage('player')} />
        ) : page === 'editor' ? (
          <NotebookPage notebookId={activeNotebookId} userId={user?.id ?? ''} onBack={() => setPage('library')} onSavePrompt={() => setShowAuth(true)} />
        ) : (
          <>
            <Button variant="outline" className="w-full border-dashed" onClick={() => { setActiveNotebookId(null); setPage('editor'); }}>+ New Notebook</Button>
            <textarea className="w-full min-h-[200px] p-4 rounded-lg border resize-y" value={vocabText} onChange={(e) => setVocabText(e.target.value)} placeholder="Enter one vocabulary item per line." />
            <PlaybackControls status={status} onPlay={play} onPause={pause} onResume={resume} onStop={stop} onPrevious={previous} onNext={next} />
            <CurrentWord word={currentWord} />
            <Progress currentIndex={currentIndex} totalWords={words.length} />
            <SettingsPanel settings={settings} updateSettings={updateSettings} />
          </>
        )}
      </div>
      <AuthModal isOpen={showAuth} onClose={() => setShowAuth(false)} />
    </main>
  );
}