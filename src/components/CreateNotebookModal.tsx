// src/components/CreateNotebookModal.tsx
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Crown } from 'lucide-react';
import type { NotebookMode } from '@/types';

interface CreateNotebookModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (title: string, mode: NotebookMode) => void;
  isPremium?: boolean;
}

export default function CreateNotebookModal({ isOpen, onClose, onCreate, isPremium = false }: CreateNotebookModalProps) {
  const [title, setTitle] = useState('Untitled Notebook');
  const [mode, setMode] = useState<NotebookMode>('focus');

  const handleCreate = () => {
    if (mode === 'custom' && !isPremium) return;
    if (mode === 'translate' && !isPremium) return;
    onCreate(title.trim() || 'Untitled Notebook', mode);
    onClose();
  };

  const handleOpenChange = (open: boolean) => {
    if (open) {
      setTitle('Untitled Notebook');
      setMode('focus');
    }
    if (!open) onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>New Notebook</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="nb-title">Title</Label>
            <Input
              id="nb-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Notebook title"
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            />
          </div>
          <div className="space-y-2">
            <Label>Mode</Label>
            <Select value={mode} onValueChange={(v) => setMode(v as NotebookMode)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="focus">Focus</SelectItem>
                <SelectItem value="translate" disabled={!isPremium}>
                  Translate {!isPremium && <Crown className="h-3 w-3 inline text-amber-500 ml-1" />}
                </SelectItem>
                <SelectItem value="custom" disabled={!isPremium}>
                  Custom {!isPremium && <Crown className="h-3 w-3 inline text-amber-500 ml-1" />}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button className="w-full" onClick={handleCreate}>Create</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}