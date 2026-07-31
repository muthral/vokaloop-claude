// src/pages/SharedCollectionPage.tsx
import { useEffect, useState } from 'react';
import { ArrowLeft, BookmarkPlus, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { notebookRepository } from '@/services/notebookRepository';
import NotebookEditor from '@/components/editor/NotebookEditor';
import { getCollectionByShareId } from '@/services/collection';
import { supabase } from '@/lib/supabase';
import { getProfileByUserId } from '@/services/profile';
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
  const [originUsername, setOriginUsername] = useState<string | null>(null);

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

          origin_user_id:
          nb.origin_user_id ?? nb.user_id,

          origin_notebook_id:
          nb.origin_notebook_id ?? nb.id,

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
        <>
  <NotebookEditor
    content={selectedNotebook.content}
    editable={false}
    onChange={() => {}}
  />

  {originUsername && (
  <div className="mt-3 text-xs text-muted-foreground flex items-center gap-3">
    <button
  onClick={() => {
    window.location.href = `/u/${originUsername}`;
  }}
  className="hover:underline"
>
  Copied from @{originUsername}
</button>

    {selectedNotebook.origin_notebook_id ? (
      <button
        onClick={() =>
          window.history.pushState(
            {},
            '',
            `/notebook/${selectedNotebook.origin_notebook_id}`
          )
        }
        className="text-rose-500 hover:underline"
      >
        View original
      </button>
    ) : (
      <span>Original unavailable</span>
    )}
  </div>
)}
    <div className="mt-3 text-xs text-muted-foreground">
      Copied from @{originUsername}
    </div>
  ){}
</>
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
              className="p-3 border rounded-lg hover:bg-muted/30 transition-colors cursor-pointer flex items-center justify-between"
              onClick={async () => {
  setSelectedNotebook(nb);

  if (nb.origin_user_id) {
    const profile = await getProfileByUserId(nb.origin_user_id);
    setOriginUsername(profile?.username || null);
  } else {
    setOriginUsername(null);
  }
}}
            >
              <div>
                <p className="font-medium">{nb.title}</p>
                <p className="text-xs text-muted-foreground">
                  {nb.mode === 'focus' ? 'Focus' : nb.mode === 'translate' ? 'Translate' : 'Custom'} • {parseAudioBlocks(nb.content).length} words
                </p>
              </div>
              <Button variant="ghost" size="sm" className="flex-shrink-0">
                <Eye className="h-4 w-4" />
              </Button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}