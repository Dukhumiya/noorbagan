import type { SkyState } from "@/lib/time-of-day";

const STARS: readonly (readonly [x: number, y: number, size: number])[] = [
  [8, 6, 1.6], [19, 14, 1.1], [31, 5, 1.3], [44, 11, 1], [57, 4, 1.5], [69, 13, 1.1],
  [82, 7, 1.4], [93, 16, 1], [13, 24, 1], [38, 21, 1.4], [63, 23, 1], [88, 27, 1.3],
  [25, 31, 1.1], [51, 30, 1], [75, 33, 1.2], [6, 36, 1], [96, 38, 1],
];

/**
 * The sky behind the garden: a flat layer that follows the hour.
 * The low sun's glow, the moon and the stars live here, so they cost the 3D garden nothing.
 * Nothing in it moves or twinkles.
 */
export function SkyBackdrop({ sky }: { sky: SkyState }) {
  return (
    <div
      aria-hidden="true"
      data-testid="sky"
      data-sky-phase={sky.phase}
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div
        className="absolute inset-x-0 top-[18%] h-[45%]"
        style={{
          opacity: sky.glow,
          backgroundImage:
            "radial-gradient(60% 55% at 50% 100%, color-mix(in oklab, var(--sun) 85%, transparent), transparent 75%)",
        }}
      />
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-x-0 top-0 h-[55%] w-full"
        style={{ opacity: sky.night }}
      >
        {STARS.map(([x, y, size]) => (
          <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={size * 0.45} ry={size * 0.28} fill="#fff8e1" />
        ))}
      </svg>
      <svg
        viewBox="0 0 60 60"
        className="absolute top-[13%] left-[12%] size-16"
        style={{ opacity: sky.night }}
        data-testid="moon"
      >
        <circle cx="30" cy="30" r="29" fill="#fff4cf" opacity="0.14" />
        <path d="M38 8 A23 23 0 1 0 52 40 A18 18 0 1 1 38 8 Z" fill="#fff4cf" />
      </svg>
    </div>
  );
}
