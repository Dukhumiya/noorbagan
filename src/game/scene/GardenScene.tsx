import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";

import type { GardenPlacement } from "../garden-items";
import type { PoseName } from "../poses";
import { Character } from "./Character";
import { Garden } from "./Garden";
import { GardenItems } from "./GardenItems";

export interface GardenSceneProps {
  /** "welcome" frames the two children closely; "home" shows the whole garden. */
  view: "welcome" | "home";
  noorPose: PoseName;
  aminaPose: PoseName;
  onTapNoor?: () => void;
  onTapAmina?: () => void;
  /** Rewards the child has earned; they stand in the garden for good. */
  items?: readonly GardenPlacement[];
}

const VIEWS = {
  welcome: { position: [0, 0.85, 5.9], target: [0, 0.85, 0] },
  home: { position: [0, 2.4, 7.8], target: [0, 0.95, -0.5] },
} as const;

function CameraRig({ view }: { view: GardenSceneProps["view"] }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  useEffect(() => {
    const { position, target } = VIEWS[view];
    // Preserve room for both waving children on tall, narrow Welcome screens.
    const distance = view === "welcome"
      ? Math.max(position[2], 2.25 / (2 * Math.tan(25 * Math.PI / 180) * (size.width / size.height)))
      : position[2];
    camera.position.set(position[0], position[1], distance);
    camera.lookAt(target[0], target[1], target[2]);
  }, [camera, view, size.width, size.height]);
  return null;
}

/** Tells the page once the garden has really been drawn. */
function ReadySignal({ onReady }: { onReady: () => void }) {
  const frames = useRef(0);
  useFrame(() => {
    frames.current += 1;
    if (frames.current === 2) onReady();
  });
  return null;
}

/**
 * The 3D garden. Loaded on the client only, through SceneHost.
 * Lighting is kept to one hemisphere light and one directional light, with no shadows,
 * so it stays smooth on low-cost phones.
 */
export default function GardenScene({
  view,
  noorPose,
  aminaPose,
  onTapNoor,
  onTapAmina,
  items,
}: GardenSceneProps) {
  const [ready, setReady] = useState(false);

  return (
    <div className="h-full w-full" data-scene-ready={ready ? "true" : undefined}>
      <Canvas
        flat
        dpr={[1, 1.5]}
        camera={{ fov: 50, near: 0.5, far: 60 }}
        gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      >
        <CameraRig view={view} />
        <hemisphereLight args={["#ffffff", "#dcebc4", 2.1]} />
        <directionalLight position={[4, 8, 5]} intensity={1.5} color="#fff3d6" />
        <Garden />
        {items && items.length > 0 ? <GardenItems items={items} /> : null}
        <Character
          variant="noor"
          pose={noorPose}
          position={[-0.55, 0, 0]}
          facing={view === "welcome" ? 0 : 0.22}
          welcome={view === "welcome"}
          {...(onTapNoor ? { onTap: onTapNoor } : {})}
        />
        <Character
          variant="amina"
          pose={aminaPose}
          position={[0.55, 0, 0]}
          facing={view === "welcome" ? 0 : -0.22}
          welcome={view === "welcome"}
          phase={1.7}
          {...(onTapAmina ? { onTap: onTapAmina } : {})}
        />
        <ReadySignal onReady={() => setReady(true)} />
      </Canvas>
    </div>
  );
}
