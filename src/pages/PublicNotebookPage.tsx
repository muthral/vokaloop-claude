// src/pages/PublicNotebookPage.tsx
import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Play, BookmarkPlus } from 'lucide-react';
import { notebookRepository } from '@/services/notebookRepository';
import { supabase } from '@/lib/supabase';
import { getProfileByUserId } from '@/services/profile';
import { parseAudioBlocks } from '@/utils/parseAudioBlocks';
import NotebookEditor from '@/components/editor/NotebookEditor';
import type { Notebook } from '@/types';



interface PublicNotebookPageProps {
  notebookId: string;
  onClose: () => void;
}

export default function PublicNotebookPage({
  notebookId,
  onClose,
}: PublicNotebookPageProps) {
  const { user } = useAuth();

  const [notebook, setNotebook] = useState<Notebook | null>(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [originUsername, setOriginUsername] = useState<string | null>(null);

  useEffect(() => {
    notebookRepository.getPublicNotebook(notebookId)
  .then(async (data) => {
    setNotebook(data);

    if (data?.origin_user_id) {
      const profile = await getProfileByUserId(data.origin_user_id);
      setOriginUsername(profile?.username || null);
    }
  })
      .catch((err) => {
        console.error('Failed to fetch public notebook:', err);
        setNotebook(null);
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
      const { error } = await supabase
        .from('notebooks')
        .insert({
          user_id: user.id,
          title: `${notebook.title} (copy)`,
          mode: notebook.mode,
          content: notebook.content,
          sourceLang: notebook.sourceLang || 'en-US',
          targetLang: notebook.targetLang || 'id-ID',
          globalLang: notebook.globalLang || 'en-US',

          origin_user_id:
    notebook.origin_user_id ?? notebook.user_id,

  origin_notebook_id:
    notebook.origin_notebook_id ?? notebook.id,
        });

      if (error) throw error;

      setSaved(true);
    } catch (err) {
      console.error('Failed to save notebook:', err);
    } finally {
      setSaving(false);
    }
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
        <p className="text-muted-foreground">
          Notebook not found or not public.
        </p>

        <Button variant="outline" onClick={onClose}>
          Go back
        </Button>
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
              {notebook.mode === 'focus'
                ? 'Focus'
                : notebook.mode === 'translate'
                ? 'Translate'
                : 'Custom'}{' '}
              • {parseAudioBlocks(notebook.content).length} words
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const blocks = parseAudioBlocks(notebook.content);
              console.log('Play:', blocks);
            }}
          >
            <Play className="h-4 w-4 mr-1" />
            Play
          </Button>

          {!saved ? (
            <Button
              size="sm"
              onClick={handleSave}
              disabled={saving}
            >
              <BookmarkPlus className="h-4 w-4 mr-1" />
              {saving ? 'Saving...' : 'Save'}
            </Button>
          ) : (
            <span className="text-sm text-emerald-600 font-medium">
              ✓ Saved
            </span>
          )}
        </div>
      </div>

      <NotebookEditor
  content={notebook.content}
  editable={false}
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

    {notebook.origin_notebook_id ? (
      <button
        onClick={() =>
          window.history.pushState(
            {},
            '',
            `/notebook/${notebook.origin_notebook_id}`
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
    </div>
  );
}