// src/pages/SharedCollectionPage.tsx
import { useEffect, useState } from 'react';
import { ArrowLeft, BookmarkPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { notebookRepository } from '@/services/notebookRepository';
import { getCollectionByShareId } from '@/services/collection';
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
      for (const nb of notebooks) {
        await notebookRepository.createWithContent(user.id, {
          title: nb.title,
          mode: nb.mode,
          content: nb.content,
          sourceLang: nb.sourceLang || 'en-US',
          targetLang: nb.targetLang || 'id-ID',
          globalLang: nb.globalLang || 'en-US',
        });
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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={handleBack}><ArrowLeft className="h-5 w-5" /></Button>
          <div>
            <h2 className="text-xl font-bold">{collection?.name || 'Shared Collection'}</h2>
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
        {notebooks.map(nb => (
          <div key={nb.id} className="p-3 border rounded-lg">
            <p className="font-medium">{nb.title}</p>
            <p className="text-xs text-muted-foreground">{nb.mode === 'focus' ? 'Focus' : nb.mode === 'translate' ? 'Translate' : 'Custom'}</p>
          </div>
        ))}
      </div>
    </div>
  );
}