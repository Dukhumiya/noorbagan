import { Garden2D } from "@/game/flat/Garden2D";

import { greetingPoses } from "./greeting-poses";

export function GardenGreetingFlat({ line }: { line: number }) {
  const poses = greetingPoses(line);
  return <Garden2D noorPose={poses.noor} aminaPose={poses.amina} />;
}
