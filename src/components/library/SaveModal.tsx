// src/components/library/SaveModal.tsx
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Collection } from '@/types';

interface SaveModalProps {
  isOpen: boolean;
  collections: Collection[];
  maxCollections: number;
  isPremium: boolean;
  onSave: (collectionId: string | null) => void;
  onNewCollection: (name: string) => void;
  onClose: () => void;
}

export default function SaveModal({ isOpen, collections, maxCollections, isPremium, onSave, onNewCollection, onClose }: SaveModalProps) {
  const [newName, setNewName] = useState('');
  const [showNew, setShowNew] = useState(false);
  const canCreateNew = isPremium || collections.length < maxCollections;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader><DialogTitle>Save to Collection</DialogTitle></DialogHeader>
        {collections.length > 0 && (
          <div className="space-y-2">
            {collections.map((col) => (
              <Button key={col.id} variant="outline" className="w-full justify-start" onClick={() => onSave(col.id)}>📁 {col.name}</Button>
            ))}
          </div>
        )}
        <Button className="w-full" onClick={() => onSave(null)}>Save to Library</Button>
        <div className="border-t pt-3">
          {showNew ? (
            <div className="flex gap-2">
              <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Collection name" onKeyDown={(e) => e.key === 'Enter' && (onNewCollection(newName.trim()), setNewName(''), setShowNew(false))} />
              <Button size="sm" onClick={() => { onNewCollection(newName.trim()); setNewName(''); setShowNew(false); }}>Create</Button>
            </div>
          ) : (
            <Button variant="link" size="sm" onClick={() => setShowNew(true)} disabled={!canCreateNew}>
              + New Collection {!canCreateNew && !isPremium && <span className="text-xs text-rose-500 ml-1">(Premium)</span>}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}