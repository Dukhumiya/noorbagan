import MealWorld from "./MealWorld";
import type { LessonSceneProps } from "../scene-registry";
export default function WashHandsScene(props: LessonSceneProps) {
  return <MealWorld kind="wash-hands" {...props} />;
}
