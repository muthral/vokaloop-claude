// src/App.tsx
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useDarkMode } from '@/hooks/useDarkMode';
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
import CreateNotebookModal from '@/components/CreateNotebookModal';
import PremiumModal from '@/components/premium/PremiumModal';
import TutorialModal from '@/components/TutorialModal';
import DeleteAccountPage from '@/pages/DeleteAccountPage';
import DataDeletionPolicy from '@/pages/DataDeletionPolicy';
import ProfilePage from '@/pages/ProfilePage';
import LeaderboardPage from '@/pages/LeaderboardPage';
import Navbar from '@/components/Navbar';
import { notebookRepository } from '@/services/notebookRepository';
import { parseAudioBlocks, type AudioWord } from '@/utils/parseAudioBlocks';
import { supabase } from '@/lib/supabase';
import { Play, HelpCircle, Clock, Hash, Target } from 'lucide-react';
import type { Notebook, NotebookMode } from '@/types';

type Page = 'player' | 'library' | 'editor' | 'shared' | 'shared-folder' | 'quiz' | 'leaderboard' | 'profile';

const PAGE_PATHS: Record<Page, string> = {
  'player': '/',
  'library': '/library',
  'editor': '/library',
  'shared': '/share',
  'shared-folder': '/folder',
  'quiz': '/quiz',
  'leaderboard': '/leaderboard',
  'profile': '/profile',
};

export default function App() {
  const { user, loading, signOut } = useAuth();
  const { darkMode, toggleDarkMode } = useDarkMode();
  const [vocabText, setVocabText] = useState('');
  const [vocabWords, setVocabWords] = useState<AudioWord[]>([]);
  const [showAuth, setShowAuth] = useState(false);
  const [page, setPage] = useState<Page>(() => {
    const path = window.location.pathname;
    if (path === '/library') return 'library';
    if (path === '/leaderboard') return 'leaderboard';
    if (path === '/profile' || path.startsWith('/profile/')) return 'profile';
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
  const [sharedNotebook, setSharedNotebook] = useState<Notebook | null>(null);
  const [showPremium, setShowPremium] = useState(false);
  const [quizNotebook, setQuizNotebook] = useState<Notebook | null>(null);
  const [lastPlayedId, setLastPlayedId] = useState<string | null>(null);
  const [lastQuizedId, setLastQuizedId] = useState<string | null>(null);
  const [showTutorial, setShowTutorial] = useState(false);
  const [currentPage, setCurrentPage] = useState<'player' | 'library'>(() => {
    return (localStorage.getItem('vokaloop-current-page') as 'player' | 'library') || 'player';
  });

  useEffect(() => {
    localStorage.setItem('vokaloop-current-page', currentPage);
  }, [currentPage]);

  const handleNavigate = (page: 'player' | 'library') => {
    setCurrentPage(page);
    navigate(page === 'library' ? 'library' : 'player');
  };

  const navigateToPage = (targetPage: 'leaderboard' | 'profile') => {
    if (targetPage === 'leaderboard' && !user) {
      setShowAuth(true);
      return;
    }
    navigate(targetPage);
  };

  useEffect(() => {
    const hasSeenTutorial = localStorage.getItem('vokaloop-tutorial');
    if (!hasSeenTutorial) {
      setShowTutorial(true);
    }
  }, []);

  useEffect(() => {
    const handleOpenAuth = () => setShowAuth(true);
    window.addEventListener('open-auth', handleOpenAuth);
    return () => window.removeEventListener('open-auth', handleOpenAuth);
  }, []);

  const handleTutorialClose = () => {
    setShowTutorial(false);
    localStorage.setItem('vokaloop-tutorial', 'true');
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
      else if (path === '/leaderboard') setPage('leaderboard');
      else if (path === '/profile' || path.startsWith('/profile/')) setPage('profile');
      else setPage('player');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    notebookRepository.getAll(user?.id).then(setNotebooks).catch(() => setNotebooks([]));
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) return;
    supabase
      .from('notebooks')
      .select('id')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(1)
      .single()
      .then(({ data }) => {
        if (data) setLastPlayedId(data.id);
      });
  }, [user?.id]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shareId = params.get('share');
    const folderId = params.get('folder');

    if (folderId) {
      setSharedCollectionId(folderId);
      setPage('shared-folder');
    } else if (shareId) {
      setSharedNotebookId(shareId);
      setPage('shared');
    }
  }, []);

  const words = useMemo(() => {
    if (isFromNotebook && vocabWords.length > 0) return vocabWords;
    return parseVocabulary(vocabText).map(w => ({ word: w }));
  }, [vocabText, vocabWords, isFromNotebook]);

  const {
    play,
    pause,
    resume,
    stop,
    next,
    previous,
    currentIndex,
    currentWord,
    status,
    settings,
    updateSettings,
    totalPlayTime
  } = useSpeechPlayer(words);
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
    if (e.key === ' ') {
      e.preventDefault();
      if (status === 'idle') play();
      else if (status === 'playing') pause();
      else if (status === 'paused') resume();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      previous();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      next();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      stop();
    }
  }, [status]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const handleNewNotebookClick = () => {
    if (!user) {
      if (notebooks.filter(n => n.user_id === 'guest').length >= 1) {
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

  const handlePlayFromLibrary = (id: string) => {
    const nb = notebooks.find(n => n.id === id);
    if (nb) {
      const blocks = parseAudioBlocks(nb.content);
      setVocabWords(blocks);
      setVocabText(blocks.map(b => b.word).join('\n'));
      setActiveNotebookId(id);
      setIsFromNotebook(true);
      setLastPlayedId(id);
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

  const handleNotebookDeleted = (id: string) => setNotebooks(prev => prev.filter(n => n.id !== id));
  const handleNotebookUpdated = (id: string, updates: Partial<Notebook>) => setNotebooks(prev => prev.map(n => n.id === id ? { ...n, ...updates } : n));
  const handleReadNotebook = (id: string) => {
    setActiveNotebookId(id);
    setReadingMode(true);
    navigate('editor');
  };

  const handleStartQuizFromLibrary = (id: string) => {
    const nb = notebooks.find(n => n.id === id);
    if (nb) {
      setLastQuizedId(id);
      setQuizNotebook(nb);
      setPage('quiz');
    }
  };

  const activeNotebook = notebooks.find(n => n.id === activeNotebookId) || null;
  const lastNotebook = lastQuizedId
    ? notebooks.find(n => n.id === lastQuizedId)
    : lastPlayedId
      ? notebooks.find(n => n.id === lastPlayedId)
      : null;

  const renderMiniContent = (content: any) => {
    if (!content?.content) return <p className="text-[11px] text-muted-foreground">Empty notebook</p>;
    return (
      <div className="text-[10px] leading-[14px] p-1 h-full overflow-hidden paper-lines">
        {content.content.slice(0, 6).map((node: any, i: number) => {
          if (node.type === 'paragraph') {
            return (
              <div key={i} className="overflow-hidden whitespace-nowrap">
                {node.content?.map((child: any, j: number) => {
                  if (child.type === 'audioBlock') {
                    return <span key={j} className="bg-rose-100 dark:bg-rose-900 px-0.5 rounded text-[10px]">{child.attrs?.word || '...'}</span>;
                  }
                  if (child.type === 'text') {
                    let el: React.ReactNode = child.text;
                    if (child.marks) {
                      child.marks.forEach((mark: any) => {
                        if (mark.type === 'bold') el = <strong key={`b-${j}`}>{el}</strong>;
                        if (mark.type === 'italic') el = <em key={`i-${j}`}>{el}</em>;
                      });
                    }
                    return <span key={j}>{el}</span>;
                  }
                  if (child.type === 'hardBreak') {
                    return <br key={j} />;
                  }
                  return null;
                })}
                <br />
              </div>
            );
          }
          return null;
        })}
      </div>
    );
  };

  const RecentNotebookCard = ({ compact = false }: { compact?: boolean }) => {
    const lastScore = lastNotebook ? localStorage.getItem(`quiz-score-${lastNotebook.id}`) : null;

    return (
      <div className="p-4 border border-muted-foreground/20 rounded-lg bg-muted/50 space-y-3 pointer-events-auto">
        <p className="text-xs text-muted-foreground/90 uppercase tracking-wide font-semibold">Recent Notebook</p>
        {lastNotebook ? (
          <>
            {!compact && (
              <div className="aspect-[4/3] bg-[#fdf6e3] dark:bg-[#1a1816] rounded-lg p-2 overflow-hidden border border-muted-foreground/20">
                {renderMiniContent(lastNotebook.content)}
              </div>
            )}
            <div>
              <p className="font-semibold text-sm truncate">{lastNotebook.title}</p>
              <p className="text-xs text-muted-foreground">{lastNotebook.mode === 'focus' ? 'Focus' : lastNotebook.mode === 'translate' ? 'Translate' : 'Custom'}</p>
            </div>
            <div className="space-y-1 text-xs text-muted-foreground">
              <div className="flex items-center gap-1"><Clock className="h-3 w-3" /> {new Date(lastNotebook.created_at).toLocaleDateString()}</div>
              <div className="flex items-center gap-1"><Hash className="h-3 w-3" /> {parseAudioBlocks(lastNotebook.content).length} audio blocks</div>
              <div className="flex items-center gap-1"><Target className="h-3 w-3" /> Last score: {lastScore ? `${lastScore}/100` : '—'}</div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => handlePlayFromLibrary(lastNotebook.id)}><Play className="h-4 w-4 mr-1" /> Play</Button>
              <Button size="sm" variant="outline" onClick={() => handleStartQuizFromLibrary(lastNotebook.id)}><HelpCircle className="h-4 w-4 mr-1" /> Quiz</Button>
            </div>
          </>
        ) : (
          <div className="space-y-3">
            {!compact && <div className="aspect-[4/3] bg-stone-200 dark:bg-stone-600 rounded-lg" />}
            <div className="text-center py-2 space-y-1">
              <p className="text-xs text-foreground/70 font-medium">No notebook yet</p>
              <p className="text-[10px] text-muted-foreground/80">Create or play a notebook to see it here.</p>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ============= STATIC ROUTES =============
  if (window.location.pathname === '/delete-account') {
    return <DeleteAccountPage />;
  }

  if (window.location.pathname === '/delete-data-policy') {
    return <DataDeletionPolicy />;
  }

  if (window.location.pathname === '/reset-password') {
    return <ResetPasswordPage />;
  }

  if (loading) return (
    <main className="min-h-screen flex items-center justify-center bg-background">
      <img src="/logo.svg" alt="vokaloop" className="h-16 w-16 animate-pulse dark:hidden" />
      <img src="/logo-dark.svg" alt="vokaloop" className="h-16 w-16 animate-pulse hidden dark:block" />
    </main>
  );

  if (page === 'quiz' && quizNotebook) {
    return (
      <main className="min-h-screen bg-background">
        <div className="max-w-3xl mx-auto p-4 sm:p-6">
          <QuizPage notebook={quizNotebook} onBack={() => { setQuizNotebook(null); setPage('editor'); }} />
        </div>
      </main>
    );
  }

  // ============= LEADERBOARD PAGE =============
  if (page === 'leaderboard') {
    return (
      <main className="min-h-screen bg-background">
        <Navbar
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
          currentPage={currentPage}
          onNavigate={handleNavigate}
          onNavigateToPage={navigateToPage}
        />
        <div className="max-w-full px-4 sm:px-12 lg:px-20 xl:px-28 py-4 sm:py-6">
          <LeaderboardPage />
        </div>
      </main>
    );
  }

  // ============= PROFILE PAGE =============
  if (page === 'profile') {
    return (
      <main className="min-h-screen bg-background">
        <Navbar
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
          currentPage={currentPage}
          onNavigate={handleNavigate}
          onNavigateToPage={navigateToPage}
        />
        <div className="max-w-full px-4 sm:px-12 lg:px-20 xl:px-28 py-4 sm:py-6">
          <ProfilePage />
        </div>
      </main>
    );
  }

  // ============= MAIN APP =============
  return (
    <main className="min-h-screen bg-background">
      <Navbar
        darkMode={darkMode}
        onToggleDarkMode={toggleDarkMode}
        currentPage={page === 'library' ? 'library' : 'player'}
        onNavigate={handleNavigate}
        onNavigateToPage={navigateToPage}
      />

      <div className="max-w-full px-4 sm:px-12 lg:px-20 xl:px-28 py-4 sm:py-6">
        {page === 'player' ? (
          <div className="flex flex-col lg:flex-row gap-6">
            <div className="flex-1 min-w-0 overflow-hidden">
              <div className="max-w-3xl mx-auto space-y-6">
                <div className="space-y-2">
                  <Button
                    className="w-full bg-white dark:bg-stone-800 border border-gray-200 dark:border-stone-700 shadow-sm hover:shadow-md hover:bg-gray-50 dark:hover:bg-stone-700 text-foreground"
                    onClick={handleNewNotebookClick}
                  >
                    + New Notebook
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full border-dashed border-gray-400 dark:border-gray-500"
                    onClick={() => navigate('library')}
                  >
                    Choose from Your Notebooks
                  </Button>
                </div>
                {isFromNotebook && (
                  <div className="flex items-center justify-between bg-muted/50 px-4 py-2 rounded-lg">
                    <span className="text-sm text-muted-foreground">📓 Playing from notebook</span>
                    <Button variant="ghost" size="sm" onClick={handleClearNotebook}>Clear</Button>
                  </div>
                )}
                <CurrentWord word={currentWord} hasContent={vocabText.trim().length > 0} />
                <PlaybackControls
                  status={status}
                  onPlay={play}
                  onPause={pause}
                  onResume={resume}
                  onStop={stop}
                  onPrevious={previous}
                  onNext={next}
                />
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
            <div className="lg:w-[30%] lg:min-w-[280px] lg:max-w-[340px] lg:flex-shrink-0">
              <div className="sticky top-24">
                <SettingsPanel
                  settings={settings}
                  updateSettings={updateSettings}
                  isPremium={user?.is_premium ?? false}
                  onUpgrade={() => setShowPremium(true)}
                  disabled={isFromNotebook}
                />
              </div>
            </div>
          </div>
        ) : page === 'shared-folder' && sharedCollectionId ? (
          <SharedCollectionPage shareId={sharedCollectionId} onClose={handleBackToPlayer} onBack={handleBackToPlayer} />
        ) : page === 'shared' && sharedNotebookId ? (
          <SharedNotebookPage
            shareId={sharedNotebookId}
            onSave={(id) => {
              if (!user) setShowAuth(true);
              else {
                setActiveNotebookId(id);
                navigate('library');
              }
            }}
            onClose={handleBackToPlayer}
          />
        ) : page === 'library' ? (
          <div className="flex flex-col lg:flex-row gap-6">
            <div className="flex-1 min-w-0">
              <div className="max-w-3xl mx-auto">
                <div className="lg:hidden mb-6">
                  <RecentNotebookCard compact />
                </div>
                <LibraryPage
                  notebooks={notebooks}
                  userId={user?.id ?? ''}
                  onPlayNotebook={(id) => { setLastPlayedId(id); handlePlayFromLibrary(id); }}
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
              </div>
            </div>
            <div className="hidden lg:block w-[30%] min-w-[280px] max-w-[340px] flex-shrink-0">
              <div className="sticky top-24">
                <RecentNotebookCard />
              </div>
            </div>
          </div>
        ) : page === 'editor' ? (
          <NotebookPage
            notebookId={activeNotebookId}
            notebookData={sharedNotebook || activeNotebook}
            userId={user?.id ?? ''}
            onBack={handleBackToLibrary}
            onSavePrompt={() => setShowAuth(true)}
            onEdit={() => setReadingMode(false)}
            onStartQuiz={() => {
              setLastQuizedId(activeNotebookId);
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
              setLastPlayedId(activeNotebookId);
              navigate('player');
            }}
            onNotebookSaved={handleNotebookSaved}
            readOnly={readingMode}
          />
        ) : null}
      </div>

      <AuthModal
        isOpen={showLoginPrompt}
        onClose={() => setShowLoginPrompt(false)}
        message="Create an account to unlock unlimited notebooks. Your first notebook is safe — sign in to save it to the cloud and create more."
      />
      <CreateNotebookModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreate={handleCreateNotebook}
        isPremium={user?.is_premium ?? false}
      />
      <AuthModal isOpen={showAuth && !showLoginPrompt} onClose={() => setShowAuth(false)} />
      <PremiumModal isOpen={showPremium} onClose={() => setShowPremium(false)} />
      <TutorialModal isOpen={showTutorial} onClose={handleTutorialClose} />
    </main>
  );
}