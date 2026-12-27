"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// One-click claim for an unowned seed pet (Truffle / Waffle). The
// "pets claim unowned" RLS policy in schema.sql allows updating a pet
// whose owner_id is null to set owner_id = yourself — nothing else.
export default function ClaimPetButton({
  petId,
  petName,
}: {
  petId: string;
  petName: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "claiming" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function claim() {
    const supabase = createClient();
    if (!supabase) return;
    setStatus("claiming");
    setError(null);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }

    const { data, error: updateError } = await supabase
      .from("pets")
      .update({ owner_id: user.id })
      .eq("id", petId)
      .is("owner_id", null)
      .select("id");

    if (updateError) {
      setStatus("error");
      setError(
        /row-level security|permission/i.test(updateError.message)
          ? "Claim was blocked. The claim policy at the end of " +
            "supabase/schema.sql needs to be run once in the Supabase " +
            "dashboard (SQL Editor) first."
          : `Couldn't claim ${petName}: ${updateError.message}`
      );
      return;
    }
    if (!data || data.length === 0) {
      setStatus("error");
      setError(`${petName} was just claimed by someone else.`);
      router.refresh();
      return;
    }
    router.refresh();
  }

  return (
    <div>
      <button
        type="button"
        className="primary"
        onClick={claim}
        disabled={status === "claiming"}
      >
        {status === "claiming" ? "Claiming…" : `Claim ${petName} — this is my pet`}
      </button>
      {error && <p className="form-note" role="alert">{error}</p>}
    </div>
  );
}
