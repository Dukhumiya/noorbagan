import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";

import { DAY_SKY, type SkyState } from "@/lib/time-of-day";
import { useReducedMotion } from "@/lib/use-reduced-motion";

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
  /** The hour's light. Lessons leave this out and get steady daylight. */
  sky?: SkyState;
  /** True while something covers the garden; it stops drawing until it is seen again. */
  paused?: boolean;
}

/**
 * True while the garden can really be seen: the tab is open, the screen is on and the
 * garden is inside the window. A hidden garden draws nothing and saves the battery.
 */
function useOnScreen(target: React.RefObject<HTMLElement | null>): boolean {
  const [shown, setShown] = useState(true);
  const [awake, setAwake] = useState(() => document.visibilityState === "visible");
  useEffect(() => {
    const onChange = () => setAwake(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onChange);
    const element = target.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      return () => document.removeEventListener("visibilitychange", onChange);
    }
    const watcher = new IntersectionObserver((entries) => {
      const entry = entries.at(-1);
      if (entry) setShown(entry.isIntersecting);
    });
    watcher.observe(element);
    return () => {
      document.removeEventListener("visibilitychange", onChange);
      watcher.disconnect();
    };
  }, [target]);
  return shown && awake;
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
  useFrame((state) => {
    frames.current += 1;
    if (frames.current === 2) onReady();
    // A still garden draws only on demand, so ask for the second frame.
    else if (frames.current < 2) state.invalidate();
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
  sky = DAY_SKY,
  paused = false,
}: GardenSceneProps) {
  const [ready, setReady] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const drawing = useOnScreen(wrapper) && !paused;
  // Still gardens draw only when something changes; hidden gardens do not draw at all.
  const frameloop = drawing ? (still ? "demand" : "always") : "never";

  return (
    <div
      ref={wrapper}
      className="h-full w-full"
      data-scene-ready={ready ? "true" : undefined}
      data-scene-drawing={drawing ? "true" : "false"}
    >
      <Canvas
        flat
        frameloop={frameloop}
        dpr={[1, 1.5]}
        camera={{ fov: 50, near: 0.5, far: 60 }}
        gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      >
        <CameraRig view={view} />
        {/* The same two lights all day; only their colour and strength follow the hour. */}
        <hemisphereLight
          color={sky.hemiSky}
          groundColor={sky.hemiGround}
          intensity={sky.hemiPower}
        />
        <directionalLight position={[4, 8, 5]} intensity={sky.sunPower} color={sky.sunColor} />
        <Garden still={still} cloud={sky.cloud} night={sky.night} />
        {items && items.length > 0 ? <GardenItems items={items} /> : null}
        <Character
          variant="noor"
          pose={noorPose}
          position={[-0.55, 0, 0]}
          facing={view === "welcome" ? 0 : 0.22}
          welcome={view === "welcome"}
          still={still}
          {...(onTapNoor ? { onTap: onTapNoor } : {})}
        />
        <Character
          variant="amina"
          pose={aminaPose}
          position={[0.55, 0, 0]}
          facing={view === "welcome" ? 0 : -0.22}
          welcome={view === "welcome"}
          phase={1.7}
          still={still}
          {...(onTapAmina ? { onTap: onTapAmina } : {})}
        />
        <ReadySignal onReady={() => setReady(true)} />
      </Canvas>
    </div>
  );
}
