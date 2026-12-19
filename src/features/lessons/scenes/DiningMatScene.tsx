import MealWorld from "./MealWorld";
import type { LessonSceneProps } from "../scene-registry";
export default function DiningMatScene(props: LessonSceneProps) {
  return <MealWorld kind="dining-mat" {...props} />;
}
