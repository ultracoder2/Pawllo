"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  buildFollowInsert,
  formatCount,
  toggleFollowState,
} from "@/lib/social";

// Follow a pet (humans follow pets — that's the whole idea).
// Optimistic toggle with revert; logged-out gets a login prompt.
// Not rendered on your own pet (page decides via canFollowPet).

export default function FollowButton({
  petId,
  petName,
  userId,
  initialFollowing,
  initialCount,
}: {
  petId: string;
  petName: string;
  userId: string | null;
  initialFollowing: boolean;
  initialCount: number;
}) {
  const [state, setState] = useState({
    following: initialFollowing,
    count: initialCount,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const followerLabel = `${formatCount(state.count)} follower${state.count === 1 ? "" : "s"}`;

  if (!userId) {
    return (
      <div className="follow-row">
        <Link href="/login" className="button-link">
          Log in to follow {petName}
        </Link>
        <span className="follower-count">{followerLabel}</span>
      </div>
    );
  }

  async function toggle() {
    if (busy) return;
    const supabase = createClient();
    if (!supabase) return;
    const previous = state;
    const next = toggleFollowState(state);
    setState(next); // optimistic
    setBusy(true);
    setError(null);

    const { error: writeError } = next.following
      ? await supabase
          .from("follows")
          .insert(buildFollowInsert({ petId, followerId: userId! }))
      : await supabase
          .from("follows")
          .delete()
          .eq("pet_id", petId)
          .eq("follower_id", userId!);

    setBusy(false);
    if (writeError) {
      setState(previous); // revert
      setError(`Couldn't update follow for ${petName}. Try again.`);
    }
  }

  return (
    <div className="follow-row">
      <button
        type="button"
        className={state.following ? "follow-button-following" : "primary"}
        aria-pressed={state.following}
        aria-label={
          state.following ? `Following ${petName} — tap to unfollow` : `Follow ${petName}`
        }
        onClick={toggle}
        disabled={busy}
      >
        {state.following ? "Following" : `Follow ${petName}`}
      </button>
      <span className="follower-count">{followerLabel}</span>
      {error && <span className="form-note" role="alert">{error}</span>}
    </div>
  );
}
