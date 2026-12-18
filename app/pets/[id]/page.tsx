import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ClaimPetButton from "@/components/ClaimPetButton";
import NewPostForm from "@/components/NewPostForm";
import type { AlertWithPet, Pet, Post } from "@/lib/types";
import ReportMissingForm from "@/components/ReportMissingForm";
import AlertCard from "@/components/AlertCard";
import PawMark from "@/components/PawMark";
import StickerBadge from "@/components/StickerBadge";

// /pets/[id] — a pet's public profile page. Owner sees the post form;
// a logged-in visitor sees a claim button if the pet is an unowned
// seed pet (Truffle / Waffle).
//
// TODO (V1, next): follow button, owner edit form, health reminders
// (owner-only, RLS enforces).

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

  const [{ data: pet }, { data: userData }] = await Promise.all([
    supabase.from("pets").select("*").eq("id", id).single(),
    supabase.auth.getUser(),
  ]);

  if (!pet) notFound();
  const p = pet as Pet;
  const user = userData.user;
  const isOwner = !!user && p.owner_id === user.id;
  const isUnowned = p.owner_id === null;

  const { data: postsData } = await supabase
    .from("posts")
    .select("*")
    .eq("pet_id", id)
    .order("created_at", { ascending: false });
  const posts = (postsData ?? []) as Post[];

  const { data: activeAlertData } = await supabase
    .from("missing_alerts")
    .select("*")
    .eq("pet_id", id)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const activeAlert = activeAlertData
    ? ({ ...activeAlertData, pet: p } as unknown as AlertWithPet)
    : null;

  return (
    <>
      <div className="card pet-profile">
        {p.photo_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.photo_url} alt={p.name} className="pet-profile-photo" />
        )}
        <div className="pet-profile-body">
        <h1>{p.name}</h1>
        <ul className="pet-meta">
          {[p.breed, p.species, p.city].filter(Boolean).map((item) => (
            <li key={item}>{item}</li>
          ))}
          {isUnowned && (
            <li style={{ border: "none", background: "none", padding: 0 }}>
              <StickerBadge rotate={-4} tone="amber">Unclaimed</StickerBadge>
            </li>
          )}
        </ul>
        {p.bio && <p className="pet-bio">{p.bio}</p>}
        {p.microchip_id && (
          <p className="microchip-note">
            <PawMark size={14} /> Microchip: {p.microchip_id}
          </p>
        )}

        {isUnowned && user && (
          <>
            <p>
              {p.name} doesn&apos;t have an owner on Pawllo yet. Is this
              your pet?
            </p>
            <ClaimPetButton petId={p.id} petName={p.name} />
          </>
        )}
        {isUnowned && !user && (
          <p>
            {p.name} doesn&apos;t have an owner on Pawllo yet.{" "}
            <Link href="/login">Log in</Link> to claim this pet if
            they&apos;re yours.
          </p>
        )}
        </div>
      </div>

      {activeAlert && (
        <AlertCard alert={activeAlert} isOwner={isOwner} />
      )}

      {isOwner && !activeAlert && (
        <details className="card report-missing">
          <summary>Report {p.name} missing</summary>
          <ReportMissingForm
            petId={p.id}
            petName={p.name}
            defaultCity={p.city ?? ""}
          />
        </details>
      )}

      {isOwner && (
        <div className="card">
          <NewPostForm petId={p.id} petName={p.name} />
        </div>
      )}

      {posts.length === 0 ? (
        <p className="stub-note">
          No posts yet{isOwner ? " — make the first one above." : "."}
        </p>
      ) : (
        posts.map((post) => (
          <article className="card post-card" key={post.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.image_url}
              alt={post.caption ?? `${p.name} photo`}
              className="post-photo"
            />
            {post.caption && <p className="post-caption">{post.caption}</p>}
            <p className="stub-note">
              {new Date(post.created_at).toLocaleString()}
            </p>
          </article>
        ))
      )}
    </>
  );
}
