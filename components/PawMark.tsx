// Small paw-print mark used in the logo, footer, and empty states.
export default function PawMark({ size = 18 }: { size?: number }) {
  return (
    <svg
      className="paw-mark"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <ellipse cx="12" cy="15.5" rx="4.6" ry="3.8" />
      <ellipse cx="4.9" cy="10.6" rx="2" ry="2.7" transform="rotate(-18 4.9 10.6)" />
      <ellipse cx="9" cy="7.4" rx="2.1" ry="2.9" transform="rotate(-6 9 7.4)" />
      <ellipse cx="15" cy="7.4" rx="2.1" ry="2.9" transform="rotate(6 15 7.4)" />
      <ellipse cx="19.1" cy="10.6" rx="2" ry="2.7" transform="rotate(18 19.1 10.6)" />
    </svg>
  );
}
