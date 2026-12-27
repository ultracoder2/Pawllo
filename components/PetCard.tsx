import Link from "next/link";
import type { ReactNode } from "react";
import type { Pet } from "@/lib/types";
import PawMark from "@/components/PawMark";

// Pet card/row used on My pets (owned, unowned/claim, following).
// The whole card navigates to the pet's profile via a stretched link:
// the name link's ::after covers the card (see .pet-card-link in
// globals.css), keeping one real, keyboard-focusable link while any
// nested action passed as children stays independently clickable.
export default function PetCard({
  pet,
  showBio = false,
  asCard = false,
  children,
}: {
  pet: Pet;
  showBio?: boolean;
  asCard?: boolean;
  children?: ReactNode;
}) {
  const content = (
    <>
      {pet.photo_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={pet.photo_url} alt="" loading="lazy" decoding="async" className="pet-avatar" />
      ) : (
        <div className="pet-avatar pet-avatar-placeholder" aria-hidden="true">
          <PawMark size={30} />
        </div>
      )}
      <div className="pet-row-main">
        <Link
          href={`/pets/${pet.id}`}
          className="pet-card-link"
          aria-label={`View ${pet.name}'s profile`}
        >
          <strong>{pet.name}</strong>
        </Link>
        <div className="stub-note">
          {[
            pet.breed,
            pet.species
              ? pet.species[0].toUpperCase() + pet.species.slice(1)
              : null,
            pet.city,
          ]
            .filter(Boolean)
            .join(" · ")}
        </div>
        {showBio && pet.bio && <p>{pet.bio}</p>}
      </div>
      {children && <div className="pet-card-actions">{children}</div>}
    </>
  );

  return asCard ? (
    <article className="card pet-row pet-card">{content}</article>
  ) : (
    <div className="pet-row pet-card">{content}</div>
  );
}
