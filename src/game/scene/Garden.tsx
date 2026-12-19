import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  Color,
  DoubleSide,
  MeshLambertMaterial,
  Object3D,
  type Group,
  type InstancedMesh,
  type Mesh,
  type MeshBasicMaterial,
} from "three";

import { ITEM_PALETTE, PALETTE } from "../palette";

/** Shared clock for everything that sways; one number the graphics card reads. */
type SwayClock = { value: number };

/**
 * A plain garden material whose instances lean gently from side to side.
 * The sway runs inside the graphics card, so many flowers cost nothing extra each frame.
 */
function swayMaterial(
  key: string,
  clock: SwayClock,
  amount: number,
  /** How far up the shape a point is, 0 at the root and 1 at the tip. */
  lift: string,
  color?: string,
): MeshLambertMaterial {
  const material = new MeshLambertMaterial({ flatShading: true, ...(color ? { color } : {}) });
  material.onBeforeCompile = (shader) => {
    shader.uniforms["uSway"] = clock;
    shader.vertexShader = `uniform float uSway;\n${shader.vertexShader}`.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float swayPhase = instanceMatrix[3].x * 2.1 + instanceMatrix[3].z * 1.7;
        transformed.x += sin(uSway * 1.2 + swayPhase) * ${amount.toFixed(4)} * ${lift};
      #endif`,
    );
  };
  material.customProgramCacheKey = () => key;
  return material;
}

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

function Tree({
  position,
  scale,
  crown,
}: {
  position: [number, number];
  scale: number;
  crown: (group: Group | null) => void;
}) {
  return (
    <group position={[position[0], 0, position[1]]} scale={scale}>
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.1, 0.15, 0.9, 7]} />
        <meshLambertMaterial color={PALETTE.trunk} flatShading />
      </mesh>
      {/* The crown turns around the top of the trunk, so the whole canopy sways as one. */}
      <group ref={crown} position={[0, 0.9, 0]}>
        <mesh position={[0, 0.35, 0]}>
          <icosahedronGeometry args={[0.7, 1]} />
          <meshLambertMaterial color={PALETTE.leaf} flatShading />
        </mesh>
        <mesh position={[0.3, 0.85, 0.1]}>
          <icosahedronGeometry args={[0.45, 1]} />
          <meshLambertMaterial color={PALETTE.leafLight} flatShading />
        </mesh>
      </group>
    </group>
  );
}

const FLOWER_COUNT = 46;
const TUFT_COUNT = 90;

function Flowers({ clock }: { clock: SwayClock }) {
  const heads = useRef<InstancedMesh>(null);
  const stems = useRef<InstancedMesh>(null);
  const headMaterial = useMemo(() => swayMaterial("sway-head", clock, 0.022, "1.0"), [clock]);
  const stemMaterial = useMemo(
    () => swayMaterial("sway-stem", clock, 0.022, "(position.y + 0.5)", PALETTE.grassDark),
    [clock],
  );
  useEffect(
    () => () => {
      headMaterial.dispose();
      stemMaterial.dispose();
    },
    [headMaterial, stemMaterial],
  );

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
      <instancedMesh
        ref={heads}
        args={[undefined, headMaterial, FLOWER_COUNT]}
        frustumCulled={false}
      >
        <icosahedronGeometry args={[0.065, 0]} />
      </instancedMesh>
      <instancedMesh
        ref={stems}
        args={[undefined, stemMaterial, FLOWER_COUNT]}
        frustumCulled={false}
      >
        <cylinderGeometry args={[0.012, 0.012, 1, 4]} />
      </instancedMesh>
    </>
  );
}

function GrassTufts({ clock }: { clock: SwayClock }) {
  const tufts = useRef<InstancedMesh>(null);
  const material = useMemo(
    () => swayMaterial("sway-tuft", clock, 0.018, "(position.y / 0.14 + 0.5)", PALETTE.grassDark),
    [clock],
  );
  useEffect(() => () => material.dispose(), [material]);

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
    <instancedMesh ref={tufts} args={[undefined, material, TUFT_COUNT]} frustumCulled={false}>
      <coneGeometry args={[0.07, 0.14, 4]} />
    </instancedMesh>
  );
}

const BIRDS = [
  { x: 0, y: 0, z: 0, beat: 0 },
  { x: -1.3, y: 0.45, z: -0.8, beat: 1.4 },
  { x: -2.4, y: -0.25, z: 0.6, beat: 2.6 },
] as const;
const RIPPLES = [0, 1, 2] as const;
const BUSHES = [
  [-2.2, -1.2, 0.42],
  [3.2, 0.4, 0.36],
  [-3.3, 1.0, 0.4],
  [1.5, -4.6, 0.46],
] as const;

// Feel of the living garden. Everything is slow: nothing flashes or loops quickly.
const CROWN_SWAY = 0.03;
const BUSH_SWAY = 0.022;
const BIRD_SPEED = 0.35;
const BIRD_LAP = 26;
const WING_BEAT = 3;
const RIPPLE_SPEED = 0.15;

interface GardenProps {
  /** Reduce motion: nothing sways, the birds rest and the pond is still. */
  still?: boolean;
  /** Cloud colour for this hour. */
  cloud?: string;
  /** 0 by day, 1 at night; the birds are away at night. */
  night?: number;
}

/** The low-poly garden: grass, a path, trees, flowers, a small pond and far hills. */
export function Garden({ still = false, cloud = PALETTE.cloud, night = 0 }: GardenProps) {
  const clock = useMemo<SwayClock>(() => ({ value: 0 }), []);
  const crowns = useRef<(Group | null)[]>([]);
  const bushes = useRef<(Mesh | null)[]>([]);
  const flock = useRef<Group>(null);
  const wings = useRef<(Group | null)[]>([]);
  const ripples = useRef<(Mesh | null)[]>([]);

  // One stepper moves everything that lives in the garden.
  useFrame((state) => {
    const t = still ? 0 : state.clock.elapsedTime;
    clock.value = t;
    crowns.current.forEach((crown, index) => {
      if (!crown) return;
      crown.rotation.z = Math.sin(t * 0.7 + index * 1.3) * CROWN_SWAY;
      crown.rotation.x = Math.sin(t * 0.5 + index) * CROWN_SWAY * 0.6;
    });
    bushes.current.forEach((bush, index) => {
      if (bush) bush.rotation.z = Math.sin(t * 0.9 + index * 2) * BUSH_SWAY;
    });
    if (flock.current) {
      flock.current.visible = !still && night < 0.5;
      flock.current.position.set(
        -6.5 + ((t * BIRD_SPEED) % BIRD_LAP),
        5 + Math.sin(t * 0.4) * 0.25,
        -9,
      );
    }
    wings.current.forEach((wing, index) => {
      if (!wing) return;
      const bird = BIRDS[Math.floor(index / 2)];
      const side = index % 2 === 0 ? 1 : -1;
      wing.rotation.x = side * Math.sin(t * WING_BEAT + (bird?.beat ?? 0)) * 0.55;
    });
    ripples.current.forEach((ring, index) => {
      if (!ring) return;
      // Each ring widens from the middle of the pond and fades as it goes.
      const life = still ? (index + 1) / 4 : (t * RIPPLE_SPEED + index / RIPPLES.length) % 1;
      ring.scale.setScalar(1 + life * 4.2);
      (ring.material as MeshBasicMaterial).opacity =
        0.5 * (1 - life) * Math.min(1, life * 6) * (1 - night * 0.5);
    });
  });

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

      {/* Slow rings on the pond */}
      {RIPPLES.map((ring) => (
        <mesh
          key={ring}
          ref={(mesh) => {
            ripples.current[ring] = mesh;
          }}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[POND[0], 0.02, POND[1]]}
        >
          <ringGeometry args={[0.17, 0.21, 24]} />
          <meshBasicMaterial
            color="#ffffff"
            transparent
            opacity={0}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-3}
            polygonOffsetUnits={-3}
          />
        </mesh>
      ))}

      {TREES.map((tree, index) => (
        <Tree
          key={tree.position.join(",")}
          {...tree}
          crown={(group) => {
            crowns.current[index] = group;
          }}
        />
      ))}

      {/* Three small birds cross the sky slowly. Plain shapes: no faces. */}
      <group ref={flock} scale={1.5}>
        {BIRDS.map((bird, index) => (
          <group key={bird.beat} position={[bird.x, bird.y, bird.z]}>
            <mesh rotation={[0, 0, -Math.PI / 2]}>
              <coneGeometry args={[0.06, 0.26, 5]} />
              <meshLambertMaterial color={ITEM_PALETTE.bird} flatShading />
            </mesh>
            {([1, -1] as const).map((side, wing) => (
              <group
                key={side}
                ref={(group) => {
                  wings.current[index * 2 + wing] = group;
                }}
              >
                <mesh position={[0, 0, side * 0.13]} rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[0.14, 0.26]} />
                  <meshLambertMaterial color={ITEM_PALETTE.birdWing} side={DoubleSide} />
                </mesh>
              </group>
            ))}
          </group>
        ))}
      </group>

      {/* Bushes and stones */}
      {BUSHES.map(([x, z, size], index) => (
        <mesh
          key={`${x}${z}`}
          ref={(mesh) => {
            bushes.current[index] = mesh;
          }}
          position={[x, size * 0.55, z]}
          scale={[1.25, 0.8, 1]}
        >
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
          <meshBasicMaterial color={cloud} />
        </mesh>
      ))}

      <Flowers clock={clock} />
      <GrassTufts clock={clock} />
    </group>
  );
}
