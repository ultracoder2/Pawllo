import { describe, expect, it, vi } from "vitest";
import { ensureProfile, profileUpsertPayload } from "@/lib/profile";

describe("profileUpsertPayload", () => {
  it("contains only the user id, so edits are never overwritten", () => {
    expect(profileUpsertPayload("user-1")).toEqual({ id: "user-1" });
  });

  it("includes display_name when provided (first Google login)", () => {
    expect(profileUpsertPayload("user-1", "Arun Singireddy")).toEqual({
      id: "user-1",
      display_name: "Arun Singireddy",
    });
    expect(profileUpsertPayload("user-1", null)).toEqual({ id: "user-1" });
  });
});

describe("ensureProfile", () => {
  it("upserts with ignoreDuplicates on id conflict", async () => {
    const upsert = vi.fn().mockResolvedValue({ error: null });
    const supabase = { from: vi.fn().mockReturnValue({ upsert }) };
    const result = await ensureProfile(supabase as never, { id: "user-1" } as never);
    expect(supabase.from).toHaveBeenCalledWith("profiles");
    expect(upsert).toHaveBeenCalledWith(
      { id: "user-1" },
      { onConflict: "id", ignoreDuplicates: true }
    );
    expect(result).toEqual({ error: null });
  });

  it("returns the error message on failure", async () => {
    const upsert = vi.fn().mockResolvedValue({ error: { message: "boom" } });
    const supabase = { from: vi.fn().mockReturnValue({ upsert }) };
    const result = await ensureProfile(supabase as never, { id: "u" } as never);
    expect(result).toEqual({ error: "boom" });
  });

  it("seeds display_name from Google user_metadata, ignoreDuplicates keeps edits", async () => {
    const upsert = vi.fn().mockResolvedValue({ error: null });
    const supabase = { from: vi.fn().mockReturnValue({ upsert }) };
    await ensureProfile(supabase as never, {
      id: "user-2",
      user_metadata: { full_name: "Arun Singireddy", name: "Arun" },
    } as never);
    expect(upsert).toHaveBeenCalledWith(
      { id: "user-2", display_name: "Arun Singireddy" },
      { onConflict: "id", ignoreDuplicates: true }
    );
  });
});
