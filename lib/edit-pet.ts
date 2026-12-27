import type { Pet, Species } from "@/lib/types";

// Editing a pet profile. Mirrors the create form's fields exactly
// (app/pets/new) — same validation (validatePetForm in lib/validation),
// same trimming/null rules as buildPetInsert, minus owner_id: an update
// must never move a pet to another owner. RLS ("pets owner update":
// auth.uid() = owner_id) enforces owner-only in the database; canEditPet
// is the UI gate for showing the entry point.

export function canEditPet({
  userId,
  ownerId,
}: {
  userId: string | null;
  ownerId: string | null;
}): boolean {
  return !!userId && !!ownerId && userId === ownerId;
}

export interface PetFormValues {
  name: string;
  species: Species;
  breed: string;
  city: string;
  bio: string;
  microchipId: string;
}

export function petToFormValues(pet: Pet): PetFormValues {
  return {
    name: pet.name,
    species: pet.species,
    breed: pet.breed ?? "",
    city: pet.city ?? "",
    bio: pet.bio ?? "",
    microchipId: pet.microchip_id ?? "",
  };
}

// photoUrl: pass only when a replacement photo was uploaded. Omitting it
// leaves photo_url untouched; passing null clears it.
export function buildPetUpdate(
  input: PetFormValues & { photoUrl?: string | null }
) {
  const update: Record<string, string | null> = {
    name: input.name.trim(),
    species: input.species,
    breed: input.breed.trim() || null,
    city: input.city.trim() || null,
    bio: input.bio.trim() || null,
    microchip_id: input.microchipId.trim() || null,
  };
  if ("photoUrl" in input) update.photo_url = input.photoUrl ?? null;
  return update;
}
