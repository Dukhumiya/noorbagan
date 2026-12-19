import { Suspense, useEffect, useState } from "react";

import { canDraw3D, SceneBoundary } from "@/components/SceneHost";

import { getLessonScene, type LessonSceneProps } from "./scene-registry";

/** Shows a lesson scene by name: in 3D when the phone can, as a flat drawing otherwise. */
export function LessonSceneHost({ name, ...props }: { name: string } & LessonSceneProps) {
  const [mode, setMode] = useState<"checking" | "3d" | "flat">("checking");

  useEffect(() => {
    setMode(canDraw3D() ? "3d" : "flat");
  }, []);

  const entry = getLessonScene(name);
  if (!entry || mode === "checking") return null;

  const flat = <entry.Flat {...props} />;
  if (mode === "flat") return flat;

  return (
    <SceneBoundary fallback={flat}>
      <Suspense fallback={null}>
        <entry.Scene {...props} />
      </Suspense>
    </SceneBoundary>
  );
}
