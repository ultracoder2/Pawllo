import type { Species, WaitlistEntry } from "@/lib/types";

// Pure form validation / payload builders, shared by the waitlist and
// pet-creation forms. Kept framework-free so they're unit-testable and
// reusable from the future React Native app.

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim().toLowerCase());
}

export function buildWaitlistEntry(input: {
  email: string;
  hasPet: boolean;
  petName: string;
  city: string;
}): WaitlistEntry {
  return {
    email: input.email.trim().toLowerCase(),
    has_pet: input.hasPet,
    pet_name: input.hasPet && input.petName.trim() ? input.petName.trim() : null,
    city: input.city.trim() || null,
  };
}

const SPECIES: Species[] = ["dog", "cat", "other"];

export function validatePetForm(input: {
  name: string;
  species: Species;
}): string | null {
  if (!input.name.trim()) return "Your pet needs a name.";
  if (!SPECIES.includes(input.species)) return "Pick a species: dog, cat, or other.";
  return null;
}

export function buildPetInsert(input: {
  ownerId: string;
  name: string;
  species: Species;
  breed: string;
  city: string;
  bio: string;
  microchipId: string;
  photoUrl: string | null;
}) {
  return {
    owner_id: input.ownerId,
    name: input.name.trim(),
    species: input.species,
    breed: input.breed.trim() || null,
    city: input.city.trim() || null,
    bio: input.bio.trim() || null,
    microchip_id: input.microchipId.trim() || null,
    photo_url: input.photoUrl,
  };
}
