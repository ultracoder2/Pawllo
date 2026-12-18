import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Pet, Post } from "@/lib/types";

// /pets/[id] — a pet's public profile page.
//
// TODO (V1):
//  1. Follow button (follows table exists; RLS lets users follow any pet).
//  2. Owner-only edit form (name, breed, photo, microchip ID, city, bio).
//  3. Health reminders section, visible only to the owner (RLS enforces).
//  4. "Report missing" button for the owner -> creates a missing_alerts row.

export default async function PetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  if (!supabase) {
    return (
      <div className="card">
        <h1>Pet profile</h1>
        <p className="stub-note">
          Not connected yet — add your Supabase keys to <code>.env.local</code>{" "}
          and run <code>supabase/schema.sql</code> (see README).
        </p>
      </div>
    );
  }

  const { data: pet } = await supabase
    .from("pets")
    .select("*")
    .eq("id", id)
    .single();

  if (!pet) notFound();
  const p = pet as Pet;

  const { data: postsData } = await supabase
    .from("posts")
    .select("*")
    .eq("pet_id", id)
    .order("created_at", { ascending: false });
  const posts = (postsData ?? []) as Post[];

  return (
    <>
      <div className="card">
        <h1>{p.name}</h1>
        <p className="stub-note">
          {[p.breed, p.species, p.city].filter(Boolean).join(" · ")}
        </p>
        {p.bio && <p>{p.bio}</p>}
        {p.microchip_id && (
          <p className="stub-note">Microchip: {p.microchip_id}</p>
        )}
      </div>

      {posts.length === 0 ? (
        <p className="stub-note">No posts yet.</p>
      ) : (
        posts.map((post) => (
          <article className="card" key={post.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.image_url}
              alt={post.caption ?? `${p.name} photo`}
              style={{ width: "100%", borderRadius: 12 }}
            />
            {post.caption && <p>{post.caption}</p>}
          </article>
        ))
      )}
    </>
  );
}
