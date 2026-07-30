// src/pages/SharedNotebookPage.tsx
import { useEffect, useState } from 'react';
import { ArrowLeft, BookmarkPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { notebookRepository } from '@/services/notebookRepository';
import { parseAudioBlocks } from '@/utils/parseAudioBlocks';
import type { Notebook } from '@/types';

interface SharedNotebookPageProps {
  shareId: string;
  onSave: (notebookId: string) => void;
  onClose: () => void;
}

export default function SharedNotebookPage({ shareId, onSave, onClose }: SharedNotebookPageProps) {
  const { user } = useAuth();
  const [notebook, setNotebook] = useState<Notebook | null>(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
  notebookRepository
    .getByShareId(shareId)
    .then((data) => {
      console.log("NOTEBOOK:", data);
      console.log("CONTENT:", data?.content);
      console.log("CONTENT JSON:", JSON.stringify(data?.content, null, 2));

      setNotebook(data);
    })
    .finally(() => setLoading(false));
}, [shareId]);

  const handleSave = async () => {
    if (!notebook || !user) return;
    try {
      const nb = await notebookRepository.createWithContent(user.id, {
        title: notebook.title,
        mode: notebook.mode,
        content: notebook.content,
        sourceLang: notebook.sourceLang || 'en-US',
        targetLang: notebook.targetLang || 'id-ID',
        globalLang: notebook.globalLang || 'en-US',
      });
      setSaved(true);
      onSave(nb.id);
    } catch (err) {
      console.error('Save failed:', err);
    }
  };

  // Render mini content preview
  const renderPreview = () => {
    if (!notebook?.content?.content) return <p className="text-muted-foreground text-sm">Empty notebook</p>;
    return notebook.content.content.map((node: any, i: number) => {
      if (node.type === 'paragraph') {
        return (
          <p key={i} className="min-h-[32px] leading-[32px] my-0">
            {node.content?.map((child: any, j: number) => {
              if (child.type === 'audioBlock') {
                return <span key={j} className="bg-rose-100 dark:bg-rose-900 px-1 rounded text-sm">{child.attrs?.word || '...'}</span>;
              }
              if (child.type === 'text') {
                let el: React.ReactNode = child.text;
                if (child.marks) {
                  child.marks.forEach((mark: any) => {
                    if (mark.type === 'bold') el = <strong key={`b-${j}`}>{el}</strong>;
                    if (mark.type === 'italic') el = <em key={`i-${j}`}>{el}</em>;
                  });
                }
                return <span key={j}>{el}</span>;
              }
              if (child.type === 'hardBreak') return <br key={j} />;
              return null;
            })}
          </p>
        );
      }
      return null;
    });
  };

  if (loading) return <div className="text-center py-8 text-muted-foreground">Loading...</div>;

  if (!notebook) return (
    <div className="text-center py-8 space-y-4">
      <p className="text-muted-foreground">Notebook not found.</p>
      <Button variant="outline" onClick={onClose}>Go back</Button>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onClose}><ArrowLeft className="h-5 w-5" /></Button>
          <div>
            <h2 className="text-xl font-bold">{notebook.title}</h2>
            <p className="text-xs text-muted-foreground">{notebook.mode === 'focus' ? 'Focus' : notebook.mode === 'translate' ? 'Translate' : 'Custom'} • {parseAudioBlocks(notebook.content).length} words</p>
          </div>
        </div>
        {user && !saved && (
          <Button onClick={handleSave}><BookmarkPlus className="h-4 w-4 mr-1" /> Save to Library</Button>
        )}
        {saved && <span className="text-sm text-emerald-600 font-medium">✓ Saved</span>}
        {!user && (
          <Button size="sm" onClick={onClose}>Sign in to save</Button>
        )}
      </div>

      <div className="border rounded-lg p-6 paper-lines bg-[#fdf6e3] dark:bg-[#1e1b18] min-h-[200px] text-sm">
        {renderPreview()}
      </div>
    </div>
  );
}