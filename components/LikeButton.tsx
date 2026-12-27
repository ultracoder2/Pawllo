"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { buildLikeInsert, formatCount, toggleLikeState } from "@/lib/social";

// Heart like button for a post. Optimistic toggle with revert on
// error; logged-out visitors get a login link instead.

export function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  );
}

export default function LikeButton({
  postId,
  userId,
  initialLiked,
  initialCount,
}: {
  postId: string;
  userId: string | null;
  initialLiked: boolean;
  initialCount: number;
}) {
  const [state, setState] = useState({
    liked: initialLiked,
    count: initialCount,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!userId) {
    return (
      <Link href="/login" className="like-button" aria-label="Log in to like this post">
        <HeartIcon filled={false} />
        <span>{formatCount(state.count)}</span>
      </Link>
    );
  }

  async function toggle() {
    if (busy) return;
    const supabase = createClient();
    if (!supabase) return;
    const previous = state;
    const next = toggleLikeState(state);
    setState(next); // optimistic
    setBusy(true);
    setError(null);

    const { error: writeError } = next.liked
      ? await supabase
          .from("likes")
          .insert(buildLikeInsert({ postId, userId: userId! }))
      : await supabase
          .from("likes")
          .delete()
          .eq("post_id", postId)
          .eq("user_id", userId!);

    setBusy(false);
    if (writeError) {
      setState(previous); // revert
      setError("Couldn't save that like. Try again.");
    }
  }

  return (
    <span className="like-wrap">
      <button
        type="button"
        className={`like-button${state.liked ? " like-button-active" : ""}`}
        aria-pressed={state.liked}
        aria-label={state.liked ? "Unlike this post" : "Like this post"}
        onClick={toggle}
        disabled={busy}
      >
        <HeartIcon filled={state.liked} />
        <span>{formatCount(state.count)}</span>
      </button>
      {error && <span className="form-note" role="alert">{error}</span>}
    </span>
  );
}
