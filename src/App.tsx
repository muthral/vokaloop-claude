// src/App.tsx
import { useState, useEffect, useCallback, useMemo } from 'react';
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
import SharedCollectionPage from '@/pages/SharedCollectionPage';
import ResetPasswordPage from '@/pages/ResetPasswordPage';
import QuizPage from '@/pages/QuizPage';
import DarkModeToggle from '@/components/DarkModeToggle';
import CreateNotebookModal from '@/components/CreateNotebookModal';
import ProfileModal from '@/components/ProfileModal';
import PremiumModal from '@/components/premium/PremiumModal';
import { notebookRepository } from '@/services/notebookRepository';
import { parseAudioBlocks, type AudioWord } from '@/utils/parseAudioBlocks';
import { User } from 'lucide-react';
import type { Notebook, NotebookMode } from '@/types';

type Page = 'player' | 'library' | 'editor' | 'shared' | 'shared-folder' | 'quiz';

const PAGE_PATHS: Record<Page, string> = {
  'player': '/',
  'library': '/library',
  'editor': '/library',
  'shared': '/share',
  'shared-folder': '/folder',
  'quiz': '/quiz',
};

export default function App() {
  const { user, loading, signOut } = useAuth();
  const [vocabText, setVocabText] = useState('');
  const [vocabWords, setVocabWords] = useState<AudioWord[]>([]);
  const [showAuth, setShowAuth] = useState(false);
  const [page, setPage] = useState<Page>(() => {
    const path = window.location.pathname;
    if (path === '/library') return 'library';
    return 'player';
  });
  const [activeNotebookId, setActiveNotebookId] = useState<string | null>(null);
  const [sharedNotebookId, setSharedNotebookId] = useState<string | null>(null);
  const [sharedCollectionId, setSharedCollectionId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [notebookMode, setNotebookMode] = useState<NotebookMode>('focus');
  const [isFromNotebook, setIsFromNotebook] = useState(false);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [pendingTitle, setPendingTitle] = useState('Untitled Notebook');
  const [notebooks, setNotebooks] = useState<Notebook[]>([]);
  const [readingMode, setReadingMode] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [sharedNotebook, setSharedNotebook] = useState<Notebook | null>(null);
  const [showPremium, setShowPremium] = useState(false);
  const [quizNotebook, setQuizNotebook] = useState<Notebook | null>(null);

  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });

  const handleToggleDarkMode = () => {
    document.documentElement.classList.add('no-transitions');
    setDarkMode(!darkMode);
    document.documentElement.classList.toggle('dark');
    localStorage.setItem('theme', !darkMode ? 'dark' : 'light');
    setTimeout(() => {
      document.documentElement.classList.remove('no-transitions');
    }, 50);
  };

  const navigate = useCallback((newPage: Page) => {
    window.history.pushState({}, '', PAGE_PATHS[newPage]);
    setPage(newPage);
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      if (path === '/library') setPage('library');
      else if (path === '/share') setPage('shared');
      else setPage('player');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    notebookRepository.getAll(user?.id).then(setNotebooks).catch(() => setNotebooks([]));
  }, [user?.id]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shareId = params.get('share');
    const folderId = params.get('folder');
    if (folderId) {
      setSharedCollectionId(folderId);
      setPage('shared-folder');
    } else if (shareId) {
      notebookRepository.getByShareId(shareId).then(nb => {
        if (nb) {
          setSharedNotebook(nb);
          setActiveNotebookId(nb.id);
          setReadingMode(true);
          setPage('editor');
        }
      }).catch(console.error);
    }
  }, []);

  const words = useMemo(() => {
    if (isFromNotebook && vocabWords.length > 0) return vocabWords;
    return parseVocabulary(vocabText).map(w => ({ word: w }));
  }, [vocabText, vocabWords, isFromNotebook]);

  const { play, pause, resume, stop, next, previous, currentIndex, currentWord, status, settings, updateSettings, totalPlayTime } = useSpeechPlayer(words);
  useWakeLock(status);

  useEffect(() => {
    if (!user?.is_premium && totalPlayTime > 3600) {
      setShowPremium(true);
      pause();
    }
  }, [totalPlayTime, user?.is_premium]);

  const handleBackToLibrary = useCallback(() => navigate('library'), [navigate]);
  const handleBackToPlayer = useCallback(() => navigate('player'), [navigate]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable) return;
    if (e.key === ' ') { e.preventDefault(); if (status === 'idle') play(); else if (status === 'playing') pause(); else if (status === 'paused') resume(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); previous(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    else if (e.key === 'Escape') { e.preventDefault(); stop(); }
  }, [status, play, pause, resume, previous, next, stop]);

  useEffect(() => { window.addEventListener('keydown', handleKeyDown); return () => window.removeEventListener('keydown', handleKeyDown); }, [handleKeyDown]);

  const handleNewNotebookClick = () => {
    if (!user) {
      const count = notebooks.filter(n => n.user_id === 'guest').length;
      if (count >= 1) {
        setShowLoginPrompt(true);
        return;
      }
    }

    const notebookCount = notebooks.filter(n => n.user_id === (user?.id ?? 'guest')).length;
    if (!user?.is_premium && notebookCount >= 50) {
      setShowPremium(true);
      return;
    }

    setShowCreateModal(true);
  };

  const handleCreateNotebook = async (title: string, mode: NotebookMode) => {
    try {
      const nb = await notebookRepository.create(user?.id, title, mode);
      setNotebooks(prev => [nb, ...prev]);
      setPendingTitle(title);
      setNotebookMode(mode);
      setActiveNotebookId(nb.id);
      setReadingMode(false);
      navigate('editor');
    } catch (err) {
      console.error('Create notebook failed:', err);
    }
  };

  const handlePlayFromLibrary = async (id: string) => {
    const nb = notebooks.find(n => n.id === id);
    if (nb) {
      const blocks = parseAudioBlocks(nb.content);
      setVocabWords(blocks);
      setVocabText(blocks.map(b => b.word).join('\n'));
      setActiveNotebookId(id);
      setIsFromNotebook(true);
      navigate('player');
    }
  };

  const handleClearNotebook = () => {
    setVocabText('');
    setVocabWords([]);
    setIsFromNotebook(false);
    setActiveNotebookId(null);
  };

  const handleNotebookSaved = async (id: string, updates: Partial<Notebook>) => {
    const updated = await notebookRepository.update(id, updates, user?.id);
    setNotebooks(prev => prev.map(n => n.id === id ? { ...n, ...updated } : n));
  };

  const handleNotebookDeleted = (id: string) => {
    setNotebooks(prev => prev.filter(n => n.id !== id));
  };

  const handleNotebookUpdated = (id: string, updates: Partial<Notebook>) => {
    setNotebooks(prev => prev.map(n => n.id === id ? { ...n, ...updates } : n));
  };

  const handleReadNotebook = (id: string) => {
    setActiveNotebookId(id);
    setReadingMode(true);
    navigate('editor');
  };

  const activeNotebook = notebooks.find(n => n.id === activeNotebookId) || null;

  if (loading) return <main className="min-h-screen flex items-center justify-center"><p className="text-muted-foreground">Loading...</p></main>;

  const navLabel = page === 'library' ? 'Player' : 'Library';

  if (page === 'quiz' && quizNotebook) {
    return (
      <main className="min-h-screen bg-background">
        <div className="max-w-3xl mx-auto p-4 sm:p-6">
          <QuizPage notebook={quizNotebook} onBack={() => { setQuizNotebook(null); setPage('editor'); }} />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background">
      <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b px-6 sm:px-10 py-3 sm:py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2 flex-shrink min-w-0">
            <img src="/logo.svg" alt="vokaloop" className="h-8 w-8 sm:h-10 sm:w-10 block dark:hidden flex-shrink-0 -mb-1 sm:-mb-2" />
            <img src="/logo-dark.svg" alt="vokaloop" className="h-8 w-8 sm:h-10 sm:w-10 hidden dark:block flex-shrink-0 -mb-1 sm:-mb-2" />
            <h1 className="text-lg sm:text-2xl font-bold text-foreground truncate">vokaloop</h1>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <DarkModeToggle darkMode={darkMode} onToggle={handleToggleDarkMode} />
            <Button variant="link" className="text-sm sm:text-base px-1 sm:px-2 h-auto" onClick={() => navigate(page === 'library' ? 'player' : 'library')}>
              {navLabel}
            </Button>
            {user ? (
              <Button variant="ghost" size="icon" className="h-9 w-9 sm:h-10 sm:w-10" onClick={() => setShowProfile(true)} title="Profile">
                <User className="h-4 w-4 sm:h-5 sm:w-5" />
              </Button>
            ) : (
              <Button variant="link" size="sm" className="text-sm sm:text-base px-1 sm:px-2 h-auto" onClick={() => setShowAuth(true)}>Sign In</Button>
            )}
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto p-4 sm:p-6">
        {page === 'player' ? (
          <div className="flex flex-col lg:flex-row gap-6">
            <div className="flex-1 min-w-0">
              <div className="max-w-4xl mx-auto space-y-6">
                <div className="space-y-2">
                  <Button className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md text-foreground" onClick={handleNewNotebookClick}>+ New Notebook</Button>
                  <Button variant="outline" className="w-full border-dashed border-gray-400 dark:border-gray-500" onClick={() => navigate('library')}>Choose from Your Notebooks</Button>
                </div>
                {isFromNotebook && (
                  <div className="flex items-center justify-between bg-muted/50 px-4 py-2 rounded-lg">
                    <span className="text-sm text-muted-foreground">📓 Playing from notebook</span>
                    <Button variant="ghost" size="sm" onClick={handleClearNotebook}>Clear</Button>
                  </div>
                )}
                <CurrentWord word={currentWord} hasContent={vocabText.trim().length > 0} />
                <PlaybackControls status={status} onPlay={play} onPause={pause} onResume={resume} onStop={stop} onPrevious={previous} onNext={next} />
                <Progress currentIndex={currentIndex} totalWords={words.length} />
                <textarea
                  className="w-full min-h-[280px] p-4 rounded-lg border resize-y player-textarea"
                  value={vocabText}
                  onChange={(e) => { setVocabText(e.target.value); setIsFromNotebook(false); }}
                  placeholder={"1. Type your first word here\n2. Add another word on this line\n3. Keep going"}
                  readOnly={isFromNotebook}
                />
              </div>
            </div>
            <div className="lg:w-80 lg:flex-shrink-0">
              <SettingsPanel settings={settings} updateSettings={updateSettings} isPremium={user?.is_premium ?? false} onUpgrade={() => setShowPremium(true)} disabled={isFromNotebook} />
            </div>
          </div>
        ) : window.location.pathname === '/reset-password' ? (
          <ResetPasswordPage />
        ) : page === 'shared-folder' && sharedCollectionId ? (
          <SharedCollectionPage shareId={sharedCollectionId} onClose={handleBackToPlayer} onBack={handleBackToPlayer} />
        ) : page === 'shared' && sharedNotebookId ? (
          <SharedNotebookPage shareId={sharedNotebookId} onSave={(id) => { if (!user) setShowAuth(true); else { setActiveNotebookId(id); navigate('library'); } }} onClose={handleBackToPlayer} />
        ) : page === 'library' ? (
          <LibraryPage
            notebooks={notebooks}
            userId={user?.id ?? ''}
            onPlayNotebook={handlePlayFromLibrary}
            onEditNotebook={(id) => { setActiveNotebookId(id); setReadingMode(false); navigate('editor'); }}
            onReadNotebook={handleReadNotebook}
            onClose={handleBackToPlayer}
            onNewNotebook={handleNewNotebookClick}
            onNotebookDeleted={handleNotebookDeleted}
            onNotebookUpdated={handleNotebookUpdated}
            onLoginPrompt={() => setShowLoginPrompt(true)}
            onUpgrade={() => setShowPremium(true)}
            isLoggedIn={!!user}
            isPremium={user?.is_premium ?? false}
          />
        ) : page === 'editor' ? (
          <NotebookPage
            notebookId={activeNotebookId}
            notebookData={sharedNotebook || activeNotebook}
            userId={user?.id ?? ''}
            onBack={handleBackToLibrary}
            onSavePrompt={() => setShowAuth(true)}
            onEdit={() => setReadingMode(false)}
            onStartQuiz={() => {
              if (!user?.is_premium) { setShowPremium(true); return; }
              setQuizNotebook(activeNotebook);
              setPage('quiz');
            }}
            mode={notebookMode}
            initialTitle={pendingTitle}
            isPremium={user?.is_premium ?? false}
            onUpgrade={() => setShowPremium(true)}
            onPlay={(audioWords: AudioWord[]) => {
              setVocabWords(audioWords);
              setVocabText(audioWords.map(w => w.word).join('\n'));
              setIsFromNotebook(true);
              navigate('player');
            }}
            onNotebookSaved={handleNotebookSaved}
            readOnly={readingMode}
          />
        ) : null}
      </div>

      <AuthModal isOpen={showLoginPrompt} onClose={() => setShowLoginPrompt(false)} message="Create an account to unlock unlimited notebooks. Your first notebook is safe — sign in to save it to the cloud and create more." />
      <CreateNotebookModal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} onCreate={handleCreateNotebook} isPremium={user?.is_premium ?? false} />
      <AuthModal isOpen={showAuth && !showLoginPrompt} onClose={() => setShowAuth(false)} />
      <ProfileModal isOpen={showProfile} onClose={() => setShowProfile(false)} user={user} onLogout={signOut} darkMode={darkMode} onToggleDarkMode={handleToggleDarkMode} />
      <PremiumModal isOpen={showPremium} onClose={() => setShowPremium(false)} />
    </main>
  );
}