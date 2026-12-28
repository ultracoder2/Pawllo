"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { buildLikeInsert, formatCount, toggleLikeState } from "@/lib/social";
import { Icon } from "@/components/Icons";

// Heart like button for a post. Optimistic toggle with revert on
// error; logged-out visitors get a login link instead.

export function HeartIcon({ filled }: { filled: boolean }) {
  return <Icon name="heart" filled={filled} />;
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
      <Link href="/login" className="like-button" aria-label="Log in to like this post" title="Like">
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
        title={state.liked ? "Unlike" : "Like"}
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
