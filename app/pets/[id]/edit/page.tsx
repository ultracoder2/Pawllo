import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import EditPetForm from "@/components/EditPetForm";
import { canEditPet } from "@/lib/edit-pet";
import type { Pet } from "@/lib/types";

// /pets/[id]/edit — owner-only edit form. Non-owners (and logged-out
// visitors) get a plain explanation and a way back; RLS ("pets owner
// update") is the real enforcement.
export default async function EditPetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  if (!supabase) {
    return (
      <div className="card">
        <h1>Edit pet</h1>
        <p className="stub-note">
          Not connected yet — add your Supabase keys to <code>.env.local</code>{" "}
          and run <code>supabase/schema.sql</code> (see README).
        </p>
      </div>
    );
  }

  const [{ data: pet }, { data: userData }] = await Promise.all([
    supabase.from("pets").select("*").eq("id", id).single(),
    supabase.auth.getUser(),
  ]);

  if (!pet) notFound();
  const p = pet as Pet;
  const user = userData.user;

  if (!canEditPet({ userId: user?.id ?? null, ownerId: p.owner_id })) {
    return (
      <div className="card">
        <h1>Edit {p.name}</h1>
        <p>
          {user
            ? `Only ${p.name}'s owner can edit this profile.`
            : `Log in as ${p.name}'s owner to edit this profile.`}
        </p>
        <p>
          <Link href={`/pets/${p.id}`} className="button-link">
            Back to {p.name}
          </Link>
          {!user && (
            <>
              {" "}
              <Link href="/login" className="button-link">
                Log in
              </Link>
            </>
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="card">
      <h1>Edit {p.name}</h1>
      <EditPetForm pet={p} />
    </div>
  );
}
