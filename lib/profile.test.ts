import { describe, expect, it, vi } from "vitest";
import { ensureProfile, profileUpsertPayload } from "@/lib/profile";

describe("profileUpsertPayload", () => {
  it("contains only the user id, so edits are never overwritten", () => {
    expect(profileUpsertPayload("user-1")).toEqual({ id: "user-1" });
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
});
