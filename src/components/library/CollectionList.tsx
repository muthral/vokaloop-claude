// src/components/library/CollectionList.tsx
import { useState } from 'react';
import { Folder, FolderOpen, Pencil, Trash2, ChevronRight } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { Collection, Notebook } from '@/types';

interface CollectionListProps {
  collections: Collection[];
  notebooks: Notebook[];
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onDrop: (collectionId: string, notebookId: string) => void;
}

export default function CollectionList({ collections, notebooks, onRename, onDelete, onDrop }: CollectionListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const handleDragOver = (e: React.DragEvent, collectionId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverId(collectionId);
  };

  const handleDragLeave = () => {
    setDragOverId(null);
  };

  const handleDrop = (e: React.DragEvent, collectionId: string) => {
    e.preventDefault();
    setDragOverId(null);
    const notebookId = e.dataTransfer.getData('text/plain');
    if (notebookId) {
      onDrop(collectionId, notebookId);
    }
  };

  const collectionNotebooks = (collectionId: string) =>
    notebooks.filter((nb) => nb.user_id === collectionId);

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Collections</h3>
      {collections.length === 0 ? (
        <p className="text-sm text-muted-foreground">No collections yet</p>
      ) : (
        collections.map((col) => (
          <div
            key={col.id}
            className={`border rounded-lg overflow-hidden transition-colors ${
              dragOverId === col.id ? 'border-primary bg-primary/5' : ''
            }`}
            onDragOver={(e) => handleDragOver(e, col.id)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, col.id)}
          >
            <div
              className="flex items-center justify-between p-3 hover:bg-muted/50 cursor-pointer"
              onClick={() => setExpandedId(expandedId === col.id ? null : col.id)}
            >
              <div className="flex items-center gap-2">
                <ChevronRight
                  className={`h-4 w-4 transition-transform ${expandedId === col.id ? 'rotate-90' : ''}`}
                />
                {expandedId === col.id ? <FolderOpen className="h-4 w-4" /> : <Folder className="h-4 w-4" />}
                {editingId === col.id ? (
                  <Input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onBlur={() => { if (editName.trim()) onRename(col.id, editName.trim()); setEditingId(null); setEditName(''); }}
                    onKeyDown={(e) => e.key === 'Enter' && (onRename(col.id, editName.trim()), setEditingId(null))}
                    className="h-7 w-40"
                    onClick={(e) => e.stopPropagation()}
                    autoFocus
                  />
                ) : (
                  <span className="text-sm font-medium">{col.name}</span>
                )}
                <span className="text-xs text-muted-foreground">
                  ({collectionNotebooks(col.id).length})
                </span>
              </div>
              <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditingId(col.id); setEditName(col.name); }}>
                  <Pencil className="h-3 w-3" />
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => onDelete(col.id)}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </div>
            {expandedId === col.id && (
              <div className="p-3 border-t space-y-2">
                {collectionNotebooks(col.id).length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">Drag notebooks here</p>
                ) : (
                  collectionNotebooks(col.id).map((nb) => (
                    <div key={nb.id} className="text-sm px-2 py-1 bg-muted/30 rounded">
                      📓 {nb.title}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}