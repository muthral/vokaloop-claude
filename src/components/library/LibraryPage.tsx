// src/components/library/LibraryPage.tsx
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCollection } from '@/hooks/useCollection';
import { notebookRepository } from '@/services/notebookRepository';
import { publishNotebook, unpublishNotebook } from '@/services/notebook';
import { publishCollection, unpublishCollection, togglePublicCollection, fetchNotebookIdsByCollection } from '@/services/collection';
import { supabase } from '@/lib/supabase';
import NotebookCard from './NotebookCard';
import CollectionList from './CollectionList';
import ShareModal from './ShareModal';
import ConfirmModal from '@/components/ConfirmModal';
import ImportModal from '@/components/ImportModal';
import type { Notebook, Collection } from '@/types';

interface LibraryPageProps {
  notebooks: Notebook[];
  userId: string;
  onPlayNotebook: (id: string) => void;
  onEditNotebook: (id: string) => void;
  onReadNotebook: (id: string) => void;
  onQuizNotebook: (id: string) => void;
  onTogglePublic: (id: string, isPublic: boolean) => void;
  onClose: () => void;
  onNewNotebook?: () => void;
  onNotebookDeleted?: (id: string) => void;
  onNotebookUpdated?: (id: string, updates: Partial<Notebook>) => void;
  onLoginPrompt?: () => void;
  onUpgrade?: () => void;
  isLoggedIn?: boolean;
  isPremium?: boolean;
}

export default function LibraryPage({
  notebooks,
  userId,
  onPlayNotebook,
  onEditNotebook,
  onReadNotebook,
  onQuizNotebook,
  onTogglePublic,
  onClose,
  onNewNotebook,
  onNotebookDeleted,
  onNotebookUpdated,
  onLoginPrompt,
  onUpgrade,
  isLoggedIn,
  isPremium,
}: LibraryPageProps) {
  const { collections, collectionNotebooks, loading, loadCollections, createCollection, renameCollection, removeCollection, addToCollection, removeFromCollection } = useCollection(userId);
  const [newColName, setNewColName] = useState('');
  const [showNewCol, setShowNewCol] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [shareNotebook, setShareNotebook] = useState<Notebook | null>(null);
  const [shareCollection, setShareCollection] = useState<Collection | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'notebook' | 'collection'; id: string; name: string } | null>(null);

  useEffect(() => { loadCollections(); }, [loadCollections]);

  const handleDelete = async (id: string) => {
    const nb = notebooks.find(n => n.id === id);
    setDeleteTarget({ type: 'notebook', id, name: nb?.title || 'this notebook' });
  };

  const handleDeleteCollection = (id: string) => {
    const col = collections.find(c => c.id === id);
    setDeleteTarget({ type: 'collection', id, name: col?.name || 'this collection' });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'notebook') {
      await notebookRepository.remove(deleteTarget.id, userId);
      onNotebookDeleted?.(deleteTarget.id);
    } else {
  await removeCollection(deleteTarget.id);

  const { data, error } = await supabase
    .from('profiles')
    .select('quest_collections')
    .eq('id', userId)
    .single();

  if (!error) {
    const current = data?.quest_collections || [];

    await supabase
      .from('profiles')
      .update({
        quest_collections: current.filter(
          (id: string) => id !== deleteTarget.id
        ),
      })
      .eq('id', userId);
  }

  loadCollections();
}
    setDeleteTarget(null);
  };

  const handleNewCollection = () => {
    if (!isLoggedIn) {
      onLoginPrompt?.();
      return;
    }
    if (!isPremium && collections.length >= 3) {
      onUpgrade?.();
      return;
    }
    setShowNewCol(true);
  };

  const handleShare = (id: string) => {
    const nb = notebooks.find((n) => n.id === id);
    if (nb) setShareNotebook(nb);
  };

  const handleShareCollection = (id: string) => {
    const col = collections.find(c => c.id === id);
    if (col) setShareCollection(col);
  };

  const handleTogglePublicCollection = async (id: string, isPublic: boolean) => {
    try {
      await togglePublicCollection(id, isPublic);
      
      if (isPublic) {
        const notebookIds = await fetchNotebookIdsByCollection(id);
        if (notebookIds.length > 0) {
          await supabase
            .from('notebooks')
            .update({ is_public: true, public_source: 'collection' })
            .in('id', notebookIds)
            .eq('user_id', userId);
        }
      } else {
        const notebookIds = await fetchNotebookIdsByCollection(id);
        if (notebookIds.length > 0) {
          for (const notebookId of notebookIds) {
            const { data: otherCollections, error: otherError } = await supabase
              .from('collection_notebooks')
              .select('collection_id')
              .eq('notebook_id', notebookId)
              .neq('collection_id', id);
            
            if (otherError) {
              console.error('Failed to check other collections:', otherError);
              continue;
            }
            
            let isStillPublic = false;
            if (otherCollections && otherCollections.length > 0) {
              const otherIds = otherCollections.map(c => c.collection_id);
              const { data: pubCollections } = await supabase
                .from('collections')
                .select('id')
                .in('id', otherIds)
                .eq('is_published', true);
              
              if (pubCollections && pubCollections.length > 0) {
                isStillPublic = true;
              }
            }
            
            if (!isStillPublic) {
              await supabase
                .from('notebooks')
                .update({ is_public: false, public_source: 'individual' })
                .eq('id', notebookId)
                .eq('user_id', userId);
            }
          }
        }
      }
      
      loadCollections();
    } catch (err) {
      console.error('Failed to toggle collection public:', err);
    }
  };

  const handlePublishNotebook = async () => {
    if (!shareNotebook) return;
    const shareId = await publishNotebook(shareNotebook.id);
    setShareNotebook({ ...shareNotebook, is_published: true, share_id: shareId });
  };

  const handleUnpublishNotebook = async () => {
    if (!shareNotebook) return;
    await unpublishNotebook(shareNotebook.id);
    setShareNotebook({ ...shareNotebook, is_published: false, share_id: null });
  };

  const handlePublishCollection = async () => {
    if (!shareCollection) return;
    const shareId = await publishCollection(shareCollection.id);
    setShareCollection({ ...shareCollection, share_id: shareId, is_published: true });
  };

  const handleUnpublishCollection = async () => {
    if (!shareCollection) return;
    await unpublishCollection(shareCollection.id);
    setShareCollection({ ...shareCollection, share_id: null, is_published: false });
  };

  const handleDropOnCollection = async (collectionId: string, notebookId: string) => {
    await addToCollection(collectionId, notebookId);
    loadCollections();
  };

  const handleRemoveFromCollection = async (collectionId: string, notebookId: string) => {
    await removeFromCollection(collectionId, notebookId);
    loadCollections();
  };

  const handleImport = async (importedNotebooks: any[]) => {
    for (const nb of importedNotebooks) {
      await notebookRepository.createWithContent(userId, {
        title: nb.title,
        mode: nb.mode,
        content: nb.content,
        sourceLang: nb.sourceLang,
        targetLang: nb.targetLang,
        globalLang: nb.globalLang,
      });
    }
    setShowImport(false);
    loadCollections();
  };

  const shareNotebookUrl = shareNotebook?.share_id
    ? `${window.location.origin}/?share=${shareNotebook.share_id}`
    : '';

  const shareCollectionUrl = shareCollection?.share_id
    ? `${window.location.origin}/?folder=${shareCollection.share_id}`
    : '';

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Library</h2>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={onNewNotebook}>+ New Notebook</Button>
          {isLoggedIn && (
            <Button variant="outline" size="sm" onClick={() => setShowImport(true)}>Import File</Button>
          )}
        </div>
      </div>

      <CollectionList
        collections={collections}
        notebooks={notebooks}
        collectionNotebooks={collectionNotebooks}
        loading={loading}
        onRename={renameCollection}
        onDelete={handleDeleteCollection}
        onDrop={handleDropOnCollection}
        onReadNotebook={onReadNotebook}
        onShareCollection={handleShareCollection}
        onTogglePublicCollection={handleTogglePublicCollection}
        onRemoveNotebook={handleRemoveFromCollection}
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
              onTogglePublic={onTogglePublic}
              onClick={onReadNotebook}
              onQuiz={onQuizNotebook}
            />
          ))
        )}
      </div>

      {shareNotebook && (
        <ShareModal
          isOpen={!!shareNotebook}
          shareUrl={shareNotebookUrl}
          isPublished={shareNotebook.is_published ?? false}
          onPublish={handlePublishNotebook}
          onUnpublish={handleUnpublishNotebook}
          onClose={() => setShareNotebook(null)}
        />
      )}

      {shareCollection && (
        <ShareModal
          isOpen={!!shareCollection}
          shareUrl={shareCollectionUrl}
          isPublished={shareCollection.is_published ?? false}
          onPublish={handlePublishCollection}
          onUnpublish={handleUnpublishCollection}
          onClose={() => setShareCollection(null)}
        />
      )}

      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title={deleteTarget?.type === 'notebook' ? 'Delete Notebook' : 'Delete Collection'}
        description={deleteTarget ? `Are you sure you want to delete "${deleteTarget.name}"? ${deleteTarget.type === 'collection' ? 'The notebooks inside will not be deleted.' : 'This action cannot be undone.'}` : ''}
      />

      <ImportModal
        isOpen={showImport}
        onClose={() => setShowImport(false)}
        onImport={handleImport}
      />
    </div>
  );
}