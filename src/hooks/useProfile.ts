// src/hooks/useProfile.ts
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { Notebook } from '@/types';

interface ProfileData {
  id: string;
  full_name: string;
  username: string;
  avatar_url: string;
  stats: {
    total_points: number;
    total_notebooks: number;
    current_league: number;
    streak_days: number;
    total_diamonds: number;
    total_quizzes: number;
  };
  public_notebooks: Notebook[];
  follower_count: number;
  following_count: number;
  is_following: boolean;
}

export function useProfile(username: string | undefined, currentUserId: string | undefined) {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = useCallback(async () => {
    if (!username) {
      setProfile(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // 1. Get user by username
      const { data: user, error: userError } = await supabase
        .from('profiles')
        .select('id, full_name, username, avatar_url')
        .eq('username', username)
        .single();

      if (userError || !user) {
        setError('User not found');
        setLoading(false);
        return;
      }

      // 2. Get stats
      const { data: stats, error: statsError } = await supabase
        .from('user_stats')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (statsError) {
        console.error('Failed to fetch stats:', statsError);
      }

      // 3. Get public notebooks
      const { data: notebooks, error: notebooksError } = await supabase
        .from('notebooks')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_public', true)
        .order('updated_at', { ascending: false });

      if (notebooksError) {
        console.error('Failed to fetch public notebooks:', notebooksError);
      }

      // 4. Get follower count
      const { count: followerCount, error: followerError } = await supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('following_id', user.id);

      if (followerError) {
        console.error('Failed to fetch follower count:', followerError);
      }

      // 5. Get following count
      const { count: followingCount, error: followingError } = await supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('follower_id', user.id);

      if (followingError) {
        console.error('Failed to fetch following count:', followingError);
      }

      // 6. Check if current user is following
      let isFollowing = false;
      if (currentUserId && currentUserId !== user.id) {
        const { data: followData, error: followError } = await supabase
          .from('follows')
          .select('id')
          .eq('follower_id', currentUserId)
          .eq('following_id', user.id)
          .single();

        if (!followError && followData) {
          isFollowing = true;
        }
      }

      setProfile({
        id: user.id,
        full_name: user.full_name || 'User',
        username: user.username || `user_${user.id.slice(0, 8)}`,
        avatar_url: user.avatar_url || '',
        stats: {
          total_points: stats?.total_points || 0,
          total_notebooks: stats?.total_notebooks || 0,
          current_league: stats?.current_league || 3,
          streak_days: stats?.streak_days || 0,
          total_diamonds: stats?.total_diamonds || 0,
          total_quizzes: stats?.total_quizzes || 0,
        },
        public_notebooks: notebooks || [],
        follower_count: followerCount || 0,
        following_count: followingCount || 0,
        is_following: isFollowing,
      });
    } catch (err) {
      console.error('Failed to fetch profile:', err);
      setError('Failed to load profile');
    } finally {
      setLoading(false);
    }
  }, [username, currentUserId]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  return {
    profile,
    loading,
    error,
    refetch: fetchProfile,
  };
}