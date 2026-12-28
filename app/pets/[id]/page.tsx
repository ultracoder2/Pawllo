import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ClaimPetButton from "@/components/ClaimPetButton";
import NewPostForm from "@/components/NewPostForm";
import type { AlertWithPet, HealthReminder, Pet, Post } from "@/lib/types";
import RemindersSection from "@/components/RemindersSection";
import ReportMissingForm from "@/components/ReportMissingForm";
import AlertCard from "@/components/AlertCard";
import PawMark from "@/components/PawMark";
import { Icon } from "@/components/Icons";
import StickerBadge from "@/components/StickerBadge";
import FollowButton from "@/components/FollowButton";
import PostCard from "@/components/PostCard";
import DeletePetSection from "@/components/DeletePetSection";
import { canFollowPet, formatCount } from "@/lib/social";
import { fetchPostSocial } from "@/lib/social-queries";

// /pets/[id] — a pet's public profile page. Owner sees the post form;
// a logged-in visitor sees a claim button if the pet is an unowned
// seed pet (Truffle / Waffle).
//
// Follow button, likes/comments, owner-only health reminders and
// Edit pet link (RLS enforces privacy/ownership).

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

  const [{ data: postsData, error: postsError }, { data: activeAlertData }] =
    await Promise.all([
      supabase
        .from("posts")
        .select("*")
        .eq("pet_id", id)
        .order("created_at", { ascending: false })
        .limit(30),
      supabase
        .from("missing_alerts")
        .select("*")
        .eq("pet_id", id)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);
  const posts = (postsData ?? []) as Post[];
  const [{ count: followerCount }, followRow, social] = await Promise.all([
    supabase
      .from("follows")
      .select("pet_id", { count: "exact", head: true })
      .eq("pet_id", id),
    user
      ? supabase
          .from("follows")
          .select("pet_id")
          .eq("pet_id", id)
          .eq("follower_id", user.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    fetchPostSocial(supabase, posts.map((post) => post.id), user?.id ?? null),
  ]);
  const isFollowing = !!followRow.data;

  // Health reminders are owner-only (RLS private); only fetch for owner.
  const { data: remindersData } = isOwner
    ? await supabase
        .from("health_reminders")
        .select("*")
        .eq("pet_id", id)
        .order("due_date", { ascending: true })
        .limit(100)
    : { data: null };
  const reminders = (remindersData ?? []) as HealthReminder[];

  const activeAlert = activeAlertData
    ? ({ ...activeAlertData, pet: p } as unknown as AlertWithPet)
    : null;

  return (
    <>
      <div className="card pet-profile">
        {p.photo_url && (
            <Image src={p.photo_url} alt={p.name} width={1200} height={900} sizes="(max-width: 820px) 100vw, 820px" priority className="pet-profile-photo" />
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

        {canFollowPet({ userId: user?.id ?? null, ownerId: p.owner_id }) ||
        !user ? (
          <FollowButton
            petId={p.id}
            petName={p.name}
            userId={user?.id ?? null}
            initialFollowing={isFollowing}
            initialCount={followerCount ?? 0}
          />
        ) : (
          <p className="follower-count">
            {formatCount(followerCount ?? 0)} follower
            {(followerCount ?? 0) === 1 ? "" : "s"}
          </p>
        )}

        {isOwner && (
          <p>
            <Link href={`/pets/${p.id}/edit`} className="button-link" title="Edit pet">
              <Icon name="edit" size={18} /> Edit pet
            </Link>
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
          <summary><Icon name="alert" size={19} /> Report {p.name} missing</summary>
          <ReportMissingForm
            petId={p.id}
            petName={p.name}
            defaultCity={p.city ?? ""}
          />
        </details>
      )}

      {isOwner && (
        <RemindersSection petId={p.id} petName={p.name} initialReminders={reminders} />
      )}

      {isOwner && (
        <div className="card">
          <NewPostForm petId={p.id} petName={p.name} />
        </div>
      )}

      {postsError ? (
        <p className="form-error" role="alert">
          Couldn&apos;t load {p.name}&apos;s posts right now. Please
          refresh in a moment.
        </p>
      ) : posts.length === 0 ? (
        <p className="stub-note">
          No posts yet{isOwner ? " — make the first one above." : "."}
        </p>
      ) : (
        posts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            pet={p}
            showHeader={false}
            userId={user?.id ?? null}
            social={
              social.summary[post.id] ?? {
                likeCount: 0,
                likedByViewer: false,
                commentCount: 0,
              }
            }
            />
        ))
      )}

      {isOwner && user && (
        <DeletePetSection
          petId={p.id}
          petName={p.name}
          ownerId={user.id}
          photoUrl={p.photo_url}
        />
      )}
    </>
  );
}
