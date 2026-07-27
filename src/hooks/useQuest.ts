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
      console.log('🟢 getRandomNotebookForQuest called');
      console.log('collectionIds:', collectionIds);
      
      if (collectionIds.length === 0) {
        console.log('No collections selected');
        return null;
      }

      const { data: notebookIds, error: linkError } = await supabase
        .from('collection_notebooks')
        .select('notebook_id')
        .in('collection_id', collectionIds);

      if (linkError) {
        console.error('Failed to fetch notebook IDs:', linkError);
        return null;
      }

      if (!notebookIds || notebookIds.length === 0) {
        console.log('No notebooks in selected collections');
        return null;
      }

      const ids = notebookIds.map((item: any) => item.notebook_id);

      const { data: notebooks, error: nbError } = await supabase
        .from('notebooks')
        .select('*')
        .in('id', ids)
        .eq('user_id', userId);

      if (nbError) {
        console.error('Failed to fetch notebooks:', nbError);
        return null;
      }

      if (!notebooks || notebooks.length === 0) {
        console.log('No notebooks found');
        return null;
      }

      // Filter notebooks dengan minimal 5 audio blocks yang tidak kosong
      const validNotebooks = notebooks.filter((nb: any) => {
        if (!nb.content?.content) return false;
        let count = 0;
        function countAudioBlocks(node: any) {
          if (!node) return;
          if (node.type === 'audioBlock') {
            const word = node.attrs?.word || '';
            if (word.trim()) count++;
          }
          if (node.content) {
            node.content.forEach(countAudioBlocks);
          }
        }
        nb.content.content.forEach(countAudioBlocks);
        return count >= 5;
      });

      if (validNotebooks.length === 0) {
        console.log('No notebooks with 5+ valid questions');
        return null;
      }

      const randomIndex = Math.floor(Math.random() * validNotebooks.length);
      console.log('Selected notebook:', validNotebooks[randomIndex].title);
      return validNotebooks[randomIndex];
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