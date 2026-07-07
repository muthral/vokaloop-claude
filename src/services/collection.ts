// src/services/collection.ts
import { supabase } from '../lib/supabase';
import type { Collection } from '../types';

export async function fetchCollections(userId: string): Promise<Collection[]> {
  const { data, error } = await supabase
    .from('collections')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

export async function createCollection(userId: string, name: string): Promise<Collection> {
  const { data, error } = await supabase
    .from('collections')
    .insert({ user_id: userId, name })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateCollection(id: string, name: string): Promise<Collection> {
  const { data, error } = await supabase
    .from('collections')
    .update({ name })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteCollection(id: string): Promise<void> {
  const { error } = await supabase.from('collections').delete().eq('id', id);
  if (error) throw error;
}

export async function addNotebookToCollection(collectionId: string, notebookId: string): Promise<void> {
  const { error } = await supabase
    .from('collection_notebooks')
    .insert({ collection_id: collectionId, notebook_id: notebookId });
  if (error) throw error;
}

export async function removeNotebookFromCollection(collectionId: string, notebookId: string): Promise<void> {
  const { error } = await supabase
    .from('collection_notebooks')
    .delete()
    .eq('collection_id', collectionId)
    .eq('notebook_id', notebookId);
  if (error) throw error;
}