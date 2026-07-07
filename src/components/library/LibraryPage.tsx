// src/components/library/LibraryPage.tsx
import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNotebook } from '@/hooks/useNotebook';
import { useCollection } from '@/hooks/useCollection';
import NotebookCard from './NotebookCard';
import CollectionList from './CollectionList';

interface LibraryPageProps {
  userId: string;
  onPlayNotebook: (id: string) => void;
  onEditNotebook: (id: string) => void;
  onClose: () => void;
}

export default function LibraryPage({ userId, onPlayNotebook, onEditNotebook, onClose }: LibraryPageProps) {
  const { notebooks, loading, loadNotebooks, createNotebook, removeNotebook } = useNotebook(userId);
  const { collections, loadCollections, createCollection, renameCollection, removeCollection } = useCollection(userId);
  const [newTitle, setNewTitle] = useState('');
  const [newColName, setNewColName] = useState('');
  const [showNewCol, setShowNewCol] = useState(false);

  useEffect(() => { loadNotebooks(); loadCollections(); }, [loadNotebooks, loadCollections]);

  const lastPlayed = notebooks[0];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Library</h2>
        <Button variant="ghost" size="icon" onClick={onClose}><X className="h-5 w-5" /></Button>
      </div>

      {lastPlayed && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Last Played</h3>
          <NotebookCard notebook={lastPlayed} onPlay={onPlayNotebook} onEdit={onEditNotebook} onDelete={removeNotebook} onShare={(_id) => {}} />
        </div>
      )}

      <CollectionList collections={collections} onRename={renameCollection} onDelete={removeCollection} />

      {showNewCol ? (
        <div className="flex gap-2">
          <Input value={newColName} onChange={(e) => setNewColName(e.target.value)} placeholder="Collection name" onKeyDown={(e) => e.key === 'Enter' && (createCollection(newColName.trim()), setNewColName(''), setShowNewCol(false))} />
          <Button size="sm" onClick={() => { createCollection(newColName.trim()); setNewColName(''); setShowNewCol(false); }}>Create</Button>
          <Button size="sm" variant="outline" onClick={() => setShowNewCol(false)}>Cancel</Button>
        </div>
      ) : (
        <Button variant="link" size="sm" onClick={() => setShowNewCol(true)}>+ New Collection</Button>
      )}

      <div className="space-y-3 pt-4 border-t">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">New Notebook</h3>
        <div className="flex gap-2">
          <Input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Notebook title" onKeyDown={(e) => e.key === 'Enter' && (createNotebook(newTitle.trim()), setNewTitle(''))} />
          <Button onClick={() => { createNotebook(newTitle.trim()); setNewTitle(''); }}>+ Create</Button>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">All Notebooks</h3>
        {loading ? <p className="text-muted-foreground text-center py-8">Loading...</p> :
         notebooks.length === 0 ? <p className="text-muted-foreground text-center py-8">No notebooks yet.</p> :
         notebooks.slice(1).map((nb) => <NotebookCard key={nb.id} notebook={nb} onPlay={onPlayNotebook} onEdit={onEditNotebook} onDelete={removeNotebook} onShare={(_id) => {}} />)}
      </div>
    </div>
  );
}