import GardenScene from "@/game/scene/GardenScene";

import type { LessonSceneProps } from "../scene-registry";
import { greetingPoses } from "./greeting-poses";

/** নূর and আমিনা meet in the garden and greet each other. */
export default function GardenGreetingScene({ line }: LessonSceneProps) {
  const poses = greetingPoses(line);
  return <GardenScene view="home" noorPose={poses.noor} aminaPose={poses.amina} />;
}
