// Pure social logic: likes (user → post), comments (user → post),
// follows (user → pet). Framework-free and unit-tested; components and
// server pages share these helpers so counts/state stay consistent.
//
// Model decision (2026-12-17, see docs/DECISIONS.md): humans do the
// liking/commenting/following; pets receive. No pet-to-pet actions —
// the human holds the phone.

export interface LikeState {
  liked: boolean;
  count: number;
}

export function toggleLikeState(state: LikeState): LikeState {
  return state.liked
    ? { liked: false, count: Math.max(0, state.count - 1) }
    : { liked: true, count: state.count + 1 };
}

export interface FollowState {
  following: boolean;
  count: number;
}

export function toggleFollowState(state: FollowState): FollowState {
  return state.following
    ? { following: false, count: Math.max(0, state.count - 1) }
    : { following: true, count: state.count + 1 };
}

// 999 → "999", 1234 → "1.2k", 2_400_000 → "2.4M"
export function formatCount(n: number): string {
  if (n < 1000) return String(n);
  const units: [number, string][] = [
    [1_000_000, "M"],
    [1_000, "k"],
  ];
  for (const [value, suffix] of units) {
    if (n >= value) {
      const compact = (n / value).toFixed(1).replace(/\.0$/, "");
      return `${compact}${suffix}`;
    }
  }
  return String(n);
}

export const MAX_COMMENT_LENGTH = 1000; // matches comments.body check

export function validateComment(body: string): string | null {
  if (!body.trim()) return "Write something first — the pet is listening.";
  if (body.trim().length > MAX_COMMENT_LENGTH)
    return `Comments are capped at ${MAX_COMMENT_LENGTH} characters.`;
  return null;
}

export function buildCommentInsert(input: {
  postId: string;
  authorId: string;
  body: string;
}) {
  return {
    post_id: input.postId,
    author_id: input.authorId,
    body: input.body.trim(),
  };
}

export function buildLikeInsert(input: { postId: string; userId: string }) {
  return { post_id: input.postId, user_id: input.userId };
}

export function buildFollowInsert(input: {
  petId: string;
  followerId: string;
}) {
  return { pet_id: input.petId, follower_id: input.followerId };
}

// Comment byline: profile display name, else a friendly generic.
// Never an email address.
export function commentAuthorName(
  displayName: string | null | undefined
): string {
  const name = displayName?.trim();
  return name ? name : "Pet parent";
}

// Owners don't follow their own pet; logged-out visitors get a login
// prompt instead of a button.
export function canFollowPet(input: {
  userId: string | null;
  ownerId: string | null;
}): boolean {
  return !!input.userId && input.userId !== input.ownerId;
}

export interface PostSocialSummary {
  likeCount: number;
  likedByViewer: boolean;
  commentCount: number;
}

// Aggregate raw like/comment rows into per-post counts. Counts come
// from real rows (no denormalized counters to drift).
export function summarizePostSocial(
  postIds: string[],
  likes: { post_id: string; user_id: string }[],
  comments: { post_id: string }[],
  viewerId: string | null
): Record<string, PostSocialSummary> {
  const summary: Record<string, PostSocialSummary> = {};
  for (const id of postIds) {
    summary[id] = { likeCount: 0, likedByViewer: false, commentCount: 0 };
  }
  for (const like of likes) {
    const entry = summary[like.post_id];
    if (!entry) continue;
    entry.likeCount += 1;
    if (viewerId && like.user_id === viewerId) entry.likedByViewer = true;
  }
  for (const comment of comments) {
    const entry = summary[comment.post_id];
    if (entry) entry.commentCount += 1;
  }
  return summary;
}

export function sortCommentsOldest<T extends { created_at: string }>(
  comments: T[]
): T[] {
  return [...comments].sort(
    (a, b) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );
}

export function groupCommentsByPost<T extends { post_id: string; created_at: string }>(
  comments: T[]
): Record<string, T[]> {
  const grouped: Record<string, T[]> = {};
  for (const comment of sortCommentsOldest(comments)) {
    (grouped[comment.post_id] ??= []).push(comment);
  }
  return grouped;
}

// Compact Instagram-style timestamp: now, 5m, 2h, 3d, 3w, then date.
export function formatRelativeTime(
  iso: string,
  now: number = Date.now()
): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const seconds = Math.max(0, Math.floor((now - then) / 1000));
  if (seconds < 60) return "now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks}w`;
  return new Date(then).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
