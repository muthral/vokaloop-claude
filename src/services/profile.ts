import { supabase } from '@/lib/supabase';

export async function getProfileByUserId(userId: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select('username')
    .eq('id', userId)
    .single();

  if (error) {
    console.error(error);
    return null;
  }

  return data;
}