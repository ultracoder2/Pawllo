// Playful Pop sticker badge — rotated label with a white die-cut edge,
// used sparingly on top of the Warm & Cozy base theme.
export default function StickerBadge({
  children,
  rotate = -4,
  tone = "coral",
}: {
  children: React.ReactNode;
  rotate?: number;
  tone?: "coral" | "teal" | "amber" | "pink";
}) {
  return (
    <span
      className={`sticker-badge sticker-${tone}`}
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      {children}
    </span>
  );
}
