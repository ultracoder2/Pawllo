import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ensureProfile } from "@/lib/profile";
import ProfileForm from "@/components/ProfileForm";
import ClaimPetButton from "@/components/ClaimPetButton";
import type { Pet, Profile } from "@/lib/types";
import PawMark from "@/components/PawMark";

// /my-pets — your human profile + the pets you own, plus claim buttons
// for any unowned seed pets (Truffle & Waffle until claimed).

export default async function MyPetsPage({
  searchParams,
}: {
  searchParams: Promise<{ deleted?: string; photos?: string }>;
}) {
  const { deleted, photos } = await searchParams;
  // Post-delete confirmation (DeletePetSection redirects here). Cap the
  // name length — it's display text from the URL, nothing more.
  const deletedName = deleted?.slice(0, 60) || null;
  const supabase = await createClient();

  if (!supabase) {
    return (
      <div className="card">
        <h1>My pets</h1>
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

  if (!user) {
    return (
      <div className="card">
        <h1>My pets</h1>
        <p>Log in to see your pets and add new ones.</p>
        <p>
          <Link href="/login" className="button-link">
            Log in
          </Link>
        </p>
      </div>
    );
  }

  // Defensive: the auth callback normally creates this row, but a session
  // from before that existed (or a direct magic-link landing) may not
  // have one yet.
  await ensureProfile(supabase, user);

  const [
    { data: profileData },
    { data: petsData },
    { data: unownedData },
    { data: followingData },
  ] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase
        .from("pets")
        .select("*")
        .eq("owner_id", user.id)
        .order("created_at", { ascending: true }),
      supabase
        .from("pets")
        .select("*")
        .is("owner_id", null)
        .order("created_at", { ascending: true }),
      supabase
        .from("follows")
        .select("pet_id, pets(*)")
        .eq("follower_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

  const profile = profileData as Profile | null;
  const pets = (petsData ?? []) as Pet[];
  const unowned = (unownedData ?? []) as Pet[];
  const following = ((followingData ?? []) as unknown as {
    pets: Pet | null;
  }[])
    .map((row) => row.pets)
    .filter((pet): pet is Pet => !!pet);

  return (
    <>
      <h1>My pets</h1>

      {deletedName && (
        <section className="card notice-banner" role="status">
          <p>
            <strong>{deletedName}</strong> has been deleted from Pawllo,
            along with their posts, followers, alerts, reminders, and
            photos.
            {photos === "failed" &&
              " Some photo files couldn't be removed from storage."}
          </p>
        </section>
      )}

      {unowned.length > 0 && (
        <section className="card">
          <h2>Is one of these yours?</h2>
          <p className="stub-note">
            These seed pets don&apos;t have an owner yet. Claim yours and
            they&apos;re officially on your account.
          </p>
          {unowned.map((pet) => (
            <div className="pet-row" key={pet.id}>
              <PetAvatar pet={pet} />
              <div className="pet-row-main">
                <Link href={`/pets/${pet.id}`}>
                  <strong>{pet.name}</strong>
                </Link>
                <div className="stub-note">
                  {[pet.breed, pet.species, pet.city]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
              </div>
              <ClaimPetButton petId={pet.id} petName={pet.name} />
            </div>
          ))}
        </section>
      )}

      {pets.length === 0 ? (
        <div className="card">
          <p>No pets on your account yet. Fix that:</p>
          <p>
            <Link href="/pets/new" className="button-link">
              Add your pet
            </Link>
          </p>
        </div>
      ) : (
        <>
          {pets.map((pet) => (
            <article className="card pet-row" key={pet.id}>
              <PetAvatar pet={pet} />
              <div className="pet-row-main">
                <Link href={`/pets/${pet.id}`}>
                  <strong>{pet.name}</strong>
                </Link>
                <div className="stub-note">
                  {[pet.breed, pet.species, pet.city]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
                {pet.bio && <p>{pet.bio}</p>}
              </div>
            </article>
          ))}
          <p>
            <Link href="/pets/new" className="button-link">
              + Add another pet
            </Link>
          </p>
        </>
      )}

      <section className="card">
        <h2>Health reminders</h2>
        <p className="stub-note">
          Vaccinations, medications, and vet visits across your pets,
          soonest first.
        </p>
        <p>
          <Link href="/reminders" className="button-link">
            View reminders
          </Link>
        </p>
      </section>

      <section className="card">
        <h2>Pets you follow</h2>
        {following.length === 0 ? (
          <p className="stub-note">
            Not following any pets yet. Find one in the{" "}
            <Link href="/feed">feed</Link> and tap Follow on their profile.
          </p>
        ) : (
          following.map((pet) => (
            <div className="pet-row" key={pet.id}>
              <PetAvatar pet={pet} />
              <div className="pet-row-main">
                <Link href={`/pets/${pet.id}`}>
                  <strong>{pet.name}</strong>
                </Link>
                <div className="stub-note">
                  {[pet.breed, pet.species, pet.city]
                    .filter(Boolean)
                    .join(" \u00b7 ")}
                </div>
              </div>
            </div>
          ))
        )}
      </section>

      <section className="card">
        <h2>Your profile</h2>
        <p className="stub-note">
          The human holding the phone. Pets get the spotlight; this is just
          for neighbors and finders.
        </p>
        <ProfileForm
          initialDisplayName={profile?.display_name ?? null}
          initialCity={profile?.city ?? null}
        />
      </section>
    </>
  );
}

function PetAvatar({ pet }: { pet: Pet }) {
  if (pet.photo_url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={pet.photo_url} alt={pet.name} className="pet-avatar" />
    );
  }
  return (
    <div className="pet-avatar pet-avatar-placeholder" aria-hidden="true">
      <PawMark size={30} />
    </div>
  );
}
