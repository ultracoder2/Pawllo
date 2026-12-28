"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  buildCommentInsert,
  commentAuthorName,
  formatCount,
  sortCommentsOldest,
  validateComment,
} from "@/lib/social";
import type { CommentWithAuthor } from "@/lib/types";
import { Icon } from "@/components/Icons";

// Expandable comments thread for a post. Humans comment; byline is
// the profile display name or "Pet parent" (never an email).

export function CommentIcon() {
  return <Icon name="comment" />;
}

export default function CommentsSection({
  postId,
  userId,
  initialComments,
  commentCount,
}: {
  postId: string;
  userId: string | null;
  initialComments?: CommentWithAuthor[];
  commentCount?: number;
}) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(initialComments !== undefined);
  const [comments, setComments] = useState(() =>
    sortCommentsOldest(initialComments ?? [])
  );
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const count = loaded ? comments.length : (commentCount ?? comments.length);
  const countLabel = `${formatCount(count)} comment${count === 1 ? "" : "s"}`;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!userId || busy) return;
    const validationError = validateComment(draft);
    if (validationError) {
      setError(validationError);
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    setError(null);

    const { data, error: insertError } = await supabase
      .from("comments")
      .insert(buildCommentInsert({ postId, authorId: userId, body: draft }))
      .select("*, author:profiles(display_name)")
      .single();

    setBusy(false);
    if (insertError || !data) {
      setError(
        `Couldn't post that comment${insertError ? `: ${insertError.message}` : "."}`
      );
      return;
    }
    setComments((prev) =>
      sortCommentsOldest([...prev, data as CommentWithAuthor])
    );
    setDraft("");
  }

  async function remove(commentId: string) {
    const supabase = createClient();
    if (!supabase) return;
    const previous = comments;
    setComments((prev) => prev.filter((c) => c.id !== commentId)); // optimistic
    const { error: deleteError } = await supabase
      .from("comments")
      .delete()
      .eq("id", commentId);
    if (deleteError) {
      setComments(previous); // revert
      setError("Couldn't delete that comment. Try again.");
    }
  }

  return (
    <div className="comments">
      <button
        type="button"
        className="comments-toggle"
        aria-expanded={open}
        aria-controls={`comments-${postId}`}
        aria-label={`${countLabel} — ${open ? "hide" : "show"} comments`}
        onClick={async () => {
          const next = !open;
          setOpen(next);
          if (next && !loaded) {
            const supabase = createClient();
            if (!supabase) return;
            const { data } = await supabase
              .from("comments")
              .select("*, author:profiles(display_name)")
              .eq("post_id", postId)
              .order("created_at", { ascending: true });
            setComments(sortCommentsOldest((data ?? []) as CommentWithAuthor[]));
            setLoaded(true);
          }
        }}
      >
        <CommentIcon />
        <span>{countLabel}</span>
      </button>

      {open && (
        <div className="comments-thread" id={`comments-${postId}`}>
          {comments.length === 0 ? (
            <p className="stub-note">No comments yet. Say something nice.</p>
          ) : (
            <ul className="comment-list">
              {comments.map((comment) => (
                <li key={comment.id} className="comment">
                  <div className="comment-head">
                    <strong>
                      {commentAuthorName(comment.author?.display_name)}
                    </strong>
                    <span className="comment-time">
                      {new Date(comment.created_at).toLocaleString()}
                    </span>
                    {userId === comment.author_id && (
                      <button
                        type="button"
                        className="comment-delete icon-btn"
                        title="Delete comment"
                        aria-label="Delete comment"
                        onClick={() => remove(comment.id)}
                      >
                        <Icon name="trash" size={17} />
                      </button>
                    )}
                  </div>
                  <p className="comment-body">{comment.body}</p>
                </li>
              ))}
            </ul>
          )}

          {userId ? (
            <form className="comment-form" onSubmit={submit}>
              <label htmlFor={`comment-${postId}`}>Add a comment</label>
              <div className="comment-form-row">
                <input
                  id={`comment-${postId}`}
                  type="text"
                  value={draft}
                  maxLength={1000}
                  placeholder="Such a good pet…"
                  onChange={(e) => setDraft(e.target.value)}
                />
                <button
                  type="submit"
                  className="comment-send icon-btn"
                  aria-label="Post comment"
                  title="Post comment"
                  disabled={busy || !draft.trim()}
                >
                  <Icon name="send" size={20} />
                </button>
              </div>
            </form>
          ) : (
            <p className="stub-note">
              <Link href="/login">Log in to comment</Link> and join the
              conversation.
            </p>
          )}
          {error && <p className="form-note" role="alert">{error}</p>}
        </div>
      )}
    </div>
  );
}
