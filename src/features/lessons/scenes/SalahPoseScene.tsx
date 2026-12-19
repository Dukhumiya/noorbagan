import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { Quaternion, Vector3, type Object3D } from "three";

import { MASJID_PALETTE, PALETTE } from "@/game/palette";
import type { CharacterVariant } from "@/game/poses";
import {
  SALAH_HAND_SPREAD,
  SALAH_JOINTS,
  SALAH_POSE_POINTS,
  SALAH_REST,
  salahTurn,
  type SalahJoint,
  type SalahPoseId,
  type SalahTurn,
} from "@/game/salah-poses";
import { childColorHex } from "@/lib/family/child-rules";
import { useReducedMotion } from "@/lib/use-reduced-motion";

import type { LessonSceneProps } from "../scene-registry";

/** How quickly the figure settles into a posture: slow, so each movement can be followed. */
const SETTLE = 2.4;
/** The camera walks once around the child in about 35 seconds. */
const ORBIT_SPEED = 0.18;
const ORBIT_RADIUS = 3.7;
const HEAD_TURN = 1.1;
const TARGET: [number, number, number] = [0.08, 0.55, 0];

const UP = new Vector3(0, 1, 0);
const DIR = new Vector3();
const TURN = new Quaternion();

type P3 = [number, number, number];

/** Stretches a unit-tall limb from `a` to `b`. */
function place(node: Object3D | null | undefined, a: P3, b: P3): void {
  if (!node) return;
  node.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  DIR.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const length = DIR.length() || 0.001;
  node.scale.set(1, length, 1);
  node.quaternion.setFromUnitVectors(UP, DIR.divideScalar(length));
}

function turnAngle(turn: SalahTurn): number {
  // The child faces +x, so its right side is +z.
  return turn === "right" ? -HEAD_TURN : turn === "left" ? HEAD_TURN : 0;
}

/**
 * A faceless child that moves slowly into a salah posture. The head is a plain shape with
 * no eyes, nose, mouth or eyebrows.
 */
function Figure({
  pose,
  turn,
  variant,
  cloth,
  still,
}: {
  pose: SalahPoseId;
  turn: SalahTurn;
  variant: CharacterVariant;
  cloth: string;
  still: boolean;
}) {
  const current = useMemo(() => {
    const start = still ? pose : SALAH_REST;
    const points = {} as Record<SalahJoint, [number, number]>;
    for (const joint of SALAH_JOINTS) {
      const point = SALAH_POSE_POINTS[start][joint];
      points[joint] = [point[0], point[1]];
    }
    return { points, spread: SALAH_HAND_SPREAD[start], turn: 0 };
    // Only the first posture decides where the figure starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const nodes = useRef<Record<string, Object3D | null>>({});
  const node = (name: string) => (value: Object3D | null) => {
    nodes.current[name] = value;
  };
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    invalidate();
  }, [invalidate, pose, turn, variant, cloth]);

  const noor = variant === "noor";
  const legs = noor ? ([-0.085, 0.085] as const) : ([0] as const);

  useFrame((state, delta) => {
    const k = still ? 1 : 1 - Math.exp(-SETTLE * Math.min(delta, 0.05));
    const target = SALAH_POSE_POINTS[pose];
    let gap = 0;
    for (const joint of SALAH_JOINTS) {
      const from = current.points[joint];
      const to = target[joint];
      const dx = to[0] - from[0];
      const dy = to[1] - from[1];
      gap = Math.max(gap, Math.abs(dx), Math.abs(dy));
      from[0] += dx * k;
      from[1] += dy * k;
    }
    const spreadGap = SALAH_HAND_SPREAD[pose] - current.spread;
    const turnGap = turnAngle(turn) - current.turn;
    current.spread += spreadGap * k;
    current.turn += turnGap * k;
    if (Math.max(gap, Math.abs(spreadGap), Math.abs(turnGap)) > 0.002) state.invalidate();

    const p = current.points;
    const n = nodes.current;
    const flat = (joint: SalahJoint, z: number): P3 => [p[joint][0], p[joint][1], z];
    place(n["torso"], flat("hip", 0), flat("shoulder", 0));
    n["hips"]?.position.set(p.hip[0], p.hip[1], 0);
    n["shoulders"]?.position.set(p.shoulder[0], p.shoulder[1], 0);
    legs.forEach((z, index) => {
      place(n[`thigh${index}`], flat("hip", z), flat("knee", z));
      place(n[`shin${index}`], flat("knee", z), flat("ankle", z));
      place(n[`foot${index}`], flat("ankle", z), flat("toe", z));
    });
    ([-1, 1] as const).forEach((side) => {
      const elbowZ = side * Math.max(current.spread, 0.16);
      place(n[`upper${side}`], flat("shoulder", side * 0.19), flat("elbow", elbowZ));
      place(n[`fore${side}`], flat("elbow", elbowZ), flat("hand", side * current.spread));
      n[`hand${side}`]?.position.set(p.hand[0], p.hand[1], side * current.spread);
    });
    const head = n["head"];
    if (head) {
      head.position.set(p.head[0], p.head[1], 0);
      DIR.set(p.head[0] - p.shoulder[0], p.head[1] - p.shoulder[1], 0).normalize();
      head.quaternion.setFromUnitVectors(UP, DIR);
      head.quaternion.multiply(TURN.setFromAxisAngle(UP, current.turn));
    }
  });

  const clothMaterial = <meshLambertMaterial color={cloth} flatShading />;
  return (
    <group position={[0, 0.03, 0]}>
      <mesh ref={node("torso")}>
        <cylinderGeometry args={[0.135, 0.175, 1, 10]} />
        {clothMaterial}
      </mesh>
      <mesh ref={node("hips")}>
        <sphereGeometry args={[noor ? 0.17 : 0.2, 10, 8]} />
        {clothMaterial}
      </mesh>
      <mesh ref={node("shoulders")} scale={[1, 1, 1.35]}>
        <sphereGeometry args={[noor ? 0.14 : 0.17, 10, 8]} />
        <meshLambertMaterial color={noor ? cloth : PALETTE.aminaHijab} flatShading />
      </mesh>
      {legs.map((z, index) => (
        <group key={z}>
          <mesh ref={node(`thigh${index}`)}>
            <cylinderGeometry args={noor ? [0.09, 0.085, 1, 8] : [0.19, 0.2, 1, 10]} />
            {clothMaterial}
          </mesh>
          <mesh ref={node(`shin${index}`)}>
            <cylinderGeometry args={noor ? [0.065, 0.055, 1, 8] : [0.2, 0.17, 1, 10]} />
            <meshLambertMaterial color={noor ? PALETTE.noorTrousers : cloth} flatShading />
          </mesh>
          <mesh ref={node(`foot${index}`)}>
            <cylinderGeometry args={[0.04, 0.045, 1, 6]} />
            <meshLambertMaterial color={PALETTE.skin} flatShading />
          </mesh>
        </group>
      ))}
      {([-1, 1] as const).map((side) => (
        <group key={side}>
          <mesh ref={node(`upper${side}`)}>
            <cylinderGeometry args={[0.06, 0.055, 1, 8]} />
            {clothMaterial}
          </mesh>
          <mesh ref={node(`fore${side}`)}>
            <cylinderGeometry args={[0.055, 0.05, 1, 8]} />
            {clothMaterial}
          </mesh>
          <mesh ref={node(`hand${side}`)}>
            <sphereGeometry args={[0.058, 8, 6]} />
            <meshLambertMaterial color={PALETTE.skin} flatShading />
          </mesh>
        </group>
      ))}
      <group ref={node("head")}>
        {noor ? (
          <>
            <mesh position={[0.02, 0, 0]} scale={[1.08, 1, 0.95]}>
              <sphereGeometry args={[0.13, 20, 14]} />
              <meshLambertMaterial color={PALETTE.skin} />
            </mesh>
            <mesh position={[0, 0.115, 0]}>
              <cylinderGeometry args={[0.095, 0.11, 0.07, 12]} />
              <meshLambertMaterial color={PALETTE.noorTupi} flatShading />
            </mesh>
          </>
        ) : (
          <>
            <mesh position={[-0.015, 0.005, 0]}>
              <sphereGeometry args={[0.155, 20, 14]} />
              <meshLambertMaterial color={PALETTE.aminaHijab} />
            </mesh>
            <mesh position={[0.065, -0.005, 0]} scale={[0.75, 0.95, 0.85]}>
              <sphereGeometry args={[0.115, 18, 12]} />
              <meshLambertMaterial color={PALETTE.skin} />
            </mesh>
          </>
        )}
      </group>
    </group>
  );
}

/** Walks the camera slowly around the child; under reduce motion it stays at one clear angle. */
function Orbit({ still, onReady }: { still: boolean; onReady: () => void }) {
  const frames = useRef(0);
  const angle = useRef(0.5);
  useFrame((state, delta) => {
    if (!still) angle.current += Math.min(delta, 0.05) * ORBIT_SPEED;
    state.camera.position.set(
      TARGET[0] + Math.sin(angle.current) * ORBIT_RADIUS,
      1.25,
      Math.cos(angle.current) * ORBIT_RADIUS,
    );
    state.camera.lookAt(TARGET[0], TARGET[1], TARGET[2]);
    frames.current += 1;
    if (frames.current === 2) onReady();
    else if (frames.current < 2) state.invalidate();
  });
  return null;
}

/** One faceless child shows one salah posture on a prayer mat while the camera circles. */
export default function SalahPoseScene({
  line,
  posture = "qiyam",
  character = "noor",
  color = "leaf",
}: LessonSceneProps) {
  const still = useReducedMotion();
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const changed = () => setVisible(document.visibilityState === "visible");
    changed();
    document.addEventListener("visibilitychange", changed);
    return () => document.removeEventListener("visibilitychange", changed);
  }, []);
  return (
    <div
      className="h-full w-full"
      data-scene-ready={ready ? "true" : undefined}
      data-posture={posture}
      role="img"
      aria-label="সালাতের ভঙ্গি"
    >
      <Canvas
        flat
        frameloop={!visible ? "never" : still ? "demand" : "always"}
        dpr={[1, 1.5]}
        camera={{ position: [1.5, 1.15, 2.7], fov: 40, near: 0.5, far: 30 }}
        gl={{ alpha: true, powerPreference: "low-power" }}
      >
        <hemisphereLight args={["#ffffff", PALETTE.grass, 1.7]} />
        <directionalLight position={[3, 6, 4]} intensity={1.5} />
        <Orbit still={still} onReady={() => setReady(true)} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[6, 24]} />
          <meshLambertMaterial color={PALETTE.grass} />
        </mesh>
        <mesh position={[0.08, 0.015, 0]}>
          <boxGeometry args={[1.5, 0.03, 0.7]} />
          <meshLambertMaterial color={MASJID_PALETTE.prayerMat} flatShading />
        </mesh>
        <mesh position={[-0.6, 0.02, 0]}>
          <boxGeometry args={[0.12, 0.032, 0.7]} />
          <meshLambertMaterial color={MASJID_PALETTE.prayerMatEdge} flatShading />
        </mesh>
        <Figure
          pose={posture}
          turn={salahTurn(posture, line)}
          variant={character}
          cloth={childColorHex(color)}
          still={still}
        />
      </Canvas>
    </div>
  );
}
