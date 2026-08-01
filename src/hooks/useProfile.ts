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
    daily_quiz_counts: Record<string, number>;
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
      // 1. Cari user berdasarkan username
      const { data: profileData, error: userError } = await supabase
        .from('profiles')
        .select('id, display_name, username')
        .eq('username', username)
        .maybeSingle();

      if (userError || !profileData) {
        setError('User not found');
        setLoading(false);
        return;
      }

      const targetId = profileData.id;
      console.log('🟡 useProfile: targetId =', targetId);

      // 2. Fetch stats pakai targetId (bukan currentUserId)
      const { data: stats } = await supabase
        .from('user_stats')
        .select('*')
        .eq('user_id', targetId)
        .maybeSingle();

      console.log('🟡 useProfile: stats =', stats);

      // 3. Fetch public notebooks
      const { data: notebooks } = await supabase
        .from('notebooks')
        .select('*')
        .eq('user_id', targetId)
        .eq('is_public', true)
        .order('updated_at', { ascending: false });

      // 4. Follower count
      const { count: followerCount } = await supabase
        .from('followers')
        .select('*', { count: 'exact', head: true })
        .eq('following_id', targetId);

      // 5. Following count
      const { count: followingCount } = await supabase
        .from('followers')
        .select('*', { count: 'exact', head: true })
        .eq('follower_id', targetId);

      // 6. Is following?
      let isFollowing = false;
      if (currentUserId && currentUserId !== targetId) {
        const { data: followData } = await supabase
          .from('followers')
          .select('id')
          .eq('follower_id', currentUserId)
          .eq('following_id', targetId)
          .maybeSingle();

        if (followData) isFollowing = true;
      }

      setProfile({
        id: targetId,
        full_name: profileData.display_name || 'User',
        username: profileData.username || `user_${targetId.slice(0, 8)}`,
        avatar_url: '',
        stats: {
          total_points: stats?.total_points || 0,
          total_notebooks: stats?.total_notebooks || 0,
          current_league: stats?.current_league || 3,
          streak_days: (() => {
  const streak = stats?.streak_days || 0;
  const lastQuest = stats?.last_quest_date;
  if (!lastQuest) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const lastDate = new Date(lastQuest);
  lastDate.setHours(0, 0, 0, 0);
  if (lastDate.getTime() === today.getTime() || lastDate.getTime() === yesterday.getTime()) {
    return streak;
  }
  return 0;
})(),
          total_diamonds: stats?.total_diamonds || 0,
          total_quizzes: stats?.total_quizzes || 0,
          daily_quiz_counts: stats?.daily_quiz_counts || {},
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

  return { profile, loading, error, refetch: fetchProfile };
}