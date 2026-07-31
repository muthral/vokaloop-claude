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
  const { data, error } = await supabase
    .from("followers")
    .select("follower_id, profiles:follower_id (id, display_name, username)")
    .eq("following_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error || !data) return [];

  return data.map((row: any) => ({
    id: row.profiles?.id || row.follower_id,
    display_name: row.profiles?.display_name || "User",
    username: row.profiles?.username || `user_${(row.profiles?.id || row.follower_id)?.slice(0, 8)}`,
  }));
}

export async function getFollowing(userId: string): Promise<FollowUser[]> {
  const { data, error } = await supabase
    .from("followers")
    .select("following_id, profiles:following_id (id, display_name, username)")
    .eq("follower_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error || !data) return [];

  return data.map((row: any) => ({
    id: row.profiles?.id || row.following_id,
    display_name: row.profiles?.display_name || "User",
    username: row.profiles?.username || `user_${(row.profiles?.id || row.following_id)?.slice(0, 8)}`,
  }));
}