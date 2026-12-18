import { describe, expect, it, vi } from "vitest";
import {
  canDeletePet,
  collectPetPhotoPaths,
  confirmationMatches,
  deletePet,
  storagePathFromPublicUrl,
} from "@/lib/delete-pet";

// Delete-pet safety logic. Deletion is irreversible and cascades in the
// DB (posts -> likes/comments, follows, alerts, reminders), so the
// guards here matter: only the owner, only with the exact pet name
// typed, and photo cleanup is best-effort after the row is gone.

const OWNER = "11111111-1111-1111-1111-111111111111";
const OTHER = "22222222-2222-2222-2222-222222222222";
const PET = "33333333-3333-3333-3333-333333333333";

describe("canDeletePet", () => {
  it("owner can delete their own pet", () => {
    expect(canDeletePet({ userId: OWNER, ownerId: OWNER })).toBe(true);
  });

  it("another user cannot delete someone else's pet", () => {
    expect(canDeletePet({ userId: OTHER, ownerId: OWNER })).toBe(false);
  });

  it("unowned seed pets (Truffle/Waffle unclaimed) are not deletable", () => {
    expect(canDeletePet({ userId: OWNER, ownerId: null })).toBe(false);
  });

  it("logged-out visitors cannot delete", () => {
    expect(canDeletePet({ userId: null, ownerId: OWNER })).toBe(false);
    expect(canDeletePet({ userId: null, ownerId: null })).toBe(false);
  });
});

describe("confirmationMatches", () => {
  it("exact name matches", () => {
    expect(confirmationMatches("Truffle", "Truffle")).toBe(true);
  });

  it("surrounding whitespace is forgiven", () => {
    expect(confirmationMatches("Truffle", "  Truffle  ")).toBe(true);
  });

  it("wrong case does not match (deliberate friction)", () => {
    expect(confirmationMatches("Truffle", "truffle")).toBe(false);
  });

  it("partial, empty, or different names do not match", () => {
    expect(confirmationMatches("Truffle", "Truff")).toBe(false);
    expect(confirmationMatches("Truffle", "")).toBe(false);
    expect(confirmationMatches("Truffle", "Waffle")).toBe(false);
  });
});

describe("storagePathFromPublicUrl", () => {
  it("extracts the path from a pet-photos public URL", () => {
    expect(
      storagePathFromPublicUrl(
        `https://abc.supabase.co/storage/v1/object/public/pet-photos/${OWNER}/profile-1.jpg`
      )
    ).toBe(`${OWNER}/profile-1.jpg`);
  });

  it("decodes URL-encoded characters in the path", () => {
    expect(
      storagePathFromPublicUrl(
        `https://abc.supabase.co/storage/v1/object/public/pet-photos/${OWNER}/post%20a.jpg`
      )
    ).toBe(`${OWNER}/post a.jpg`);
  });

  it("returns null for external or missing URLs", () => {
    expect(storagePathFromPublicUrl("https://images.unsplash.com/dog.jpg")).toBeNull();
    expect(storagePathFromPublicUrl(null)).toBeNull();
    expect(storagePathFromPublicUrl(undefined)).toBeNull();
    expect(storagePathFromPublicUrl("")).toBeNull();
  });

  it("returns null for other buckets", () => {
    expect(
      storagePathFromPublicUrl(
        `https://abc.supabase.co/storage/v1/object/public/other-bucket/${OWNER}/x.jpg`
      )
    ).toBeNull();
  });
});

describe("collectPetPhotoPaths", () => {
  const url = (path: string) =>
    `https://abc.supabase.co/storage/v1/object/public/pet-photos/${path}`;

  it("collects profile + post photos, deduped", () => {
    expect(
      collectPetPhotoPaths({
        ownerId: OWNER,
        photoUrl: url(`${OWNER}/profile-1.jpg`),
        postImageUrls: [
          url(`${OWNER}/post-1.jpg`),
          url(`${OWNER}/post-1.jpg`),
          url(`${OWNER}/post-2.jpg`),
        ],
      })
    ).toEqual([
      `${OWNER}/profile-1.jpg`,
      `${OWNER}/post-1.jpg`,
      `${OWNER}/post-2.jpg`,
    ]);
  });

  it("skips external URLs and other owners' folders (storage RLS)", () => {
    expect(
      collectPetPhotoPaths({
        ownerId: OWNER,
        photoUrl: "https://images.unsplash.com/dog.jpg",
        postImageUrls: [url(`${OTHER}/post-9.jpg`), null, undefined],
      })
    ).toEqual([]);
  });

  it("handles no photos at all", () => {
    expect(
      collectPetPhotoPaths({ ownerId: OWNER, photoUrl: null, postImageUrls: [] })
    ).toEqual([]);
  });
});

// --- deletePet orchestration with a fake Supabase client ---------------

function fakeSupabase({
  postUrls = [] as (string | null)[],
  postsError = null as { message: string } | null,
  deletedRows = [{ id: PET }] as { id: string }[],
  deleteError = null as { message: string } | null,
  removeError = null as { message: string } | null,
} = {}) {
  const calls: string[] = [];
  const remove = vi.fn(async (paths: string[]) => {
    calls.push(`remove:${paths.join(",")}`);
    return { error: removeError };
  });
  const client = {
    from: (table: string) => {
      if (table === "posts") {
        return {
          select: () => ({
            eq: async () => {
              calls.push("fetch-posts");
              return {
                data: postUrls.map((image_url) => ({ image_url })),
                error: postsError,
              };
            },
          }),
        };
      }
      // pets
      return {
        delete: () => ({
          eq: () => ({
            eq: () => ({
              select: async () => {
                calls.push("delete-pet");
                return { data: deletedRows, error: deleteError };
              },
            }),
          }),
        }),
      };
    },
    storage: { from: () => ({ remove }) },
  };
  return { client: client as never, calls, remove };
}

const baseArgs = {
  petId: PET,
  petName: "Truffle",
  ownerId: OWNER,
  photoUrl: `https://abc.supabase.co/storage/v1/object/public/pet-photos/${OWNER}/profile-1.jpg`,
};

describe("deletePet", () => {
  it("deletes the row (DB cascades), then removes photos", async () => {
    const { client, calls, remove } = fakeSupabase({
      postUrls: [
        `https://abc.supabase.co/storage/v1/object/public/pet-photos/${OWNER}/post-1.jpg`,
      ],
    });
    const result = await deletePet(client, baseArgs);
    expect(result).toEqual({ ok: true, error: null, photoWarning: null });
    expect(calls[0]).toBe("fetch-posts");
    expect(calls[1]).toBe("delete-pet");
    expect(remove).toHaveBeenCalledWith([
      `${OWNER}/profile-1.jpg`,
      `${OWNER}/post-1.jpg`,
    ]);
  });

  it("photo cleanup failure does not block deletion, but is reported", async () => {
    const { client } = fakeSupabase({
      removeError: { message: "storage unavailable" },
    });
    const result = await deletePet(client, baseArgs);
    expect(result.ok).toBe(true);
    expect(result.error).toBeNull();
    expect(result.photoWarning).toMatch(/photo/i);
  });

  it("skips storage entirely when there are no bucket photos", async () => {
    const { client, remove } = fakeSupabase();
    const result = await deletePet(client, { ...baseArgs, photoUrl: null });
    expect(result.ok).toBe(true);
    expect(remove).not.toHaveBeenCalled();
  });

  it("0 rows deleted (not owner / already gone) is an error, photos kept", async () => {
    const { client, remove } = fakeSupabase({ deletedRows: [] });
    const result = await deletePet(client, baseArgs);
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/Truffle/);
    expect(remove).not.toHaveBeenCalled();
  });

  it("delete error is surfaced, photos kept", async () => {
    const { client, remove } = fakeSupabase({
      deleteError: { message: "permission denied" },
    });
    const result = await deletePet(client, baseArgs);
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/permission denied/);
    expect(remove).not.toHaveBeenCalled();
  });

  it("post-photo lookup failure still deletes, with a photo warning", async () => {
    const { client } = fakeSupabase({
      postsError: { message: "network hiccup" },
    });
    const result = await deletePet(client, baseArgs);
    expect(result.ok).toBe(true);
    expect(result.photoWarning).toMatch(/photo/i);
  });
});
