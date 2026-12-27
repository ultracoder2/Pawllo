import { describe, expect, it } from "vitest";
import {
  buildPetUpdate,
  canEditPet,
  petToFormValues,
} from "@/lib/edit-pet";
import type { Pet } from "@/lib/types";

const pet: Pet = {
  id: "pet-1",
  owner_id: "user-1",
  name: "Truffle",
  species: "dog",
  breed: "Chihuahua",
  photo_url: "https://x.supabase.co/storage/v1/object/public/pet-photos/user-1/profile-a.jpg",
  microchip_id: "985112003456789",
  city: "Hamilton, NJ",
  bio: "Tiny boss.",
  created_at: "2026-12-17T00:00:00Z",
};

describe("canEditPet", () => {
  it("only the owner can edit", () => {
    expect(canEditPet({ userId: "user-1", ownerId: "user-1" })).toBe(true);
    expect(canEditPet({ userId: "user-2", ownerId: "user-1" })).toBe(false);
    expect(canEditPet({ userId: null, ownerId: "user-1" })).toBe(false);
    expect(canEditPet({ userId: "user-1", ownerId: null })).toBe(false);
    expect(canEditPet({ userId: null, ownerId: null })).toBe(false);
  });
});

describe("petToFormValues", () => {
  it("prefills every create-form field from the pet", () => {
    expect(petToFormValues(pet)).toEqual({
      name: "Truffle",
      species: "dog",
      breed: "Chihuahua",
      city: "Hamilton, NJ",
      bio: "Tiny boss.",
      microchipId: "985112003456789",
    });
  });

  it("turns nulls into empty strings", () => {
    const bare = { ...pet, breed: null, city: null, bio: null, microchip_id: null };
    expect(petToFormValues(bare)).toMatchObject({
      breed: "",
      city: "",
      bio: "",
      microchipId: "",
    });
  });
});

describe("buildPetUpdate", () => {
  const base = {
    name: " Truffle ",
    species: "dog" as const,
    breed: " Chihuahua ",
    city: " Hamilton, NJ ",
    bio: " Tiny boss, big opinions. ",
    microchipId: " 985112003456789 ",
  };

  it("trims fields and mirrors the insert payload shape (no owner_id)", () => {
    const update = buildPetUpdate({ ...base, photoUrl: "https://new/p.jpg" });
    expect(update).toEqual({
      name: "Truffle",
      species: "dog",
      breed: "Chihuahua",
      city: "Hamilton, NJ",
      bio: "Tiny boss, big opinions.",
      microchip_id: "985112003456789",
      photo_url: "https://new/p.jpg",
    });
    expect(update).not.toHaveProperty("owner_id");
  });

  it("empty optional fields become null, like create", () => {
    const update = buildPetUpdate({
      ...base,
      breed: " ",
      city: "",
      bio: "",
      microchipId: "",
      photoUrl: null,
    });
    expect(update).toMatchObject({
      breed: null,
      city: null,
      bio: null,
      microchip_id: null,
      photo_url: null,
    });
  });

  it("omits photo_url entirely when no new photo was uploaded", () => {
    const update = buildPetUpdate({ ...base });
    expect(update).not.toHaveProperty("photo_url");
  });
});
