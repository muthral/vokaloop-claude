// src/hooks/useQuest.ts
import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

export function useQuest(userId: string | undefined) {
  const [loading, setLoading] = useState(false);

  const getQuestCollections = useCallback(async () => {
    if (!userId) return [];
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('quest_collections')
        .eq('id', userId)
        .single();
      if (error) throw error;
      return data?.quest_collections || [];
    } catch (err) {
      console.error('Failed to get quest collections:', err);
      return [];
    }
  }, [userId]);

  const saveQuestCollections = useCallback(async (collectionIds: string[]) => {
    if (!userId) return;
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ quest_collections: collectionIds })
        .eq('id', userId);
      if (error) throw error;
    } catch (err) {
      console.error('Failed to save quest collections:', err);
    }
  }, [userId]);

  const getRandomNotebookForQuest = useCallback(async () => {
    if (!userId) return null;
    try {
      const collectionIds = await getQuestCollections();
      if (collectionIds.length === 0) return null;

      const { data: notebookIds, error: linkError } = await supabase
        .from('collection_notebooks')
        .select('notebook_id')
        .in('collection_id', collectionIds);

      if (linkError || !notebookIds || notebookIds.length === 0) return null;

      const ids = notebookIds.map((item: any) => item.notebook_id);

      const { data: notebooks, error: nbError } = await supabase
        .from('notebooks')
        .select('*')
        .in('id', ids)
        .eq('user_id', userId);

      if (nbError || !notebooks || notebooks.length === 0) return null;

      const randomIndex = Math.floor(Math.random() * notebooks.length);
      return notebooks[randomIndex];
    } catch (err) {
      console.error('Failed to get random notebook:', err);
      return null;
    }
  }, [userId, getQuestCollections]);

  const addQuestPoints = useCallback(async (points: number) => {
    if (!userId) return;
    try {
      const { data: current, error } = await supabase
        .from('user_stats')
        .select('total_points')
        .eq('user_id', userId)
        .single();

      if (error || !current) return;

      await supabase
        .from('user_stats')
        .update({ total_points: (current.total_points || 0) + points })
        .eq('user_id', userId);
    } catch (err) {
      console.error('Failed to add quest points:', err);
    }
  }, [userId]);

  return {
    getQuestCollections,
    saveQuestCollections,
    getRandomNotebookForQuest,
    addQuestPoints,
    loading,
  };
}