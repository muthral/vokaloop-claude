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
      const { data, error } = await supabase
        .from('notebooks')
        .update({ is_public: isPublic })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    return localNotebookHelper.update(id, { is_public: isPublic } as Partial<Notebook>);
  },
};