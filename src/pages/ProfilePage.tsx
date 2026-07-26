// src/pages/ProfilePage.tsx
import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useUserStats } from '@/hooks/useUserStats';
import { useDarkMode } from '@/hooks/useDarkMode';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Navbar from '@/components/Navbar';
import FollowButton from '@/components/FollowButton';
import ReportModal from '@/pages/ReportModal';
import { 
  Star, BookOpen, Medal, Flame, Diamond, 
  Edit2, Check, X, Globe, User, Flag
} from 'lucide-react';
import type { Notebook } from '@/types';

const LEAGUE_NAMES: Record<number, string> = {
  1: 'Diamond',
  2: 'Gold',
  3: 'Silver',
  4: 'Bronze',
};

const LEAGUE_COLORS: Record<number, string> = {
  1: 'text-purple-700 border-purple-500 bg-purple-100 dark:bg-purple-900/50 dark:text-purple-300',
  2: 'text-amber-700 border-amber-500 bg-amber-100 dark:bg-amber-900/50 dark:text-amber-300',
  3: 'text-gray-600 border-gray-400 bg-gray-100 dark:bg-gray-800/50 dark:text-gray-300',
  4: 'text-amber-800 border-amber-600 bg-amber-100 dark:bg-amber-900/50 dark:text-amber-300',
};

export default function ProfilePage() {
  const { user } = useAuth();
  const { stats, loading: statsLoading, fetchStats } = useUserStats(user?.id);
  const { darkMode, toggleDarkMode } = useDarkMode();
  const [profileUser, setProfileUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [tempName, setTempName] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [usernameField, setUsernameField] = useState('');
  const [tempUsername, setTempUsername] = useState('');
  const [editingUsername, setEditingUsername] = useState(false);
  const [usernameError, setUsernameError] = useState('');
  const [publicNotebooks, setPublicNotebooks] = useState<Notebook[]>([]);
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [targetUserId, setTargetUserId] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<'player' | 'library'>(() => {
    return (localStorage.getItem('vokaloop-current-page') as 'player' | 'library') || 'player';
  });

  useEffect(() => {
    localStorage.setItem('vokaloop-current-page', currentPage);
  }, [currentPage]);

  const handleNavigate = (page: 'player' | 'library') => {
    setCurrentPage(page);
    window.location.href = page === 'library' ? '/library' : '/';
  };

  const getUsernameFromUrl = () => {
    const path = window.location.pathname;
    if (path === '/profile') return null;
    if (path.startsWith('/profile/')) {
      return path.replace('/profile/', '');
    }
    return null;
  };

  const username = getUsernameFromUrl();

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user, username]);

  const fetchProfile = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let targetId: string;
      let targetUsername: string;

      if (username) {
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('id, display_name, username, avatar_url')
          .eq('username', username)
          .single();

        if (profileError || !profileData) {
          setError('User not found');
          setLoading(false);
          return;
        }

        targetId = profileData.id;
        targetUsername = profileData.username || `user_${targetId.slice(0, 8)}`;
        setProfileUser(profileData);
        setDisplayName(profileData.display_name || 'User');
        setUsernameField(targetUsername);
        setIsOwnProfile(targetId === user.id);
      } else {
        targetId = user.id;
        setIsOwnProfile(true);

        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('display_name, username, avatar_url')
          .eq('id', user.id)
          .single();

        if (profileError) {
          console.error('Failed to fetch profile:', profileError);
        }

        const emailName = user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'User';
        setProfileUser(profileData || {});
        setDisplayName(profileData?.display_name || emailName);
        setUsernameField(profileData?.username || `user_${user.id.slice(0, 8)}`);
      }

      setTargetUserId(targetId);

      if (isOwnProfile) {
        setTempName(displayName);
        setTempUsername(usernameField);
      }

      const { data: statsData } = await supabase
        .from('user_stats')
        .select('*')
        .eq('user_id', targetId)
        .single();

      const { data: notebooks } = await supabase
        .from('notebooks')
        .select('*')
        .eq('user_id', targetId)
        .eq('is_public', true)
        .order('updated_at', { ascending: false });

      setPublicNotebooks(notebooks || []);

      const { count: fCount } = await supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('following_id', targetId);

      setFollowerCount(fCount || 0);

      const { count: fgCount } = await supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('follower_id', targetId);

      setFollowingCount(fgCount || 0);

      if (!isOwnProfile) {
        const { data: followData } = await supabase
          .from('follows')
          .select('id')
          .eq('follower_id', user.id)
          .eq('following_id', targetId)
          .single();

        setIsFollowing(!!followData);
      }

      if (statsData) {
        await fetchStats();
      }

    } catch (err) {
      console.error('Failed to fetch profile:', err);
      setError('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveName = async () => {
    if (!user || !isOwnProfile) return;
    setSaving(true);
    try {
      const nameToSave = tempName.trim() || user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'User';
      const { error } = await supabase
        .from('profiles')
        .update({ display_name: nameToSave })
        .eq('id', user.id);
      
      if (error) throw error;
      
      setDisplayName(nameToSave);
      setEditingName(false);
    } catch (err) {
      console.error('Failed to update name:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveUsername = async () => {
    if (!user || !isOwnProfile) return;
    const newUsername = tempUsername.trim().toLowerCase();

    if (!newUsername) {
      setUsernameError('Username cannot be empty');
      return;
    }

    if (!/^[a-z0-9_]{3,20}$/.test(newUsername)) {
      setUsernameError('Username must be 3-20 characters, letters, numbers, or underscore');
      return;
    }

    setSaving(true);
    setUsernameError('');

    try {
      const { data: existing, error: checkError } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', newUsername)
        .neq('id', user.id)
        .single();

      if (checkError && checkError.code !== 'PGRST116') {
        throw checkError;
      }

      if (existing) {
        setUsernameError('Username already taken');
        setSaving(false);
        return;
      }

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ username: newUsername })
        .eq('id', user.id);

      if (updateError) throw updateError;

      setUsernameField(newUsername);
      setEditingUsername(false);
      setUsernameError('');
    } catch (err) {
      console.error('Failed to update username:', err);
      setUsernameError('Failed to update username');
    } finally {
      setSaving(false);
    }
  };

  const handleFollowChange = (following: boolean) => {
    setIsFollowing(following);
    setFollowerCount(prev => following ? prev + 1 : prev - 1);
  };

  const handleGoBack = () => {
    window.history.back();
  };

  if (loading || statsLoading) {
    return (
      <main className="min-h-screen bg-background">
        <Navbar
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
          currentPage={currentPage}
          onNavigate={handleNavigate}
        />
        <div className="flex items-center justify-center min-h-[80vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-rose-500 mx-auto" />
            <p className="text-muted-foreground mt-2">Loading profile...</p>
          </div>
        </div>
      </main>
    );
  }

  if (error || !profileUser) {
    return (
      <main className="min-h-screen bg-background">
        <Navbar
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
          currentPage={currentPage}
          onNavigate={handleNavigate}
        />
        <div className="flex items-center justify-center min-h-[80vh] p-4">
          <div className="max-w-md w-full bg-card border rounded-xl p-6 text-center space-y-4">
            <User className="h-12 w-12 text-muted-foreground mx-auto" />
            <h1 className="text-xl font-bold">User Not Found</h1>
            <p className="text-muted-foreground">The user you're looking for doesn't exist.</p>
            <Button onClick={() => window.location.href = '/leaderboard'}>Back to Leaderboard</Button>
          </div>
        </div>
      </main>
    );
  }

  const leagueName = LEAGUE_NAMES[stats?.current_league || 3] || 'Silver';
  const leagueColor = LEAGUE_COLORS[stats?.current_league || 3] || LEAGUE_COLORS[3];

  const chartData: { day: string; count: number }[] = [];
  const daily = stats?.daily_quiz_counts || {};
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split('T')[0];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    chartData.push({
      day: dayNames[d.getDay()],
      count: daily[key] || 0,
    });
  }
  const maxCount = Math.max(...chartData.map(d => d.count), 1);

  const displayUsername = isOwnProfile ? usernameField : profileUser.username || `user_${profileUser.id.slice(0, 8)}`;

  return (
    <main className="min-h-screen bg-background">
      <Navbar
        darkMode={darkMode}
        onToggleDarkMode={toggleDarkMode}
        currentPage={currentPage}
        onNavigate={handleNavigate}
      />

      <div className="max-w-3xl mx-auto p-4 sm:p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={handleGoBack}>
              <User className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold truncate">
              {isOwnProfile ? 'Profile' : displayName}
            </h1>
          </div>
          {!isOwnProfile && (
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-red-500"
              onClick={() => setShowReport(true)}
            >
              <Flag className="h-4 w-4 mr-1" />
              Report
            </Button>
          )}
        </div>

        {/* Profile info - tanpa kotak, hanya garis */}
        <div className="pb-4 border-b border-muted/50">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
              <User className="h-8 w-8 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              {isOwnProfile && editingName ? (
                <div className="flex items-center gap-2">
                  <Input
                    value={tempName}
                    onChange={(e) => setTempName(e.target.value)}
                    className="max-w-xs"
                    placeholder="Display name"
                    autoFocus
                  />
                  <Button size="sm" variant="ghost" onClick={handleSaveName} disabled={saving}>
                    <Check className="h-4 w-4 text-emerald-500" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => {
                    setTempName(displayName);
                    setEditingName(false);
                  }}>
                    <X className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <p className="text-xl font-bold truncate">{displayName}</p>
                  {isOwnProfile && (
                    <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => {
                      setTempName(displayName);
                      setEditingName(true);
                    }}>
                      <Edit2 className="h-3 w-3 text-muted-foreground" />
                    </Button>
                  )}
                </div>
              )}

              {isOwnProfile && editingUsername ? (
                <div className="flex items-center gap-2 mt-1">
                  <Input
                    value={tempUsername}
                    onChange={(e) => setTempUsername(e.target.value)}
                    className="max-w-xs text-sm"
                    placeholder="Username"
                    autoFocus
                  />
                  <Button size="sm" variant="ghost" onClick={handleSaveUsername} disabled={saving}>
                    <Check className="h-4 w-4 text-emerald-500" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => {
                    setTempUsername(usernameField);
                    setEditingUsername(false);
                    setUsernameError('');
                  }}>
                    <X className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <p className="text-sm text-muted-foreground">@{displayUsername}</p>
                  {isOwnProfile && (
                    <Button size="sm" variant="ghost" className="h-5 w-5 p-0" onClick={() => {
                      setTempUsername(usernameField);
                      setEditingUsername(true);
                      setUsernameError('');
                    }}>
                      <Edit2 className="h-3 w-3 text-muted-foreground" />
                    </Button>
                  )}
                </div>
              )}
              {usernameError && (
                <p className="text-xs text-red-500 mt-1">{usernameError}</p>
              )}
            </div>

            {!isOwnProfile && (
              <FollowButton
                targetUserId={targetUserId}
                currentUserId={user?.id}
                initialIsFollowing={isFollowing}
                onFollowChange={handleFollowChange}
              />
            )}
          </div>

          {!isOwnProfile && (
            <div className="flex gap-6 text-sm mt-3">
              <div>
                <span className="font-semibold">{followerCount}</span>
                <span className="text-muted-foreground ml-1">Followers</span>
              </div>
              <div>
                <span className="font-semibold">{followingCount}</span>
                <span className="text-muted-foreground ml-1">Following</span>
              </div>
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="pt-4 border-b border-muted/50">
          <p className="text-sm font-semibold text-foreground mb-3">Stats</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-card border rounded-xl p-4 text-center shadow-sm">
              <Star className="h-5 w-5 text-amber-500 mx-auto mb-1" />
              <p className="text-xl font-bold">{stats?.total_points || 0}</p>
              <p className="text-[10px] text-muted-foreground uppercase">Points</p>
            </div>
            <div className="bg-card border rounded-xl p-4 text-center shadow-sm">
              <BookOpen className="h-5 w-5 text-blue-500 mx-auto mb-1" />
              <p className="text-xl font-bold">{stats?.total_notebooks || 0}</p>
              <p className="text-[10px] text-muted-foreground uppercase">Notebooks</p>
            </div>
            <div className={`bg-card border rounded-xl p-4 text-center shadow-sm ${leagueColor}`}>
              <Medal className="h-5 w-5 mx-auto mb-1" />
              <p className="text-xl font-bold">{leagueName}</p>
              <p className="text-[10px] text-muted-foreground uppercase">League</p>
            </div>
            <div className="bg-card border rounded-xl p-4 text-center shadow-sm">
              <Flame className="h-5 w-5 text-orange-500 mx-auto mb-1" />
              <p className="text-xl font-bold">{stats?.streak_days || 0}</p>
              <p className="text-[10px] text-muted-foreground uppercase">Streak</p>
            </div>
          </div>
        </div>

        {/* Diamonds */}
        <div className="bg-card border rounded-xl p-4 mt-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <Diamond className="h-5 w-5 text-blue-500" />
            <span className="font-medium">Diamonds</span>
          </div>
          <span className="text-xl font-bold">{stats?.total_diamonds || 0}</span>
        </div>

        {/* Quiz chart */}
        <div className="bg-card border rounded-xl p-4 mt-4 shadow-sm">
          <p className="text-sm font-semibold mb-3">Quiz Activity (Last 7 Days)</p>
          <div className="flex items-end gap-2 h-32">
            {chartData.map((data, index) => {
              const height = data.count > 0 ? (data.count / maxCount) * 100 : 4;
              return (
                <div key={index} className="flex-1 flex flex-col items-center gap-1">
                  <div
                    className="w-full bg-rose-500 rounded-t transition-all duration-300"
                    style={{ height: `${height}%`, minHeight: '4px' }}
                  />
                  <span className="text-[10px] text-muted-foreground">{data.day}</span>
                  <span className="text-[9px] font-medium">{data.count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Public notebooks */}
        <div className="mt-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold flex items-center gap-2 text-foreground">
              <Globe className="h-5 w-5 text-muted-foreground" />
              Public Notebooks
            </h2>
            {isOwnProfile && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.location.href = '/library'}
              >
                Manage
              </Button>
            )}
          </div>

          {publicNotebooks.length === 0 ? (
            <div className="bg-card border rounded-xl p-8 text-center text-muted-foreground">
              <Globe className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
              <p>{isOwnProfile ? 'No public notebooks yet' : 'No public notebooks'}</p>
              <p className="text-sm">
                {isOwnProfile ? 'Make a notebook public to share it with others' : 'This user hasn\'t shared any notebooks yet'}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {publicNotebooks.map((nb) => (
                <div
                  key={nb.id}
                  className="bg-card border rounded-xl p-3 flex items-center justify-between cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => {
                    window.location.href = `/notebook/${nb.id}`;
                  }}
                >
                  <div className="min-w-0">
                    <p className="font-medium truncate">{nb.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {nb.mode} • {new Date(nb.updated_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Globe className="h-4 w-4 text-muted-foreground flex-shrink-0 ml-2" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ReportModal
        isOpen={showReport}
        onClose={() => setShowReport(false)}
        targetUserId={targetUserId}
        targetUsername={displayUsername}
      />
    </main>
  );
}