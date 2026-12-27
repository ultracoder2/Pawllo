import Link from "next/link";
import PawMark from "@/components/PawMark";

// Friendly 404 (Next file convention) — also what a missing pet
// profile renders via notFound() in app/pets/[id]/page.tsx.
export default function NotFound() {
  return (
    <div className="card empty-state">
      <PawMark size={40} />
      <h1>This page wandered off</h1>
      <p>
        We looked under the couch and behind the curtains — that page
        isn&apos;t here. The pets, though, are right this way:
      </p>
      <p>
        <Link href="/feed" className="button-link">
          See the feed
        </Link>{" "}
        <Link href="/">or go home</Link>
      </p>
    </div>
  );
}
