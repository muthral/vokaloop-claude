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
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      try {
        if (file.name.endsWith('.json')) {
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
        } else if (file.name.endsWith('.csv')) {
          // Parse CSV
          const lines = text.split('\n').filter(l => l.trim());
          if (lines.length < 2) return;
          const headers = lines[0].split(',').map(h => h.replace(/"/g, '').trim());
          const contentIdx = headers.indexOf('content');
          const titleIdx = headers.indexOf('title');
          const modeIdx = headers.indexOf('mode');
          const sourceLangIdx = headers.indexOf('sourceLang');
          const targetLangIdx = headers.indexOf('targetLang');
          const globalLangIdx = headers.indexOf('globalLang');

          const notebooks = lines.slice(1).map(line => {
            // Simple CSV parser — handles quoted fields
            const cols: string[] = [];
            let current = '';
            let inQuotes = false;
            for (let i = 0; i < line.length; i++) {
              const ch = line[i];
              if (ch === '"' && !inQuotes) { inQuotes = true; continue; }
              if (ch === '"' && inQuotes) {
                if (line[i+1] === '"') { current += '"'; i++; continue; }
                inQuotes = false; continue;
              }
              if (ch === ',' && !inQuotes) { cols.push(current); current = ''; continue; }
              current += ch;
            }
            cols.push(current);

            return {
              id: crypto.randomUUID(),
              title: cols[titleIdx]?.replace(/^"|"$/g, '') || 'Untitled',
              mode: cols[modeIdx]?.replace(/^"|"$/g, '') || 'focus',
              content: JSON.parse(cols[contentIdx]?.replace(/""/g, '"') || '{}'),
              sourceLang: cols[sourceLangIdx]?.replace(/^"|"$/g, '') || 'en-US',
              targetLang: cols[targetLangIdx]?.replace(/^"|"$/g, '') || 'id-ID',
              globalLang: cols[globalLangIdx]?.replace(/^"|"$/g, '') || 'en-US',
            };
          });
          onImport(notebooks);
        }
      } catch (err) {
        console.error('Import failed:', err);
        alert('Invalid file format. Please check your JSON or CSV file.');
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
          <p className="text-sm text-muted-foreground mb-2">Drag & drop a JSON or CSV file</p>
          <label className="cursor-pointer text-sm text-primary font-medium hover:underline">
            or browse files
            <input type="file" accept=".json,.csv" className="hidden" onChange={handleFileInput} />
          </label>
        </div>
      </DialogContent>
    </Dialog>
  );
}