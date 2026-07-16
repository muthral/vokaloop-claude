// src/components/library/LibraryPage.tsx
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCollection } from '@/hooks/useCollection';
import { notebookRepository } from '@/services/notebookRepository';
import { publishNotebook, unpublishNotebook } from '@/services/notebook';
import NotebookCard from './NotebookCard';
import CollectionList from './CollectionList';
import ShareModal from './ShareModal';
import type { Notebook } from '@/types';

interface LibraryPageProps {
  notebooks: Notebook[];
  userId: string;
  onPlayNotebook: (id: string) => void;
  onEditNotebook: (id: string) => void;
  onReadNotebook: (id: string) => void;
  onClose: () => void;
  onNewNotebook?: () => void;
  onNotebookDeleted?: (id: string) => void;
  onNotebookUpdated?: (id: string, updates: Partial<Notebook>) => void;
  onLoginPrompt?: () => void;
  isLoggedIn?: boolean;
}

export default function LibraryPage({
  notebooks,
  userId,
  onPlayNotebook,
  onEditNotebook,
  onReadNotebook,
  onClose,
  onNewNotebook,
  onNotebookDeleted,
  onNotebookUpdated,
  onLoginPrompt,
  isLoggedIn,
}: LibraryPageProps) {
  const { collections, loadCollections, createCollection, renameCollection, removeCollection, addToCollection } = useCollection(userId);
  const [newColName, setNewColName] = useState('');
  const [showNewCol, setShowNewCol] = useState(false);
  const [shareNotebook, setShareNotebook] = useState<Notebook | null>(null);

  useEffect(() => { loadCollections(); }, [loadCollections]);

  const handleDelete = async (id: string) => {
    await notebookRepository.remove(id);
    onNotebookDeleted?.(id);
  };

  const handleNewCollection = () => {
    if (!isLoggedIn) {
      onLoginPrompt?.();
      return;
    }
    setShowNewCol(true);
  };

  const handleShare = (id: string) => {
    const nb = notebooks.find((n) => n.id === id);
    if (nb) setShareNotebook(nb);
  };

  const handlePublish = async () => {
    if (!shareNotebook) return;
    const shareId = await publishNotebook(shareNotebook.id);
    setShareNotebook({ ...shareNotebook, is_published: true, share_id: shareId });
  };

  const handleUnpublish = async () => {
    if (!shareNotebook) return;
    await unpublishNotebook(shareNotebook.id);
    setShareNotebook({ ...shareNotebook, is_published: false, share_id: null });
  };

  const handleDropOnCollection = async (collectionId: string, notebookId: string) => {
    await addToCollection(collectionId, notebookId);
    // Update local state
    onNotebookUpdated?.(notebookId, { user_id: collectionId } as any);
  };

  const shareUrl = shareNotebook?.share_id
    ? `${window.location.origin}/?share=${shareNotebook.share_id}`
    : '';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Library</h2>
        <Button variant="outline" size="sm" onClick={onNewNotebook}>+ New Notebook</Button>
      </div>

      <CollectionList
        collections={collections}
        notebooks={notebooks}
        onRename={renameCollection}
        onDelete={removeCollection}
        onDrop={handleDropOnCollection}
      />

      {showNewCol ? (
        <div className="flex gap-2">
          <Input value={newColName} onChange={(e) => setNewColName(e.target.value)} placeholder="Collection name" onKeyDown={(e) => e.key === 'Enter' && (createCollection(newColName.trim()), setNewColName(''), setShowNewCol(false))} />
          <Button size="sm" onClick={() => { createCollection(newColName.trim()); setNewColName(''); setShowNewCol(false); }}>Create</Button>
          <Button size="sm" variant="outline" onClick={() => setShowNewCol(false)}>Cancel</Button>
        </div>
      ) : (
        <Button variant="link" size="sm" onClick={handleNewCollection}>+ New Collection</Button>
      )}

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">All Notebooks</h3>
        {notebooks.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">No notebooks yet.</p>
        ) : (
          notebooks.map((nb) => (
            <NotebookCard
              key={nb.id}
              notebook={nb}
              onPlay={onPlayNotebook}
              onEdit={onEditNotebook}
              onDelete={handleDelete}
              onShare={handleShare}
              onClick={onReadNotebook}
            />
          ))
        )}
      </div>

      {shareNotebook && (
        <ShareModal
          isOpen={!!shareNotebook}
          shareUrl={shareUrl}
          isPublished={shareNotebook.is_published}
          onPublish={handlePublish}
          onUnpublish={handleUnpublish}
          onClose={() => setShareNotebook(null)}
        />
      )}
    </div>
  );
}