import { createClient } from "@/lib/supabase/server";
import type { Post } from "@/lib/types";

// /feed — the pet photo feed (V1 core).
//
// TODO (V1):
//  1. Join posts -> pets so each card shows the pet's name/photo/city.
//  2. Like + comment buttons (likes/comments tables already exist).
//  3. "Post as your pet" flow: upload image to Supabase Storage bucket
//     "pet-photos", then insert a posts row.
//  4. Pagination (cursor on created_at) once there are real posts.

export default async function FeedPage() {
  const supabase = await createClient();

  if (!supabase) {
    return (
      <div className="card">
        <h1>Feed</h1>
        <p className="stub-note">
          Not connected yet — add your Supabase keys to <code>.env.local</code>{" "}
          and run <code>supabase/schema.sql</code> (see README).
        </p>
      </div>
    );
  }

  const { data, error } = await supabase
    .from("posts")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(30);

  const posts = (data ?? []) as Post[];

  return (
    <>
      <h1>Feed</h1>
      {error && <p className="stub-note">Couldn&apos;t load posts: {error.message}</p>}
      {posts.length === 0 && !error && (
        <div className="card">
          <p className="stub-note">
            No posts yet. Truffle and Waffle are seeded as pets #1 and #2 —
            their first posts go here once photo upload is wired up.
          </p>
        </div>
      )}
      {posts.map((post) => (
        <article className="card" key={post.id}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.image_url}
            alt={post.caption ?? "Pet photo"}
            style={{ width: "100%", borderRadius: 12 }}
          />
          {post.caption && <p>{post.caption}</p>}
        </article>
      ))}
    </>
  );
}
