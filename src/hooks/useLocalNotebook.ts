// src/hooks/useLocalNotebook.ts
import { useState, useCallback } from 'react';
import type { Notebook, NotebookMode } from '../types';

const STORAGE_KEY = 'lingoloop-notebooks';

function loadFromStorage(): Notebook[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveToStorage(notebooks: Notebook[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notebooks));
}

let localId = Date.now();

export function useLocalNotebook() {
  const [notebooks, setNotebooks] = useState<Notebook[]>(loadFromStorage);

  const loadNotebooks = useCallback(() => {
    setNotebooks(loadFromStorage());
  }, []);

  const createNotebook = useCallback((title: string, mode: NotebookMode = 'vocabulary') => {
    const newNotebook: Notebook = {
      id: `local-${localId++}`,
      user_id: 'guest',
      title,
      mode,
      content: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              { type: 'audioBlock', attrs: { word: '', audioType: mode === 'custom' ? 'custom' : 'vocabulary' } },
              { type: 'text', text: ' ' },
              { type: 'audioBlock', attrs: { word: '', audioType: mode === 'translation' ? 'translation' : mode === 'custom' ? 'custom' : 'vocabulary' } },
              { type: 'text', text: ' ' },
              { type: 'audioBlock', attrs: { word: '', audioType: 'vocabulary' } },
              { type: 'text', text: ' ' },
              { type: 'audioBlock', attrs: { word: '', audioType: 'vocabulary' } },
              { type: 'text', text: ' ' },
              { type: 'audioBlock', attrs: { word: '', audioType: 'vocabulary' } },
            ],
          },
        ],
      },
      is_published: false,
      share_id: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    const updated = [newNotebook, ...notebooks];
    saveToStorage(updated);
    setNotebooks(updated);
    return newNotebook;
  }, [notebooks]);

  const updateNotebook = useCallback(
    (id: string, updates: Partial<Pick<Notebook, 'title' | 'content' | 'mode'>>) => {
      const updated = notebooks.map((nb) =>
        nb.id === id ? { ...nb, ...updates, updated_at: new Date().toISOString() } : nb
      );
      saveToStorage(updated);
      setNotebooks(updated);
      return updated.find((nb) => nb.id === id)!;
    },
    [notebooks]
  );

  const removeNotebook = useCallback(
    (id: string) => {
      const updated = notebooks.filter((nb) => nb.id !== id);
      saveToStorage(updated);
      setNotebooks(updated);
    },
    [notebooks]
  );

  return { notebooks, loading: false, error: null, loadNotebooks, createNotebook, updateNotebook, removeNotebook };
}