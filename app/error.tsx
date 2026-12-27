"use client";

import { useEffect } from "react";
import Link from "next/link";
import PawMark from "@/components/PawMark";

// Route error boundary (Next file convention; must be a Client
// Component). retry() re-fetches and re-renders the segment.
export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="card empty-state" role="alert">
      <PawMark size={40} />
      <h1>Something went wrong</h1>
      <p>
        A pet probably sat on the keyboard. Try again — if it keeps
        happening, head back home and come back in a moment.
      </p>
      <p>
        <button type="button" className="primary" onClick={() => retry()}>
          Try again
        </button>{" "}
        <Link href="/">Go home</Link>
      </p>
    </div>
  );
}
