import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, Object3D, type InstancedMesh } from "three";

import { PALETTE } from "../palette";

/** Small seeded random source, so the garden looks the same on every visit. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const POND: [number, number] = [2.3, -2.6];
const POND_RADIUS = 1.25;

/** True where nothing should be planted: the path, the pond and where the children stand. */
function isKeptClear(x: number, z: number): boolean {
  if (Math.abs(x) < 0.75) return true;
  if (Math.hypot(x - POND[0], z - POND[1]) < POND_RADIUS + 0.35) return true;
  return Math.abs(x) < 1.7 && Math.abs(z) < 0.8;
}

const TREES: { position: [number, number]; scale: number }[] = [
  { position: [-2.6, -3.2], scale: 1.25 },
  { position: [-3.8, -0.8], scale: 1 },
  { position: [3.9, -0.6], scale: 1.1 },
  { position: [-1.7, -5.6], scale: 1.4 },
  { position: [1.6, -6.2], scale: 1.3 },
  { position: [4.4, -4.6], scale: 1.2 },
];

function Tree({ position, scale }: { position: [number, number]; scale: number }) {
  return (
    <group position={[position[0], 0, position[1]]} scale={scale}>
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.1, 0.15, 0.9, 7]} />
        <meshLambertMaterial color={PALETTE.trunk} flatShading />
      </mesh>
      <mesh position={[0, 1.25, 0]}>
        <icosahedronGeometry args={[0.7, 1]} />
        <meshLambertMaterial color={PALETTE.leaf} flatShading />
      </mesh>
      <mesh position={[0.3, 1.75, 0.1]}>
        <icosahedronGeometry args={[0.45, 1]} />
        <meshLambertMaterial color={PALETTE.leafLight} flatShading />
      </mesh>
    </group>
  );
}

const FLOWER_COUNT = 46;
const TUFT_COUNT = 90;

function Flowers() {
  const heads = useRef<InstancedMesh>(null);
  const stems = useRef<InstancedMesh>(null);

  const spots = useMemo(() => {
    const random = seeded(7);
    const list: { x: number; z: number; height: number; color: string }[] = [];
    while (list.length < FLOWER_COUNT) {
      const x = (random() - 0.5) * 8;
      const z = 2 - random() * 7;
      if (isKeptClear(x, z)) continue;
      const color = PALETTE.flowers[Math.floor(random() * PALETTE.flowers.length)] ?? "#ffffff";
      list.push({ x, z, height: 0.16 + random() * 0.12, color });
    }
    return list;
  }, []);

  useLayoutEffect(() => {
    const dummy = new Object3D();
    const color = new Color();
    spots.forEach((spot, index) => {
      dummy.position.set(spot.x, spot.height, spot.z);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      heads.current?.setMatrixAt(index, dummy.matrix);
      heads.current?.setColorAt(index, color.set(spot.color));

      dummy.position.set(spot.x, spot.height / 2, spot.z);
      dummy.scale.set(1, spot.height, 1);
      dummy.updateMatrix();
      stems.current?.setMatrixAt(index, dummy.matrix);
    });
    if (heads.current) {
      heads.current.instanceMatrix.needsUpdate = true;
      if (heads.current.instanceColor) heads.current.instanceColor.needsUpdate = true;
    }
    if (stems.current) stems.current.instanceMatrix.needsUpdate = true;
  }, [spots]);

  return (
    <>
      <instancedMesh ref={heads} args={[undefined, undefined, FLOWER_COUNT]} frustumCulled={false}>
        <icosahedronGeometry args={[0.065, 0]} />
        <meshLambertMaterial flatShading />
      </instancedMesh>
      <instancedMesh ref={stems} args={[undefined, undefined, FLOWER_COUNT]} frustumCulled={false}>
        <cylinderGeometry args={[0.012, 0.012, 1, 4]} />
        <meshLambertMaterial color={PALETTE.grassDark} />
      </instancedMesh>
    </>
  );
}

function GrassTufts() {
  const tufts = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    const random = seeded(21);
    const dummy = new Object3D();
    let placed = 0;
    while (placed < TUFT_COUNT) {
      const x = (random() - 0.5) * 9;
      const z = 2.5 - random() * 8;
      if (isKeptClear(x, z)) continue;
      const size = 0.7 + random() * 0.8;
      dummy.position.set(x, 0.06 * size, z);
      dummy.rotation.set(0, random() * Math.PI, 0);
      dummy.scale.setScalar(size);
      dummy.updateMatrix();
      tufts.current?.setMatrixAt(placed, dummy.matrix);
      placed += 1;
    }
    if (tufts.current) tufts.current.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <instancedMesh ref={tufts} args={[undefined, undefined, TUFT_COUNT]} frustumCulled={false}>
      <coneGeometry args={[0.07, 0.14, 4]} />
      <meshLambertMaterial color={PALETTE.grassDark} flatShading />
    </instancedMesh>
  );
}

/** The low-poly garden: grass, a path, trees, flowers, a small pond and far hills. */
export function Garden() {
  return (
    <group>
      {/* Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[16, 40]} />
        <meshLambertMaterial color={PALETTE.grass} />
      </mesh>

      {/* Path: lies on the ground, so it is nudged forward in depth to stop flicker */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -3]}>
        <planeGeometry args={[1.2, 14]} />
        <meshLambertMaterial
          color={PALETTE.path}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>

      {/* Pond with a sandy edge */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[POND[0], 0.006, POND[1]]}>
        <circleGeometry args={[POND_RADIUS + 0.18, 20]} />
        <meshLambertMaterial
          color={PALETTE.pondEdge}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[POND[0], 0.012, POND[1]]}>
        <circleGeometry args={[POND_RADIUS, 20]} />
        <meshLambertMaterial
          color={PALETTE.pond}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>

      {/* Far hills close the horizon */}
      {(
        [
          [-7, -13, 7],
          [2, -15, 8],
          [10, -12, 6],
        ] as const
      ).map(([x, z, size]) => (
        <mesh key={x} position={[x, -0.6, z]} scale={[size, size * 0.42, size * 0.7]}>
          <sphereGeometry args={[1, 14, 8]} />
          <meshLambertMaterial color={PALETTE.hill} flatShading />
        </mesh>
      ))}

      {TREES.map((tree) => (
        <Tree key={tree.position.join(",")} {...tree} />
      ))}

      {/* Bushes and stones */}
      {(
        [
          [-2.2, -1.2, 0.42],
          [3.2, 0.4, 0.36],
          [-3.3, 1.0, 0.4],
          [1.5, -4.6, 0.46],
        ] as const
      ).map(([x, z, size]) => (
        <mesh key={`${x}${z}`} position={[x, size * 0.55, z]} scale={[1.25, 0.8, 1]}>
          <icosahedronGeometry args={[size, 1]} />
          <meshLambertMaterial color={PALETTE.bush} flatShading />
        </mesh>
      ))}
      {(
        [
          [1.25, -1.5, 0.2],
          [3.6, -3.4, 0.26],
          [-1.4, -2.4, 0.16],
        ] as const
      ).map(([x, z, size]) => (
        <mesh key={`${x}${z}`} position={[x, size * 0.45, z]} scale={[1.2, 0.7, 1]}>
          <icosahedronGeometry args={[size, 0]} />
          <meshLambertMaterial color={PALETTE.rock} flatShading />
        </mesh>
      ))}

      {/* Clouds */}
      {(
        [
          [-7, 9.5, -30, 1.6],
          [6, 11, -32, 2],
          [0, 13.5, -34, 1.4],
        ] as const
      ).map(([x, y, z, size]) => (
        <mesh key={x} position={[x, y, z]} scale={[size * 1.8, size * 0.55, size]}>
          <sphereGeometry args={[1, 10, 6]} />
          <meshBasicMaterial color={PALETTE.cloud} />
        </mesh>
      ))}

      <Flowers />
      <GrassTufts />
    </group>
  );
}
