// src/pages/ProfilePage.tsx
import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useUserStats } from '@/hooks/useUserStats';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import FollowButton from '@/components/FollowButton';
import ReportModal from '@/pages/ReportModal';
import { 
  Star, BookOpen, Medal, Flame, Gem, 
  Edit2, Check, X, Globe, User, Flag, Folder, ChevronDown, ChevronRight, Play, Trash2
} from 'lucide-react';
import type { Notebook } from '@/types';
import { notebookRepository } from '@/services/notebookRepository';
import { removeNotebookFromCollectionPublicView } from '@/services/collection';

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
  const [profileUser, setProfileUser] = useState<any>(null);
  const [displayName, setDisplayName] = useState('');
  const [tempName, setTempName] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [usernameField, setUsernameField] = useState('');
  const [tempUsername, setTempUsername] = useState('');
  const [editingUsername, setEditingUsername] = useState(false);
  const [usernameError, setUsernameError] = useState('');
  const [publicNotebooks, setPublicNotebooks] = useState<Notebook[]>([]);
  const [publicCollections, setPublicCollections] = useState<any[]>([]);
  const [expandedCollections, setExpandedCollections] = useState<Set<string>>(new Set());
  const [collectionNotebooks, setCollectionNotebooks] = useState<Record<string, Notebook[]>>({});
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [targetUserId, setTargetUserId] = useState<string>('');
  const [totalNotebooks, setTotalNotebooks] = useState(0);
  const [loading, setLoading] = useState(true);
  const [savedNotebooks, setSavedNotebooks] = useState<Set<string>>(new Set());
  const [hasCachedData, setHasCachedData] = useState(false);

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
    const cached = localStorage.getItem('profile_cache');
    if (cached) {
      try {
        const data = JSON.parse(cached);
        if (data.userId === user?.id) {
          setProfileUser(data.profileUser);
          setDisplayName(data.displayName);
          setUsernameField(data.usernameField);
          setPublicNotebooks(data.publicNotebooks || []);
          setPublicCollections(data.publicCollections || []);
          setTotalNotebooks(data.totalNotebooks || 0);
          setFollowerCount(data.followerCount || 0);
          setFollowingCount(data.followingCount || 0);
          setIsFollowing(data.isFollowing || false);
          setHasCachedData(true);
        }
      } catch (e) {
        console.error('Failed to parse profile cache:', e);
      }
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user, username]);

  const toggleCollection = (collectionId: string) => {
    setExpandedCollections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(collectionId)) {
        newSet.delete(collectionId);
      } else {
        newSet.add(collectionId);
        if (!collectionNotebooks[collectionId]) {
          fetchCollectionNotebooks(collectionId);
        }
      }
      return newSet;
    });
  };

  const fetchCollectionNotebooks = async (collectionId: string) => {
    try {
      const { data: notebookIds, error: linkError } = await supabase
        .from('collection_notebooks')
        .select('notebook_id')
        .eq('collection_id', collectionId);

      if (linkError || !notebookIds || notebookIds.length === 0) {
        setCollectionNotebooks(prev => ({ ...prev, [collectionId]: [] }));
        return;
      }

      const ids = notebookIds.map((item: any) => item.notebook_id);

      const { data: notebooks, error: nbError } = await supabase
        .from('notebooks')
        .select('*')
        .in('id', ids)
        .eq('is_public', true)
        .order('updated_at', { ascending: false });

      if (nbError) {
        console.error('Failed to fetch collection notebooks:', nbError);
        setCollectionNotebooks(prev => ({ ...prev, [collectionId]: [] }));
        return;
      }

      setCollectionNotebooks(prev => ({ ...prev, [collectionId]: notebooks || [] }));
    } catch (err) {
      console.error('Failed to fetch collection notebooks:', err);
      setCollectionNotebooks(prev => ({ ...prev, [collectionId]: [] }));
    }
  };

  const handleRemoveFromPublicView = async (notebookId: string) => {
    if (!user) return;
    await notebookRepository.removeFromPublicView(notebookId, user.id);
    fetchProfile();
  };

  const handleRemoveFromCollectionPublicView = async (collectionId: string, notebookId: string) => {
    if (!user) return;
    await removeNotebookFromCollectionPublicView(collectionId, notebookId);
    fetchProfile();
  };

  const handleSaveNotebook = async (notebookId: string) => {
    if (!user) {
      window.dispatchEvent(new CustomEvent('open-auth'));
      return;
    }

    try {
      if (savedNotebooks.has(notebookId)) {
        return;
      }

      const { data: notebook, error: fetchError } = await supabase
        .from('notebooks')
        .select('*')
        .eq('id', notebookId)
        .single();

      if (fetchError || !notebook) {
        console.error('Failed to fetch notebook:', fetchError);
        return;
      }

      const { data: newNotebook, error: createError } = await supabase
        .from('notebooks')
        .insert({
          user_id: user.id,
          title: `${notebook.title} (copy)`,
          mode: notebook.mode,
          content: notebook.content,
          sourceLang: notebook.sourceLang || 'en-US',
          targetLang: notebook.targetLang || 'id-ID',
          globalLang: notebook.globalLang || 'en-US',
          is_public: false,
        })
        .select()
        .single();

      if (createError) {
        console.error('Failed to save notebook:', createError);
        return;
      }

      setSavedNotebooks(prev => new Set(prev).add(notebookId));
    } catch (err) {
      console.error('Failed to save notebook:', err);
    }
  };

  const fetchProfile = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      let targetId: string;
      let targetUsername: string;

      if (username) {
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('id, display_name, username')
          .eq('username', username)
          .maybeSingle();

        if (profileError || !profileData) {
          console.error('User not found');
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
          .select('display_name, username')
          .eq('id', user.id)
          .maybeSingle();

        if (profileError) {
          console.error('Failed to fetch profile:', profileError);
          setLoading(false);
          return;
        }

        const fallbackName = user.email?.split('@')[0] || 'User';
        setProfileUser(profileData || {});
        setDisplayName(profileData?.display_name || fallbackName);
        setUsernameField(profileData?.username || `user_${user.id.slice(0, 8)}`);
      }

      setTargetUserId(targetId);

      if (isOwnProfile) {
        setTempName(displayName);
        setTempUsername(usernameField);
      }

      const [
        statsResult,
        notebooksResult,
        collectionsResult,
        notebookCountResult,
        followersResult,
        followingResult,
        followCheckResult
      ] = await Promise.all([
        supabase.from('user_stats').select('*').eq('user_id', targetId).single(),
        supabase.from('notebooks').select('*').eq('user_id', targetId).eq('is_public', true).eq('public_source', 'individual').order('updated_at', { ascending: false }),
        supabase.from('collections').select('*').eq('user_id', targetId).eq('is_published', true).order('created_at', { ascending: false }),
        supabase.from('notebooks').select('*', { count: 'exact', head: true }).eq('user_id', targetId),
        supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', targetId),
        supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', targetId),
        !isOwnProfile 
          ? supabase.from('follows').select('id').eq('follower_id', user.id).eq('following_id', targetId).maybeSingle()
          : Promise.resolve({ data: null, error: null })
      ]);

      if (statsResult.data) {
        await fetchStats();
      }

      const newPublicNotebooks = notebooksResult.data || [];
      const newPublicCollections = collectionsResult.data || [];
      const newTotalNotebooks = notebookCountResult.count || 0;
      const newFollowerCount = followersResult.count || 0;
      const newFollowingCount = followingResult.count || 0;
      const newIsFollowing = !isOwnProfile && followCheckResult.data;

      setPublicNotebooks(newPublicNotebooks);
      setPublicCollections(newPublicCollections);
      setTotalNotebooks(newTotalNotebooks);
      setFollowerCount(newFollowerCount);
      setFollowingCount(newFollowingCount);

      if (!isOwnProfile && followCheckResult.data) {
        setIsFollowing(true);
      }

      if (collectionsResult.data && collectionsResult.data.length > 0) {
        const collectionNotebooksPromises = collectionsResult.data.map(async (col: any) => {
          const { data: notebookIds, error: linkError } = await supabase
            .from('collection_notebooks')
            .select('notebook_id')
            .eq('collection_id', col.id);

          if (linkError || !notebookIds || notebookIds.length === 0) {
            return { id: col.id, notebooks: [] };
          }

          const ids = notebookIds.map((item: any) => item.notebook_id);

          const { data: nbData } = await supabase
            .from('notebooks')
            .select('*')
            .in('id', ids)
            .eq('is_public', true)
            .order('updated_at', { ascending: false });

          return { id: col.id, notebooks: nbData || [] };
        });

        const results = await Promise.all(collectionNotebooksPromises);
        const newCollectionNotebooks: Record<string, Notebook[]> = {};
        results.forEach((result) => {
          newCollectionNotebooks[result.id] = result.notebooks;
        });
        setCollectionNotebooks(newCollectionNotebooks);
      }

      localStorage.setItem('profile_cache', JSON.stringify({
        userId: user.id,
        profileUser: {
          ...profileUser,
          display_name: displayName,
          username: usernameField
        },
        displayName,
        usernameField,
        publicNotebooks: newPublicNotebooks,
        publicCollections: newPublicCollections,
        totalNotebooks: newTotalNotebooks,
        followerCount: newFollowerCount,
        followingCount: newFollowingCount,
        isFollowing: newIsFollowing,
        timestamp: Date.now()
      }));

      setHasCachedData(true);

    } catch (err) {
      console.error('Failed to fetch profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveName = async () => {
    if (!user || !isOwnProfile) return;
    setSaving(true);
    try {
      const nameToSave = tempName.trim() || user.email?.split('@')[0] || 'User';
      const { error } = await supabase
        .from('profiles')
        .update({ display_name: nameToSave })
        .eq('id', user.id);
      
      if (error) {
        console.error('Update error:', error);
        throw error;
      }
      
      setDisplayName(nameToSave);
      setEditingName(false);
      await fetchProfile();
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
        .maybeSingle();

      if (checkError) {
        console.error('Check error:', checkError);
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

      if (updateError) {
        console.error('Update error:', updateError);
        throw updateError;
      }

      setUsernameField(newUsername);
      setEditingUsername(false);
      setUsernameError('');
      await fetchProfile();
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

  const isLoading = loading || !profileUser;

  if (isLoading && !hasCachedData) {
    return (
      <div className="max-w-3xl mx-auto p-4 sm:p-6 animate-pulse">
        <div className="flex items-center gap-4 pb-4 border-b border-muted/50">
          <div className="h-16 w-16 rounded-full bg-muted" />
          <div className="flex-1 space-y-2">
            <div className="h-6 w-48 bg-muted rounded" />
            <div className="h-4 w-32 bg-muted rounded" />
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
          {[1,2,3,4].map(i => (
            <div key={i} className="h-24 bg-muted rounded-xl" />
          ))}
        </div>
        <div className="h-16 bg-muted rounded-xl mt-4" />
        <div className="h-32 bg-muted rounded-xl mt-4" />
        <div className="h-24 bg-muted rounded-xl mt-4" />
      </div>
    );
  }

  if (isLoading && hasCachedData) {
    // Data dari cache sudah tampil, fetch berjalan di background
  }

  const leagueName = LEAGUE_NAMES[stats?.current_league || 3] || 'Silver';
  const leagueColor = LEAGUE_COLORS[stats?.current_league || 3] || LEAGUE_COLORS[3];

  const chartData: { day: string; count: number }[] = [];
  const daily = stats?.daily_quiz_counts || {};
console.log("daily_quiz_counts", daily);
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const year = d.getFullYear();
const month = String(d.getMonth() + 1).padStart(2, '0');
const day = String(d.getDate()).padStart(2, '0');

const key = `${year}-${month}-${day}`;
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    chartData.push({
      day: dayNames[d.getDay()],
      count: daily[key] || 0,
    });
  }
  console.log("chartData", chartData);
  
  const maxCount = Math.max(...chartData.map(d => d.count), 10);

  const displayUsername = isOwnProfile ? usernameField : profileUser?.username || `user_${profileUser?.id?.slice(0, 8) || ''}`;

  const hasPublicContent = publicCollections.length > 0 || publicNotebooks.length > 0;

  const showXButtons = isOwnProfile;

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6">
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

      <div className="pt-4 border-b border-muted/50">
        <p className="text-lg font-semibold text-foreground mb-3">Statistics</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-card border rounded-xl p-4 text-center shadow-sm">
            <Star className="h-5 w-5 text-rose-500 mx-auto mb-1" />
            <p className="text-xl font-bold">{stats?.total_points || 0}</p>
            <p className="text-[10px] text-muted-foreground uppercase">Points</p>
          </div>
          <div className="bg-card border rounded-xl p-4 text-center shadow-sm">
            <BookOpen className="h-5 w-5 text-rose-500 mx-auto mb-1" />
            <p className="text-xl font-bold">{totalNotebooks}</p>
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

      <div className="bg-card border rounded-xl p-4 mt-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2">
          <Gem className="h-5 w-5 text-blue-500" />
          <span className="font-medium">Diamonds</span>
        </div>
        <span className="text-xl font-bold">{stats?.total_diamonds || 0}</span>
      </div>

      <div className="bg-card border rounded-xl p-4 mt-4 shadow-sm">
        <p className="text-sm font-semibold mb-3">Quiz Activity (Last 7 Days)</p>
        <div className="flex items-end gap-2 h-32">
          {chartData.map((data, index) => {
            const heightPercent = maxCount > 0 ? (data.count / maxCount) * 100 : 0;
            const height = Math.max(heightPercent, 6);
            return (
              <div key={index} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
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

      <div className="mt-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold flex items-center gap-2 text-foreground">
            <Globe className="h-5 w-5 text-muted-foreground" />
            Public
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

        {!hasPublicContent ? (
          <div className="bg-card border rounded-xl p-8 text-center text-muted-foreground">
            <Globe className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
            <p>{isOwnProfile ? 'No public content yet' : 'No public content'}</p>
            <p className="text-sm">
              {isOwnProfile ? 'Make a collection or notebook public to share it with others' : 'This user hasn\'t shared anything yet'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {publicCollections.map((collection) => {
              const isExpanded = expandedCollections.has(collection.id);
              const notebooksInCollection = collectionNotebooks[collection.id] || [];
              const isLoading = collectionNotebooks[collection.id] === undefined;

              return (
                <div key={collection.id} className="bg-card border rounded-xl overflow-hidden shadow-sm">
                  <button
                    onClick={() => toggleCollection(collection.id)}
                    className="w-full flex items-center justify-between p-4 hover:bg-muted/30 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      )}
                      <Folder className="h-5 w-5 text-amber-500 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="font-medium truncate text-left">{collection.name}</p>
                      </div>
                    </div>
                    {!isExpanded && (
                      <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="border-t px-4 py-3 space-y-2">
                      {isLoading ? (
                        <div className="flex items-center justify-center py-4">
                          <div className="animate-pulse text-sm text-muted-foreground">Loading notebooks...</div>
                        </div>
                      ) : notebooksInCollection.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-4">No public notebooks in this collection</p>
                      ) : (
                        notebooksInCollection.map((nb) => (
                          <div
                            key={nb.id}
                            className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/30 transition-colors cursor-pointer"
                            onClick={() => {
                              window.location.href = `/notebook/${nb.id}`;
                            }}
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium truncate">{nb.title}</p>
                              <p className="text-xs text-muted-foreground">{nb.mode}</p>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 w-8"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  console.log('Play:', nb.id);
                                }}
                              >
                                <Play className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 text-xs"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSaveNotebook(nb.id);
                                }}
                                disabled={savedNotebooks.has(nb.id)}
                              >
                                {savedNotebooks.has(nb.id) ? 'Saved' : 'Save'}
                              </Button>
                              {showXButtons && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRemoveFromCollectionPublicView(collection.id, nb.id);
                                  }}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {publicCollections.length > 0 && publicNotebooks.length > 0 && (
              <div className="border-t border-muted/50 my-2" />
            )}

            {publicNotebooks.map((nb) => (
              <div
                key={nb.id}
                className="bg-card border rounded-xl p-4 flex items-center justify-between shadow-sm cursor-pointer hover:bg-muted/30 transition-colors"
                onClick={() => {
                  window.location.href = `/notebook/${nb.id}`;
                }}
              >
                <div className="min-w-0">
                  <p className="font-medium truncate">{nb.title}</p>
                  <p className="text-xs text-muted-foreground">{nb.mode} • {new Date(nb.updated_at).toLocaleDateString()}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8"
                    onClick={(e) => {
                      e.stopPropagation();
                      console.log('Play:', nb.id);
                    }}
                  >
                    <Play className="h-4 w-4" />
                  </Button>
                  {!isOwnProfile && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSaveNotebook(nb.id);
                      }}
                      disabled={savedNotebooks.has(nb.id)}
                    >
                      {savedNotebooks.has(nb.id) ? 'Saved' : 'Save'}
                    </Button>
                  )}
                  {showXButtons && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveFromPublicView(nb.id);
                      }}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ReportModal
        isOpen={showReport}
        onClose={() => setShowReport(false)}
        targetUserId={targetUserId}
        targetUsername={displayUsername}
      />
    </div>
  );
}