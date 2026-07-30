// src/pages/PublicNotebookPage.tsx
import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Play, BookmarkPlus } from 'lucide-react';
import { notebookRepository } from '@/services/notebookRepository';
import { supabase } from '@/lib/supabase';
import { parseAudioBlocks } from '@/utils/parseAudioBlocks';
import type { Notebook } from '@/types';

interface PublicNotebookPageProps {
  notebookId: string;
  onClose: () => void;
}

export default function PublicNotebookPage({ notebookId, onClose }: PublicNotebookPageProps) {
  const { user } = useAuth();
  const [notebook, setNotebook] = useState<Notebook | null>(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
  notebookRepository.getPublicNotebook(notebookId)
    .then((nb) => {
      console.log("FULL NOTEBOOK", nb);
      console.log("CONTENT", nb?.content);
      console.log("PARAGRAPHS", nb?.content?.content);
      setNotebook(nb);
    })
      .finally(() => setLoading(false));
  }, [notebookId]);

  const handleSave = async () => {
    if (!notebook || !user) {
      window.dispatchEvent(new CustomEvent('open-auth'));
      return;
    }

    setSaving(true);
    try {
      const { data: newNotebook, error } = await supabase
        .from('notebooks')
        .insert({
          user_id: user.id,
          title: `${notebook.title} (copy)`,
          mode: notebook.mode,
          content: notebook.content,
          sourceLang: notebook.sourceLang || 'en-US',
          targetLang: notebook.targetLang || 'id-ID',
          globalLang: notebook.globalLang || 'en-US',
          is_public: false,
        })
        .select()
        .single();

      if (error) throw error;
      setSaved(true);
    } catch (err) {
      console.error('Failed to save notebook:', err);
    } finally {
      setSaving(false);
    }
  };
const renderContent = () => {
  if (!notebook?.content?.content)
    return <p className="text-muted-foreground text-sm">Empty notebook</p>;

  console.log("Notebook JSON:", notebook.content);

  console.log(
    "Paragraphs:",
    notebook.content.content.map((node: any, i: number) => ({
      index: i,
      type: node.type,
      children: node.content?.length,
      preview: JSON.stringify(node).slice(0, 150),
    }))
  );

  return notebook.content.content.map((node: any, i: number) => {
    console.log("NODE TYPE:", node.type);
    if (node.type === 'paragraph') {
      console.log("NODE TYPE:", node.type);
      return (
        <p key={i} className="min-h-[32px] leading-[32px] my-0">
          {node.content?.map((child: any, j: number) => {
            if (child.type === 'audioBlock') {
              return (
                <span key={j} className="bg-rose-100 dark:bg-rose-900 px-1 rounded text-sm">
                  {child.attrs?.word || '...'}
                </span>
              );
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

            if (child.type === 'hardBreak') return <br key={j} />;

            return null;
          })}
        </p>
      );
    }

    return null;
  });
};
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-rose-500 mx-auto" />
          <p className="text-muted-foreground mt-2">Loading...</p>
        </div>
      </div>
    );
  }

  if (!notebook) {
    return (
      <div className="text-center py-12 space-y-4">
        <p className="text-muted-foreground">Notebook not found or not public.</p>
        <Button variant="outline" onClick={onClose}>Go back</Button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onClose}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{notebook.title}</h1>
            <p className="text-xs text-muted-foreground">
              {notebook.mode === 'focus' ? 'Focus' : notebook.mode === 'translate' ? 'Translate' : 'Custom'} • {parseAudioBlocks(notebook.content).length} words
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => {
            // Navigate to player with notebook content
            const blocks = parseAudioBlocks(notebook.content);
            // TODO: implement play
            console.log('Play:', blocks);
          }}>
            <Play className="h-4 w-4 mr-1" /> Play
          </Button>
          {!saved && (
            <Button size="sm" onClick={handleSave} disabled={saving}>
              <BookmarkPlus className="h-4 w-4 mr-1" />
              {saving ? 'Saving...' : 'Save'}
            </Button>
          )}
          {saved && (
            <span className="text-sm text-emerald-600 font-medium">✓ Saved</span>
          )}
        </div>
      </div>

      <div className="border rounded-lg p-6 paper-lines bg-[#fdf6e3] dark:bg-[#1e1b18] min-h-[200px] text-sm">
        {renderContent()}
      </div>
    </div>
  );
}