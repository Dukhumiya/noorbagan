import type { GardenPlacement } from "../garden-items";
import type { PoseName } from "../poses";
import { Character2D } from "./Character2D";
import { GardenItems2D } from "./GardenItems2D";

interface Garden2DProps {
  welcome?: boolean;
  noorPose: PoseName;
  aminaPose: PoseName;
  onTapNoor?: () => void;
  onTapAmina?: () => void;
  items?: readonly GardenPlacement[];
  /** 0 by day, 1 at night: the flat garden dims with the hour too. */
  night?: number;
}

const FLOWERS: [number, number, string][] = [
  [40, 420, "#f6a6b8"],
  [78, 470, "#f9d46b"],
  [112, 398, "#ffffff"],
  [300, 430, "#f3a26d"],
  [330, 392, "#c9a7ec"],
  [262, 476, "#f6a6b8"],
  [24, 500, "#ffffff"],
  [340, 500, "#f9d46b"],
];

/** Flat garden, shown when the phone cannot draw 3D. Same place, same two children. */
export function Garden2D({ noorPose, aminaPose, onTapNoor, onTapAmina, items = [], welcome = false, night = 0 }: Garden2DProps) {
  return (
    <svg
      viewBox="0 0 360 560"
      preserveAspectRatio={welcome ? "xMidYMax meet" : "xMidYMax slice"}
      className="h-full w-full"
      role="img"
      aria-label="বাগানে নূর ও আমিনা"
      data-scene-flat="true"
      style={
        {
          "--c2d-skin": "#e9c2a0",
          "--c2d-noor": "#5aa9a3",
          "--c2d-amina": "#e79aa0",
          "--c2d-hijab": "#f6e3b8",
          "--c2d-light": "#fbf8ef",
          "--c2d-shoe": "#8a6a4f",
        } as React.CSSProperties
      }
    >
      {/* Evening settles over the scenery; the children stay easy to see. */}
      <g
        data-night-tint={night > 0 ? "true" : undefined}
        style={
          night > 0
            ? { filter: `brightness(${(1 - night * 0.5).toFixed(2)}) saturate(${(1 - night * 0.3).toFixed(2)})` }
            : undefined
        }
      >
      <ellipse cx="70" cy="300" rx="190" ry="90" fill="#b5dc97" />
      <ellipse cx="320" cy="310" rx="170" ry="80" fill="#b5dc97" />
      <rect x="0" y="300" width="360" height="260" fill="#9ccf7c" />
      <path d="M160 300 L200 300 L250 560 L110 560 Z" fill="#ecd9ad" />
      <ellipse cx="292" cy="342" rx="52" ry="16" fill="#d9c79f" />
      <ellipse cx="292" cy="342" rx="44" ry="12" fill="#8fd0e6" />
      {(
        [
          [58, 300, 1],
          [318, 284, 0.8],
          [128, 280, 0.7],
        ] as const
      ).map(([x, y, s]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <rect x="-7" y="-10" width="14" height="52" rx="5" fill="#a47850" />
          <g className="g2d-sway" style={{ animationDelay: `${-x / 40}s` }}>
            <circle cx="0" cy="-34" r="38" fill="#6fb56a" />
            <circle cx="16" cy="-58" r="22" fill="#8fca78" />
          </g>
        </g>
      ))}
      {FLOWERS.map(([x, y, color]) => (
        <g key={`${x}-${y}`} className="g2d-sway" style={{ animationDelay: `${-y / 60}s` }}>
          <rect x={x - 1} y={y} width="2" height="14" fill="#7fbd66" />
          <circle cx={x} cy={y} r="5" fill={color} />
        </g>
      ))}
      <GardenItems2D items={items} />
      </g>
      <Character2D welcome={welcome} variant="noor" pose={noorPose} x={128} y={352} {...(onTapNoor ? { onTap: onTapNoor } : {})} />
      <Character2D welcome={welcome} variant="amina" pose={aminaPose} x={232} y={352} {...(onTapAmina ? { onTap: onTapAmina } : {})} />
    </svg>
  );
}
