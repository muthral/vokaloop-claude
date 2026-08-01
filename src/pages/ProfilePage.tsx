import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import FollowButton from '@/components/FollowButton';
import FollowListModal from '@/components/FollowListModal';
import ReportModal from '@/pages/ReportModal';
import {
  Star, BookOpen, Medal, Flame, Gem,
  Edit2, Check, X, Globe, User, Folder, ChevronDown, ChevronRight, Play
} from 'lucide-react';
import type { Notebook } from '@/types';
import { notebookRepository } from '@/services/notebookRepository';
import { removeNotebookFromCollectionPublicView } from '@/services/collection';
import { getFollowers, getFollowing, type FollowUser } from '@/services/follow';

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

interface ProfilePageProps {
  username?: string;
}

export default function ProfilePage({ username }: ProfilePageProps) {
  const { user } = useAuth();

  // ======= PROFIL ORANG LAIN: pakai useProfile hook =======
  const {
    profile: otherProfile,
    loading: otherLoading,
    error: otherError,
    refetch: refetchOther,
  } = useProfile(username || '', user?.id);

  // ======= PROFIL SENDIRI: fetch manual =======
  const [ownStats, setOwnStats] = useState<any>(null);
  const [ownProfile, setOwnProfile] = useState<any>(null);
  const [ownLoading, setOwnLoading] = useState(false);

  const isOwnProfile = !username;

  // Fetch profil sendiri
  useEffect(() => {
    if (!isOwnProfile || !user) return;
    console.log('🟡 Fetching own profile for:', user.id);

    setOwnLoading(true);
    Promise.all([
      supabase.from('profiles').select('display_name, username').eq('id', user.id).maybeSingle(),
      supabase.from('user_stats').select('*').eq('user_id', user.id).maybeSingle(),
    ]).then(([profileResult, statsResult]) => {
      console.log('🟡 Own profile:', profileResult.data);
      console.log('🟡 Own stats:', statsResult.data);
      setOwnProfile(profileResult.data || {});
      setOwnStats(statsResult.data || null);
      setOwnLoading(false);
    }).catch((err) => {
      console.error('🔴 Failed to fetch own profile:', err);
      setOwnLoading(false);
    });
  }, [user?.id, isOwnProfile]);

  // Shared state
  const [publicCollections, setPublicCollections] = useState<any[]>([]);
  const [expandedCollections, setExpandedCollections] = useState<Set<string>>(new Set());
  const [collectionNotebooks, setCollectionNotebooks] = useState<Record<string, Notebook[]>>({});
  const [totalNotebooks, setTotalNotebooks] = useState(0);
  const [savedNotebooks, setSavedNotebooks] = useState<Set<string>>(new Set());

  const [editingName, setEditingName] = useState(false);
  const [tempName, setTempName] = useState('');
  const [editingUsername, setEditingUsername] = useState(false);
  const [tempUsername, setTempUsername] = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [saving, setSaving] = useState(false);
  const [showReport, setShowReport] = useState(false);

  const [followListType, setFollowListType] = useState<"followers" | "following" | null>(null);
  const [followListUsers, setFollowListUsers] = useState<FollowUser[]>([]);
  const [followListLoading, setFollowListLoading] = useState(false);

  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);

  // Tentukan userId yang sedang dilihat
  const targetUserId = isOwnProfile ? user?.id : otherProfile?.id;
  const targetUsername = isOwnProfile ? (ownProfile?.username || '') : (otherProfile?.username || '');

  // Fetch collections & follow counts untuk targetUserId
  useEffect(() => {
    if (!targetUserId) return;
    console.log('🟣 Fetch collections & follow counts for:', targetUserId);

    Promise.all([
      supabase.from('collections').select('*').eq('user_id', targetUserId).eq('is_published', true).order('created_at', { ascending: false }),
      supabase.from('notebooks').select('*', { count: 'exact', head: true }).eq('user_id', targetUserId),
      supabase.from('followers').select('*', { count: 'exact', head: true }).eq('following_id', targetUserId),
      supabase.from('followers').select('*', { count: 'exact', head: true }).eq('follower_id', targetUserId),
      !isOwnProfile && user
        ? supabase.from('followers').select('id').eq('follower_id', user.id).eq('following_id', targetUserId).maybeSingle()
        : Promise.resolve({ data: null }),
    ]).then(async ([collectionsResult, notebookCountResult, followersResult, followingResult, followCheckResult]) => {
      console.log('🟣 Collections:', collectionsResult.data?.length);
      console.log('🟣 Total notebooks:', notebookCountResult.count);
      console.log('🟣 Followers:', followersResult.count);
      console.log('🟣 Following:', followingResult.count);

      setPublicCollections(collectionsResult.data || []);
      setTotalNotebooks(notebookCountResult.count || 0);
      setFollowersCount(followersResult.count || 0);
      setFollowingCount(followingResult.count || 0);

      if (!isOwnProfile && followCheckResult?.data) {
        setIsFollowing(true);
      } else {
        setIsFollowing(false);
      }

      if (collectionsResult.data && collectionsResult.data.length > 0) {
        const results = await Promise.all(
          collectionsResult.data.map(async (col: any) => {
            const { data: notebookIds } = await supabase
              .from('collection_notebooks').select('notebook_id').eq('collection_id', col.id);
            if (!notebookIds || notebookIds.length === 0) return { id: col.id, notebooks: [] };
            const ids = notebookIds.map((item: any) => item.notebook_id);
            const { data: nbData } = await supabase
              .from('notebooks').select('*').in('id', ids).eq('is_public', true).order('updated_at', { ascending: false });
            return { id: col.id, notebooks: nbData || [] };
          })
        );
        const map: Record<string, Notebook[]> = {};
        results.forEach((r) => { map[r.id] = r.notebooks; });
        setCollectionNotebooks(map);
      }
    }).catch((err) => {
      console.error('🔴 Failed to fetch collections:', err);
    });
  }, [targetUserId]);

  // Reset state saat username berubah
  useEffect(() => {
    console.log('🟡 Reset state, username:', username);
    setPublicCollections([]);
    setCollectionNotebooks({});
    setExpandedCollections(new Set());
    setTotalNotebooks(0);
    setSavedNotebooks(new Set());
    setFollowersCount(0);
    setFollowingCount(0);
    setIsFollowing(false);
  }, [username]);

  // Sync temp name/username untuk profil sendiri
  useEffect(() => {
    if (isOwnProfile && ownProfile) {
      setTempName(ownProfile.display_name || '');
      setTempUsername(ownProfile.username || '');
    }
  }, [isOwnProfile, ownProfile]);

  const fetchFollowList = useCallback(async (type: "followers" | "following") => {
    if (!targetUserId) return;
    console.log('🟠 fetchFollowList:', type, 'for:', targetUserId);
    setFollowListLoading(true);
    setFollowListType(type);
    try {
      const users = type === "followers"
        ? await getFollowers(targetUserId, user?.id)
        : await getFollowing(targetUserId);
      setFollowListUsers(users);
    } catch (err) {
      console.error('🔴 fetchFollowList error:', err);
      setFollowListUsers([]);
    } finally {
      setFollowListLoading(false);
    }
  }, [targetUserId, user?.id]);

  const toggleCollection = (collectionId: string) => {
    setExpandedCollections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(collectionId)) newSet.delete(collectionId);
      else newSet.add(collectionId);
      return newSet;
    });
  };

  const handleSaveNotebook = async (notebookId: string) => {
    if (!user) { window.dispatchEvent(new CustomEvent('open-auth')); return; }
    try {
      if (savedNotebooks.has(notebookId)) return;
      const { data: notebook } = await supabase.from('notebooks').select('*').eq('id', notebookId).single();
      if (!notebook) return;
      await supabase.from('notebooks').insert({
        user_id: user.id, title: `${notebook.title} (copy)`, mode: notebook.mode,
        content: notebook.content, sourceLang: notebook.sourceLang || 'en-US',
        targetLang: notebook.targetLang || 'id-ID', globalLang: notebook.globalLang || 'en-US',
        is_public: false,
      });
      setSavedNotebooks(prev => new Set(prev).add(notebookId));
    } catch (err) { console.error('Failed to save notebook:', err); }
  };

  const handleRemoveFromPublicView = async (notebookId: string) => {
    if (!user) return;
    await notebookRepository.removeFromPublicView(notebookId, user.id);
    if (targetUserId) {
      supabase.from('collections').select('*').eq('user_id', targetUserId).eq('is_published', true).order('created_at', { ascending: false }).then(({ data }) => {
        setPublicCollections(data || []);
      });
    }
  };

  const handleRemoveFromCollectionPublicView = async (collectionId: string, notebookId: string) => {
    if (!user) return;
    await removeNotebookFromCollectionPublicView(collectionId, notebookId);
    if (targetUserId) {
      supabase.from('collections').select('*').eq('user_id', targetUserId).eq('is_published', true).order('created_at', { ascending: false }).then(({ data }) => {
        setPublicCollections(data || []);
      });
    }
  };

  const handleSaveName = async () => {
    if (!user || !isOwnProfile) return;
    setSaving(true);
    try {
      const nameToSave = tempName.trim() || user.email?.split('@')[0] || 'User';
      await supabase.from('profiles').update({ display_name: nameToSave }).eq('id', user.id);
      setEditingName(false);
      setOwnProfile((prev: any) => ({ ...prev, display_name: nameToSave }));
    } catch (err) { console.error('Failed to update name:', err); }
    finally { setSaving(false); }
  };

  const handleSaveUsername = async () => {
    if (!user || !isOwnProfile) return;
    const newUsername = tempUsername.trim().toLowerCase();
    if (!newUsername) { setUsernameError('Username cannot be empty'); return; }
    if (!/^[a-z0-9_]{3,20}$/.test(newUsername)) { setUsernameError('Username must be 3-20 characters, letters, numbers, or underscore'); return; }
    setSaving(true);
    setUsernameError('');
    try {
      const { data: existing } = await supabase.from('profiles').select('id').eq('username', newUsername).neq('id', user.id).maybeSingle();
      if (existing) { setUsernameError('Username already taken'); setSaving(false); return; }
      await supabase.from('profiles').update({ username: newUsername }).eq('id', user.id);
      setEditingUsername(false);
      setUsernameError('');
      setOwnProfile((prev: any) => ({ ...prev, username: newUsername }));
    } catch (err) { console.error('Failed to update username:', err); setUsernameError('Failed to update username'); }
    finally { setSaving(false); }
  };

  const handleFollowChange = (following: boolean) => {
    setIsFollowing(following);
    setFollowersCount(prev => following ? prev + 1 : prev - 1);
  };

  // ======= LOADING =======
  const isLoading = isOwnProfile ? ownLoading : otherLoading;

  if (isLoading) {
    console.log('⏳ LOADING...');
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
          <p className="text-muted-foreground mt-2">Loading profile...</p>
        </div>
      </div>
    );
  }

  // ======= NOT FOUND =======
  const profileData = isOwnProfile ? ownProfile : otherProfile;
  const statsData = isOwnProfile ? ownStats : otherProfile?.stats;

  if (!profileData) {
    console.log('🔴 NOT FOUND');
    return (
      <div className="text-center py-12 space-y-4">
        <p className="text-muted-foreground">User not found.</p>
        <Button variant="outline" onClick={() => window.history.back()}>Go back</Button>
      </div>
    );
  }

  console.log('🟢 RENDERING, stats:', statsData);

  const leagueName = LEAGUE_NAMES[statsData?.current_league || 3] || 'Silver';
  const leagueColor = LEAGUE_COLORS[statsData?.current_league || 3] || LEAGUE_COLORS[3];

  const displayName = isOwnProfile
    ? (editingName ? tempName : (ownProfile?.display_name || ''))
    : (otherProfile?.full_name || '');

  const displayUsername = isOwnProfile
    ? (editingUsername ? tempUsername : (ownProfile?.username || ''))
    : (otherProfile?.username || '');

  const publicNotebooks = otherProfile?.public_notebooks || [];
  const hasPublicContent = publicCollections.length > 0 || publicNotebooks.length > 0;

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
                <Input value={tempName} onChange={(e) => setTempName(e.target.value)} className="max-w-xs" placeholder="Display name" autoFocus />
                <Button size="sm" variant="ghost" onClick={handleSaveName} disabled={saving}><Check className="h-4 w-4 text-emerald-500" /></Button>
                <Button size="sm" variant="ghost" onClick={() => { setTempName(ownProfile?.display_name || ''); setEditingName(false); }}><X className="h-4 w-4 text-muted-foreground" /></Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <p className="text-xl font-bold truncate">{displayName}</p>
                {isOwnProfile && (
                  <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => { setTempName(ownProfile?.display_name || ''); setEditingName(true); }}>
                    <Edit2 className="h-3 w-3 text-muted-foreground" />
                  </Button>
                )}
              </div>
            )}

            {isOwnProfile && editingUsername ? (
              <div className="flex items-center gap-2 mt-1">
                <Input value={tempUsername} onChange={(e) => setTempUsername(e.target.value)} className="max-w-xs text-sm" placeholder="Username" autoFocus />
                <Button size="sm" variant="ghost" onClick={handleSaveUsername} disabled={saving}><Check className="h-4 w-4 text-emerald-500" /></Button>
                <Button size="sm" variant="ghost" onClick={() => { setTempUsername(ownProfile?.username || ''); setEditingUsername(false); setUsernameError(''); }}><X className="h-4 w-4 text-muted-foreground" /></Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <p className="text-sm text-muted-foreground">@{displayUsername}</p>
                {isOwnProfile && (
                  <Button size="sm" variant="ghost" className="h-5 w-5 p-0" onClick={() => { setTempUsername(ownProfile?.username || ''); setEditingUsername(true); setUsernameError(''); }}>
                    <Edit2 className="h-3 w-3 text-muted-foreground" />
                  </Button>
                )}
              </div>
            )}
            {usernameError && <p className="text-xs text-red-500 mt-1">{usernameError}</p>}
          </div>

          {!isOwnProfile && user && targetUserId && (
            <FollowButton
              targetUserId={targetUserId}
              currentUserId={user.id}
              initialIsFollowing={isFollowing}
              onFollowChange={handleFollowChange}
            />
          )}
        </div>

        <div className="flex gap-6 text-sm mt-3">
          <button onClick={() => fetchFollowList("followers")} className="hover:underline text-left cursor-pointer">
            <span className="font-semibold">{followersCount}</span>
            <span className="text-muted-foreground ml-1">Followers</span>
          </button>
          <button onClick={() => fetchFollowList("following")} className="hover:underline text-left cursor-pointer">
            <span className="font-semibold">{followingCount}</span>
            <span className="text-muted-foreground ml-1">Following</span>
          </button>
        </div>
      </div>

      <div className="pt-4 border-b border-muted/50">
        <p className="text-lg font-semibold text-foreground mb-3">Statistics</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-card border rounded-xl p-4 text-center shadow-sm"><Star className="h-5 w-5 text-rose-500 mx-auto mb-1" /><p className="text-xl font-bold">{statsData?.total_points || 0}</p><p className="text-[10px] text-muted-foreground uppercase">Points</p></div>
          <div className="bg-card border rounded-xl p-4 text-center shadow-sm"><BookOpen className="h-5 w-5 text-rose-500 mx-auto mb-1" /><p className="text-xl font-bold">{totalNotebooks}</p><p className="text-[10px] text-muted-foreground uppercase">Notebooks</p></div>
          <div className={`bg-card border rounded-xl p-4 text-center shadow-sm ${leagueColor}`}><Medal className="h-5 w-5 mx-auto mb-1" /><p className="text-xl font-bold">{leagueName}</p><p className="text-[10px] text-muted-foreground uppercase">League</p></div>
          <div className="bg-card border rounded-xl p-4 text-center shadow-sm"><Flame className="h-5 w-5 text-orange-500 mx-auto mb-1" /><p className="text-xl font-bold">{statsData?.streak_days || 0}</p><p className="text-[10px] text-muted-foreground uppercase">Streak</p></div>
        </div>
      </div>

      <div className="bg-card border rounded-xl p-4 mt-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2"><Gem className="h-5 w-5 text-blue-500" /><span className="font-medium">Diamonds</span></div>
        <span className="text-xl font-bold">{statsData?.total_diamonds || 0}</span>
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold flex items-center gap-2 text-foreground"><Globe className="h-5 w-5 text-muted-foreground" />Public</h2>
          {isOwnProfile && <Button variant="outline" size="sm" onClick={() => window.location.href = '/library'}>Manage</Button>}
        </div>

        {!hasPublicContent ? (
          <div className="bg-card border rounded-xl p-8 text-center text-muted-foreground">
            <Globe className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
            <p>{isOwnProfile ? 'No public content yet' : 'No public content'}</p>
            <p className="text-sm">{isOwnProfile ? 'Make a collection or notebook public to share it with others' : 'This user hasn\'t shared anything yet'}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {publicCollections.map((collection) => {
              const isExpanded = expandedCollections.has(collection.id);
              const notebooksInCollection = collectionNotebooks[collection.id] || [];
              return (
                <div key={collection.id} className="bg-card border rounded-xl overflow-hidden shadow-sm">
                  <button onClick={() => toggleCollection(collection.id)} className="w-full flex items-center justify-between p-4 hover:bg-muted/30 transition-colors cursor-pointer">
                    <div className="flex items-center gap-3 min-w-0">
                      {isExpanded ? <ChevronDown className="h-4 w-4 text-muted-foreground flex-shrink-0" /> : <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />}
                      <Folder className="h-5 w-5 text-amber-500 flex-shrink-0" />
                      <div className="min-w-0"><p className="font-medium truncate text-left">{collection.name}</p></div>
                    </div>
                  </button>
                  {isExpanded && (
                    <div className="border-t px-4 py-3 space-y-2">
                      {notebooksInCollection.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-4">No public notebooks in this collection</p>
                      ) : (
                        notebooksInCollection.map((nb) => (
                          <div key={nb.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => { window.location.href = `/notebook/${nb.id}`; }}>
                            <div className="min-w-0 flex-1"><p className="text-sm font-medium truncate">{nb.title}</p><p className="text-xs text-muted-foreground">{nb.mode}</p></div>
                            <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                              <Button size="sm" variant="ghost" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); }}><Play className="h-4 w-4" /></Button>
                              <Button size="sm" variant="outline" className="h-8 text-xs" onClick={(e) => { e.stopPropagation(); handleSaveNotebook(nb.id); }} disabled={savedNotebooks.has(nb.id)}>{savedNotebooks.has(nb.id) ? 'Saved' : 'Save'}</Button>
                              {isOwnProfile && (
                                <Button size="sm" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={(e) => { e.stopPropagation(); handleRemoveFromCollectionPublicView(collection.id, nb.id); }}><X className="h-4 w-4" /></Button>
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

            {publicCollections.length > 0 && publicNotebooks.length > 0 && <div className="border-t border-muted/50 my-2" />}

            {publicNotebooks.map((nb) => (
              <div key={nb.id} className="bg-card border rounded-xl p-4 flex items-center justify-between shadow-sm cursor-pointer hover:bg-muted/30 transition-colors" onClick={() => { window.location.href = `/notebook/${nb.id}`; }}>
                <div className="min-w-0"><p className="font-medium truncate">{nb.title}</p><p className="text-xs text-muted-foreground">{nb.mode} • {new Date(nb.updated_at).toLocaleDateString()}</p></div>
                <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                  <Button size="sm" variant="ghost" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); }}><Play className="h-4 w-4" /></Button>
                  {!isOwnProfile && user && (
                    <Button size="sm" variant="outline" className="h-8 text-xs" onClick={(e) => { e.stopPropagation(); handleSaveNotebook(nb.id); }} disabled={savedNotebooks.has(nb.id)}>{savedNotebooks.has(nb.id) ? 'Saved' : 'Save'}</Button>
                  )}
                  {isOwnProfile && (
                    <Button size="sm" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={(e) => { e.stopPropagation(); handleRemoveFromPublicView(nb.id); }}><X className="h-4 w-4" /></Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <FollowListModal
        isOpen={followListType !== null}
        onClose={() => { setFollowListType(null); setFollowListUsers([]); }}
        title={followListType === "followers" ? "Followers" : "Following"}
        users={followListUsers}
        currentUserId={user?.id}
        loading={followListLoading}
        onFollowChange={() => {
          if (targetUserId) {
            supabase.from('followers').select('*', { count: 'exact', head: true }).eq('following_id', targetUserId).then(({ count }) => setFollowersCount(count || 0));
            supabase.from('followers').select('*', { count: 'exact', head: true }).eq('follower_id', targetUserId).then(({ count }) => setFollowingCount(count || 0));
          }
        }}
      />

      {!isOwnProfile && targetUserId && (
        <ReportModal isOpen={showReport} onClose={() => setShowReport(false)} targetUserId={targetUserId} targetUsername={targetUsername} />
      )}
    </div>
  );
}