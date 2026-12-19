import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";

import { MASJID_PALETTE, PALETTE } from "@/game/palette";
import { MasjidModel } from "@/game/scene/Masjid";
import { useReducedMotion } from "@/lib/use-reduced-motion";

import type { LessonSceneProps } from "../scene-registry";

function Ready({ onReady }: { onReady: () => void }) {
  const frames = useRef(0);
  const { camera, invalidate } = useThree();
  useEffect(() => {
    camera.lookAt(0, 0.9, 0);
    invalidate();
  }, [camera, invalidate]);
  useFrame(() => {
    frames.current += 1;
    if (frames.current === 2) onReady();
    else if (frames.current < 2) invalidate();
  });
  return null;
}

const STAKES = [
  [-1.6, -1.5],
  [1.6, -1.5],
  [-1.6, 1.5],
  [1.6, 1.5],
] as const;

/** An empty plot that grows into a village masjid, one piece for each finished lesson. */
export default function MasjidBuildScene({ pieces = 0 }: LessonSceneProps) {
  const still = useReducedMotion();
  const [ready, setReady] = useState(false);
  return (
    <div
      className="h-full w-full"
      data-scene-ready={ready ? "true" : undefined}
      data-pieces={pieces}
      role="img"
      aria-label="ছোট্ট মসজিদ"
    >
      <Canvas
        flat
        frameloop={pieces >= 8 && !still ? "always" : "demand"}
        dpr={[1, 1.5]}
        camera={{ position: [4.6, 3.6, 8.6], fov: 44, near: 0.5, far: 50 }}
        gl={{ alpha: true, powerPreference: "low-power" }}
      >
        <hemisphereLight args={["#ffffff", PALETTE.grass, 1.7]} />
        <directionalLight position={[4, 8, 5]} intensity={1.5} />
        <Ready onReady={() => setReady(true)} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[7, 24]} />
          <meshLambertMaterial color={PALETTE.grass} />
        </mesh>
        <mesh position={[0, 0.01, 0]}>
          <boxGeometry args={[3.2, 0.02, 3]} />
          <meshLambertMaterial color={MASJID_PALETTE.plot} />
        </mesh>
        {STAKES.map(([x, z]) => (
          <mesh key={`${x}${z}`} position={[x, 0.2, z]}>
            <cylinderGeometry args={[0.03, 0.04, 0.4, 5]} />
            <meshLambertMaterial color={MASJID_PALETTE.stake} flatShading />
          </mesh>
        ))}
        <group position={[0, 0.02, 0]}>
          <MasjidModel count={pieces} rise={!still} />
        </group>
      </Canvas>
    </div>
  );
}
