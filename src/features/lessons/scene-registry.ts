import { createElement, lazy, type ComponentType, type LazyExoticComponent } from "react";

import { MealSceneFlat } from "./scenes/MealSceneFlat";

import { NoorStretchFlat } from "./scenes/NoorStretchFlat";
import { GardenGreetingFlat } from "./scenes/GardenGreetingFlat";
import { WuduGhatFlat } from "./scenes/WuduGhatFlat";
import { MasjidBuildFlat } from "./scenes/MasjidBuildFlat";
import { SalahPoseFlat } from "./scenes/SalahPoseFlat";

import type { ChildColor } from "@/lib/family/child-rules";
import type { CharacterVariant } from "@/game/poses";
import type { SalahPoseId } from "@/game/salah-poses";
import type { WuduPart } from "./wudu-rules";

export interface WuduSceneItem {
  id: string;
  part: WuduPart;
  label_bn: string;
}

export interface WuduSceneState {
  items: readonly WuduSceneItem[];
  highlightedPart: WuduPart | null;
  water: number;
  waterCapacity: number;
  pourKey: number;
  pouringPart: WuduPart | null;
  onPartTap: (part: WuduPart) => void;
}

/** What every lesson scene receives: which narration line is being told (0 is the first). */
export interface LessonSceneProps {
  line: number;
  count?: number;
  solved?: boolean;
  /** Wudu lessons pass the per-playthrough character and the profile colour. */
  character?: CharacterVariant;
  color?: ChildColor;
  wudu?: WuduSceneState;
  /** The "salah-pose" scene: which posture the figure shows. */
  posture?: SalahPoseId;
  /** The "masjid-build" scene: how many masjid pieces stand, the newest one just built. */
  pieces?: number;
}

export interface LessonSceneEntry {
  /** The 3D scene, loaded in the browser only when a lesson needs it. */
  Scene: LazyExoticComponent<ComponentType<LessonSceneProps>>;
  /** The flat drawing shown when the phone cannot draw 3D. */
  Flat: ComponentType<LessonSceneProps>;
}

/**
 * Lesson scenes by name. A "watch" step in a lesson file names one of these.
 * To add a scene: put its 3D file (default export) and its flat drawing in ./scenes,
 * then add one line here.
 */
const LESSON_SCENES: Record<string, LessonSceneEntry> = {
  "noor-stretch": { Scene: lazy(() => import("./scenes/NoorStretchScene")), Flat: NoorStretchFlat },
  "wash-hands": {
    Scene: lazy(() => import("./scenes/WashHandsScene")),
    Flat: (props) => createElement(MealSceneFlat, { kind: "wash-hands", ...props }),
  },
  "dining-mat": {
    Scene: lazy(() => import("./scenes/DiningMatScene")),
    Flat: (props) => createElement(MealSceneFlat, { kind: "dining-mat", ...props }),
  },
  "right-hand": {
    Scene: lazy(() => import("./scenes/RightHandScene")),
    Flat: (props) => createElement(MealSceneFlat, { kind: "right-hand", ...props }),
  },
  "garden-greeting": {
    Scene: lazy(() => import("./scenes/GardenGreetingScene")),
    Flat: GardenGreetingFlat,
  },
  "masjid-build": {
    Scene: lazy(() => import("./scenes/MasjidBuildScene")),
    Flat: MasjidBuildFlat,
  },
  "salah-pose": {
    Scene: lazy(() => import("./scenes/SalahPoseScene")),
    Flat: SalahPoseFlat,
  },
  "wudu-ghat": {
    Scene: lazy(() => import("./scenes/WuduGhatScene")),
    Flat: WuduGhatFlat,
  },
};

export function getLessonScene(name: string): LessonSceneEntry | undefined {
  return Object.hasOwn(LESSON_SCENES, name) ? LESSON_SCENES[name] : undefined;
}

export function lessonSceneNames(): string[] {
  return Object.keys(LESSON_SCENES);
}
