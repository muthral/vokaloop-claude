// src/hooks/useNotebook.ts
import { useState, useCallback } from 'react';
import * as notebookService from '../services/notebook';
import { useLocalNotebook } from './useLocalNotebook';
import type { Notebook, NotebookMode } from '../types';

export function useNotebook(userId: string | undefined) {
  const [notebooks, setNotebooks] = useState<Notebook[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const localNotebook = useLocalNotebook();

  const loadNotebooks = useCallback(async () => {
    if (userId) {
      setLoading(true);
      setError(null);
      try {
        const data = await notebookService.fetchNotebooks(userId);
        setNotebooks(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    } else {
      localNotebook.loadNotebooks();
      setNotebooks(localNotebook.notebooks);
    }
  }, [userId, localNotebook]);

  const createNotebook = useCallback(async (title: string, mode: NotebookMode = 'vocabulary') => {
    if (userId) {
      const nb = await notebookService.createNotebook(userId, title, mode);
      setNotebooks((prev) => [nb, ...prev]);
      return nb;
    } else {
      const nb = localNotebook.createNotebook(title, mode);
      setNotebooks(localNotebook.notebooks);
      return nb;
    }
  }, [userId, localNotebook]);

  const updateNotebook = useCallback(
    async (id: string, updates: Partial<Pick<Notebook, 'title' | 'content' | 'mode'>>) => {
      if (userId) {
        const updated = await notebookService.updateNotebook(id, updates);
        setNotebooks((prev) => prev.map((nb) => (nb.id === id ? { ...nb, ...updated } : nb)));
        return updated;
      } else {
        const updated = localNotebook.updateNotebook(id, updates);
        setNotebooks(localNotebook.notebooks);
        return updated;
      }
    },
    [userId, localNotebook]
  );

  const removeNotebook = useCallback(async (id: string) => {
    if (userId) {
      await notebookService.deleteNotebook(id);
      setNotebooks((prev) => prev.filter((nb) => nb.id !== id));
    } else {
      localNotebook.removeNotebook(id);
      setNotebooks(localNotebook.notebooks);
    }
  }, [userId, localNotebook]);

  return { notebooks, loading, error, loadNotebooks, createNotebook, updateNotebook, removeNotebook };
}