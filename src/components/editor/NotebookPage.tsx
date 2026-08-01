import { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Play, Save, Pencil, Download, HelpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { parseAudioBlocks, type AudioWord } from '@/utils/parseAudioBlocks';
import NotebookEditor from './NotebookEditor';
import { getProfileByUserId } from '@/services/profile';
import type { Notebook, NotebookMode } from '@/types';

interface NotebookPageProps {
  notebookId: string | null;
  notebookData: Notebook | null;
  userId: string;
  onBack: () => void;
  onSavePrompt: () => void;
  onEdit?: () => void;
  onStartQuiz?: () => void;
  mode: NotebookMode;
  initialTitle?: string;
  isPremium?: boolean;
  onUpgrade?: () => void;
  onPlay: (words: AudioWord[]) => void;
  onNotebookSaved: (id: string, updates: Partial<Notebook>) => void;
  readOnly?: boolean;
}

function getDefaultContent(mode: NotebookMode, sourceLang: string, targetLang: string) {
  if (mode === 'custom') return { type: 'doc', content: [{ type: 'paragraph', content: [] }] };

  const block = (word = '', audioType = 'vocabulary', lang = '', pid?: string) =>
    ({ type: 'audioBlock', attrs: { word, audioType, lang, pairId: pid || '' } });

  const makeParagraph = (b: any) => ({
    type: 'paragraph',
    content: [{ type: 'text', text: '  ' }, b, { type: 'text', text: '  ' }],
  });

  if (mode === 'translate') {
    const paragraphs: any[] = [];
    for (let i = 0; i < 5; i++) {
      const pid = `pair-${Date.now()}-${i}`;
      paragraphs.push({
        type: 'paragraph',
        content: [
          { type: 'text', text: ' ' },
          { type: 'audioBlock', attrs: { word: '', audioType: 'vocabulary', lang: sourceLang, pairId: pid } },
          { type: 'text', text: ' ' },
          { type: 'audioBlock', attrs: { word: '', audioType: 'translation', lang: targetLang, pairId: pid } },
          { type: 'text', text: ' ' },
        ],
      });
    }
    return { type: 'doc', content: paragraphs };
  }

  const paragraphs = Array.from({ length: 5 }, () => makeParagraph(block('', 'vocabulary', sourceLang)));
  return { type: 'doc', content: paragraphs };
}

export default function NotebookPage({
  notebookId, notebookData, userId, onBack, onSavePrompt, onEdit, onStartQuiz,
  mode, initialTitle = 'Untitled Notebook', isPremium = false, onUpgrade,
  onPlay, onNotebookSaved, readOnly = false,
}: NotebookPageProps) {
  const [title, setTitle] = useState(initialTitle.slice(0, 100));
  const [sourceLang, setSourceLang] = useState('en-US');
  const [targetLang, setTargetLang] = useState('id-ID');
  const [globalLang, setGlobalLang] = useState('en-US');
  const [content, setContent] = useState<any>(getDefaultContent(mode, sourceLang, targetLang));
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const [hasSavedOnce, setHasSavedOnce] = useState(false);
  const [editorKey, setEditorKey] = useState(0);
  const [originUsername, setOriginUsername] = useState<string | null>(null);

  const isCopiedNotebook = !!notebookData?.origin_notebook_id;

  useEffect(() => {
    if (notebookData) {
      setTitle((notebookData.title || '').slice(0, 100));
      setSourceLang(notebookData.sourceLang || 'en-US');
      setTargetLang(notebookData.targetLang || 'id-ID');
      setGlobalLang(notebookData.globalLang || 'en-US');
      const validContent = notebookData.content?.type === 'doc' ? notebookData.content : getDefaultContent(notebookData.mode, notebookData.sourceLang || 'en-US', notebookData.targetLang || 'id-ID');
      setContent(validContent);
      setHasSavedOnce(true);
      setEditorKey(k => k + 1);

      // Fetch origin username untuk copied notebook
      if (notebookData.origin_notebook_id && notebookData.origin_user_id) {
        getProfileByUserId(notebookData.origin_user_id).then(profile => {
          setOriginUsername(profile?.username || null);
        });
      }
    }
  }, [notebookData?.id]);

  useEffect(() => { setEditorKey(k => k + 1); }, [readOnly]);

  if ((mode === 'translate' || mode === 'custom') && !isPremium) {
    return (
      <div className="space-y-3 max-w-5xl mx-auto">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onBack}><ArrowLeft className="h-5 w-5" /></Button>
          <h1 className="text-xl font-bold">{title}</h1>
        </div>
        <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg p-6 text-center space-y-3">
          <p className="text-amber-800 dark:text-amber-200 font-semibold">Premium Feature</p>
          <p className="text-sm text-amber-700 dark:text-amber-300">Translate and Custom modes require a premium subscription.</p>
          <Button className="bg-amber-500 hover:bg-amber-600" onClick={onUpgrade}>Upgrade to Premium</Button>
        </div>
      </div>
    );
  }

  const save = useCallback(async () => {
    if (saving || !notebookId || readOnly) return;
    setSaving(true); setSaveStatus('saving');
    try {
      await onNotebookSaved(notebookId, { title, content, mode, sourceLang, targetLang, globalLang });
      setSaveStatus('saved'); setHasSavedOnce(true);
    } catch { setSaveStatus('unsaved'); }
    finally { setSaving(false); }
  }, [saving, notebookId, title, content, mode, sourceLang, targetLang, globalLang, onNotebookSaved, readOnly]);

  useEffect(() => {
    if (!notebookId || readOnly) return;
    const timer = setTimeout(save, 5000);
    return () => clearTimeout(timer);
  }, [title, content, sourceLang, targetLang, globalLang, save, notebookId, readOnly]);

  useEffect(() => { if (notebookId && !readOnly) setSaveStatus('unsaved'); }, [title, content]);

  const handleExport = () => {
    if (!notebookData) return;
    const json = JSON.stringify({ title: notebookData.title, mode: notebookData.mode, content: notebookData.content, sourceLang: notebookData.sourceLang, targetLang: notebookData.targetLang, globalLang: notebookData.globalLang }, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `${notebookData.title}.json`; a.click();
    URL.revokeObjectURL(url);
  };

  const words = parseAudioBlocks(content || getDefaultContent(mode, sourceLang, targetLang));
  const modeLabel = mode === 'focus' ? 'Focus' : mode === 'translate' ? 'Translate' : 'Custom';
  const statusText = saveStatus === 'saving' ? 'Saving...' : saveStatus === 'saved' ? 'Saved' : 'Unsaved';

  if (!notebookId && !readOnly) {
    return (
      <div className="space-y-3 max-w-5xl mx-auto">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onBack}><ArrowLeft className="h-5 w-5" /></Button>
          <h1 className="text-xl font-bold">No Notebook Selected</h1>
        </div>
        <div className="bg-muted/50 border rounded-lg p-8 text-center">
          <p className="text-muted-foreground">Please select a notebook from the library.</p>
          <Button className="mt-4" onClick={onBack}>Back to Library</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 max-w-5xl mx-auto">
      {!userId && !readOnly && (
        <div className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-950 dark:to-pink-950 border border-rose-200 dark:border-rose-800 rounded-lg p-4 flex items-center justify-between cursor-pointer" onClick={onSavePrompt}>
          <div><p className="text-sm font-semibold text-rose-800 dark:text-rose-200">🔒 Sign in to keep your notebooks safe</p><p className="text-xs text-rose-600 dark:text-rose-400">Save to cloud & unlock premium features</p></div>
          <Button size="sm" className="bg-rose-500 hover:bg-rose-600">Sign In</Button>
        </div>
      )}

      <div className="flex items-start gap-2">
        <Button variant="ghost" size="icon" className="flex-shrink-0 mt-0.5" onClick={onBack}><ArrowLeft className="h-5 w-5" /></Button>
        {readOnly ? (
          <h1 className="text-xl font-bold text-foreground break-all line-clamp-2 leading-tight">{title}</h1>
        ) : (
          <input
            type="text" value={title} onChange={(e) => setTitle(e.target.value.slice(0, 100))}
            className="text-xl font-bold bg-transparent border-b border-gray-300 dark:border-gray-600 outline-none px-1 py-0.5 flex-1 min-w-0 text-foreground"
            placeholder="Notebook title" spellCheck={false} maxLength={100}
          />
        )}
      </div>

      {/* COPIED FROM — muncul di halaman editor sendiri */}
      {isCopiedNotebook && originUsername && (
        <div className="text-xs text-muted-foreground">
          <button onClick={() => { window.location.href = `/u/${originUsername}`; }} className="hover:underline">
            Copied from @{originUsername}
          </button>
        </div>
      )}

      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs bg-muted px-2.5 py-1 rounded-full text-muted-foreground font-medium">{modeLabel}</span>
        {!readOnly && <span className="text-xs text-muted-foreground">{statusText}</span>}
      </div>

      <div className="flex items-center gap-1.5 flex-wrap">
        {!readOnly && (
          <Button size="sm" variant="outline" onClick={save} disabled={saving || !notebookId}><Save className="h-4 w-4 mr-1" /> Save</Button>
        )}
        {readOnly && onEdit && (
          <Button variant="outline" size="sm" onClick={onEdit}><Pencil className="h-4 w-4 mr-1" /> Edit</Button>
        )}
        {readOnly && onStartQuiz && (
          <Button size="sm" onClick={onStartQuiz} className="bg-amber-500 hover:bg-amber-600 text-white font-bold"><HelpCircle className="h-4 w-4 mr-1" /> Start Quiz</Button>
        )}
        {hasSavedOnce && (
          <Button size="sm" onClick={() => onPlay(words)}><Play className="h-4 w-4 mr-1" /> Play</Button>
        )}
        {readOnly && userId && (
          <Button variant="ghost" size="icon" onClick={handleExport} title="Export"><Download className="h-4 w-4" /></Button>
        )}
      </div>

      <NotebookEditor
        key={editorKey} content={content} onChange={setContent} mode={mode}
        sourceLang={sourceLang} targetLang={targetLang}
        onSourceLangChange={setSourceLang} onTargetLangChange={setTargetLang}
        globalLang={globalLang} onGlobalLangChange={setGlobalLang} editable={!readOnly}
      />
    </div>
  );
}