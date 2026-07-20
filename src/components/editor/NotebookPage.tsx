// src/components/editor/NotebookPage.tsx
import { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Play, Save, Pencil, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { parseAudioBlocks, type AudioWord } from '@/utils/parseAudioBlocks';
import { notebookRepository } from '@/services/notebookRepository';
import NotebookEditor from './NotebookEditor';
import type { Notebook, NotebookMode } from '@/types';

interface NotebookPageProps {
  notebookId: string | null;
  notebookData: Notebook | null;
  userId: string;
  onBack: () => void;
  onSavePrompt: () => void;
  onEdit?: () => void;
  mode: NotebookMode;
  initialTitle?: string;
  isPremium?: boolean;
  onUpgrade?: () => void;
  onPlay: (words: AudioWord[]) => void;
  onNotebookSaved: (id: string, updates: Partial<Notebook>) => void;
  readOnly?: boolean;
}

function getDefaultContent(mode: NotebookMode, sourceLang: string, targetLang: string) {
  if (mode === 'custom') {
    return { type: 'doc', content: [{ type: 'paragraph', content: [] }] };
  }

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

  const paragraphs = Array.from({ length: 5 }, () =>
    makeParagraph(block('', 'vocabulary', sourceLang))
  );

  return { type: 'doc', content: paragraphs };
}

export default function NotebookPage({
  notebookId,
  notebookData,
  userId,
  onBack,
  onSavePrompt,
  onEdit,
  mode,
  initialTitle = 'Untitled Notebook',
  isPremium = false,
  onUpgrade,
  onPlay,
  onNotebookSaved,
  readOnly = false,
}: NotebookPageProps) {
  const [title, setTitle] = useState(initialTitle);
  const [sourceLang, setSourceLang] = useState('en-US');
  const [targetLang, setTargetLang] = useState('id-ID');
  const [globalLang, setGlobalLang] = useState('en-US');
  const [content, setContent] = useState<any>(getDefaultContent(mode, sourceLang, targetLang));
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const [hasSavedOnce, setHasSavedOnce] = useState(false);
  const [editorKey, setEditorKey] = useState(0);

  useEffect(() => {
    if (notebookData) {
      setTitle(notebookData.title);
      setSourceLang(notebookData.sourceLang || 'en-US');
      setTargetLang(notebookData.targetLang || 'id-ID');
      setGlobalLang(notebookData.globalLang || 'en-US');
      const validContent = notebookData.content && notebookData.content.type === 'doc'
        ? notebookData.content
        : getDefaultContent(notebookData.mode, notebookData.sourceLang || 'en-US', notebookData.targetLang || 'id-ID');
      setContent(validContent);
      setHasSavedOnce(true);
      setEditorKey(k => k + 1);
    }
  }, [notebookData?.id]);

  const save = useCallback(async () => {
    if (saving || !notebookId || readOnly) return;
    setSaving(true);
    setSaveStatus('saving');
    try {
      const updates = { title, content, mode, sourceLang, targetLang, globalLang };
      onNotebookSaved(notebookId, updates);
      setSaveStatus('saved');
      setHasSavedOnce(true);
    } catch (err) {
      console.error('Save failed:', err);
      setSaveStatus('unsaved');
    } finally {
      setSaving(false);
    }
  }, [saving, notebookId, title, content, mode, sourceLang, targetLang, globalLang, onNotebookSaved, readOnly]);

  useEffect(() => {
    if (!notebookId || readOnly) return;
    const timer = setTimeout(save, 5000);
    return () => clearTimeout(timer);
  }, [title, content, sourceLang, targetLang, globalLang, save, notebookId, readOnly]);

  useEffect(() => {
    if (notebookId && !readOnly) setSaveStatus('unsaved');
  }, [title, content]);

  const handleExport = () => {
    if (!notebookData) return;
    const row: any = {
      id: notebookData.id,
      user_id: notebookData.user_id,
      title: notebookData.title,
      mode: notebookData.mode,
      content: JSON.stringify(notebookData.content).replace(/"/g, '""'),
      is_published: notebookData.is_published,
      share_id: notebookData.share_id || '',
      created_at: notebookData.created_at,
      updated_at: notebookData.updated_at,
      sourceLang: notebookData.sourceLang,
      targetLang: notebookData.targetLang,
      globalLang: notebookData.globalLang,
    };
    const headers = Object.keys(row);
    const csv = headers.join(',') + '\n' + headers.map(h => `"${row[h]}"`).join(',');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${notebookData.title}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const words = parseAudioBlocks(content || getDefaultContent(mode, sourceLang, targetLang));
  const modeLabel = mode === 'focus' ? 'Focus' : mode === 'translate' ? 'Translate' : 'Custom';
  const statusText = saveStatus === 'saving' ? 'Saving...' : saveStatus === 'saved' ? 'Saved' : 'Unsaved';

  return (
    <div className="space-y-3">
      {!userId && !readOnly && (
        <div
          className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-950 dark:to-pink-950 border border-rose-200 dark:border-rose-800 rounded-lg p-4 flex items-center justify-between cursor-pointer"
          onClick={onSavePrompt}
        >
          <div>
            <p className="text-sm font-semibold text-rose-800 dark:text-rose-200">🔒 Sign in to keep your notebooks safe</p>
            <p className="text-xs text-rose-600 dark:text-rose-400">Save to cloud & unlock premium features</p>
          </div>
          <Button size="sm" className="bg-rose-500 hover:bg-rose-600">Sign In</Button>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="flex-shrink-0" onClick={onBack}><ArrowLeft className="h-5 w-5" /></Button>
          {readOnly ? (
            <h1 className="text-xl font-bold text-foreground truncate">{title}</h1>
          ) : (
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="text-xl font-bold bg-transparent border-b border-gray-300 dark:border-gray-600 outline-none px-1 py-0.5 flex-1 min-w-0 text-foreground"
              placeholder="Notebook title"
              spellCheck={false}
            />
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {!readOnly && (
            <Button size="sm" variant="outline" onClick={save} disabled={saving || !notebookId}>
              <Save className="h-4 w-4 mr-1" /> Save
            </Button>
          )}
          {hasSavedOnce && (
            <Button size="sm" onClick={() => onPlay(words)}>
              <Play className="h-4 w-4 mr-1" /> Play
            </Button>
          )}
          {readOnly && onEdit && (
            <Button variant="outline" size="sm" onClick={onEdit}>
              <Pencil className="h-4 w-4 mr-1" /> Edit
            </Button>
          )}
          {readOnly && (
            <Button variant="ghost" size="icon" onClick={handleExport} title="Export">
              <Download className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs bg-muted px-2.5 py-1 rounded-full text-muted-foreground font-medium">{modeLabel}</span>
          {!readOnly && (
            <span className="text-xs text-muted-foreground">{statusText}</span>
          )}
        </div>
      </div>

      <NotebookEditor
        key={editorKey}
        content={content}
        onChange={setContent}
        mode={mode}
        sourceLang={sourceLang}
        targetLang={targetLang}
        onSourceLangChange={setSourceLang}
        onTargetLangChange={setTargetLang}
        globalLang={globalLang}
        onGlobalLangChange={setGlobalLang}
        editable={!readOnly}
      />
    </div>
  );
}