import type { SupabaseClient } from "@supabase/supabase-js";
import {
  summarizePostSocial,
  type PostSocialSummary,
} from "@/lib/social";

// Server-side fetch of like/comment data for a set of posts.
// Counts are aggregated from real rows — no denormalized counters.

export interface PostSocialData {
  summary: Record<string, PostSocialSummary>;
}

export async function fetchPostSocial(
  supabase: SupabaseClient,
  postIds: string[],
  viewerId: string | null
): Promise<PostSocialData> {
  if (postIds.length === 0) return { summary: {} };

  const [{ data: likeRows }, { data: commentRows }] = await Promise.all([
    supabase.from("likes").select("post_id, user_id").in("post_id", postIds),
    // Counts only — bodies/authors lazy-load when a thread opens.
    supabase.from("comments").select("post_id").in("post_id", postIds),
  ]);

  const likes = (likeRows ?? []) as { post_id: string; user_id: string }[];
  const comments = (commentRows ?? []) as { post_id: string }[];

  return { summary: summarizePostSocial(postIds, likes, comments, viewerId) };
}
