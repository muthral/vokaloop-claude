// src/components/library/NotebookCard.tsx
import { useState, useRef, useEffect } from 'react';
import { Play, Pencil, Share2, Trash2, GripVertical, EllipsisVertical, X } from 'lucide-react';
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
  const menuRef = useRef<HTMLDivElement>(null);
  const modeLabel = notebook.mode === 'focus' ? 'Focus' : notebook.mode === 'translate' ? 'Translate' : 'Custom';

  const handleToggleMenu = (e: React.MouseEvent) => {
    e.stopPropagation();
    setMenuOpen(!menuOpen);
  };

  const handleCloseMenu = () => {
    setMenuOpen(false);
  };

  useEffect(() => {
    if (!menuOpen) {
      document.body.style.overflow = '';
      return;
    }
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('text/plain', notebook.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  return (
    <>
      <Card
        className="hover:shadow-md transition-shadow cursor-pointer group"
        onClick={() => onClick(notebook.id)}
        draggable
        onDragStart={handleDragStart}
      >
        <CardContent className="p-3.5 sm:p-4 flex items-start justify-between gap-2">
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
          <div className="flex items-start flex-shrink-0" onClick={(e) => e.stopPropagation()}>
            <Button size="sm" className="h-8 w-8 sm:h-8 sm:w-auto" onClick={() => onPlay(notebook.id)}>
              <Play className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" className="h-8 w-8 sm:h-8 sm:w-auto ml-2" onClick={() => onEdit(notebook.id)}>
              <Pencil className="h-4 w-4" />
            </Button>
            <div className="hidden sm:flex ml-0.5 gap-0.5">
              <Button variant="outline" size="sm" onClick={() => onShare(notebook.id)}><Share2 className="h-4 w-4" /></Button>
              <Button variant="outline" size="sm" onClick={() => onDelete(notebook.id)} className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
            </div>
            <div className="sm:hidden relative ml-0.5" ref={menuRef}>
              <Button variant="ghost" size="sm" className="h-8 w-8 pr-1" onClick={handleToggleMenu}>
                <EllipsisVertical className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {menuOpen && (
        <>
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40" onClick={handleCloseMenu} />
          <div
            className="fixed z-50 bg-background border rounded-xl shadow-2xl py-2 min-w-[160px]"
            style={{
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end px-3 pb-1">
              <button
                onClick={handleCloseMenu}
                className="p-1 rounded-full hover:bg-muted transition-colors"
              >
                <X className="h-4 w-4 text-muted-foreground" />
              </button>
            </div>
            <button
              className="w-full text-left px-4 py-2.5 text-sm hover:bg-muted flex items-center gap-2"
              onClick={() => { onShare(notebook.id); handleCloseMenu(); }}
            >
              <Share2 className="h-4 w-4" /> Share
            </button>
            <button
              className="w-full text-left px-4 py-2.5 text-sm hover:bg-muted text-destructive flex items-center gap-2 border-t"
              onClick={() => { onDelete(notebook.id); handleCloseMenu(); }}
            >
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          </div>
        </>
      )}
    </>
  );
}