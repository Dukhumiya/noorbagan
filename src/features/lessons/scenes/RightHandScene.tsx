import MealWorld from "./MealWorld";
import type { LessonSceneProps } from "../scene-registry";
export default function RightHandScene(props: LessonSceneProps) {
  return <MealWorld kind="right-hand" {...props} />;
}
