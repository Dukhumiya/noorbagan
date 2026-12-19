import { PALETTE } from "../palette";

/**
 * A small faceless child for profile circles, dressed in the profile's colour.
 * The head is a plain shape with no facial features.
 */
export function ProfileFigure({ cloth, className }: { cloth: string; className?: string }) {
  return (
    <svg viewBox="-40 -6 80 112" className={className} aria-hidden="true">
      <ellipse cx="-9" cy="100" rx="9" ry="5" fill={PALETTE.shoe} />
      <ellipse cx="9" cy="100" rx="9" ry="5" fill={PALETTE.shoe} />
      <path d="M-18 40 Q0 32 18 40 L28 96 Q0 104 -28 96 Z" fill={cloth} />
      <rect x="-29" y="42" width="12" height="38" rx="6" fill={cloth} transform="rotate(8 -23 44)" />
      <rect x="17" y="42" width="12" height="38" rx="6" fill={cloth} transform="rotate(-8 23 44)" />
      <circle cx="0" cy="20" r="21" fill={PALETTE.skin} />
    </svg>
  );
}
