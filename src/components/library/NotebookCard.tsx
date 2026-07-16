// src/components/library/NotebookCard.tsx
import { useState } from 'react';
import { Play, Pencil, Share2, Trash2, GripVertical, EllipsisVertical } from 'lucide-react';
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
  const [menuOpen, setMenuOpen] = useState(false);
  const modeLabel = notebook.mode === 'focus' ? 'Focus' : notebook.mode === 'translate' ? 'Translate' : 'Custom';

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('text/plain', notebook.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  return (
    <Card
      className="hover:shadow-md transition-shadow cursor-pointer group"
      onClick={() => onClick(notebook.id)}
      draggable
      onDragStart={handleDragStart}
    >
      <CardContent className="p-3 sm:p-4 flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <div className="opacity-0 group-hover:opacity-50 transition-opacity cursor-grab flex-shrink-0 hidden sm:block">
            <GripVertical className="h-4 w-4" />
          </div>
          <div className="space-y-0.5 sm:space-y-1 min-w-0">
            <h3 className="font-semibold text-sm sm:text-base truncate">{notebook.title}</h3>
            <p className="text-xs text-muted-foreground">{modeLabel}</p>
            <p className="text-xs text-muted-foreground">Updated {new Date(notebook.updated_at).toLocaleDateString()}</p>
            {notebook.is_published && <span className="text-xs text-emerald-600">🔗 Published</span>}
          </div>
        </div>
        <div className="flex gap-0.5 sm:gap-1 flex-shrink-0 items-start" onClick={(e) => e.stopPropagation()}>
          {/* Play */}
          <Button size="sm" className="h-8 w-8 sm:h-8 sm:w-auto" onClick={() => onPlay(notebook.id)}>
            <Play className="h-4 w-4" />
          </Button>

          {/* Edit — selalu tampil */}
          <Button variant="outline" size="sm" className="h-8 w-8 sm:h-8 sm:w-auto" onClick={() => onEdit(notebook.id)}>
            <Pencil className="h-4 w-4" />
          </Button>

          {/* Desktop: Share + Delete langsung */}
          <div className="hidden sm:flex gap-0.5">
            <Button variant="outline" size="sm" onClick={() => onShare(notebook.id)}><Share2 className="h-4 w-4" /></Button>
            <Button variant="outline" size="sm" onClick={() => onDelete(notebook.id)} className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
          </div>

          {/* Mobile: titik 3 vertikal */}
          <div className="sm:hidden relative">
            <Button variant="ghost" size="sm" className="h-8 w-8" onClick={() => setMenuOpen(!menuOpen)}>
              <EllipsisVertical className="h-4 w-4" />
            </Button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-full mt-1 bg-background border rounded-lg shadow-lg py-1 z-50 min-w-[120px]">
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-muted flex items-center gap-2" onClick={() => { onShare(notebook.id); setMenuOpen(false); }}>
                    <Share2 className="h-3.5 w-3.5" /> Share
                  </button>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-muted text-destructive flex items-center gap-2" onClick={() => { onDelete(notebook.id); setMenuOpen(false); }}>
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}