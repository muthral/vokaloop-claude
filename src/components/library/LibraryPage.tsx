// src/components/library/LibraryPage.tsx
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCollection } from '@/hooks/useCollection';
import { notebookRepository } from '@/services/notebookRepository';
import NotebookCard from './NotebookCard';
import CollectionList from './CollectionList';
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
  onLoginPrompt,
  isLoggedIn,
}: LibraryPageProps) {
  const { collections, loadCollections, createCollection, renameCollection, removeCollection } = useCollection(userId);
  const [newColName, setNewColName] = useState('');
  const [showNewCol, setShowNewCol] = useState(false);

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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Library</h2>
        <Button variant="outline" size="sm" onClick={onNewNotebook}>+ New Notebook</Button>
      </div>

      <CollectionList collections={collections} onRename={renameCollection} onDelete={removeCollection} />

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
              onShare={(_id) => {}}
              onClick={onReadNotebook}
            />
          ))
        )}
      </div>
    </div>
  );
}