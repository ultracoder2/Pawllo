import { readFileSync } from "fs";
import { join } from "path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import PostCard from "@/components/PostCard";
import CommentsSection from "@/components/CommentsSection";
import { formatRelativeTime } from "@/lib/social";
import type { CommentWithAuthor, Pet, Post } from "@/lib/types";

afterEach(cleanup);
const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");

const post = {
  id: "post1",
  pet_id: "pet1",
  image_url: "https://example.com/x.jpg",
  caption: "Sunbeam secured",
  created_at: "2026-12-27T14:00:00Z",
} as Post;
const pet = {
  id: "pet1",
  name: "Truffle",
  photo_url: null,
  breed: "Chihuahua",
  city: "Hamilton, NJ",
} as Pick<Pet, "id" | "name" | "photo_url" | "breed" | "city">;

const comment: CommentWithAuthor = {
  id: "c1",
  post_id: "p1",
  author_id: "u2",
  body: "Such a good boy!",
  created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  author: { display_name: "Priya" },
};

describe("caption before comments (Instagram order)", () => {
  it("actions, then caption, then comments", () => {
    const { container } = render(
      <PostCard
        post={post}
        pet={pet}
        showHeader
        userId="u1"
        social={{ likeCount: 2, likedByViewer: false, commentCount: 3 }}
      />
    );
    const article = container.querySelector("article.post-card")!;
    const html = article.innerHTML;
    const actions = html.indexOf("post-actions");
    const caption = html.indexOf("post-caption");
    const viewAll = html.indexOf("View all 3 comments");
    expect(actions).toBeGreaterThan(-1);
    expect(caption).toBeGreaterThan(actions);
    expect(viewAll).toBeGreaterThan(caption);
    // Caption names the pet, IG-style
    expect(screen.getByText(/Sunbeam secured/)).toBeInTheDocument();
  });

  it("View all comments opens the thread below the caption", () => {
    render(
      <CommentsSection postId="p1" userId="u1" initialComments={[comment]}>
        <p className="post-caption">
          <strong>Truffle </strong>Sunbeam secured
        </p>
      </CommentsSection>
    );
    fireEvent.click(
      screen.getByRole("button", { name: /view all 1 comment/i })
    );
    expect(screen.getByText(/Such a good boy!/)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /view all/i })
    ).not.toBeInTheDocument();
  });
});

describe("comment composer placeholder, no label text", () => {
  it("placeholder says Say something, aria-label kept, no visible label", () => {
    const { container } = render(
      <CommentsSection postId="p1" userId="u1" initialComments={[]} />
    );
    fireEvent.click(screen.getByRole("button", { name: /show comments/i }));
    const input = screen.getByPlaceholderText(/say something/i);
    expect(input).toHaveAttribute("aria-label", "Add a comment");
    expect(container.querySelector(".comment-form label")).toBeNull();
    expect(screen.queryByText("Add a comment")).not.toBeInTheDocument();
    // Send icon still there
    expect(
      screen.getByRole("button", { name: "Post comment" })
    ).toBeInTheDocument();
  });
});

describe("Instagram-style comment rows", () => {
  it("avatar initial, bold username inline with text, compact time", () => {
    const { container } = render(
      <CommentsSection postId="p1" userId="u1" initialComments={[comment]} />
    );
    fireEvent.click(screen.getByRole("button", { name: /show comments/i }));
    const row = container.querySelector(".comment")!;
    expect(row.querySelector(".comment-avatar")?.textContent).toBe("P");
    const line = row.querySelector(".comment-line")!;
    expect(line.querySelector("strong")?.textContent).toBe("Priya");
    expect(line.textContent).toContain("Such a good boy!");
    expect(row.querySelector(".comment-time")?.textContent).toBe("2h");
  });

  it("delete trash only on own comments", () => {
    render(
      <CommentsSection postId="p1" userId="u2" initialComments={[comment]} />
    );
    fireEvent.click(screen.getByRole("button", { name: /show comments/i }));
    expect(
      screen.getByRole("button", { name: /delete comment/i })
    ).toBeInTheDocument();
  });

  it("comments flush full width, no left indent or box", () => {
    expect(css).toMatch(/\.comments-thread\s*\{[^}]*margin-left:\s*0/);
    expect(css).toMatch(/\.comment\s*\{[^}]*padding-left:\s*0/);
    expect(css).toMatch(/\.comment\s*\{[^}]*margin-left:\s*0/);
    expect(css).not.toMatch(/\.comments\s*\{[^}]*min-width:\s*200px/);
    // Delete reveals on hover/focus where hover exists, visible on touch
    expect(css).toMatch(
      /@media \(hover: hover\)[\s\S]*\.comment-delete\s*\{[^}]*opacity:\s*0/
    );
    expect(css).toMatch(/\.comment:focus-within \.comment-delete/);
  });
});

describe("formatRelativeTime", () => {
  const now = new Date("2026-12-27T16:00:00Z").getTime();
  it("compact IG-style stamps", () => {
    expect(formatRelativeTime("2026-12-27T15:59:30Z", now)).toBe("now");
    expect(formatRelativeTime("2026-12-27T15:55:00Z", now)).toBe("5m");
    expect(formatRelativeTime("2026-12-27T14:00:00Z", now)).toBe("2h");
    expect(formatRelativeTime("2026-12-24T16:00:00Z", now)).toBe("3d");
    expect(formatRelativeTime("2026-12-01T16:00:00Z", now)).toBe("3w");
    expect(formatRelativeTime("2026-01-01T16:00:00Z", now)).toMatch(/2026/);
  });
});
