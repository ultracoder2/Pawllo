import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Pet, Post } from "@/lib/types";
import PawMark from "@/components/PawMark";
import PostCard from "@/components/PostCard";
import { fetchPostSocial } from "@/lib/social-queries";
import { FEED_PAGE_SIZE, nextCursor } from "@/lib/feed-pagination";

// /feed — the pet photo feed (V1 core).
//
// Cursor pagination on created_at (?before=), comments lazy-load.

type FeedPost = Post & {
  pets: Pick<Pet, "id" | "name" | "photo_url" | "breed" | "city"> | null;
};

export default async function FeedPage({searchParams}:{searchParams:Promise<{before?:string}>}) {
  const { before } = await searchParams;
  const supabase = await createClient();

  if (!supabase) {
    return (
      <div className="card">
        <h1 className="visually-hidden">Feed</h1>
        <p className="stub-note">
          Not connected yet — add your Supabase keys to <code>.env.local</code>{" "}
          and run <code>supabase/schema.sql</code> (see README).
        </p>
      </div>
    );
  }

  let query = supabase
    .from("posts")
    .select("*, pets(id, name, photo_url, breed, city)")
    .order("created_at", { ascending: false })
    .limit(FEED_PAGE_SIZE + 1);
  if (before) query = query.lt("created_at", before);
  const [{ data: { user } }, { data, error }] = await Promise.all([
    supabase.auth.getUser(),
    query,
  ]);

  const all = (data ?? []) as FeedPost[];
  const hasMore = all.length > FEED_PAGE_SIZE;
  const posts = all.slice(0, FEED_PAGE_SIZE);
  const cursor = nextCursor(posts);
  const social = await fetchPostSocial(
    supabase,
    posts.map((p) => p.id),
    user?.id ?? null
  );

  return (
    <>
      <h1 className="visually-hidden">Feed</h1>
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
        <PostCard
          key={post.id}
          post={post}
          pet={post.pets}
          showHeader
          userId={user?.id ?? null}
          social={
            social.summary[post.id] ?? {
              likeCount: 0,
              likedByViewer: false,
              commentCount: 0,
            }
          }
        />
      ))}
      {hasMore && cursor && (
        <p className="feed-more">
          <Link href={`/feed?before=${encodeURIComponent(cursor)}`} className="button-link">
            Load more
          </Link>
        </p>
      )}
    </>
  );
}
