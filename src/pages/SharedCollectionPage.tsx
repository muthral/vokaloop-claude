// src/pages/SharedCollectionPage.tsx
import { useEffect, useState } from 'react';
import { ArrowLeft, BookmarkPlus, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { notebookRepository } from '@/services/notebookRepository';
import { getCollectionByShareId } from '@/services/collection';
import { supabase } from '@/lib/supabase';
import { parseAudioBlocks } from '@/utils/parseAudioBlocks';
import type { Collection, Notebook } from '@/types';

interface SharedCollectionPageProps {
  shareId: string;
  onClose: () => void;
  onBack: () => void;
}

export default function SharedCollectionPage({ shareId, onClose, onBack }: SharedCollectionPageProps) {
  const { user } = useAuth();
  const [collection, setCollection] = useState<Collection | null>(null);
  const [notebooks, setNotebooks] = useState<Notebook[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedNotebook, setSelectedNotebook] = useState<Notebook | null>(null);

  useEffect(() => {
    getCollectionByShareId(shareId).then(data => {
      if (data) {
        setCollection(data.collection);
        setNotebooks(data.notebooks);
      }
    }).finally(() => setLoading(false));
  }, [shareId]);

  const handleSaveAll = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const { data: newCol, error: colError } = await supabase
        .from('collections')
        .insert({ user_id: user.id, name: `${collection?.name || 'Shared'} (from share)` })
        .select()
        .single();

      if (colError || !newCol) {
        console.error('Failed to create collection:', colError);
        return;
      }

      for (const nb of notebooks) {
        const newNb = await notebookRepository.createWithContent(user.id, {
          title: nb.title,
          mode: nb.mode,
          content: nb.content,
          sourceLang: nb.sourceLang || 'en-US',
          targetLang: nb.targetLang || 'id-ID',
          globalLang: nb.globalLang || 'en-US',
        });

        const { error: linkError } = await supabase.from('collection_notebooks').insert({
          collection_id: newCol.id,
          notebook_id: newNb.id,
        });

        if (linkError) {
          console.error('Failed to link notebook to collection:', linkError);
        }
      }
      setSaved(true);
    } catch (err) {
      console.error('Save collection failed:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleBack = () => {
    window.history.replaceState({}, '', '/');
    onBack();
  };

  const renderNotebookPreview = (notebook: Notebook) => {
    if (!notebook.content?.content) return <p className="text-muted-foreground text-sm">Empty notebook</p>;
    return notebook.content.content.slice(0, 3).map((node: any, i: number) => {
      if (node.type === 'paragraph') {
        return (
          <p key={i} className="min-h-[28px] leading-[28px] my-0 text-sm truncate">
            {node.content?.map((child: any, j: number) => {
              if (child.type === 'audioBlock') {
                return <span key={j} className="bg-rose-100 dark:bg-rose-900 px-1 rounded text-xs">{child.attrs?.word || '...'}</span>;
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

  if (loading) return <div className="text-center py-8 text-muted-foreground">Loading...</div>;

  if (!collection) {
    return (
      <div className="text-center py-8 space-y-4">
        <p className="text-muted-foreground">Collection not found.</p>
        <Button variant="outline" onClick={handleBack}>Go back</Button>
      </div>
    );
  }

  if (selectedNotebook) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => setSelectedNotebook(null)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h2 className="text-xl font-bold">{selectedNotebook.title}</h2>
            <p className="text-xs text-muted-foreground">
              {selectedNotebook.mode === 'focus' ? 'Focus' : selectedNotebook.mode === 'translate' ? 'Translate' : 'Custom'} • {parseAudioBlocks(selectedNotebook.content).length} words
            </p>
          </div>
        </div>
        <div className="border rounded-lg p-6 paper-lines bg-[#fdf6e3] dark:bg-[#1e1b18] min-h-[200px] text-sm">
          {renderNotebookPreview(selectedNotebook)}
        </div>
        <div className="flex justify-end">
          <Button variant="outline" onClick={() => setSelectedNotebook(null)}>Back to Collection</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={handleBack}><ArrowLeft className="h-5 w-5" /></Button>
          <div>
            <h2 className="text-xl font-bold">{collection.name}</h2>
            <p className="text-xs text-muted-foreground">{notebooks.length} notebooks</p>
          </div>
        </div>
        {user && !saved && (
          <Button onClick={handleSaveAll} disabled={saving}>
            <BookmarkPlus className="h-4 w-4 mr-1" /> {saving ? 'Saving...' : 'Save All to Library'}
          </Button>
        )}
        {saved && <span className="text-sm text-emerald-600 font-medium">✓ Saved to Library</span>}
      </div>

      <div className="space-y-2">
        {notebooks.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">No notebooks in this collection.</p>
        ) : (
          notebooks.map((nb) => (
            <div
              key={nb.id}
              className="border rounded-lg p-4 hover:bg-muted/30 transition-colors cursor-pointer"
              onClick={() => setSelectedNotebook(nb)}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{nb.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {nb.mode === 'focus' ? 'Focus' : nb.mode === 'translate' ? 'Translate' : 'Custom'} • {parseAudioBlocks(nb.content).length} words
                  </p>
                </div>
                <Button variant="ghost" size="sm">
                  <Eye className="h-4 w-4" />
                </Button>
              </div>
              <div className="mt-2 text-xs text-muted-foreground line-clamp-2">
                {renderNotebookPreview(nb)}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}