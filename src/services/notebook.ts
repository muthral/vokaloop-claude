
// src/services/notebook.ts
import { supabase } from '../lib/supabase';
import type { Notebook, NotebookMode } from '../types';

export async function fetchNotebooks(userId: string): Promise<Notebook[]> {
  const { data, error } = await supabase
    .from('notebooks')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (error) throw error;
  return data;
}

export async function fetchNotebook(id: string): Promise<Notebook> {
  const { data, error } = await supabase
    .from('notebooks')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw error;
  return data;
}

export async function fetchNotebookByShareId(shareId: string): Promise<Notebook> {
  const { data, error } = await supabase
    .from('notebooks')
    .select('*')
    .eq('share_id', shareId)
    .eq('is_published', true)
    .single();

  if (error) throw error;
  return data;
}

export async function createNotebook(
  userId: string,
  title: string,
  mode: NotebookMode = 'vocabulary'
): Promise<Notebook> {
  const { data, error } = await supabase
    .from('notebooks')
    .insert({ user_id: userId, title, mode, content: {} })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateNotebook(
  id: string,
  updates: Partial<Pick<Notebook, 'title' | 'content' | 'mode' | 'is_published'>>
): Promise<Notebook> {
  const { data, error } = await supabase
    .from('notebooks')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteNotebook(id: string): Promise<void> {
  const { error } = await supabase.from('notebooks').delete().eq('id', id);
  if (error) throw error;
}

export async function publishNotebook(id: string): Promise<string> {
  const shareId = crypto.randomUUID();
  const { error } = await supabase
    .from('notebooks')
    .update({ is_published: true, share_id: shareId })
    .eq('id', id);

  if (error) throw error;
  return shareId;
}

export async function unpublishNotebook(id: string): Promise<void> {
  const { error } = await supabase
    .from('notebooks')
    .update({ is_published: false, share_id: null })
    .eq('id', id);

  if (error) throw error;
}

export async function cloneNotebook(notebookId: string, newUserId: string): Promise<Notebook> {
  const original = await fetchNotebook(notebookId);
  if (!original) throw new Error('Notebook not found');

  const { data, error } = await supabase
    .from('notebooks')
    .insert({
      user_id: newUserId,
      title: `${original.title} (copy)`,
      mode: original.mode,
      content: original.content,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}