import { useEffect, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Character } from "@/game/scene/Character";
import { useReducedMotion } from "@/lib/use-reduced-motion";
function Ready({ onReady }: { onReady: () => void }) {
  let frames = 0;
  useFrame((state) => {
    frames++;
    if (frames === 2) onReady();
    else if (frames < 2) state.invalidate();
  });
  return null;
}
export default function NoorStretchScene() {
  const still = useReducedMotion();
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const changed = () => setVisible(document.visibilityState === "visible");
    changed();
    document.addEventListener("visibilitychange", changed);
    return () => document.removeEventListener("visibilitychange", changed);
  }, []);
  return (
    <div
      className="h-full w-full"
      data-scene-ready={ready ? "true" : undefined}
      role="img"
      aria-label="নূর বিশ্রাম নিচ্ছে"
    >
      <Canvas
        flat
        frameloop={!visible ? "never" : still ? "demand" : "always"}
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.9, 3.5], fov: 45, near: 0.5, far: 10 }}
        gl={{ alpha: true, powerPreference: "low-power" }}
      >
        <hemisphereLight intensity={1.8} />
        <directionalLight position={[3, 5, 4]} intensity={1.6} />
        <Ready onReady={() => setReady(true)} />
        <Character
          variant="noor"
          pose="stretch"
          position={[0, -0.65, 0]}
          facing={0}
          still={still}
        />
      </Canvas>
    </div>
  );
}
