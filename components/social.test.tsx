import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(cleanup);
import LikeButton from "@/components/LikeButton";
import FollowButton from "@/components/FollowButton";
import CommentsSection from "@/components/CommentsSection";
import type { CommentWithAuthor } from "@/lib/types";

// Mock browser Supabase client: chainable insert/delete resolving ok.
const insert = vi.fn(async () => ({ error: null }));
const delEq2 = vi.fn(async () => ({ error: null }));
const delEq1 = vi.fn(() => ({ eq: delEq2 }));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    from: () => ({
      insert,
      delete: () => ({ eq: delEq1 }),
    }),
  }),
}));

describe("LikeButton", () => {
  it("logged out: heart links to login with count", () => {
    render(
      <LikeButton postId="p1" userId={null} initialLiked={false} initialCount={5} />
    );
    expect(screen.getByRole("link", { name: /log in to like/i })).toHaveAttribute(
      "href",
      "/login"
    );
    expect(screen.getByText("5")).toBeInTheDocument();
  });

  it("logged in: click likes optimistically (filled + count up)", async () => {
    render(
      <LikeButton postId="p1" userId="u1" initialLiked={false} initialCount={5} />
    );
    const btn = screen.getByRole("button", { name: /like this post/i });
    expect(btn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(btn);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /unlike/i })).toHaveAttribute(
        "aria-pressed",
        "true"
      )
    );
    expect(screen.getByText("6")).toBeInTheDocument();
    expect(insert).toHaveBeenCalledWith({ post_id: "p1", user_id: "u1" });
  });
});

describe("FollowButton", () => {
  it("shows Follow + follower count, toggles to Following", async () => {
    render(
      <FollowButton
        petId="pet1"
        petName="Truffle"
        userId="u1"
        initialFollowing={false}
        initialCount={12}
      />
    );
    expect(screen.getByText(/12 followers/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^follow truffle$/i }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /following/i })).toBeInTheDocument()
    );
    expect(screen.getByText(/13 followers/i)).toBeInTheDocument();
  });

  it("logged out: prompts login instead of follow", () => {
    render(
      <FollowButton
        petId="pet1"
        petName="Truffle"
        userId={null}
        initialFollowing={false}
        initialCount={1}
      />
    );
    expect(screen.getByRole("link", { name: /log in to follow/i })).toHaveAttribute(
      "href",
      "/login"
    );
    expect(screen.getByText(/1 follower/i)).toBeInTheDocument();
  });
});

const comment: CommentWithAuthor = {
  id: "c1",
  post_id: "p1",
  author_id: "u2",
  body: "Such a good boy!",
  created_at: "2026-12-17T12:00:00Z",
  author: { display_name: "Priya" },
};

describe("CommentsSection", () => {
  it("collapsed shows count; expand reveals thread + author name", () => {
    render(
      <CommentsSection postId="p1" userId="u1" initialComments={[comment]} />
    );
    fireEvent.click(screen.getByRole("button", { name: /show comments/i }));
    expect(screen.getByText("Such a good boy!")).toBeInTheDocument();
    expect(screen.getByText("Priya")).toBeInTheDocument();
    expect(screen.getByLabelText(/add a comment/i)).toBeInTheDocument();
  });

  it("author name falls back to Pet parent", () => {
    render(
      <CommentsSection
        postId="p1"
        userId={null}
        initialComments={[{ ...comment, author: { display_name: null } }]}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /show comments/i }));
    expect(screen.getByText("Pet parent")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /log in to comment/i })).toBeInTheDocument();
  });

  it("delete button only on own comments", () => {
    render(
      <CommentsSection postId="p1" userId="u2" initialComments={[comment]} />
    );
    fireEvent.click(screen.getByRole("button", { name: /show comments/i }));
    expect(screen.getByRole("button", { name: /delete comment/i })).toBeInTheDocument();
  });
});
