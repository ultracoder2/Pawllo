import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Pet, Post } from "@/lib/types";
import PawMark from "@/components/PawMark";

// /feed — the pet photo feed (V1 core).
//
// TODO (V1, next): like + comment buttons (tables exist), pagination
// (cursor on created_at) once there are real posts.

type FeedPost = Post & {
  pets: Pick<Pet, "id" | "name" | "photo_url" | "breed" | "city"> | null;
};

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

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from("posts")
    .select("*, pets(id, name, photo_url, breed, city)")
    .order("created_at", { ascending: false })
    .limit(30);

  const posts = (data ?? []) as FeedPost[];

  return (
    <>
      <h1>Feed</h1>
      {error && (
        <p className="stub-note">Couldn&apos;t load posts: {error.message}</p>
      )}
      {posts.length === 0 && !error && (
        <div className="card empty-state">
          <PawMark size={40} />
          <h2>No posts yet</h2>
          <p>
            Truffle and Waffle are pets #1 and #2, but nobody has posted
            yet. Be the first:
          </p>
          <p>
            {user ? (
              <>
                <Link href="/pets/new" className="button-link">
                  Add your pet
                </Link>{" "}
                <Link href="/my-pets">or post as a pet you own</Link>
              </>
            ) : (
              <>
                <Link href="/login" className="button-link">
                  Log in
                </Link>{" "}
                then add your pet and make the first post.
              </>
            )}
          </p>
        </div>
      )}
      {posts.map((post) => (
        <article className="card post-card" key={post.id}>
          {post.pets && (
            <div className="post-header">
              {post.pets.photo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={post.pets.photo_url}
                  alt={post.pets.name}
                  className="pet-avatar pet-avatar-small"
                />
              ) : (
                <div
                  className="pet-avatar pet-avatar-small pet-avatar-placeholder"
                  aria-hidden="true"
                >
                  <PawMark size={20} />
                </div>
              )}
              <div>
                <Link href={`/pets/${post.pets.id}`}>
                  <strong>{post.pets.name}</strong>
                </Link>
                <div className="stub-note">
                  {[post.pets.breed, post.pets.city]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
              </div>
            </div>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.image_url}
            alt={post.caption ?? "Pet photo"}
            className="post-photo"
          />
          {post.caption && <p className="post-caption">{post.caption}</p>}
          <p className="post-time">
            {new Date(post.created_at).toLocaleString()}
          </p>
        </article>
      ))}
    </>
  );
}
