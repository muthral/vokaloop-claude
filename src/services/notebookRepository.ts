// src/services/notebookRepository.ts
import { supabase } from '@/lib/supabase';
import { localNotebookHelper } from '@/hooks/useLocalNotebook';
import type { Notebook, NotebookMode } from '@/types';

function isLoggedIn(userId?: string): boolean {
  return !!(userId && userId !== '');
}

export const notebookRepository = {
  async getAll(userId?: string): Promise<Notebook[]> {
    if (isLoggedIn(userId)) {
      const { data, error } = await supabase
        .from('notebooks')
        .select('*')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false });
      if (error) throw error;
      return data;
    }
    return localNotebookHelper.getAll();
  },

  async getByShareId(shareId: string): Promise<Notebook | null> {
    const { data, error } = await supabase
      .from('notebooks')
      .select('*')
      .eq('share_id', shareId)
      .eq('is_published', true)
      .single();
    if (error) return null;
    return data;
  },

  async getPublicNotebook(id: string): Promise<Notebook | null> {
    const { data, error } = await supabase
      .from('notebooks')
      .select('*')
      .eq('id', id)
      .eq('is_public', true)
      .single();
    if (error) return null;
    return data;
  },

  async create(userId: string | undefined, title: string, mode: NotebookMode): Promise<Notebook> {
    if (isLoggedIn(userId)) {
      const { data, error } = await supabase
        .from('notebooks')
        .insert({
          user_id: userId,
          title,
          mode,
          content: localNotebookHelper.makeDefaultContent(mode),
          sourceLang: 'en-US',
          targetLang: 'id-ID',
          globalLang: 'en-US',
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    return localNotebookHelper.create(title, mode);
  },

  async createWithContent(
    userId: string,
    data: {
      title: string;
      mode: NotebookMode;
      content: any;
      sourceLang: string;
      targetLang: string;
      globalLang: string;
      origin_user_id?: string | null;
      origin_notebook_id?: string | null;
    }
  ): Promise<Notebook> {
    if (isLoggedIn(userId)) {
      const { data: nb, error } = await supabase
        .from('notebooks')
        .insert({
          user_id: userId,
          title: data.title,
          mode: data.mode,
          content: data.content,
          sourceLang: data.sourceLang,
          targetLang: data.targetLang,
          globalLang: data.globalLang,
          origin_user_id: data.origin_user_id,
          origin_notebook_id: data.origin_notebook_id,
        })
        .select()
        .single();
      if (error) throw error;
      return nb;
    }
    return localNotebookHelper.create(data.title, data.mode);
  },

  async update(id: string, updates: Partial<Notebook>, userId?: string): Promise<Notebook> {
    if (isLoggedIn(userId) && !id.startsWith('local-')) {
      const { data, error } = await supabase
        .from('notebooks')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    return localNotebookHelper.update(id, updates);
  },

  async remove(id: string, userId?: string): Promise<void> {
    if (isLoggedIn(userId) && !id.startsWith('local-')) {
      const { error } = await supabase.from('notebooks').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    localNotebookHelper.remove(id);
  },

  async togglePublic(id: string, isPublic: boolean, userId?: string): Promise<Notebook> {
    if (isLoggedIn(userId) && !id.startsWith('local-')) {
      const publicSource = isPublic ? 'individual' : 'individual';
      const { data, error } = await supabase
        .from('notebooks')
        .update({ is_public: isPublic, public_source: publicSource })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    return localNotebookHelper.update(id, { is_public: isPublic } as Partial<Notebook>);
  },

  async removeFromPublicView(notebookId: string, userId: string): Promise<void> {
    const { data: collections, error: colError } = await supabase
      .from('collection_notebooks')
      .select('collection_id')
      .eq('notebook_id', notebookId);

    if (colError) {
      console.error('Failed to check collections:', colError);
      return;
    }

    if (collections && collections.length > 0) {
      const collectionIds = collections.map(c => c.collection_id);
      
      const { data: publicCollections, error: pubError } = await supabase
        .from('collections')
        .select('id')
        .in('id', collectionIds)
        .eq('is_published', true);

      if (pubError) {
        console.error('Failed to check public collections:', pubError);
        return;
      }

      if (publicCollections && publicCollections.length > 0) {
        console.log('Notebook still in public collection, keeping public');
        return;
      }
    }

    await supabase
      .from('notebooks')
      .update({ is_public: false, public_source: 'individual' })
      .eq('id', notebookId)
      .eq('user_id', userId);
  },
};