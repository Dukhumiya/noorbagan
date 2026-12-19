import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import type { Group } from "three";

import { ITEM_PALETTE, PALETTE } from "@/game/palette";
import type { CharacterVariant } from "@/game/poses";
import { childColorHex, type ChildColor } from "@/lib/family/child-rules";

import type { LessonSceneProps } from "../scene-registry";
import type { WuduPart } from "../wudu-rules";

type Vec3 = [number, number, number];

function Ready({ onReady }: { onReady: () => void }) {
  const frames = useRef(0);
  const invalidate = useThree((state) => state.invalidate);
  useFrame(() => {
    frames.current += 1;
    if (frames.current === 2) onReady();
    else if (frames.current < 2) invalidate();
  });
  return null;
}

function partTarget(part: WuduPart | null): Vec3 {
  switch (part) {
    case "face":
      return [0, 1.5, 0.55];
    case "head":
      return [0, 1.72, 0.5];
    case "hands":
      return [0.36, 0.7, 0.55];
    case "miswak":
      return [0.42, 0.82, 0.55];
    case "left-arm":
      return [-0.34, 0.98, 0.55];
    case "right-arm":
    case "arms":
      return [0.34, 0.98, 0.55];
    case "left-foot":
      return [-0.14, 0.12, 0.55];
    case "right-foot":
    case "feet":
      return [0.14, 0.12, 0.55];
    default:
      return [0, 1, 0.55];
  }
}

/** A short stream of low-poly droplets, drawn only after a water-using tap. */
function WaterPour({ pourKey, part }: { pourKey: number; part: WuduPart | null }) {
  const root = useRef<Group>(null);
  const drops = useRef<(Group | null)[]>([]);
  const started = useRef(0);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    started.current = performance.now();
    if (root.current) root.current.visible = true;
    invalidate();
  }, [pourKey, part, invalidate]);

  useFrame(() => {
    if (!root.current) return;
    const elapsed = (performance.now() - started.current) / 650;
    const target = partTarget(part);
    drops.current.forEach((drop, index) => {
      if (!drop) return;
      const t = Math.min(1, Math.max(0, elapsed * 1.35 - index * 0.09));
      drop.position.set(
        -0.6 + (target[0] + 0.6) * t,
        0.9 + (target[1] - 0.9) * t - Math.sin(t * Math.PI) * 0.2,
        0.25 + (target[2] - 0.25) * t,
      );
      drop.visible = t > 0 && t < 1;
    });
    if (elapsed < 1.2) invalidate();
    else root.current.visible = false;
  });

  if (!part || pourKey === 0) return null;
  return (
    <group ref={root}>
      {[0, 1, 2, 3, 4, 5].map((drop) => (
        <group
          key={drop}
          ref={(node) => {
            drops.current[drop] = node;
          }}
        >
          <mesh>
            <sphereGeometry args={[0.035, 6, 4]} />
            <meshLambertMaterial color={PALETTE.pond} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function WuduChild({
  variant,
  color,
  highlight,
  combinedArms,
  combinedFeet,
  onTap,
}: {
  variant: CharacterVariant;
  color: ChildColor;
  highlight: WuduPart | null;
  combinedArms: boolean;
  combinedFeet: boolean;
  onTap: ((part: WuduPart) => void) | undefined;
}) {
  const isNoor = variant === "noor";
  const cloth = childColorHex(color);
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
  const tap = (part: WuduPart) => (event: { stopPropagation: () => void }) => {
    event.stopPropagation();
    onTap?.(part);
  };

  return (
    <group position={[0, 0, 0.55]} scale={1}>
      {/* Feet */}
      {([-1, 1] as const).map((side) => {
        const part = footPart(side === -1 ? "left-foot" : "right-foot");
        return (
          <mesh
            key={side}
            position={[side * 0.12, 0.06, 0.06]}
            scale={[1, 0.6, 1.5]}
            onClick={tap(part)}
          >
            <sphereGeometry args={[0.085, 8, 6]} />
            <meshLambertMaterial color={fill(part, PALETTE.shoe)} flatShading />
          </mesh>
        );
      })}

      {isNoor ? (
        <>
          {([-1, 1] as const).map((side) => (
            <mesh key={side} position={[side * 0.1, 0.28, 0]}>
              <cylinderGeometry args={[0.085, 0.075, 0.42, 8]} />
              <meshLambertMaterial color={PALETTE.noorTrousers} flatShading />
            </mesh>
          ))}
          <mesh position={[0, 0.75, 0]}>
            <cylinderGeometry args={[0.19, 0.28, 0.7, 12]} />
            <meshLambertMaterial color={cloth} flatShading />
          </mesh>
        </>
      ) : (
        <mesh position={[0, 0.58, 0]}>
          <cylinderGeometry args={[0.19, 0.4, 0.98, 14]} />
          <meshLambertMaterial color={cloth} flatShading />
        </mesh>
      )}

      {/* Arms: in the fard lessons both answer to "arms"; later they are right and left. */}
      {([-1, 1] as const).map((side) => {
        const part = armPart(side === -1 ? "left-arm" : "right-arm");
        return (
          <group key={side} position={[side * 0.28, 1.0, 0]} rotation={[0, 0, side * 0.12]}>
            <mesh position={[0, -0.2, 0]} onClick={tap(part)}>
              <cylinderGeometry args={[0.065, 0.055, 0.44, 8]} />
              <meshLambertMaterial color={fill(part, cloth)} flatShading />
            </mesh>
            <mesh position={[0, -0.47, 0.02]} onClick={tap("hands")}>
              <sphereGeometry args={[0.07, 8, 6]} />
              <meshLambertMaterial color={fill("hands", PALETTE.skin)} flatShading />
            </mesh>
          </group>
        );
      })}

      {/* Smooth faceless head. Mouth/nose actions use this whole face area. */}
      <mesh position={[0, 1.43, 0.04]} onClick={tap("face")}>
        <sphereGeometry args={[0.23, 20, 14]} />
        <meshLambertMaterial color={fill("face", PALETTE.skin)} />
      </mesh>
      {isNoor ? (
        <mesh position={[0, 1.65, 0]} onClick={tap("head")}>
          <cylinderGeometry args={[0.16, 0.18, 0.11, 14]} />
          <meshLambertMaterial color={fill("head", PALETTE.noorTupi)} flatShading />
        </mesh>
      ) : (
        <group onClick={tap("head")}>
          <mesh position={[0, 1.45, -0.06]}>
            <sphereGeometry args={[0.28, 20, 14]} />
            <meshLambertMaterial color={fill("head", PALETTE.aminaHijab)} />
          </mesh>
          <mesh position={[0, 1.17, -0.02]}>
            <cylinderGeometry args={[0.2, 0.34, 0.32, 14]} />
            <meshLambertMaterial color={fill("head", PALETTE.aminaHijab)} flatShading />
          </mesh>
        </group>
      )}

      {/* Miswak stick, never a facial feature. */}
      <mesh position={[0.43, 0.78, 0.1]} rotation={[0, 0, 0.7]} onClick={tap("miswak")}>
        <cylinderGeometry args={[0.025, 0.025, 0.36, 6]} />
        <meshLambertMaterial color={fill("miswak", PALETTE.trunk)} flatShading />
      </mesh>
    </group>
  );
}

function PondGhat() {
  return (
    <group>
      <mesh position={[0, -0.08, 0]}>
        <boxGeometry args={[6, 0.16, 8]} />
        <meshLambertMaterial color={PALETTE.grass} />
      </mesh>
      <mesh position={[0, 0.01, -1.7]}>
        <boxGeometry args={[4.4, 0.04, 1.8]} />
        <meshLambertMaterial color={PALETTE.pond} />
      </mesh>
      <mesh position={[0, 0.07, -0.72]}>
        <boxGeometry args={[2.9, 0.14, 0.48]} />
        <meshLambertMaterial color={PALETTE.path} />
      </mesh>
      <mesh position={[0, 0.14, -1.08]}>
        <boxGeometry args={[2.65, 0.14, 0.42]} />
        <meshLambertMaterial color={PALETTE.pondEdge} />
      </mesh>
      <mesh position={[0, 0.21, -1.42]}>
        <boxGeometry args={[2.4, 0.14, 0.4]} />
        <meshLambertMaterial color={PALETTE.path} />
      </mesh>
    </group>
  );
}

function Badna() {
  return (
    <group position={[-0.6, 0, 0.2]}>
      <mesh position={[0, 0.34, 0]} scale={[1, 1.2, 1]}>
        <sphereGeometry args={[0.28, 12, 8]} />
        <meshLambertMaterial color={PALETTE.trunk} flatShading />
      </mesh>
      <mesh position={[0, 0.63, 0]}>
        <cylinderGeometry args={[0.12, 0.15, 0.18, 10]} />
        <meshLambertMaterial color={PALETTE.trunk} flatShading />
      </mesh>
      <mesh position={[0.25, 0.55, 0]} rotation={[0, 0, Math.PI / 2 + 0.35]}>
        <cylinderGeometry args={[0.055, 0.09, 0.45, 8]} />
        <meshLambertMaterial color={PALETTE.trunk} flatShading />
      </mesh>
    </group>
  );
}

function WaterJar({ ratio }: { ratio: number }) {
  const height = 0.36 * ratio;
  return (
    <group position={[0.6, 0, 0.25]}>
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.22, 0.27, 0.56, 12]} />
        <meshLambertMaterial color={PALETTE.pondEdge} flatShading transparent opacity={0.42} />
      </mesh>
      <mesh position={[0, 0.08 + height / 2, 0.01]}>
        <cylinderGeometry args={[0.18, 0.21, Math.max(0.01, height), 12]} />
        <meshLambertMaterial color={PALETTE.pond} />
      </mesh>
      <mesh position={[0, 0.59, 0]}>
        <cylinderGeometry args={[0.12, 0.14, 0.08, 10]} />
        <meshLambertMaterial color={PALETTE.trunk} flatShading />
      </mesh>
    </group>
  );
}

export default function WuduGhatScene({ character = "noor", color = "leaf", wudu }: LessonSceneProps) {
  const [ready, setReady] = useState(false);
  const ratio = wudu && wudu.waterCapacity > 0 ? wudu.water / wudu.waterCapacity : 1;
  return (
    <div className="h-full w-full" data-scene-ready={ready ? "true" : undefined} data-water={wudu?.water}>
      <Canvas
        flat
        frameloop="demand"
        dpr={[1, 1.5]}
        camera={{ position: [0, 3.1, 6.8], fov: 48, near: 0.2, far: 20 }}
        onCreated={({ camera }) => camera.lookAt(0, 0.75, 0)}
        gl={{ antialias: true, powerPreference: "low-power" }}
      >
        <color attach="background" args={["#c7e5ed"]} />
        <hemisphereLight args={["#ffffff", PALETTE.path, 2]} />
        <directionalLight position={[3, 6, 4]} intensity={1.4} />
        <PondGhat />
        <Badna />
        <WuduChild
          variant={character}
          color={color}
          highlight={wudu?.highlightedPart ?? null}
          combinedArms={wudu?.items.some((item) => item.part === "arms") ?? false}
          combinedFeet={wudu?.items.some((item) => item.part === "feet") ?? false}
          onTap={wudu?.onPartTap}
        />
        <WaterJar ratio={ratio} />
        {wudu && <WaterPour pourKey={wudu.pourKey} part={wudu.pouringPart} />}
        <Ready onReady={() => setReady(true)} />
      </Canvas>
    </div>
  );
}
