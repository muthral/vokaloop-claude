// src/pages/SharedNotebookPage.tsx
import { useEffect, useState } from 'react';
import { ArrowLeft, BookmarkPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { notebookRepository } from '@/services/notebookRepository';
import { parseAudioBlocks } from '@/utils/parseAudioBlocks';
import NotebookEditor from '@/components/editor/NotebookEditor';
import { getProfileByUserId } from '@/services/profile';
import type { Notebook } from '@/types';

interface SharedNotebookPageProps {
  shareId: string;
  onSave: (notebookId: string) => void;
  onClose: () => void;
}

export default function SharedNotebookPage({ shareId, onSave, onClose }: SharedNotebookPageProps) {
  const { user } = useAuth();
  const [notebook, setNotebook] = useState<Notebook | null>(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [originUsername, setOriginUsername] = useState<string | null>(null);
  

  useEffect(() => {
  notebookRepository
    .getByShareId(shareId)
    .then(async (data) => {
      console.log("NOTEBOOK:", data);
      console.log("CONTENT:", data?.content);
      console.log("CONTENT JSON:", JSON.stringify(data?.content, null, 2));

      setNotebook(data);

      if (data?.origin_user_id) {
        const profile = await getProfileByUserId(data.origin_user_id);
        setOriginUsername(profile?.username || null);
      }
    })
    .finally(() => setLoading(false));
}, [shareId]);

  const handleSave = async () => {
    if (!notebook || !user) return;
    try {
      const nb = await notebookRepository.createWithContent(user.id, {
        title: notebook.title,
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
      setSaved(true);
      onSave(nb.id);
    } catch (err) {
      console.error('Save failed:', err);
    }
  };

  
    

  if (loading) return <div className="text-center py-8 text-muted-foreground">Loading...</div>;

  if (!notebook) return (
    <div className="text-center py-8 space-y-4">
      <p className="text-muted-foreground">Notebook not found.</p>
      <Button variant="outline" onClick={onClose}>Go back</Button>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onClose}><ArrowLeft className="h-5 w-5" /></Button>
          <div>
            <h2 className="text-xl font-bold">{notebook.title}</h2>
            <p className="text-xs text-muted-foreground">{notebook.mode === 'focus' ? 'Focus' : notebook.mode === 'translate' ? 'Translate' : 'Custom'} • {parseAudioBlocks(notebook.content).length} words</p>
          </div>
        </div>
        {user && !saved && (
          <Button onClick={handleSave}><BookmarkPlus className="h-4 w-4 mr-1" /> Save to Library</Button>
        )}
        {saved && <span className="text-sm text-emerald-600 font-medium">✓ Saved</span>}
        {!user && (
          <Button size="sm" onClick={onClose}>Sign in to save</Button>
        )}
      </div>

      <NotebookEditor
  content={notebook.content}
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