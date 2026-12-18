import { describe, expect, it } from "vitest";
import {
  buildCommentInsert,
  buildFollowInsert,
  buildLikeInsert,
  canFollowPet,
  commentAuthorName,
  formatCount,
  sortCommentsOldest,
  summarizePostSocial,
  toggleFollowState,
  toggleLikeState,
  validateComment,
} from "@/lib/social";

describe("toggleLikeState", () => {
  it("likes: flips to liked and increments", () => {
    expect(toggleLikeState({ liked: false, count: 3 })).toEqual({
      liked: true,
      count: 4,
    });
  });
  it("unlikes: flips back and decrements, never below zero", () => {
    expect(toggleLikeState({ liked: true, count: 3 })).toEqual({
      liked: false,
      count: 2,
    });
    expect(toggleLikeState({ liked: true, count: 0 })).toEqual({
      liked: false,
      count: 0,
    });
  });
});

describe("toggleFollowState", () => {
  it("follows and unfollows with count, never below zero", () => {
    expect(toggleFollowState({ following: false, count: 10 })).toEqual({
      following: true,
      count: 11,
    });
    expect(toggleFollowState({ following: true, count: 0 })).toEqual({
      following: false,
      count: 0,
    });
  });
});

describe("formatCount", () => {
  it("plain under 1000", () => {
    expect(formatCount(0)).toBe("0");
    expect(formatCount(999)).toBe("999");
  });
  it("compacts thousands and millions", () => {
    expect(formatCount(1000)).toBe("1k");
    expect(formatCount(1234)).toBe("1.2k");
    expect(formatCount(12500)).toBe("12.5k");
    expect(formatCount(2_400_000)).toBe("2.4M");
  });
});

describe("validateComment", () => {
  it("rejects empty / whitespace-only", () => {
    expect(validateComment("")).toMatch(/write something/i);
    expect(validateComment("   ")).toMatch(/write something/i);
  });
  it("rejects over 1000 chars (schema limit)", () => {
    expect(validateComment("x".repeat(1001))).toMatch(/1000/);
  });
  it("accepts normal comment", () => {
    expect(validateComment("  Such a good boy!  ")).toBeNull();
  });
});

describe("payload builders", () => {
  it("buildCommentInsert trims body", () => {
    expect(
      buildCommentInsert({ postId: "p1", authorId: "u1", body: "  hi  " })
    ).toEqual({ post_id: "p1", author_id: "u1", body: "hi" });
  });
  it("buildLikeInsert / buildFollowInsert", () => {
    expect(buildLikeInsert({ postId: "p1", userId: "u1" })).toEqual({
      post_id: "p1",
      user_id: "u1",
    });
    expect(buildFollowInsert({ petId: "pet1", followerId: "u1" })).toEqual({
      pet_id: "pet1",
      follower_id: "u1",
    });
  });
});

describe("commentAuthorName", () => {
  it("uses display name when present", () => {
    expect(commentAuthorName("Arun")).toBe("Arun");
    expect(commentAuthorName("  Arun  ")).toBe("Arun");
  });
  it("falls back to Pet parent, never an email", () => {
    expect(commentAuthorName(null)).toBe("Pet parent");
    expect(commentAuthorName("")).toBe("Pet parent");
    expect(commentAuthorName(undefined)).toBe("Pet parent");
  });
});

describe("canFollowPet", () => {
  it("logged-in non-owner can follow", () => {
    expect(canFollowPet({ userId: "u1", ownerId: "u2" })).toBe(true);
    expect(canFollowPet({ userId: "u1", ownerId: null })).toBe(true);
  });
  it("owner cannot follow own pet; logged-out cannot follow", () => {
    expect(canFollowPet({ userId: "u1", ownerId: "u1" })).toBe(false);
    expect(canFollowPet({ userId: null, ownerId: "u2" })).toBe(false);
  });
});

describe("summarizePostSocial", () => {
  const likes = [
    { post_id: "p1", user_id: "u1" },
    { post_id: "p1", user_id: "u2" },
    { post_id: "p2", user_id: "u1" },
  ];
  const comments = [
    { post_id: "p1" },
    { post_id: "p1" },
    { post_id: "p1" },
  ];
  it("counts likes/comments per post and marks viewer's likes", () => {
    const s = summarizePostSocial(["p1", "p2", "p3"], likes, comments, "u1");
    expect(s.p1).toEqual({ likeCount: 2, likedByViewer: true, commentCount: 3 });
    expect(s.p2).toEqual({ likeCount: 1, likedByViewer: true, commentCount: 0 });
    expect(s.p3).toEqual({ likeCount: 0, likedByViewer: false, commentCount: 0 });
  });
  it("logged-out viewer likes nothing", () => {
    const s = summarizePostSocial(["p1"], likes, comments, null);
    expect(s.p1.likedByViewer).toBe(false);
    expect(s.p1.likeCount).toBe(2);
  });
});

describe("sortCommentsOldest", () => {
  it("oldest first, does not mutate input", () => {
    const input = [
      { id: "b", created_at: "2026-12-17T12:00:00Z" },
      { id: "a", created_at: "2026-12-17T10:00:00Z" },
    ];
    expect(sortCommentsOldest(input).map((c) => c.id)).toEqual(["a", "b"]);
    expect(input[0].id).toBe("b");
  });
});
