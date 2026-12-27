"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { uploadPetPhoto, validatePhoto } from "@/lib/storage";

// "Post as your pet" — shown on the pet's profile to its owner only
// (RLS also enforces owner-only inserts into posts).
export default function NewPostForm({
  petId,
  petName,
}: {
  petId: string;
  petName: string;
}) {
  const router = useRouter();
  const [caption, setCaption] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "posting">("idle");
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
    if (!photo) {
      setError("Pick a photo first — posts are photo-first on Pawllo.");
      return;
    }
    setStatus("posting");
    setError(null);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }

    const { url, error: uploadError } = await uploadPetPhoto(
      supabase,
      user.id,
      photo,
      "post"
    );
    if (!url) {
      setStatus("idle");
      setError(uploadError);
      return;
    }

    const { error: insertError } = await supabase.from("posts").insert({
      pet_id: petId,
      image_url: url,
      caption: caption.trim() || null,
    });
    if (insertError) {
      setStatus("idle");
      setError(`Couldn't post: ${insertError.message}`);
      return;
    }

    setCaption("");
    setPhoto(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setStatus("idle");
    router.refresh();
  }

  return (
    <form className="waitlist-form" onSubmit={onSubmit}>
      <h2>Post as {petName}</h2>
      <label>
        Photo
        <input type="file" accept="image/*" onChange={onPhotoChange} />
      </label>
      {preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="Post preview" className="photo-preview" />
      )}
      <label>
        Caption (optional)
        <input
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="First day on Pawllo 🐾"
          maxLength={500}
        />
      </label>
      <button type="submit" className="primary" disabled={status === "posting"}>
        {status === "posting" ? "Posting…" : `Post as ${petName}`}
      </button>
      {error && <p className="form-note" role="alert">{error}</p>}
    </form>
  );
}
