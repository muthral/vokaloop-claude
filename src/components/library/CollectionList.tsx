// src/components/library/CollectionList.tsx
import { useState } from 'react';
import { Folder, FolderOpen, Pencil, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { Collection } from '@/types';

interface CollectionListProps {
  collections: Collection[];
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
}

export default function CollectionList({ collections, onRename, onDelete }: CollectionListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Collections</h3>
      {collections.length === 0 ? <p className="text-sm text-muted-foreground">No collections yet</p> : collections.map((col) => (
        <div key={col.id} className="border rounded-lg overflow-hidden">
          <div className="flex items-center justify-between p-3 hover:bg-muted/50 cursor-pointer" onClick={() => setExpandedId(expandedId === col.id ? null : col.id)}>
            <div className="flex items-center gap-2">
              {expandedId === col.id ? <FolderOpen className="h-4 w-4" /> : <Folder className="h-4 w-4" />}
              {editingId === col.id ? (
                <Input value={editName} onChange={(e) => setEditName(e.target.value)} onBlur={() => { if (editName.trim()) onRename(col.id, editName.trim()); setEditingId(null); setEditName(''); }} onKeyDown={(e) => e.key === 'Enter' && (onRename(col.id, editName.trim()), setEditingId(null))} className="h-7 w-40" onClick={(e) => e.stopPropagation()} autoFocus />
              ) : <span className="text-sm font-medium">{col.name}</span>}
            </div>
            <div className="flex gap-1">
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); setEditingId(col.id); setEditName(col.name); }}><Pencil className="h-3 w-3" /></Button>
              <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={(e) => { e.stopPropagation(); onDelete(col.id); }}><Trash2 className="h-3 w-3" /></Button>
            </div>
          </div>
          {expandedId === col.id && <div className="p-3 border-t"><p className="text-xs text-muted-foreground italic">Drag notebooks here.</p></div>}
        </div>
      ))}
    </div>
  );
}