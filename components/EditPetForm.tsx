"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { uploadPetPhoto, validatePhoto, PET_PHOTOS_BUCKET } from "@/lib/storage";
import { validatePetForm } from "@/lib/validation";
import { buildPetUpdate, petToFormValues } from "@/lib/edit-pet";
import { collectPetPhotoPaths } from "@/lib/delete-pet";
import type { Pet, Species } from "@/lib/types";

// Edit a pet's profile (owner only — the page gates entry, RLS enforces
// it). Same fields and validation as the create form; prefilled from the
// pet. A replacement photo uploads to pet-photos/{user_id}/ first, then
// the row updates; the old photo file is removed best-effort after a
// successful save. No new photo picked = photo_url untouched.
export default function EditPetForm({ pet }: { pet: Pet }) {
  const router = useRouter();
  const initial = petToFormValues(pet);
  const [name, setName] = useState(initial.name);
  const [species, setSpecies] = useState<Species>(initial.species);
  const [breed, setBreed] = useState(initial.breed);
  const [city, setCity] = useState(initial.city);
  const [bio, setBio] = useState(initial.bio);
  const [microchipId, setMicrochipId] = useState(initial.microchipId);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "saving">("idle");
  const [error, setError] = useState<string | null>(null);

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

    let photoUrl: string | undefined;
    if (photo) {
      const { url, error: uploadError } = await uploadPetPhoto(
        supabase,
        user.id,
        photo,
        "profile"
      );
      if (!url) {
        setStatus("idle");
        setError(uploadError);
        return;
      }
      photoUrl = url;
    }

    // owner_id in the WHERE clause as well as RLS; .select() detects the
    // 0-rows case (not the owner) instead of silently "succeeding".
    const { data: updated, error: updateError } = await supabase
      .from("pets")
      .update(
        buildPetUpdate({
          name,
          species,
          breed,
          city,
          bio,
          microchipId,
          ...(photoUrl !== undefined ? { photoUrl } : {}),
        })
      )
      .eq("id", pet.id)
      .eq("owner_id", user.id)
      .select("id");

    if (updateError || !updated || updated.length === 0) {
      setStatus("idle");
      setError(
        updateError
          ? `Couldn't save changes: ${updateError.message}`
          : `Couldn't save changes — only ${pet.name}'s owner can edit this profile.`
      );
      return;
    }

    // Best-effort cleanup of the replaced photo file.
    if (photoUrl && pet.photo_url && pet.photo_url !== photoUrl) {
      const paths = collectPetPhotoPaths({
        ownerId: user.id,
        photoUrl: pet.photo_url,
        postImageUrls: [],
      });
      if (paths.length > 0) {
        await supabase.storage.from(PET_PHOTOS_BUCKET).remove(paths);
      }
    }

    router.push(`/pets/${pet.id}`);
    router.refresh();
  }

  const shownPhoto = preview ?? pet.photo_url;

  return (
    <form className="waitlist-form" onSubmit={onSubmit}>
      <label>
        Photo{pet.photo_url ? " (pick a new one to replace it)" : " (optional)"}
        <input type="file" accept="image/*" onChange={onPhotoChange} />
      </label>
      {shownPhoto && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={shownPhoto} alt={`${pet.name} preview`} className="photo-preview" />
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
        {status === "saving" ? "Saving…" : "Save changes"}
      </button>
      <p className="form-note">
        <Link href={`/pets/${pet.id}`}>Cancel — back to {pet.name}</Link>
      </p>
      {error && <p className="form-note" role="alert">{error}</p>}
    </form>
  );
}
