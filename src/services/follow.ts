//src/services/follow.ts

import { supabase } from "@/lib/supabase";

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