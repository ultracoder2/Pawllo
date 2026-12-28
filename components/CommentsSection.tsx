"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  buildCommentInsert,
  commentAuthorName,
  formatCount,
  formatRelativeTime,
  sortCommentsOldest,
  validateComment,
} from "@/lib/social";
import type { CommentWithAuthor } from "@/lib/types";
import { Icon } from "@/components/Icons";

// Instagram flow under a post photo: actions row (like + comment
// icon), then caption (children, from PostCard), then "View all
// comments", then the full-width flush-left thread + composer.
// Humans comment; byline is display name or "Pet parent".

export function CommentIcon() {
  return <Icon name="comment" />;
}

export default function CommentsSection({
  postId,
  userId,
  initialComments,
  commentCount,
  actionsLeft,
  children,
}: {
  postId: string;
  userId: string | null;
  initialComments?: CommentWithAuthor[];
  commentCount?: number;
  actionsLeft?: ReactNode;
  children?: ReactNode;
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

  async function toggle(next: boolean) {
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
  }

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
      <div className="post-actions">
        {actionsLeft}
        <button
          type="button"
          className="comments-toggle"
          aria-expanded={open}
          aria-controls={`comments-${postId}`}
          aria-label={`${countLabel} — ${open ? "hide" : "show"} comments`}
          title="Comments"
          onClick={() => toggle(!open)}
        >
          <CommentIcon />
          <span>{formatCount(count)}</span>
        </button>
      </div>

      {children}

      {!open && count > 0 && (
        <button
          type="button"
          className="comments-view-all"
          aria-expanded={false}
          aria-controls={`comments-${postId}`}
          onClick={() => toggle(true)}
        >
          View all {countLabel}
        </button>
      )}

      {open && (
        <div className="comments-thread" id={`comments-${postId}`}>
          {comments.length === 0 ? (
            <p className="stub-note">No comments yet. Say something nice.</p>
          ) : (
            <ul className="comment-list">
              {comments.map((comment) => {
                const name = commentAuthorName(comment.author?.display_name);
                return (
                  <li key={comment.id} className="comment">
                    <span className="comment-avatar" aria-hidden="true">
                      {name.charAt(0).toUpperCase()}
                    </span>
                    <div className="comment-main">
                      <p className="comment-line">
                        <strong>{name}</strong> {comment.body}
                      </p>
                      <div className="comment-meta">
                        <time
                          className="comment-time"
                          dateTime={comment.created_at}
                          title={new Date(comment.created_at).toLocaleString()}
                        >
                          {formatRelativeTime(comment.created_at)}
                        </time>
                        {userId === comment.author_id && (
                          <button
                            type="button"
                            className="comment-delete icon-btn"
                            title="Delete comment"
                            aria-label="Delete comment"
                            onClick={() => remove(comment.id)}
                          >
                            <Icon name="trash" size={16} />
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {userId ? (
            <form className="comment-form" onSubmit={submit}>
              <div className="comment-form-row">
                <input
                  id={`comment-${postId}`}
                  type="text"
                  value={draft}
                  maxLength={1000}
                  placeholder="Say something…"
                  aria-label="Add a comment"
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
