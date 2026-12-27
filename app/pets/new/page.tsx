"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ensureProfile } from "@/lib/profile";
import { uploadPetPhoto, validatePhoto } from "@/lib/storage";
import { buildPetInsert, validatePetForm } from "@/lib/validation";
import type { Species } from "@/lib/types";

// /pets/new — create a pet profile with a photo.
// Flow: check login -> ensure profiles row (FK target) -> upload photo to
// the "pet-photos" bucket under {user_id}/ -> insert pets row -> go to
// the new profile. If the bucket doesn't exist yet, the error says so
// plainly and the pet can still be saved without a photo.

type AuthState = "checking" | "logged-in" | "logged-out" | "unconfigured";

export default function NewPetPage() {
  const router = useRouter();
  const [auth, setAuth] = useState<AuthState>("checking");
  const [name, setName] = useState("");
  const [species, setSpecies] = useState<Species>("dog");
  const [breed, setBreed] = useState("");
  const [city, setCity] = useState("");
  const [bio, setBio] = useState("");
  const [microchipId, setMicrochipId] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "saving">("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setAuth("unconfigured");
      return;
    }
    supabase.auth.getUser().then(({ data }) =>
      setAuth(data.user ? "logged-in" : "logged-out")
    );
  }, []);

  function onPhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setError(null);
    if (preview) URL.revokeObjectURL(preview);
    if (!file) {
      setPhoto(null);
      setPreview(null);
      return;
    }
    const invalid = validatePhoto(file);
    if (invalid) {
      setError(invalid);
      e.target.value = "";
      return;
    }
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) return;
    const invalid = validatePetForm({ name, species });
    if (invalid) {
      setError(invalid);
      return;
    }
    setStatus("saving");
    setError(null);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }

    // pets.owner_id references profiles(id) — make sure the row exists.
    const { error: profileError } = await ensureProfile(supabase, user);
    if (profileError) {
      setStatus("idle");
      setError(`Couldn't set up your profile: ${profileError}`);
      return;
    }

    let photoUrl: string | null = null;
    if (photo) {
      const { url, error: uploadError } = await uploadPetPhoto(
        supabase,
        user.id,
        photo,
        "profile"
      );
      if (!url) {
        // Keep the form filled in; user can fix storage or remove the
        // photo and save without one.
        setStatus("idle");
        setError(uploadError);
        return;
      }
      photoUrl = url;
    }

    const { data: pet, error: insertError } = await supabase
      .from("pets")
      .insert(
        buildPetInsert({
          ownerId: user.id,
          name,
          species,
          breed,
          city,
          bio,
          microchipId,
          photoUrl,
        })
      )
      .select("id")
      .single();

    if (insertError || !pet) {
      setStatus("idle");
      setError(
        `Couldn't create the profile: ${insertError?.message ?? "unknown error"}`
      );
      return;
    }

    router.push(`/pets/${pet.id}`);
    router.refresh();
  }

  if (auth === "checking") {
    return (
      <div className="card">
        <h1>Add your pet</h1>
        <p className="stub-note">Checking your login…</p>
      </div>
    );
  }

  if (auth === "unconfigured") {
    return (
      <div className="card">
        <h1>Add your pet</h1>
        <p className="stub-note">
          Not connected yet — add your Supabase keys to <code>.env.local</code>{" "}
          and run <code>supabase/schema.sql</code> (see README).
        </p>
      </div>
    );
  }

  if (auth === "logged-out") {
    return (
      <div className="card">
        <h1>Add your pet</h1>
        <p>Log in first — your pet&apos;s profile belongs to your account.</p>
        <p>
          <Link href="/login" className="button-link">
            Log in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="card">
      <h1>Add your pet</h1>
      <form className="waitlist-form" onSubmit={onSubmit}>
        <label>
          Photo (optional, but highly recommended)
          <input type="file" accept="image/*" onChange={onPhotoChange} />
        </label>
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Pet preview" className="photo-preview" />
        )}

        <label>
          Name
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Truffle"
            maxLength={60}
          />
        </label>

        <label>
          Species
          <select
            value={species}
            onChange={(e) => setSpecies(e.target.value as Species)}
          >
            <option value="dog">Dog</option>
            <option value="cat">Cat</option>
            <option value="other">Other</option>
          </select>
        </label>

        <label>
          Breed (optional)
          <input
            value={breed}
            onChange={(e) => setBreed(e.target.value)}
            placeholder="Chihuahua"
            maxLength={80}
          />
        </label>

        <label>
          City (optional)
          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Trenton, NJ"
            autoComplete="address-level2"
          />
        </label>

        <label>
          Bio (optional)
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Small dog, big opinions."
            rows={3}
            maxLength={500}
          />
        </label>

        <label>
          Microchip ID (optional)
          <input
            value={microchipId}
            onChange={(e) => setMicrochipId(e.target.value)}
            placeholder="985112003456789"
            autoComplete="off"
          />
        </label>
        <p className="form-note">
          The microchip ID shows on the public profile so a finder or vet can
          match a lost pet to you fast.
        </p>

        <button type="submit" className="primary" disabled={status === "saving"}>
          {status === "saving" ? "Creating…" : "Create pet profile"}
        </button>
        {error && <p className="form-note" role="alert">{error}</p>}
      </form>
    </div>
  );
}
