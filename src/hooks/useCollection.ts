// src/hooks/useCollection.ts
import { useState, useCallback } from 'react';
import * as collectionService from '../services/collection';
import type { Collection } from '../types';

export function useCollection(userId: string | undefined) {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(false);

  const loadCollections = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const data = await collectionService.fetchCollections(userId);
      setCollections(data);
    } catch {
      // fail silently
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const createCollection = useCallback(async (name: string) => {
    if (!userId) return;
    const col = await collectionService.createCollection(userId, name);
    setCollections((prev) => [col, ...prev]);
    return col;
  }, [userId]);

  const renameCollection = useCallback(async (id: string, name: string) => {
    const updated = await collectionService.updateCollection(id, name);
    setCollections((prev) => prev.map((c) => (c.id === id ? updated : c)));
  }, []);

  const removeCollection = useCallback(async (id: string) => {
    await collectionService.deleteCollection(id);
    setCollections((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const addToCollection = useCallback(async (collectionId: string, notebookId: string) => {
    await collectionService.addNotebookToCollection(collectionId, notebookId);
  }, []);

  const removeFromCollection = useCallback(async (collectionId: string, notebookId: string) => {
    await collectionService.removeNotebookFromCollection(collectionId, notebookId);
  }, []);

  return { collections, loading, loadCollections, createCollection, renameCollection, removeCollection, addToCollection, removeFromCollection };
}