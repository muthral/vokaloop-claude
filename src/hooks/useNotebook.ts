// src/hooks/useNotebook.ts
import { useState, useCallback, useEffect } from 'react';
import * as notebookService from '../services/notebook';
import { localNotebookHelper } from './useLocalNotebook';
import type { Notebook, NotebookMode } from '../types';

// Module-level state biar semua komponen share data yang sama
let globalNotebooks: Notebook[] = [];
let listeners: Array<() => void> = [];

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

export function useNotebook(userId: string | undefined) {
  const [, setTick] = useState(0);

  // Subscribe ke perubahan global
  useEffect(() => {
    const listener = () => setTick((t) => t + 1);
    listeners.push(listener);
    return () => {
      listeners = listeners.filter((l) => l !== listener);
    };
  }, []);

  const notebooks = globalNotebooks;

  const loadNotebooks = useCallback(async () => {
    if (userId && userId !== '') {
      try {
        globalNotebooks = await notebookService.fetchNotebooks(userId);
      } catch {
        globalNotebooks = localNotebookHelper.getAll();
      }
    } else {
      globalNotebooks = localNotebookHelper.getAll();
    }
    notifyListeners();
  }, [userId]);

  const createNotebook = useCallback(
    async (title: string, mode: NotebookMode = 'focus') => {
      let nb: Notebook;
      if (userId && userId !== '') {
        try {
          nb = await notebookService.createNotebook(userId, title, mode);
        } catch {
          nb = localNotebookHelper.create(title, mode);
        }
      } else {
        nb = localNotebookHelper.create(title, mode);
      }
      globalNotebooks = [nb, ...globalNotebooks];
      notifyListeners();
      return nb;
    },
    [userId]
  );

  const updateNotebook = useCallback(
    async (id: string, updates: Partial<Notebook>) => {
      let updated: Notebook;
      if (userId && userId !== '' && !id.startsWith('local-')) {
        try {
          updated = await notebookService.updateNotebook(id, updates);
        } catch {
          updated = localNotebookHelper.update(id, updates);
        }
      } else {
        updated = localNotebookHelper.update(id, updates);
      }
      globalNotebooks = globalNotebooks.map((nb) => (nb.id === id ? { ...nb, ...updated } : nb));
      notifyListeners();
      return updated;
    },
    [userId]
  );

  const removeNotebook = useCallback(
    async (id: string) => {
      if (userId && userId !== '' && !id.startsWith('local-')) {
        try {
          await notebookService.deleteNotebook(id);
        } catch {
          localNotebookHelper.remove(id);
        }
      } else {
        localNotebookHelper.remove(id);
      }
      globalNotebooks = globalNotebooks.filter((nb) => nb.id !== id);
      notifyListeners();
    },
    [userId]
  );

  return {
    notebooks,
    loading: false,
    error: null,
    loadNotebooks,
    createNotebook,
    updateNotebook,
    removeNotebook,
  };
}