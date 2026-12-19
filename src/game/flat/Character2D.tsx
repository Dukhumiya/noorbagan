import type { CharacterVariant, PoseName } from "../poses";

interface Character2DProps {
  welcome?: boolean;
  variant: CharacterVariant;
  pose: PoseName;
  x: number;
  y: number;
  onTap?: () => void;
}

/**
 * Flat drawing of a faceless child, used when the phone cannot show 3D.
 * The head is a plain shape with no facial features. Poses are set in CSS by data-pose.
 */
export function Character2D({ variant, pose, x, y, onTap, welcome = false }: Character2DProps) {
  const isNoor = variant === "noor";
  const cloth = isNoor ? "var(--c2d-noor)" : "var(--c2d-amina)";
  const skin = "var(--c2d-skin)";

  return (
    <g transform={`translate(${x} ${y}) scale(${welcome ? 0.7 : 1})`} data-pose={pose} onClick={onTap}>
      <g className="c2d-breath">
      <g className="c2d-part c2d-body">
        <ellipse cx="-9" cy="118" rx="9" ry="5" fill="var(--c2d-shoe)" />
        <ellipse cx="9" cy="118" rx="9" ry="5" fill="var(--c2d-shoe)" />
        {isNoor ? (
          <>
            <rect x="-17" y="82" width="14" height="34" rx="6" fill="var(--c2d-light)" />
            <rect x="3" y="82" width="14" height="34" rx="6" fill="var(--c2d-light)" />
            <path d="M-18 40 Q0 32 18 40 L26 92 Q0 100 -26 92 Z" fill={cloth} />
          </>
        ) : (
          <path d="M-18 40 Q0 32 18 40 L36 114 Q0 122 -36 114 Z" fill={cloth} />
        )}
        <g className="c2d-part c2d-arm c2d-arm-l">
          <rect x="-28" y="42" width="12" height="42" rx="6" fill={cloth} />
          <circle cx="-22" cy="86" r="6.5" fill={skin} />
        </g>
        <g className="c2d-part c2d-arm c2d-arm-r">
          <rect x="16" y="42" width="12" height="42" rx="6" fill={cloth} />
          <circle cx="22" cy="86" r="6.5" fill={skin} />
        </g>
        {isNoor ? (
          <>
            <circle cx="0" cy="20" r="21" fill={skin} />
            <path d="M-17 6 Q0 -12 17 6 L16 10 Q0 3 -16 10 Z" fill="var(--c2d-light)" />
          </>
        ) : (
          <>
            <path d={welcome ? "M-26 22 Q-26 -6 0 -6 Q26 -6 26 22 L34 58 Q0 72 -34 58 Z" : "M-26 22 Q-26 -6 0 -6 Q26 -6 26 22 L30 52 Q0 60 -30 52 Z"} fill="var(--c2d-hijab)" />
            <ellipse cx="0" cy="21" rx="16" ry="18" fill={skin} />
          </>
        )}
      </g>
      </g>
    </g>
  );
}
