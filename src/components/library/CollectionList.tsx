// src/components/library/CollectionList.tsx (FULL - tambah tombol public collection)

import { useState, useEffect, useRef } from 'react';
import { Folder, FolderOpen, Pencil, Trash2, ChevronRight, Check, X, Share2, ChevronUp, Globe } from 'lucide-react';
import { Input } from '@/components/ui/input'; 
import { Button } from '@/components/ui/button';
import type { Collection, Notebook } from '@/types';

interface CollectionListProps {
  collections: Collection[];
  notebooks: Notebook[];
  collectionNotebooks: Record<string, string[]>;
  loading?: boolean;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onDrop: (collectionId: string, notebookId: string) => void;
  onReadNotebook: (id: string) => void;
  onShareCollection: (id: string) => void;
  onTogglePublicCollection: (id: string, isPublic: boolean) => void;
  onRemoveNotebook?: (collectionId: string, notebookId: string) => void;
}

export default function CollectionList({
  collections,
  notebooks,
  collectionNotebooks,
  loading,
  onRename,
  onDelete,
  onDrop,
  onReadNotebook,
  onShareCollection,
  onTogglePublicCollection,
  onRemoveNotebook,
}: CollectionListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const onDragStart = () => {
      setIsDragging(true);
      document.body.classList.add('dragging');
    };
    const onDragEnd = () => {
      setIsDragging(false);
      document.body.classList.remove('dragging');
      if (scrollIntervalRef.current) {
        cancelAnimationFrame(scrollIntervalRef.current);
        scrollIntervalRef.current = null;
      }
    };
    document.addEventListener('dragstart', onDragStart);
    document.addEventListener('dragend', onDragEnd);
    return () => {
      document.removeEventListener('dragstart', onDragStart);
      document.removeEventListener('dragend', onDragEnd);
      document.body.classList.remove('dragging');
      if (scrollIntervalRef.current) {
        cancelAnimationFrame(scrollIntervalRef.current);
      }
    };
  }, []);

  const scrollIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isDragging) return;
    const scroll = () => {
      document.documentElement.scrollTop = Math.max(0, document.documentElement.scrollTop - 8);
      scrollIntervalRef.current = requestAnimationFrame(scroll);
    };
    scrollIntervalRef.current = requestAnimationFrame(scroll);
    return () => {
      if (scrollIntervalRef.current) {
        cancelAnimationFrame(scrollIntervalRef.current);
      }
    };
  }, [isDragging]);

  const handleDragOver = (e: React.DragEvent, collectionId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverId(collectionId);
  };

  const handleDragLeave = () => setDragOverId(null);

  const handleDrop = (e: React.DragEvent, collectionId: string) => {
    e.preventDefault();
    setDragOverId(null);
    const notebookId = e.dataTransfer.getData('text/plain');
    if (notebookId) onDrop(collectionId, notebookId);
  };

  const handleSaveRename = (id: string) => {
    if (editName.trim()) onRename(id, editName.trim());
    setEditingId(null);
    setEditName('');
  };

  const handleTogglePublic = (e: React.MouseEvent, collectionId: string, currentStatus: boolean) => {
    e.stopPropagation();
    onTogglePublicCollection(collectionId, !currentStatus);
  };

  const getNotebooksInCol = (colId: string): Notebook[] => {
    const ids = collectionNotebooks[colId] || [];
    return ids.map(id => notebooks.find(n => n.id === id)).filter(Boolean) as Notebook[];
  };

  return (
    <div className="space-y-2">
      {isDragging && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
          <div className="w-10 h-10 rounded-full border border-gray-300 dark:border-gray-600 flex items-center justify-center bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm shadow-md">
            <ChevronUp className="h-5 w-5 text-gray-400" />
          </div>
        </div>
      )}

      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Collections</h3>

      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      ) : collections.length === 0 ? (
        <p className="text-sm text-muted-foreground">No collections yet</p>
      ) : (
        collections.map((col) => (
          <div
            key={col.id}
            id={`collection-${col.id}`}
            className={`border rounded-lg overflow-hidden transition-colors ${dragOverId === col.id ? 'border-primary bg-primary/5' : ''}`}
            onDragOver={(e) => handleDragOver(e, col.id)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, col.id)}
          >
            <div
              className="flex items-center justify-between p-3 hover:bg-muted/50 cursor-pointer"
              onClick={() => setExpandedId(expandedId === col.id ? null : col.id)}
            >
              <div className="flex items-center gap-2">
                <ChevronRight className={`h-4 w-4 transition-transform ${expandedId === col.id ? 'rotate-90' : ''}`} />
                {expandedId === col.id ? <FolderOpen className="h-4 w-4" /> : <Folder className="h-4 w-4" />}
                {editingId === col.id ? (
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <Input value={editName} onChange={(e) => setEditName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSaveRename(col.id)} className="h-7 w-36" autoFocus />
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleSaveRename(col.id)}><Check className="h-3 w-3" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditingId(null)}><X className="h-3 w-3" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => onDelete(col.id)}><Trash2 className="h-3 w-3" /></Button>
                  </div>
                ) : (
                  <span className="text-sm font-medium">{col.name}</span>
                )}
                <span className="text-xs text-muted-foreground">({getNotebooksInCol(col.id).length})</span>
              </div>
              {editingId !== col.id && (
                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={(e) => {
                      e.stopPropagation();
                      onShareCollection(col.id);
                    }}
                  >
                    <Share2 className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={`h-7 w-7 transition-colors ${col.is_published ? 'text-emerald-500' : 'text-muted-foreground'}`}
                    onClick={(e) => handleTogglePublic(e, col.id, col.is_published || false)}
                    title={col.is_published ? 'Make Private' : 'Make Public'}
                  >
                    <Globe className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => { setEditingId(col.id); setEditName(col.name); }}
                  >
                    <Pencil className="h-3 w-3" />
                  </Button>
                </div>
              )}
            </div>
            {expandedId === col.id && (
              <div className="p-3 border-t space-y-2">
                {getNotebooksInCol(col.id).length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">Drag notebooks here</p>
                ) : (
                  getNotebooksInCol(col.id).map((nb) => (
                    <div key={nb.id} className="text-sm px-2 py-1 bg-muted/30 rounded flex items-center justify-between hover:bg-muted/50">
                      <span className="cursor-pointer" onClick={() => onReadNotebook(nb.id)}>📓 {nb.title}</span>
                      {onRemoveNotebook && (
                        <button className="text-xs text-muted-foreground hover:text-destructive ml-2" onClick={(e) => { e.stopPropagation(); onRemoveNotebook(col.id, nb.id); }}>
                          ✕
                        </button>
                      )}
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