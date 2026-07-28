// src/services/collection.ts
import { supabase } from '@/lib/supabase';
import type { Collection } from '@/types';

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
  const { data: existing } = await supabase
    .from('collection_notebooks')
    .select('*')
    .eq('collection_id', collectionId)
    .eq('notebook_id', notebookId)
    .single();

  if (existing) return;

  const { error } = await supabase.from('collection_notebooks').insert({
    collection_id: collectionId,
    notebook_id: notebookId,
  });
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

export async function removeNotebookFromCollectionPublicView(collectionId: string, notebookId: string): Promise<void> {
  const { error } = await supabase
    .from('collection_notebooks')
    .delete()
    .eq('collection_id', collectionId)
    .eq('notebook_id', notebookId);
  
  if (error) throw error;
}

export async function fetchNotebookIdsByCollection(collectionId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('collection_notebooks')
    .select('notebook_id')
    .eq('collection_id', collectionId);
  if (error) return [];
  return (data || []).map((item: any) => item.notebook_id);
}

export async function publishCollection(collectionId: string): Promise<string> {
  const shareId = crypto.randomUUID();
  const { error } = await supabase
    .from('collections')
    .update({ share_id: shareId, is_published: true })
    .eq('id', collectionId);
  if (error) throw error;
  return shareId;
}

export async function unpublishCollection(collectionId: string): Promise<void> {
  const { error } = await supabase
    .from('collections')
    .update({ share_id: null, is_published: false })
    .eq('id', collectionId);
  if (error) throw error;
}

export async function togglePublicCollection(collectionId: string, isPublic: boolean): Promise<Collection> {
  const { data, error } = await supabase
    .from('collections')
    .update({ is_published: isPublic })
    .eq('id', collectionId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getCollectionByShareId(shareId: string): Promise<{ collection: any; notebooks: any[] } | null> {
  const { data: collection, error } = await supabase
    .from('collections')
    .select('*')
    .eq('share_id', shareId)
    .eq('is_published', true)
    .single();
  
  if (error || !collection) {
    return null;
  }

  const { data: notebookIds, error: linkError } = await supabase
    .from('collection_notebooks')
    .select('notebook_id')
    .eq('collection_id', collection.id);

  if (linkError || !notebookIds || notebookIds.length === 0) {
    return { collection, notebooks: [] };
  }

  const { data: notebooks, error: nbError } = await supabase
    .from('notebooks')
    .select('*')
    .in('id', notebookIds.map(item => item.notebook_id));

  if (nbError) {
    return { collection, notebooks: [] };
  }

  return {
    collection,
    notebooks: notebooks || [],
  };
}