import { supabase } from "@/lib/supabase";

export interface FollowUser {
  id: string;
  display_name: string;
  username: string;
}

export async function followUser(followingId: string) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return;

  return supabase.from("followers").insert({
    follower_id: user.id,
    following_id: followingId,
  });
}

export async function unfollowUser(followingId: string) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return;

  return supabase
    .from("followers")
    .delete()
    .eq("follower_id", user.id)
    .eq("following_id", followingId);
}

export async function isFollowing(followingId: string) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return false;

  const { data } = await supabase
    .from("followers")
    .select("id")
    .eq("follower_id", user.id)
    .eq("following_id", followingId)
    .maybeSingle();

  return !!data;
}

export async function getFollowerCount(userId: string) {
  const { count } = await supabase
    .from("followers")
    .select("*", { count: "exact", head: true })
    .eq("following_id", userId);

  return count ?? 0;
}

export async function getFollowingCount(userId: string) {
  const { count } = await supabase
    .from("followers")
    .select("*", { count: "exact", head: true })
    .eq("follower_id", userId);

  return count ?? 0;
}

export async function getFollowers(userId: string): Promise<FollowUser[]> {
  // Ambil daftar follower_id
  const { data: followData, error } = await supabase
    .from("followers")
    .select("follower_id")
    .eq("following_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error || !followData || followData.length === 0) return [];

  // Kumpulkan semua follower_id
  const followerIds = followData.map((row) => row.follower_id);

  // Ambil data profil dari semua follower_id sekaligus
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name, username")
    .in("id", followerIds);

  if (!profiles) return [];

  // Gabungkan: ikuti urutan dari followData
  const profileMap = new Map(profiles.map((p) => [p.id, p]));

  return followerIds
    .map((id) => {
      const profile = profileMap.get(id);
      return {
        id: id,
        display_name: profile?.display_name || "User",
        username: profile?.username || `user_${id.slice(0, 8)}`,
      };
    })
    .filter((u) => u !== null) as FollowUser[];
}

export async function getFollowing(userId: string): Promise<FollowUser[]> {
  // Ambil daftar following_id
  const { data: followData, error } = await supabase
    .from("followers")
    .select("following_id")
    .eq("follower_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error || !followData || followData.length === 0) return [];

  // Kumpulkan semua following_id
  const followingIds = followData.map((row) => row.following_id);

  // Ambil data profil dari semua following_id sekaligus
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name, username")
    .in("id", followingIds);

  if (!profiles) return [];

  // Gabungkan: ikuti urutan dari followData
  const profileMap = new Map(profiles.map((p) => [p.id, p]));

  return followingIds
    .map((id) => {
      const profile = profileMap.get(id);
      return {
        id: id,
        display_name: profile?.display_name || "User",
        username: profile?.username || `user_${id.slice(0, 8)}`,
      };
    })
    .filter((u) => u !== null) as FollowUser[];
}

//