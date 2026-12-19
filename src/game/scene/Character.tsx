import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group } from "three";

import { PALETTE } from "../palette";
import {
  easeJoints,
  poseTargets,
  restJoints,
  type CharacterVariant,
  type PoseName,
} from "../poses";

interface CharacterProps {
  variant: CharacterVariant;
  pose: PoseName;
  position: [number, number, number];
  /** Turn around the vertical axis; 0 faces the viewer. */
  facing?: number;
  /** Welcome-only presentation; home keeps its original character. */
  welcome?: boolean;
  /** Offsets the idle sway so the two children do not move in step. */
  phase?: number;
  onTap?: () => void;
}

const SHOULDER_Y = 0.94;
const SHOULDER_X = 0.2;
const UPPER_ARM = 0.26;
const FOREARM = 0.22;

/**
 * A faceless child built from simple shapes.
 * The head is one smooth sphere: it never gets eyes, a nose, a mouth or eyebrows.
 */
export function Character({ variant, pose, position, facing = 0, phase = 0, onTap, welcome = false }: CharacterProps) {
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const head = useRef<Group>(null);
  const armL = useRef<Group>(null);
  const armR = useRef<Group>(null);
  const foreL = useRef<Group>(null);
  const foreR = useRef<Group>(null);
  const joints = useMemo(() => restJoints(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const target = poseTargets(pose, state.clock.elapsedTime + phase);
    easeJoints(joints, target, 1 - Math.exp(-9 * dt));

    if (root.current) root.current.position.y = position[1] + joints.hop;
    if (body.current) body.current.rotation.set(joints.lean, 0, joints.sway);
    if (head.current) head.current.rotation.z = joints.headTilt;
    // The left arm sits at -x and lifts with a negative turn, the right arm with a positive one.
    if (armL.current) armL.current.rotation.set(-joints.armLForward, 0, -joints.armLRaise);
    if (armR.current) armR.current.rotation.set(-joints.armRForward, 0, joints.armRRaise);
    if (foreL.current) foreL.current.rotation.z = -joints.elbowL;
    if (foreR.current) foreR.current.rotation.z = joints.elbowR;
  });

  const isNoor = variant === "noor";
  const sleeve = isNoor ? PALETTE.noorPanjabi : PALETTE.aminaDress;

  const handleTap = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onTap?.();
  };

  const arm = (side: -1 | 1) => (
    <group
      ref={side === -1 ? armL : armR}
      position={[side * SHOULDER_X, SHOULDER_Y, 0]}
    >
      <mesh position={[0, -UPPER_ARM / 2, 0]}>
        <cylinderGeometry args={[0.06, 0.055, UPPER_ARM, 8]} />
        <meshLambertMaterial color={sleeve} flatShading />
      </mesh>
      <group ref={side === -1 ? foreL : foreR} position={[0, -UPPER_ARM, 0]}>
        <mesh position={[0, -FOREARM / 2, 0]}>
          <cylinderGeometry args={[0.055, 0.05, FOREARM, 8]} />
          <meshLambertMaterial color={sleeve} flatShading />
        </mesh>
        <mesh position={[0, -FOREARM - 0.03, 0]}>
          <sphereGeometry args={[0.06, 8, 6]} />
          <meshLambertMaterial color={PALETTE.skin} flatShading />
        </mesh>
      </group>
    </group>
  );

  return (
    <group ref={root} position={position} rotation={[0, facing, 0]} scale={welcome ? 0.7 : 1} onClick={handleTap}>
      <group ref={body}>
        {/* Shoes */}
        {([-1, 1] as const).map((side) => (
          <mesh key={side} position={[side * 0.09, 0.04, 0.04]} scale={[1, 0.6, 1.5]}>
            <sphereGeometry args={[0.075, 8, 6]} />
            <meshLambertMaterial color={PALETTE.shoe} flatShading />
          </mesh>
        ))}

        {isNoor ? (
          <>
            {/* Loose trousers */}
            {([-1, 1] as const).map((side) => (
              <mesh key={side} position={[side * 0.09, 0.24, 0]}>
                <cylinderGeometry args={[0.085, 0.075, 0.4, 8]} />
                <meshLambertMaterial color={PALETTE.noorTrousers} flatShading />
              </mesh>
            ))}
            {/* Panjabi: a long, loose tunic to the knees */}
            <mesh position={[0, 0.69, 0]}>
              <cylinderGeometry args={[0.18, 0.26, 0.66, 12]} />
              <meshLambertMaterial color={PALETTE.noorPanjabi} flatShading />
            </mesh>
          </>
        ) : (
          /* A loose dress down to the ankles */
          <mesh position={[0, 0.54, 0]}>
            <cylinderGeometry args={[0.18, 0.38, 0.92, 14]} />
            <meshLambertMaterial color={PALETTE.aminaDress} flatShading />
          </mesh>
        )}

        {/* Rounded shoulders */}
        <mesh position={[0, 1.0, 0]} scale={[1, 0.55, 0.9]}>
          <sphereGeometry args={[0.2, 12, 8]} />
          <meshLambertMaterial color={isNoor ? PALETTE.noorPanjabi : PALETTE.aminaHijab} flatShading />
        </mesh>

        {arm(-1)}
        {arm(1)}

        <group ref={head} position={[0, 1.02, 0]}>
          {/* The head: smooth and plain, with no facial features */}
          <mesh position={welcome && !isNoor ? [0, 0.22, 0.205] : [0, 0.22, isNoor ? 0 : 0.015]} scale={welcome && !isNoor ? [0.8, 0.95, 0.4] : 1}>
            <sphereGeometry args={[0.21, 24, 18]} />
            <meshLambertMaterial color={PALETTE.skin} />
          </mesh>
          {isNoor ? (
            /* Tupi */
            <mesh position={[0, 0.4, 0]}>
              <cylinderGeometry args={[0.15, 0.17, 0.1, 14]} />
              <meshLambertMaterial color={PALETTE.noorTupi} flatShading />
            </mesh>
          ) : (
            <>
              {/* Hijab: wraps the head and drapes over the shoulders */}
              <mesh position={[0, 0.235, -0.05]} scale={welcome ? [1, 1.08, 1] : 1}>
                <sphereGeometry args={[0.25, 24, 18]} />
                <meshLambertMaterial color={PALETTE.aminaHijab} />
              </mesh>
              <mesh position={welcome ? [0, -0.015, 0] : [0, 0.02, -0.01]} scale={welcome ? [1, 1, 0.8] : 1}>
                <cylinderGeometry args={welcome ? [0.16, 0.34, 0.35, 14] : [0.2, 0.3, 0.26, 14]} />
                <meshLambertMaterial color={PALETTE.aminaHijab} flatShading />
              </mesh>
            </>
          )}
        </group>
      </group>
    </group>
  );
}
