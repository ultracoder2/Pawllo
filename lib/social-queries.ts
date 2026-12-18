import type { SupabaseClient } from "@supabase/supabase-js";
import {
  groupCommentsByPost,
  summarizePostSocial,
  type PostSocialSummary,
} from "@/lib/social";
import type { CommentWithAuthor } from "@/lib/types";

// Server-side fetch of like/comment data for a set of posts.
// Counts are aggregated from real rows — no denormalized counters.

export interface PostSocialData {
  summary: Record<string, PostSocialSummary>;
  commentsByPost: Record<string, CommentWithAuthor[]>;
}

export async function fetchPostSocial(
  supabase: SupabaseClient,
  postIds: string[],
  viewerId: string | null
): Promise<PostSocialData> {
  if (postIds.length === 0) return { summary: {}, commentsByPost: {} };

  const [{ data: likeRows }, { data: commentRows }] = await Promise.all([
    supabase.from("likes").select("post_id, user_id").in("post_id", postIds),
    supabase
      .from("comments")
      .select("*, author:profiles(display_name)")
      .in("post_id", postIds)
      .order("created_at", { ascending: true }),
  ]);

  const likes = (likeRows ?? []) as { post_id: string; user_id: string }[];
  const comments = (commentRows ?? []) as CommentWithAuthor[];

  return {
    summary: summarizePostSocial(postIds, likes, comments, viewerId),
    commentsByPost: groupCommentsByPost(comments),
  };
}
