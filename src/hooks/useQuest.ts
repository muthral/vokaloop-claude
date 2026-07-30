// src/hooks/useQuest.ts
import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

export function useQuest(userId: string | undefined, isPremium: boolean = false) {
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

    const saved: string[] = data?.quest_collections ?? [];

    const { data: collections, error: collectionsError } = await supabase
      .from('collections')
      .select('id')
      .eq('user_id', userId);

    if (collectionsError) throw collectionsError;

    const validIds = new Set((collections ?? []).map(c => c.id));
    const filtered = saved.filter(id => validIds.has(id));

    if (filtered.length !== saved.length) {
       await supabase
  .from('profiles')
  .update({ quest_collections: filtered })
  .eq('id', userId);
    }

    console.log('DB quest_collections:', saved);
    console.log('Filtered:', filtered);

    return filtered;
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

  const getTodayQuests = useCallback(async () => {
    if (!userId) return { count: 0, notebookCounts: {} as Record<string, number> };
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const { data, error } = await supabase
        .from('quest_history')
        .select('notebook_id')
        .eq('user_id', userId)
        .gte('played_at', today.toISOString())
        .lt('played_at', tomorrow.toISOString());

      if (error) {
        console.error('Failed to fetch quest history:', error);
        return { count: 0, notebookCounts: {} };
      }

      const notebookCounts: Record<string, number> = {};
      (data || []).forEach((item: any) => {
        notebookCounts[item.notebook_id] = (notebookCounts[item.notebook_id] || 0) + 1;
      });

      return { count: data?.length || 0, notebookCounts };
    } catch (err) {
      console.error('Failed to get today quests:', err);
      return { count: 0, notebookCounts: {} };
    }
  }, [userId]);

  const recordQuestPlay = useCallback(async (notebookId: string) => {
    if (!userId) return;
    try {
      await supabase
        .from('quest_history')
        .insert({
          user_id: userId,
          notebook_id: notebookId,
          played_at: new Date().toISOString(),
        });
    } catch (err) {
      console.error('Failed to record quest play:', err);
    }
  }, [userId]);

  const MAX_QUEST_PER_DAY = 10;
  const MAX_NOTEBOOK_PER_DAY = 3;

  const getRandomNotebookForQuest = useCallback(async () => {
    if (!userId) return { notebook: null, message: null };

    try {
      const [collectionIds, todayQuests] = await Promise.all([
        getQuestCollections(),
        getTodayQuests()
      ]);

      if (collectionIds.length === 0) {
        return { notebook: null, message: 'Please select a collection first.' };
      }

      const totalQuestsToday = todayQuests.count;

      if (!isPremium && totalQuestsToday >= MAX_QUEST_PER_DAY) {
        return { notebook: null, message: 'Limit 10x reached. Do another quest tomorrow.' };
      }

      const { data: notebookIds, error: linkError } = await supabase
        .from('collection_notebooks')
        .select('notebook_id')
        .in('collection_id', collectionIds);

      if (linkError || !notebookIds || notebookIds.length === 0) {
        return { notebook: null, message: 'No notebooks in selected collections.' };
      }

      const ids = notebookIds.map((item: any) => item.notebook_id);

      const { data: notebooks, error: nbError } = await supabase
        .from('notebooks')
        .select('*')
        .in('id', ids)
        .eq('user_id', userId);

      if (nbError || !notebooks || notebooks.length === 0) {
        return { notebook: null, message: 'No notebooks found.' };
      }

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
        return { notebook: null, message: 'Selected collections have no notebooks with 5+ questions.' };
      }

      let availableNotebooks = validNotebooks;
      if (!isPremium) {
        availableNotebooks = validNotebooks.filter(nb => {
          const count = todayQuests.notebookCounts[nb.id] || 0;
          return count < MAX_NOTEBOOK_PER_DAY;
        });
      }

      if (availableNotebooks.length === 0) {
        return { notebook: null, message: 'Quest unavailable. Try another collection.' };
      }

      const randomIndex = Math.floor(Math.random() * availableNotebooks.length);
      return { notebook: availableNotebooks[randomIndex], message: null };
    } catch (err) {
      console.error('Failed to get random notebook:', err);
      return { notebook: null, message: 'Failed to get quest. Please try again.' };
    }
  }, [userId, isPremium, getQuestCollections, getTodayQuests]);

  const startQuest = useCallback(async () => {
    const result = await getRandomNotebookForQuest();
    if (result.notebook) {
      await recordQuestPlay(result.notebook.id);
    }
    return result;
  }, [getRandomNotebookForQuest, recordQuestPlay]);

  return {
    getQuestCollections,
    saveQuestCollections,
    getRandomNotebookForQuest,
    startQuest,
    getTodayQuests,
    recordQuestPlay,
    loading,
  };
}