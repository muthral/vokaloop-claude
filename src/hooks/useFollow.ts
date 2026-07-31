// src/hooks/useFollow.ts
import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

export function useFollow(currentUserId: string | undefined) {
  const [loading, setLoading] = useState(false);

  const follow = useCallback(async (targetUserId: string) => {
    if (!currentUserId) {
      return { error: 'You must be logged in to follow' };
    }

    if (currentUserId === targetUserId) {
      return { error: 'You cannot follow yourself' };
    }

    setLoading(true);

    try {
      const { error } = await supabase
        .from('followers')
        .insert({
          follower_id: currentUserId,
          following_id: targetUserId,
        });

      if (error) {
        if (error.code === '23505') {
          return { error: 'Already following this user' };
        }
        throw error;
      }

      return { success: true };
    } catch (err) {
      console.error('Failed to follow:', err);
      return { error: 'Failed to follow user' };
    } finally {
      setLoading(false);
    }
  }, [currentUserId]);

  const unfollow = useCallback(async (targetUserId: string) => {
    if (!currentUserId) {
      return { error: 'You must be logged in to unfollow' };
    }

    setLoading(true);

    try {
      const { error } = await supabase
        .from('followers')
        .delete()
        .eq('follower_id', currentUserId)
        .eq('following_id', targetUserId);

      if (error) throw error;

      return { success: true };
    } catch (err) {
      console.error('Failed to unfollow:', err);
      return { error: 'Failed to unfollow user' };
    } finally {
      setLoading(false);
    }
  }, [currentUserId]);

  const checkFollowing = useCallback(async (targetUserId: string) => {
    if (!currentUserId || currentUserId === targetUserId) {
      return false;
    }

    try {
      const { data, error } = await supabase
        .from('followers')
        .select('id')
        .eq('follower_id', currentUserId)
        .eq('following_id', targetUserId)
        .single();

      if (error) return false;
      return !!data;
    } catch {
      return false;
    }
  }, [currentUserId]);

  const getFollowerCount = useCallback(async (targetUserId: string) => {
    try {
      const { count, error } = await supabase
        .from('followers')
        .select('*', { count: 'exact', head: true })
        .eq('following_id', targetUserId);

      if (error) return 0;
      return count || 0;
    } catch {
      return 0;
    }
  }, []);

  const getFollowingCount = useCallback(async (targetUserId: string) => {
    try {
      const { count, error } = await supabase
        .from('followers')
        .select('*', { count: 'exact', head: true })
        .eq('follower_id', targetUserId);

      if (error) return 0;
      return count || 0;
    } catch {
      return 0;
    }
  }, []);

  return {
    follow,
    unfollow,
    checkFollowing,
    getFollowerCount,
    getFollowingCount,
    loading,
  };
}