// src/hooks/useCollection.ts
import { useState, useCallback } from 'react';
import * as collectionService from '../services/collection';
import type { Collection } from '../types';
import { supabase } from '@/lib/supabase';

export function useCollection(userId: string | undefined) {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(false);
  const [collectionNotebooks, setCollectionNotebooks] = useState<Record<string, string[]>>({});

  const loadCollections = useCallback(async () => {
  if (!userId) {
    setCollections([]);
    setCollectionNotebooks({});
    return;
  }
    setLoading(true);
    try {
      const data = await collectionService.fetchCollections(userId);
      setCollections(data);
      const map: Record<string, string[]> = {};
      for (const col of data) {
        const ids = await collectionService.fetchNotebookIdsByCollection(col.id);
        map[col.id] = ids;
      }
      setCollectionNotebooks(map);
    } catch {
      // fail silently
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const addToCollection = useCallback(
    async (collectionId: string, notebookId: string) => {
      await collectionService.addNotebookToCollection(collectionId, notebookId);
      setCollectionNotebooks(prev => ({
        ...prev,
        [collectionId]: [...(prev[collectionId] || []), notebookId],
      }));
    },
    []
  );

  const removeFromCollection = useCallback(
    async (collectionId: string, notebookId: string) => {
      await collectionService.removeNotebookFromCollection(collectionId, notebookId);
      setCollectionNotebooks(prev => ({
        ...prev,
        [collectionId]: (prev[collectionId] || []).filter(id => id !== notebookId),
      }));
    },
    []
  );

  const createCollection = useCallback(async (name: string) => {
    if (!userId) return;
    const col = await collectionService.createCollection(userId, name);
    setCollections(prev => [col, ...prev]);
    setCollectionNotebooks(prev => ({ ...prev, [col.id]: [] }));
    return col;
  }, [userId]);

  const renameCollection = useCallback(async (id: string, name: string) => {
    await collectionService.updateCollection(id, name);
    setCollections(prev => prev.map(c => c.id === id ? { ...c, name } : c));
  }, []);

  const removeCollection = useCallback(async (id: string) => {
  await collectionService.deleteCollection(id);

  if (userId) {
    const { data } = await supabase
      .from('profiles')
      .select('quest_collections')
      .eq('id', userId)
      .single();

    const current = data?.quest_collections ?? [];

    await supabase
      .from('profiles')
      .update({
        quest_collections: current.filter((c: string) => c !== id),
      })
      .eq('id', userId);
  }

  setCollections(prev => prev.filter(c => c.id !== id));

  setCollectionNotebooks(prev => {
    const copy = { ...prev };
    delete copy[id];
    return copy;
  });
}, [userId]);

  return {
    collections,
    collectionNotebooks,
    loading,
    loadCollections,
    createCollection,
    renameCollection,
    removeCollection,
    addToCollection,
    removeFromCollection,
  };
}