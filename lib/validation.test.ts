import { describe, expect, it } from "vitest";
import {
  buildPetInsert,
  buildWaitlistEntry,
  isValidEmail,
  validatePetForm,
} from "@/lib/validation";

describe("isValidEmail", () => {
  it("accepts a normal email", () => {
    expect(isValidEmail("arun@example.com")).toBe(true);
  });
  it("trims and lowercases before checking", () => {
    expect(isValidEmail("  Arun@Example.COM ")).toBe(true);
  });
  it("rejects missing @, missing domain, and blanks", () => {
    expect(isValidEmail("arun.example.com")).toBe(false);
    expect(isValidEmail("arun@")).toBe(false);
    expect(isValidEmail("")).toBe(false);
    expect(isValidEmail("a b@c.com")).toBe(false);
  });
});

describe("buildWaitlistEntry", () => {
  it("normalizes email and trims optional fields", () => {
    expect(
      buildWaitlistEntry({
        email: "  Arun@Example.com ",
        hasPet: true,
        petName: " Truffle ",
        city: " Trenton, NJ ",
      })
    ).toEqual({
      email: "arun@example.com",
      has_pet: true,
      pet_name: "Truffle",
      city: "Trenton, NJ",
    });
  });

  it("nulls pet_name for non-owners and blank optionals", () => {
    expect(
      buildWaitlistEntry({
        email: "a@b.com",
        hasPet: false,
        petName: "Ignored",
        city: "  ",
      })
    ).toEqual({
      email: "a@b.com",
      has_pet: false,
      pet_name: null,
      city: null,
    });
  });
});

describe("validatePetForm", () => {
  it("requires a non-blank name", () => {
    expect(validatePetForm({ name: "  ", species: "dog" })).toMatch(/name/i);
    expect(validatePetForm({ name: "Truffle", species: "dog" })).toBeNull();
  });
  it("rejects unknown species", () => {
    // @ts-expect-error testing runtime guard
    expect(validatePetForm({ name: "X", species: "fish" })).toMatch(/species/i);
  });
});

describe("buildPetInsert", () => {
  it("trims fields and nulls blanks", () => {
    expect(
      buildPetInsert({
        ownerId: "user-1",
        name: " Waffle ",
        species: "dog",
        breed: " ",
        city: "Trenton, NJ",
        bio: "",
        microchipId: " 123 ",
        photoUrl: null,
      })
    ).toEqual({
      owner_id: "user-1",
      name: "Waffle",
      species: "dog",
      breed: null,
      city: "Trenton, NJ",
      bio: null,
      microchip_id: "123",
      photo_url: null,
    });
  });
});
