import type { KeyboardEvent } from "react";

import { ITEM_PALETTE, PALETTE } from "@/game/palette";
import type { CharacterVariant } from "@/game/poses";
import { childColorVar, type ChildColor } from "@/lib/family/child-rules";

import type { LessonSceneProps } from "../scene-registry";
import type { WuduPart } from "../wudu-rules";

/** A faceless child in the profile colour, also used on the per-lesson choice screen. */
export function WuduChildFigure({
  variant,
  cloth,
  className,
}: {
  variant: CharacterVariant;
  cloth: string;
  className?: string;
}) {
  const isNoor = variant === "noor";
  return (
    <svg viewBox="-50 -10 100 140" className={className} aria-hidden="true">
      <ellipse cx="-12" cy="116" rx="11" ry="6" fill={PALETTE.shoe} />
      <ellipse cx="12" cy="116" rx="11" ry="6" fill={PALETTE.shoe} />
      {isNoor ? (
        <>
          <rect x="-22" y="78" width="18" height="38" rx="7" fill={PALETTE.noorTrousers} />
          <rect x="4" y="78" width="18" height="38" rx="7" fill={PALETTE.noorTrousers} />
          <path d="M-25 42 Q0 30 25 42 L31 94 Q0 105 -31 94 Z" fill={cloth} />
        </>
      ) : (
        <path d="M-24 42 Q0 30 24 42 L39 112 Q0 124 -39 112 Z" fill={cloth} />
      )}
      <rect x="-40" y="46" width="15" height="48" rx="8" fill={cloth} transform="rotate(9 -32 48)" />
      <rect x="25" y="46" width="15" height="48" rx="8" fill={cloth} transform="rotate(-9 32 48)" />
      <circle cx="-31" cy="94" r="8" fill={PALETTE.skin} />
      <circle cx="31" cy="94" r="8" fill={PALETTE.skin} />
      {isNoor ? (
        <>
          <circle cx="0" cy="20" r="25" fill={PALETTE.skin} />
          <path d="M-21 5 Q0 -13 21 5 L20 12 Q0 4 -20 12 Z" fill={PALETTE.noorTupi} />
        </>
      ) : (
        <>
          <path d="M-31 24 Q-31 -9 0 -9 Q31 -9 31 24 L38 65 Q0 78 -38 65 Z" fill={PALETTE.aminaHijab} />
          <ellipse cx="0" cy="22" rx="20" ry="23" fill={PALETTE.skin} />
        </>
      )}
    </svg>
  );
}

/** Flat wudu-ghat: the same ordered tap targets work without WebGL. */
export function WuduGhatFlat({ character = "noor", color = "leaf", wudu }: LessonSceneProps) {
  const cloth = childColorVar(color);
  const isNoor = character === "noor";
  const highlight = wudu?.highlightedPart ?? null;
  const combinedArms = wudu?.items.some((item) => item.part === "arms") ?? false;
  const combinedFeet = wudu?.items.some((item) => item.part === "feet") ?? false;
  const ratio = wudu && wudu.waterCapacity > 0 ? wudu.water / wudu.waterCapacity : 1;
  const jarHeight = 44 * ratio;

  const labelFor = (part: WuduPart) =>
    wudu?.items.find((item) => item.part === part)?.label_bn ?? "অজুর অংশ";
  const isHighlighted = (part: WuduPart) =>
    highlight === part ||
    (highlight === "arms" && (part === "right-arm" || part === "left-arm")) ||
    (highlight === "feet" && (part === "right-foot" || part === "left-foot"));
  const fill = (part: WuduPart, ordinary: string) =>
    isHighlighted(part) ? ITEM_PALETTE.gold : ordinary;
  const armPart = (side: "right-arm" | "left-arm"): WuduPart =>
    combinedArms ? "arms" : side;
  const footPart = (side: "right-foot" | "left-foot"): WuduPart =>
    combinedFeet ? "feet" : side;
  const tapProps = (part: WuduPart) =>
    wudu
      ? {
          role: "button" as const,
          tabIndex: 0,
          "aria-label": labelFor(part),
          onClick: () => wudu.onPartTap(part),
          onKeyDown: (event: KeyboardEvent<SVGGElement>) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              wudu.onPartTap(part);
            }
          },
          style: { cursor: "pointer" },
        }
      : {};

  return (
    <svg
      viewBox="0 0 360 360"
      className="h-full w-full"
      role={wudu ? "group" : "img"}
      aria-label="অজুর ঘাট"
      data-scene-flat="true"
      data-scene-ready="true"
      data-water={wudu?.water}
    >
      <rect width="360" height="360" rx="28" fill="#c7e5ed" />
      <path d="M0 238 Q90 205 180 232 T360 224 V360 H0 Z" fill={PALETTE.grass} />
      <ellipse cx="180" cy="250" rx="155" ry="48" fill={PALETTE.pondEdge} />
      <ellipse cx="180" cy="244" rx="140" ry="37" fill={PALETTE.pond} />
      <path d="M110 244 H250 L266 268 H94 Z" fill={PALETTE.path} />
      <path d="M98 268 H262 L278 292 H82 Z" fill={PALETTE.pondEdge} />
      <path d="M82 292 H278 L294 318 H66 Z" fill={PALETTE.path} />

      {/* Badna */}
      <g aria-hidden="true">
        <ellipse cx="65" cy="205" rx="28" ry="34" fill={PALETTE.trunk} />
        <rect x="52" y="164" width="26" height="22" rx="6" fill={PALETTE.trunk} />
        <path d="M76 174 Q112 174 112 197" fill="none" stroke={PALETTE.trunk} strokeWidth="9" />
        <path d="M108 196 Q116 215 126 226" fill="none" stroke={PALETTE.pond} strokeWidth="6" />
      </g>

      {/* Feet */}
      <g {...tapProps(footPart("left-foot"))}>
        <ellipse cx="157" cy="292" rx="17" ry="10" fill={fill(footPart("left-foot"), PALETTE.shoe)} />
      </g>
      <g {...tapProps(footPart("right-foot"))}>
        <ellipse cx="203" cy="292" rx="17" ry="10" fill={fill(footPart("right-foot"), PALETTE.shoe)} />
      </g>

      {/* Body */}
      {isNoor ? (
        <>
          <rect x="139" y="232" width="25" height="57" rx="9" fill={PALETTE.noorTrousers} />
          <rect x="196" y="232" width="25" height="57" rx="9" fill={PALETTE.noorTrousers} />
          <path d="M139 142 Q180 124 221 142 L229 246 Q180 264 131 246 Z" fill={cloth} />
        </>
      ) : (
        <path d="M139 142 Q180 124 221 142 L242 282 Q180 304 118 282 Z" fill={cloth} />
      )}

      {/* Arms and hands */}
      <g {...tapProps(armPart("left-arm"))}>
        <rect
          x="105"
          y="150"
          width="24"
          height="76"
          rx="12"
          fill={fill(armPart("left-arm"), cloth)}
          transform="rotate(12 117 154)"
        />
      </g>
      <g {...tapProps(armPart("right-arm"))}>
        <rect
          x="231"
          y="150"
          width="24"
          height="76"
          rx="12"
          fill={fill(armPart("right-arm"), cloth)}
          transform="rotate(-12 243 154)"
        />
      </g>
      <g {...tapProps("hands")}>
        <circle cx="112" cy="225" r="13" fill={fill("hands", PALETTE.skin)} />
        <circle cx="248" cy="225" r="13" fill={fill("hands", PALETTE.skin)} />
      </g>

      {/* The scarf drapes behind; a separate crown area receives head taps. */}
      {!isNoor && (
        <path
          d="M137 111 Q137 55 180 55 Q223 55 223 111 L235 159 Q180 181 125 159 Z"
          fill={fill("head", PALETTE.aminaHijab)}
        />
      )}
      <g {...tapProps("head")}>
        {isNoor ? (
          <path
            d="M149 72 Q180 42 211 72 L208 80 Q180 67 152 80 Z"
            fill={fill("head", PALETTE.noorTupi)}
          />
        ) : (
          <path
            d="M145 82 Q145 48 180 48 Q215 48 215 82 Q180 67 145 82 Z"
            fill={fill("head", PALETTE.aminaHijab)}
          />
        )}
      </g>
      <g {...tapProps("face")}>
        {isNoor ? (
          <circle cx="180" cy="110" r="34" fill={fill("face", PALETTE.skin)} />
        ) : (
          <ellipse cx="180" cy="110" rx="28" ry="30" fill={fill("face", PALETTE.skin)} />
        )}
      </g>

      {/* Miswak */}
      <g {...tapProps("miswak")}>
        <path
          d="M238 213 L270 178"
          stroke={fill("miswak", PALETTE.trunk)}
          strokeWidth="7"
          strokeLinecap="round"
        />
      </g>

      {/* Water jar: the blue part falls as taps use water. */}
      <g data-testid="wudu-water-jar" aria-label="পানির জার">
        <rect x="286" y={250 - jarHeight} width="28" height={jarHeight} rx="8" fill={PALETTE.pond} />
        <path
          d="M282 202 H318 L323 254 Q300 266 277 254 Z"
          fill="none"
          stroke={PALETTE.trunk}
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <path d="M289 194 H311" stroke={PALETTE.trunk} strokeWidth="7" strokeLinecap="round" />
      </g>

      {wudu?.pouringPart && (
        <g key={wudu.pourKey} aria-hidden="true">
          {[0, 1, 2, 3, 4].map((drop) => (
            <circle
              key={drop}
              cx={82 + drop * 18}
              cy={190 - drop * 7}
              r="5"
              fill={PALETTE.pond}
            />
          ))}
        </g>
      )}
    </svg>
  );
}
