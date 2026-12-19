import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from "react";

import { Garden2D } from "@/game/flat/Garden2D";
import type { GardenSceneProps } from "@/game/scene/GardenScene";

// The 3D garden is loaded in the browser only, and only when the phone can draw it.
const GardenScene = lazy(() => import("@/game/scene/GardenScene"));

export function canDraw3D(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Shows the garden in 3D, or as a flat drawing when 3D is not available. */
export function SceneHost(props: GardenSceneProps) {
  const [mode, setMode] = useState<"checking" | "3d" | "flat">("checking");

  useEffect(() => {
    setMode(canDraw3D() ? "3d" : "flat");
  }, []);

  const flat = (
    <Garden2D
      welcome={props.view === "welcome"}
      noorPose={props.noorPose}
      aminaPose={props.aminaPose}
      items={props.items ?? []}
      night={props.sky?.night ?? 0}
      {...(props.onTapNoor ? { onTapNoor: props.onTapNoor } : {})}
      {...(props.onTapAmina ? { onTapAmina: props.onTapAmina } : {})}
    />
  );

  if (mode === "checking") return null;
  if (mode === "flat") return flat;

  return (
    <SceneBoundary fallback={flat}>
      <Suspense fallback={null}>
        <GardenScene {...props} />
      </Suspense>
    </SceneBoundary>
  );
}
