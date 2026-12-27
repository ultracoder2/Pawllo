import PawMark from "@/components/PawMark";

// Instant loading state while a route streams in (Next file convention).
export default function Loading() {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <PawMark size={40} />
      <p>Loading… fetching the good pets.</p>
    </div>
  );
}
