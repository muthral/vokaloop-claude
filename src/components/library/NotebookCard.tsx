// src/components/library/NotebookCard.tsx
import { Play, Pencil, Share2, Trash2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { Notebook } from '@/types';

interface NotebookCardProps {
  notebook: Notebook;
  onPlay: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onShare: (id: string) => void;
  onClick: (id: string) => void;
}

export default function NotebookCard({ notebook, onPlay, onEdit, onDelete, onShare, onClick }: NotebookCardProps) {
  const modeLabel = notebook.mode === 'focus' ? 'Focus' : notebook.mode === 'translate' ? 'Translate' : 'Custom';
  return (
    <Card
      className="hover:shadow-md transition-shadow cursor-pointer"
      onClick={() => onClick(notebook.id)}
    >
      <CardContent className="p-4 flex items-start justify-between">
        <div className="space-y-1">
          <h3 className="font-semibold">{notebook.title}</h3>
          <p className="text-xs text-muted-foreground">{modeLabel}</p>
          <p className="text-xs text-muted-foreground">Updated {new Date(notebook.updated_at).toLocaleDateString()}</p>
          {notebook.is_published && <span className="text-xs text-emerald-600">🔗 Published</span>}
        </div>
        <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
          <Button size="sm" onClick={() => onPlay(notebook.id)}><Play className="h-4 w-4" /></Button>
          <Button variant="outline" size="sm" onClick={() => onEdit(notebook.id)}><Pencil className="h-4 w-4" /></Button>
          <Button variant="outline" size="sm" onClick={() => onShare(notebook.id)}><Share2 className="h-4 w-4" /></Button>
          <Button variant="outline" size="sm" onClick={() => onDelete(notebook.id)} className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
        </div>
      </CardContent>
    </Card>
  );
}