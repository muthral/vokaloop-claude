// src/components/ImportModal.tsx
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Upload } from 'lucide-react';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (notebooks: any[]) => void;
}

export default function ImportModal({ isOpen, onClose, onImport }: ImportModalProps) {
  const [dragOver, setDragOver] = useState(false);

  const parseFile = (file: File) => {
    if (!file.name.endsWith('.json')) {
      alert('Please upload a JSON file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      try {
        const data = JSON.parse(text);
        const items = Array.isArray(data) ? data : [data];
        const notebooks = items.map((item: any) => ({
          id: crypto.randomUUID(),
          title: item.title || 'Untitled',
          mode: item.mode || 'focus',
          content: item.content || { type: 'doc', content: [] },
          sourceLang: item.sourceLang || 'en-US',
          targetLang: item.targetLang || 'id-ID',
          globalLang: item.globalLang || 'en-US',
        }));
        onImport(notebooks);
        onClose();
      } catch (err) {
        console.error('Import failed:', err);
        alert('Invalid JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) parseFile(file);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) parseFile(file);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Import Notebook</DialogTitle>
        </DialogHeader>
        <div
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${dragOver ? 'border-primary bg-primary/5' : 'border-gray-300 dark:border-gray-600'}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
        >
          <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
          <p className="text-sm text-muted-foreground mb-2">Drag & drop a JSON file</p>
          <label className="cursor-pointer text-sm text-primary font-medium hover:underline">
            or browse files
            <input type="file" accept=".json" className="hidden" onChange={handleFileInput} />
          </label>
        </div>
      </DialogContent>
    </Dialog>
  );
}