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

const LEAGUE_NAMES: Record<number, string> = { 1: 'Diamond', 2: 'Gold', 3: 'Silver', 4: 'Bronze' };
const LEAGUE_COLORS: Record<number, string> = {
  1: 'text-purple-700 border-purple-500 bg-purple-100 dark:bg-purple-900/50 dark:text-purple-300',
  2: 'text-amber-700 border-amber-500 bg-amber-100 dark:bg-amber-900/50 dark:text-amber-300',
  3: 'text-gray-600 border-gray-400 bg-gray-100 dark:bg-gray-800/50 dark:text-gray-300',
  4: 'text-amber-800 border-amber-600 bg-amber-100 dark:bg-amber-900/50 dark:text-amber-300',
};

interface ProfilePageProps { username?: string; }

export default function ProfilePage({ username }: ProfilePageProps) {
  const { user } = useAuth();

  const { profile: otherProfile, loading: otherLoading, refetch: refetchOther } = useProfile(username || '', user?.id);

  const [ownStats, setOwnStats] = useState<any>(null);
  const [ownProfile, setOwnProfile] = useState<any>(null);
  const [ownLoading, setOwnLoading] = useState(false);

  const isOwnProfile = !username;

  useEffect(() => {
    if (!isOwnProfile || !user) return;
    setOwnLoading(true);
    Promise.all([
      supabase.from('profiles').select('display_name, username').eq('id', user.id).maybeSingle(),
      supabase.from('user_stats').select('*').eq('user_id', user.id).maybeSingle(),
    ]).then(([p, s]) => {
      setOwnProfile(p.data || {});
      setOwnStats(s.data || null);
      setOwnLoading(false);
    });
  }, [user?.id, isOwnProfile]);

  const [publicCollections, setPublicCollections] = useState<any[]>([]);
  const [publicNotebooks, setPublicNotebooks] = useState<Notebook[]>([]);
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

  const targetUserId = isOwnProfile ? user?.id : otherProfile?.id;

  // Fetch semua data publik
  useEffect(() => {
    if (!targetUserId) return;
    Promise.all([
      supabase.from('collections').select('*').eq('user_id', targetUserId).eq('is_published', true).order('created_at', { ascending: false }),
      supabase.from('notebooks').select('*').eq('user_id', targetUserId).eq('is_public', true).eq('public_source', 'individual').order('updated_at', { ascending: false }),
      supabase.from('notebooks').select('*', { count: 'exact', head: true }).eq('user_id', targetUserId),
      supabase.from('followers').select('*', { count: 'exact', head: true }).eq('following_id', targetUserId),
      supabase.from('followers').select('*', { count: 'exact', head: true }).eq('follower_id', targetUserId),
      !isOwnProfile && user ? supabase.from('followers').select('id').eq('follower_id', user.id).eq('following_id', targetUserId).maybeSingle() : Promise.resolve({ data: null }),
    ]).then(async ([c, n, nc, fr, fg, fchk]) => {
      setPublicCollections(c.data || []);
      setPublicNotebooks(n.data || []);
      setTotalNotebooks(nc.count || 0);
      setFollowersCount(fr.count || 0);
      setFollowingCount(fg.count || 0);
      setIsFollowing(!isOwnProfile && !!fchk?.data);

      if (c.data?.length) {
        const results = await Promise.all(c.data.map(async (col: any) => {
          const { data: ids } = await supabase.from('collection_notebooks').select('notebook_id').eq('collection_id', col.id);
          if (!ids?.length) return { id: col.id, notebooks: [] };
          const { data: nbs } = await supabase.from('notebooks').select('*').in('id', ids.map((i: any) => i.notebook_id)).eq('is_public', true).order('updated_at', { ascending: false });
          return { id: col.id, notebooks: nbs || [] };
        }));
        const map: Record<string, Notebook[]> = {};
        results.forEach(r => { map[r.id] = r.notebooks; });
        setCollectionNotebooks(map);
      } else {
        setCollectionNotebooks({});
      }
    });
  }, [targetUserId]);

  // Reset
  useEffect(() => {
    setPublicCollections([]); setPublicNotebooks([]); setCollectionNotebooks({});
    setExpandedCollections(new Set()); setTotalNotebooks(0); setSavedNotebooks(new Set());
    setFollowersCount(0); setFollowingCount(0); setIsFollowing(false);
  }, [username]);

  // Sync temp
  useEffect(() => {
    if (isOwnProfile && ownProfile) {
      setTempName(ownProfile.display_name || '');
      setTempUsername(ownProfile.username || '');
    }
  }, [isOwnProfile, ownProfile]);

  const fetchFollowList = useCallback(async (type: "followers" | "following") => {
    if (!targetUserId) return;
    setFollowListLoading(true); setFollowListType(type);
    try {
      const users = type === "followers" ? await getFollowers(targetUserId, user?.id) : await getFollowing(targetUserId);
      setFollowListUsers(users);
    } catch { setFollowListUsers([]); }
    finally { setFollowListLoading(false); }
  }, [targetUserId, user?.id]);

  const refreshPublic = async () => {
    if (!targetUserId) return;
    const [c, n] = await Promise.all([
      supabase.from('collections').select('*').eq('user_id', targetUserId).eq('is_published', true),
      supabase.from('notebooks').select('*').eq('user_id', targetUserId).eq('is_public', true).eq('public_source', 'individual'),
    ]);
    setPublicCollections(c.data || []);
    setPublicNotebooks(n.data || []);
  };

  const handleSaveName = async () => {
    if (!user || !isOwnProfile) return; setSaving(true);
    try {
      const name = tempName.trim() || user.email?.split('@')[0] || 'User';
      await supabase.from('profiles').update({ display_name: name }).eq('id', user.id);
      setEditingName(false); setOwnProfile((p: any) => ({ ...p, display_name: name }));
    } catch {} finally { setSaving(false); }
  };

  const handleSaveUsername = async () => {
    if (!user || !isOwnProfile) return;
    const u = tempUsername.trim().toLowerCase();
    if (!u) { setUsernameError('Username cannot be empty'); return; }
    if (!/^[a-z0-9_]{3,20}$/.test(u)) { setUsernameError('Username 3-20 characters'); return; }
    setSaving(true); setUsernameError('');
    try {
      const { data: ex } = await supabase.from('profiles').select('id').eq('username', u).neq('id', user.id).maybeSingle();
      if (ex) { setUsernameError('Taken'); setSaving(false); return; }
      await supabase.from('profiles').update({ username: u }).eq('id', user.id);
      setEditingUsername(false); setUsernameError('');
      setOwnProfile((p: any) => ({ ...p, username: u }));
    } catch { setUsernameError('Failed'); } finally { setSaving(false); }
  };

  const handleFollowChange = (f: boolean) => {
    setIsFollowing(f);
    setFollowersCount(p => f ? p + 1 : p - 1);
  };

  const isLoading = isOwnProfile ? ownLoading : otherLoading;
  if (isLoading) return <div className="flex items-center justify-center min-h-[60vh]"><div className="text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" /><p className="text-muted-foreground mt-2">Loading profile...</p></div></div>;

  const profileData = isOwnProfile ? ownProfile : otherProfile;
  const statsData = isOwnProfile ? ownStats : otherProfile?.stats;
  if (!profileData) return <div className="text-center py-12"><p className="text-muted-foreground">User not found.</p><Button variant="outline" onClick={() => window.history.back()}>Go back</Button></div>;

  const stats = statsData;
  const leagueName = LEAGUE_NAMES[stats?.current_league || 3] || 'Silver';
  const leagueColor = LEAGUE_COLORS[stats?.current_league || 3] || LEAGUE_COLORS[3];

  const displayName = isOwnProfile ? (editingName ? tempName : ownProfile?.display_name) : (otherProfile?.full_name || '');
  const displayUsername = isOwnProfile ? (editingUsername ? tempUsername : ownProfile?.username) : (otherProfile?.username || '');
  const hasPublicContent = publicCollections.length > 0 || publicNotebooks.length > 0;

  // Quiz Activity Chart
  const daily = stats?.daily_quiz_counts || {};
  const chartData: { day: string; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    chartData.push({ day: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()], count: daily[key] || 0 });
  }
  const maxCount = Math.max(...chartData.map(d => d.count), 10);

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6">
      {/* HEADER */}
      <div className="pb-4 border-b border-muted/50">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0"><User className="h-8 w-8 text-primary" /></div>
          <div className="flex-1 min-w-0">
            {isOwnProfile && editingName ? (
              <div className="flex items-center gap-2"><Input value={tempName} onChange={e => setTempName(e.target.value)} className="max-w-xs" autoFocus /><Button size="sm" variant="ghost" onClick={handleSaveName} disabled={saving}><Check className="h-4 w-4 text-emerald-500" /></Button><Button size="sm" variant="ghost" onClick={() => { setTempName(ownProfile?.display_name||''); setEditingName(false); }}><X className="h-4 w-4" /></Button></div>
            ) : (
              <div className="flex items-center gap-2"><p className="text-xl font-bold truncate">{displayName}</p>{isOwnProfile && <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => { setTempName(ownProfile?.display_name||''); setEditingName(true); }}><Edit2 className="h-3 w-3" /></Button>}</div>
            )}
            {isOwnProfile && editingUsername ? (
              <div className="flex items-center gap-2 mt-1"><Input value={tempUsername} onChange={e => setTempUsername(e.target.value)} className="max-w-xs text-sm" autoFocus /><Button size="sm" variant="ghost" onClick={handleSaveUsername} disabled={saving}><Check className="h-4 w-4 text-emerald-500" /></Button><Button size="sm" variant="ghost" onClick={() => { setTempUsername(ownProfile?.username||''); setEditingUsername(false); setUsernameError(''); }}><X className="h-4 w-4" /></Button></div>
            ) : (
              <div className="flex items-center gap-2"><p className="text-sm text-muted-foreground">@{displayUsername}</p>{isOwnProfile && <Button size="sm" variant="ghost" className="h-5 w-5 p-0" onClick={() => { setTempUsername(ownProfile?.username||''); setEditingUsername(true); setUsernameError(''); }}><Edit2 className="h-3 w-3" /></Button>}</div>
            )}
            {usernameError && <p className="text-xs text-red-500 mt-1">{usernameError}</p>}
          </div>
          {!isOwnProfile && user && <FollowButton targetUserId={targetUserId!} currentUserId={user.id} initialIsFollowing={isFollowing} onFollowChange={handleFollowChange} />}
        </div>
        <div className="flex gap-6 text-sm mt-3">
          <button onClick={() => fetchFollowList("followers")} className="hover:underline cursor-pointer"><span className="font-semibold">{followersCount}</span><span className="text-muted-foreground ml-1">Followers</span></button>
          <button onClick={() => fetchFollowList("following")} className="hover:underline cursor-pointer"><span className="font-semibold">{followingCount}</span><span className="text-muted-foreground ml-1">Following</span></button>
        </div>
      </div>

      {/* STATISTICS */}
      <div className="pt-4 border-b border-muted/50">
        <p className="text-lg font-semibold mb-3">Statistics</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-card border rounded-xl p-4 text-center shadow-sm"><Star className="h-5 w-5 text-rose-500 mx-auto mb-1" /><p className="text-xl font-bold">{stats?.total_points||0}</p><p className="text-[10px] text-muted-foreground uppercase">Points</p></div>
          <div className="bg-card border rounded-xl p-4 text-center shadow-sm"><BookOpen className="h-5 w-5 text-rose-500 mx-auto mb-1" /><p className="text-xl font-bold">{totalNotebooks}</p><p className="text-[10px] text-muted-foreground uppercase">Notebooks</p></div>
          <div className={`bg-card border rounded-xl p-4 text-center shadow-sm ${leagueColor}`}><Medal className="h-5 w-5 mx-auto mb-1" /><p className="text-xl font-bold">{leagueName}</p><p className="text-[10px] text-muted-foreground uppercase">League</p></div>
          <div className="bg-card border rounded-xl p-4 text-center shadow-sm"><Flame className="h-5 w-5 text-orange-500 mx-auto mb-1" /><p className="text-xl font-bold">{stats?.streak_days||0}</p><p className="text-[10px] text-muted-foreground uppercase">Streak</p></div>
        </div>
      </div>

      {/* DIAMONDS */}
      <div className="bg-card border rounded-xl p-4 mt-4 flex items-center justify-between shadow-sm"><div className="flex items-center gap-2"><Gem className="h-5 w-5 text-blue-500" /><span className="font-medium">Diamonds</span></div><span className="text-xl font-bold">{stats?.total_diamonds||0}</span></div>

      {/* QUIZ ACTIVITY */}
      <div className="bg-card border rounded-xl p-4 mt-4 shadow-sm">
        <p className="text-sm font-semibold mb-3">Quiz Activity (Last 7 Days)</p>
        <div className="flex items-end gap-2 h-32">
          {chartData.map((d, i) => {
            const hp = maxCount > 0 ? (d.count / maxCount) * 100 : 0;
            return <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end"><div className="w-full bg-rose-500 rounded-t" style={{ height: `${Math.max(hp,6)}%`, minHeight: 4 }} /><span className="text-[10px] text-muted-foreground">{d.day}</span><span className="text-[9px] font-medium">{d.count}</span></div>;
          })}
        </div>
      </div>

      {/* PUBLIC */}
      <div className="mt-6">
        <div className="flex items-center justify-between mb-3"><h2 className="text-lg font-semibold flex items-center gap-2"><Globe className="h-5 w-5 text-muted-foreground" />Public</h2>{isOwnProfile && <Button variant="outline" size="sm" onClick={() => window.location.href='/library'}>Manage</Button>}</div>
        {!hasPublicContent ? (
          <div className="bg-card border rounded-xl p-8 text-center text-muted-foreground"><Globe className="h-8 w-8 mx-auto mb-2 opacity-50" /><p>No public content yet</p></div>
        ) : (
          <div className="space-y-3">
            {publicCollections.map(col => {
              const isExpanded = expandedCollections.has(col.id);
              return (
                <div key={col.id} className="bg-card border rounded-xl overflow-hidden shadow-sm">
                  <button onClick={() => setExpandedCollections(p => { const s = new Set(p); s.has(col.id) ? s.delete(col.id) : s.add(col.id); return s; })} className="w-full flex items-center justify-between p-4 hover:bg-muted/30 cursor-pointer">
                    <div className="flex items-center gap-3"><Folder className="h-5 w-5 text-amber-500" /><p className="font-medium truncate">{col.name}</p></div>
                    {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  </button>
                  {isExpanded && (
                    <div className="border-t px-4 py-3 space-y-2">
                      {(collectionNotebooks[col.id]||[]).map(nb => (
                        <div key={nb.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/30 cursor-pointer" onClick={() => window.location.href=`/notebook/${nb.id}`}>
                          <div><p className="text-sm font-medium truncate">{nb.title}</p><p className="text-xs text-muted-foreground">{nb.mode}</p></div>
                          <Button size="sm" variant="ghost" className="h-8 w-8" onClick={e => e.stopPropagation()}><Play className="h-4 w-4" /></Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {publicCollections.length > 0 && publicNotebooks.length > 0 && <div className="border-t border-muted/50 my-2" />}
            {publicNotebooks.map(nb => (
              <div key={nb.id} className="bg-card border rounded-xl p-4 flex items-center justify-between shadow-sm cursor-pointer hover:bg-muted/30" onClick={() => window.location.href=`/notebook/${nb.id}`}>
                <div><p className="font-medium truncate">{nb.title}</p><p className="text-xs text-muted-foreground">{nb.mode} • {new Date(nb.updated_at).toLocaleDateString()}</p></div>
                <Button size="sm" variant="ghost" className="h-8 w-8" onClick={e => e.stopPropagation()}><Play className="h-4 w-4" /></Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <FollowListModal isOpen={followListType !== null} onClose={() => { setFollowListType(null); setFollowListUsers([]); }} title={followListType==="followers"?"Followers":"Following"} users={followListUsers} currentUserId={user?.id} loading={followListLoading} onFollowChange={() => { if (targetUserId) { supabase.from('followers').select('*',{count:'exact',head:true}).eq('following_id',targetUserId).then(({count}) => setFollowersCount(count||0)); supabase.from('followers').select('*',{count:'exact',head:true}).eq('follower_id',targetUserId).then(({count}) => setFollowingCount(count||0)); } }} />
      {!isOwnProfile && <ReportModal isOpen={showReport} onClose={() => setShowReport(false)} targetUserId={targetUserId!} targetUsername={displayUsername} />}
    </div>
  );
}