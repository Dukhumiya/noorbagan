import { createElement, lazy, type ComponentType, type LazyExoticComponent } from "react";

import { MealSceneFlat } from "./scenes/MealSceneFlat";

import { NoorStretchFlat } from "./scenes/NoorStretchFlat";
import { GardenGreetingFlat } from "./scenes/GardenGreetingFlat";

/** What every lesson scene receives: which narration line is being told (0 is the first). */
export interface LessonSceneProps {
  line: number;
  count?: number;
  solved?: boolean;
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
};

export function getLessonScene(name: string): LessonSceneEntry | undefined {
  return Object.hasOwn(LESSON_SCENES, name) ? LESSON_SCENES[name] : undefined;
}

export function lessonSceneNames(): string[] {
  return Object.keys(LESSON_SCENES);
}
