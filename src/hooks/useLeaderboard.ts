// src/hooks/useLeaderboard.ts
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

interface LeaderboardUser {
  user_id: string;
  points: number;
  rank: number;
  full_name: string;
  username: string;
  avatar_url: string;
}

interface LeaderboardData {
  league_id: number;
  group_id: number;
  users: LeaderboardUser[];
  userRank: number;
  totalUsers: number;
  userPoints: number;
}

const LEAGUE_NAMES: Record<number, string> = {
  1: '💎 Diamond',
  2: '⭐ Gold',
  3: '🔶 Silver',
  4: '🥉 Bronze',
};

export function useLeaderboard(userId: string | undefined) {
  const [leaderboard, setLeaderboard] = useState<LeaderboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [userLeague, setUserLeague] = useState<number>(3);
  const [userGroup, setUserGroup] = useState<number>(1);

  const getWeekStart = useCallback((date: Date = new Date()) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    d.setDate(diff);
    d.setHours(0, 0, 0, 0);
    return d.toISOString().split('T')[0];
  }, []);

  const assignUserToGroup = useCallback(async () => {
    if (!userId) return null;

    const weekStart = getWeekStart();

    try {
      const { data: existing } = await supabase
        .from('weekly_leaderboard')
        .select('league_id, group_id')
        .eq('user_id', userId)
        .eq('week_start', weekStart)
        .single();

      if (existing) {
        setUserLeague(existing.league_id);
        setUserGroup(existing.group_id);
        return existing;
      }

      const lastWeek = getWeekStart(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));
      const { data: lastWeekData } = await supabase
        .from('weekly_leaderboard')
        .select('league_id, group_id, points')
        .eq('user_id', userId)
        .eq('week_start', lastWeek)
        .single();

      let newLeagueId = 3;
      let newGroupId = 1;

      if (lastWeekData) {
        const { data: ranks } = await supabase
          .from('weekly_leaderboard')
          .select('user_id, points')
          .eq('week_start', lastWeek)
          .eq('league_id', lastWeekData.league_id)
          .eq('group_id', lastWeekData.group_id)
          .order('points', { ascending: false });

        if (ranks && ranks.length > 0) {
          const userIndex = ranks.findIndex(r => r.user_id === userId);
          const total = ranks.length;

          if (userIndex < 3 && userIndex !== -1) {
            newLeagueId = Math.max(1, lastWeekData.league_id - 1);
          } else if (userIndex >= total - 3 && userIndex !== -1) {
            newLeagueId = Math.min(4, lastWeekData.league_id + 1);
          } else {
            newLeagueId = lastWeekData.league_id;
          }
        }
      }

      const { data: groups } = await supabase
        .from('weekly_leaderboard')
        .select('group_id')
        .eq('week_start', weekStart)
        .eq('league_id', newLeagueId);

      const groupCounts: Record<number, number> = {};
      groups?.forEach(g => {
        groupCounts[g.group_id] = (groupCounts[g.group_id] || 0) + 1;
      });

      for (let i = 1; i <= 100; i++) {
        if ((groupCounts[i] || 0) < 30) {
          newGroupId = i;
          break;
        }
      }

      await supabase
        .from('weekly_leaderboard')
        .insert({
          user_id: userId,
          week_start: weekStart,
          league_id: newLeagueId,
          group_id: newGroupId,
          points: 0,
        });

      setUserLeague(newLeagueId);
      setUserGroup(newGroupId);

      return { league_id: newLeagueId, group_id: newGroupId };
    } catch (err) {
      console.error('Failed to assign user to group:', err);
      return null;
    }
  }, [userId, getWeekStart]);

  const fetchLeaderboard = useCallback(async () => {
    if (!userId) {
      setLeaderboard(null);
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const weekStart = getWeekStart();

      const { data: userData } = await supabase
        .from('weekly_leaderboard')
        .select('league_id, group_id, points')
        .eq('user_id', userId)
        .eq('week_start', weekStart)
        .single();

      if (!userData) {
        await assignUserToGroup();
        setLoading(false);
        return;
      }

      setUserLeague(userData.league_id);
      setUserGroup(userData.group_id);

      const { data: users } = await supabase
        .from('weekly_leaderboard')
        .select(`
          user_id,
          points,
          profiles:user_id (full_name, username, avatar_url)
        `)
        .eq('week_start', weekStart)
        .eq('league_id', userData.league_id)
        .eq('group_id', userData.group_id)
        .order('points', { ascending: false })
        .limit(30);

      if (!users) {
        setLeaderboard(null);
        setLoading(false);
        return;
      }

      const mappedUsers: LeaderboardUser[] = users.map((u: any, index) => ({
        user_id: u.user_id,
        points: u.points || 0,
        rank: index + 1,
        full_name: u.profiles?.full_name || 'User',
        username: u.profiles?.username || `user_${u.user_id.slice(0, 8)}`,
        avatar_url: u.profiles?.avatar_url || '',
      }));

      const userRank = mappedUsers.findIndex(u => u.user_id === userId) + 1;

      setLeaderboard({
        league_id: userData.league_id,
        group_id: userData.group_id,
        users: mappedUsers,
        userRank: userRank > 0 ? userRank : mappedUsers.length + 1,
        totalUsers: mappedUsers.length,
        userPoints: userData.points || 0,
      });
    } catch (err) {
      console.error('Failed to fetch leaderboard:', err);
    } finally {
      setLoading(false);
    }
  }, [userId, getWeekStart, assignUserToGroup]);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  const addLeaderboardPoints = useCallback(async (points: number) => {
    if (!userId) return;

    try {
      const weekStart = getWeekStart();

      const { data: current } = await supabase
        .from('weekly_leaderboard')
        .select('points')
        .eq('user_id', userId)
        .eq('week_start', weekStart)
        .single();

      if (!current) return;

      await supabase
        .from('weekly_leaderboard')
        .update({ points: (current.points || 0) + points })
        .eq('user_id', userId)
        .eq('week_start', weekStart);

      setLeaderboard(prev => {
        if (!prev) return prev;
        const updatedUsers = prev.users.map(u =>
          u.user_id === userId
            ? { ...u, points: (u.points || 0) + points }
            : u
        );
        return {
          ...prev,
          users: updatedUsers,
          userPoints: (prev.userPoints || 0) + points,
        };
      });
    } catch (err) {
      console.error('Failed to add leaderboard points:', err);
    }
  }, [userId, getWeekStart]);

  const getLeagueName = useCallback((leagueId: number) => {
    return LEAGUE_NAMES[leagueId] || '🔶 Silver';
  }, []);

  return {
    leaderboard,
    loading,
    fetchLeaderboard,
    addLeaderboardPoints,
    getLeagueName,
    userLeague,
    userGroup,
    assignUserToGroup,
  };
}