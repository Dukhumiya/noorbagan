import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useRef, useState } from "react";
import { PALETTE, ITEM_PALETTE } from "@/game/palette";
import type { LessonSceneProps } from "../scene-registry";

function Ready({ onReady }: { onReady: () => void }) {
  const frames = useRef(0);
  const invalidate = useThree((s) => s.invalidate);
  useFrame(() => {
    if (++frames.current === 2) onReady();
    else if (frames.current < 2) invalidate();
  });
  return null;
}
function Food({ glow = false }: { glow?: boolean }) {
  return (
    <group>
      <mesh position={[0, 0.07, 0]}>
        <cylinderGeometry args={[0.82, 0.72, 0.12, 24]} />
        <meshLambertMaterial color={glow ? ITEM_PALETTE.gold : PALETTE.noorTupi} />
      </mesh>
      <mesh position={[-0.23, 0.19, 0]} scale={[1, 0.4, 1]}>
        <sphereGeometry args={[0.42, 12, 8]} />
        <meshLambertMaterial color={PALETTE.noorTupi} />
      </mesh>
      <mesh position={[0.38, 0.15, 0]}>
        <cylinderGeometry args={[0.26, 0.23, 0.08, 16]} />
        <meshLambertMaterial color={ITEM_PALETTE.mango} />
      </mesh>
      <mesh position={[0, 0.12, 1]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.3, 0.08, 6, 14, Math.PI]} />
        <meshLambertMaterial color={ITEM_PALETTE.mango} />
      </mesh>
    </group>
  );
}
function DiningMat() {
  return (
    <group>
      <mesh position={[0, -0.02, 0]}>
        <boxGeometry args={[3.5, 0.01, 3.5]} />
        <meshLambertMaterial color={PALETTE.noorPanjabi} />
      </mesh>
      <mesh position={[0, -0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.15, 3.15]} />
        <meshLambertMaterial
          color={PALETTE.path}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 1.42, -0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.065, 2.95]} />
          <meshLambertMaterial
            color={PALETTE.aminaDress}
            polygonOffset
            polygonOffsetFactor={-2}
            polygonOffsetUnits={-2}
          />
        </mesh>
      ))}
    </group>
  );
}
function SittingAmina() {
  return (
    <group position={[0, 0, -1.18]}>
      <mesh position={[0, 0.12, 0.12]} scale={[1.7, 0.5, 1]}>
        <sphereGeometry args={[0.42, 14, 8]} />
        <meshLambertMaterial color={PALETTE.aminaDress} />
      </mesh>
      <mesh position={[0, 0.48, 0]}>
        <cylinderGeometry args={[0.2, 0.4, 0.65, 14]} />
        <meshLambertMaterial color={PALETTE.aminaDress} />
      </mesh>
      <mesh position={[0, 0.96, -0.03]} scale={[1, 1.1, 1]}>
        <sphereGeometry args={[0.28, 18, 12]} />
        <meshLambertMaterial color={PALETTE.aminaHijab} />
      </mesh>
      <mesh position={[0, 0.72, 0]}>
        <cylinderGeometry args={[0.18, 0.4, 0.34, 14]} />
        <meshLambertMaterial color={PALETTE.aminaHijab} />
      </mesh>
      <mesh position={[0, 0.98, 0.21]} scale={[0.8, 1, 0.4]}>
        <sphereGeometry args={[0.22, 18, 12]} />
        <meshLambertMaterial color={PALETTE.skin} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 0.28, 0.42, 0.15]} rotation={[0, 0, side * 0.2]}>
            <cylinderGeometry args={[0.07, 0.07, 0.5, 8]} />
            <meshLambertMaterial color={PALETTE.aminaDress} />
          </mesh>
          <mesh position={[side * 0.32, 0.18, 0.2]}>
            <sphereGeometry args={[0.075, 8, 6]} />
            <meshLambertMaterial color={PALETTE.skin} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
function Hand({ side }: { side: number }) {
  return (
    <group position={[side * 0.9, 0.5, 0]} rotation={[-0.35, 0, 0]}>
      <mesh>
        <boxGeometry args={[0.42, 0.44, 0.12]} />
        <meshLambertMaterial color={PALETTE.skin} />
      </mesh>
      {[-0.15, -0.05, 0.05, 0.15].map((x, i) => (
        <mesh key={x} position={[x, 0.37 - (i === 0 || i === 3 ? 0.04 : 0), 0]}>
          <capsuleGeometry args={[0.04, 0.27, 3, 7]} />
          <meshLambertMaterial color={PALETTE.skin} />
        </mesh>
      ))}
      <mesh position={[-side * 0.28, -0.02, 0]} rotation={[0, 0, side * 0.5]}>
        <capsuleGeometry args={[0.065, 0.23, 3, 7]} />
        <meshLambertMaterial color={PALETTE.skin} />
      </mesh>
    </group>
  );
}
export default function MealWorld({
  kind,
  count = 0,
  solved = false,
}: LessonSceneProps & { kind: string }) {
  const [ready, setReady] = useState(false);
  return (
    <div className="h-full w-full" data-scene-ready={ready ? "true" : undefined}>
      <Canvas
        flat
        frameloop="demand"
        dpr={[1, 1.5]}
        camera={{ position: [0, 3.4, 4.6], fov: 45, near: 0.2, far: 20 }}
        onCreated={({ camera }) => camera.lookAt(0, 0.4, 0)}
        gl={{ antialias: true, powerPreference: "low-power" }}
      >
        <hemisphereLight args={["#ffffff", PALETTE.path, 2]} />
        <directionalLight position={[3, 6, 4]} intensity={1.4} />
        <mesh position={[0, -0.08, 0]}>
          <boxGeometry args={[4, 0.1, 4]} />
          <meshLambertMaterial color={PALETTE.path} />
        </mesh>
        {kind === "wash-hands" ? (
          <group>
            <mesh position={[-0.6, 0.8, -0.4]} scale={[1, 1.35, 1]}>
              <sphereGeometry args={[0.4, 14, 10]} />
              <meshLambertMaterial color={PALETTE.trunk} />
            </mesh>
            <mesh position={[-0.6, 1.34, -0.4]}>
              <cylinderGeometry args={[0.16, 0.17, 0.22, 10]} />
              <meshLambertMaterial color={PALETTE.trunk} />
            </mesh>
            <mesh position={[-0.04, 1.12, -0.4]} rotation={[0, 0, Math.PI / 2 + 0.2]}>
              <cylinderGeometry args={[0.075, 0.14, 0.6, 8]} />
              <meshLambertMaterial color={PALETTE.trunk} />
            </mesh>
            <mesh position={[0.22, 0.63, -0.4]}>
              <cylinderGeometry args={[0.025, 0.035, 0.8, 8]} />
              <meshLambertMaterial color={PALETTE.pond} />
            </mesh>
            <mesh position={[0.2, 0.12, -0.4]}>
              <cylinderGeometry args={[0.65, 0.48, 0.18, 18]} />
              <meshLambertMaterial color={PALETTE.pondEdge} />
            </mesh>
            <mesh position={[0.2, 0.22, -0.4]}>
              <cylinderGeometry args={[0.52, 0.52, 0.015, 18]} />
              <meshLambertMaterial color={PALETTE.pond} />
            </mesh>
            {[0, 1, 2].map((n) => (
              <mesh
                key={n}
                position={[0.4 + (n % 2) * 0.12, 0.95 - n * 0.24, 0.15]}
                scale={[1, 1.3, 1]}
              >
                <sphereGeometry args={[n < count ? 0.045 : 0.085, 8, 6]} />
                <meshLambertMaterial color={PALETTE.pond} />
              </mesh>
            ))}
          </group>
        ) : (
          <>
            <Food glow={solved} />
            {kind === "dining-mat" ? (
              <>
                <DiningMat />
                <SittingAmina />
              </>
            ) : (
              <>
                <Hand side={-1} />
                <Hand side={1} />
              </>
            )}
          </>
        )}
        <Ready onReady={() => setReady(true)} />
      </Canvas>
    </div>
  );
}
