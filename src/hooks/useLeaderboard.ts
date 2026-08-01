import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

console.log('🟢🟢🟢 VERSION 2 - NEW CODE 🟢🟢🟢');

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
    // Pakai timezone Indonesia (WIB = UTC+7)
    const now = new Date(date.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
    const day = now.getDay();
    const diff = day === 0 ? -6 : -(day - 1);
    now.setDate(now.getDate() + diff);
    now.setHours(0, 0, 0, 0);
    return now.toISOString().split('T')[0];
}, []);

  const assignUserToGroup = useCallback(async () => {
    if (!userId) return null;
    const weekStart = getWeekStart();
    console.log('🟡 assignUserToGroup, weekStart:', weekStart);

    try {
      const { data: existing } = await supabase
        .from('weekly_leaderboard')
        .select('league_id, group_id')
        .eq('user_id', userId)
        .eq('week_start', weekStart)
        .maybeSingle();

      console.log('🟡 existing:', existing);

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
        .maybeSingle();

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

      console.log('🟡 Insert new:', { userId, weekStart, newLeagueId, newGroupId });

      await supabase.from('weekly_leaderboard').insert({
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
      console.error('🔴 assignUserToGroup error:', err);
      return null;
    }
  }, [userId, getWeekStart]);

  const fetchLeaderboard = useCallback(async () => {
    if (!userId) {
      console.log('🔴 fetchLeaderboard: no userId');
      setLeaderboard(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    const weekStart = getWeekStart();
    console.log('🟢 fetchLeaderboard START, weekStart:', weekStart);

    try {
      let { data: userData } = await supabase
        .from('weekly_leaderboard')
        .select('league_id, group_id, points')
        .eq('user_id', userId)
        .eq('week_start', weekStart)
        .maybeSingle();

      console.log('🟢 userData:', userData);

      if (!userData) {
        console.log('🟢 No userData, assigning...');
        const assigned = await assignUserToGroup();
        if (!assigned) {
          setLoading(false);
          return;
        }
        userData = { league_id: assigned.league_id, group_id: assigned.group_id, points: 0 };
      }

      setUserLeague(userData.league_id);
      setUserGroup(userData.group_id);

      console.log('🟢 Fetching entries for league:', userData.league_id, 'group:', userData.group_id);

      const { data: entries, error } = await supabase
        .from('weekly_leaderboard')
        .select('user_id, points')
        .eq('week_start', weekStart)
        .eq('league_id', userData.league_id)
        .eq('group_id', userData.group_id)
        .order('points', { ascending: false })
        .limit(30);

      console.log('🟢 entries:', entries, 'error:', error);

      if (error || !entries || entries.length === 0) {
        console.log('🟢 No entries found');
        setLeaderboard({
          league_id: userData.league_id,
          group_id: userData.group_id,
          users: [],
          userRank: 1,
          totalUsers: 0,
          userPoints: userData.points || 0,
        });
        setLoading(false);
        return;
      }

      const userIds = entries.map(e => e.user_id);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, display_name, username')
        .in('id', userIds);

      console.log('🟢 profiles:', profiles);

      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

      const mappedUsers: LeaderboardUser[] = entries.map((u, index) => {
        const profile = profileMap.get(u.user_id);
        return {
          user_id: u.user_id,
          points: u.points || 0,
          rank: index + 1,
          full_name: profile?.display_name || 'User',
          username: profile?.username || `user_${u.user_id.slice(0, 8)}`,
          avatar_url: '',
        };
      });

      const userRank = mappedUsers.findIndex(u => u.user_id === userId) + 1;

      console.log('🟢 FINAL leaderboard:', { league_id: userData.league_id, users: mappedUsers.length, userPoints: userData.points });

      setLeaderboard({
        league_id: userData.league_id,
        group_id: userData.group_id,
        users: mappedUsers,
        userRank: userRank > 0 ? userRank : mappedUsers.length + 1,
        totalUsers: mappedUsers.length,
        userPoints: userData.points || 0,
      });
    } catch (err) {
      console.error('🔴 fetchLeaderboard error:', err);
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
      await supabase.rpc('add_user_points', { p_user_id: userId, p_points: points });
      await fetchLeaderboard();
    } catch (err) {
      console.error('Failed to add leaderboard points:', err);
    }
  }, [userId, getWeekStart, fetchLeaderboard]);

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