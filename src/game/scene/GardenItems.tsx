import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";

import { MASJID_HEIGHT, type GardenPlacement, type SlotItemId } from "../garden-items";
import { ITEM_PALETTE, PALETTE } from "../palette";
import { MasjidModel } from "./Masjid";

function MangoTree() {
  return (
    <group>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.09, 0.14, 1, 7]} />
        <meshLambertMaterial color={PALETTE.trunk} flatShading />
      </mesh>
      <mesh position={[0, 1.3, 0]} scale={[1.15, 0.9, 1.15]}>
        <icosahedronGeometry args={[0.62, 1]} />
        <meshLambertMaterial color={ITEM_PALETTE.mangoLeaf} flatShading />
      </mesh>
      {(
        [
          [0.42, 0.98, 0.34],
          [-0.4, 1.02, 0.36],
          [0.05, 0.86, 0.58],
          [-0.12, 1.25, 0.66],
          [0.5, 1.32, 0.3],
        ] as const
      ).map(([x, y, z]) => (
        <mesh key={`${x}${y}`} position={[x, y, z]} scale={[0.8, 1.15, 0.8]}>
          <sphereGeometry args={[0.09, 7, 5]} />
          <meshLambertMaterial color={ITEM_PALETTE.mango} flatShading />
        </mesh>
      ))}
    </group>
  );
}

function FlowerBed() {
  return (
    <group>
      <mesh position={[0, 0.05, 0]} scale={[1, 0.22, 0.7]}>
        <sphereGeometry args={[0.55, 12, 6]} />
        <meshLambertMaterial color={ITEM_PALETTE.soil} flatShading />
      </mesh>
      {(
        [
          [-0.3, 0.02, 0],
          [-0.1, 0.16, 1],
          [0.12, -0.12, 3],
          [0.32, 0.08, 4],
          [0, -0.02, 0],
          [-0.2, -0.16, 1],
          [0.2, 0.2, 4],
        ] as const
      ).map(([x, z, tone]) => (
        <group key={`${x}${z}`} position={[x, 0, z]}>
          <mesh position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.26, 4]} />
            <meshLambertMaterial color={PALETTE.grassDark} />
          </mesh>
          <mesh position={[0, 0.38, 0]}>
            <icosahedronGeometry args={[0.085, 0]} />
            <meshLambertMaterial color={PALETTE.flowers[tone] ?? "#ffffff"} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Fountain() {
  return (
    <group>
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.5, 0.56, 0.2, 14]} />
        <meshLambertMaterial color={ITEM_PALETTE.stone} flatShading />
      </mesh>
      <mesh position={[0, 0.215, 0]}>
        <cylinderGeometry args={[0.42, 0.42, 0.03, 14]} />
        <meshLambertMaterial color={ITEM_PALETTE.water} />
      </mesh>
      <mesh position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.07, 0.1, 0.4, 8]} />
        <meshLambertMaterial color={ITEM_PALETTE.stone} flatShading />
      </mesh>
      <mesh position={[0, 0.61, 0]}>
        <cylinderGeometry args={[0.22, 0.1, 0.07, 10]} />
        <meshLambertMaterial color={ITEM_PALETTE.stone} flatShading />
      </mesh>
      <mesh position={[0, 0.72, 0]} scale={[1, 1.5, 1]}>
        <sphereGeometry args={[0.08, 8, 6]} />
        <meshLambertMaterial color={ITEM_PALETTE.water} />
      </mesh>
    </group>
  );
}

const BIRD_ANGLES = [0, 2.1, 4.2] as const;

/** Three small birds that circle slowly. Their heads are plain shapes with no faces. */
export function Birds() {
  const flock = useRef<Group>(null);
  useFrame((state) => {
    if (!flock.current) return;
    flock.current.rotation.y = state.clock.elapsedTime * 0.5;
    flock.current.position.y = 1.5 + Math.sin(state.clock.elapsedTime * 1.3) * 0.08;
  });
  return (
    <group ref={flock} position={[0, 1.5, 0]}>
      {BIRD_ANGLES.map((angle, index) => (
        <group
          key={angle}
          position={[Math.cos(angle) * 0.5, index * 0.14, Math.sin(angle) * 0.5]}
          rotation={[0, -angle, 0]}
        >
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.07, 0.24, 6]} />
            <meshLambertMaterial color={ITEM_PALETTE.bird} flatShading />
          </mesh>
          <mesh scale={[1, 0.12, 0.45]}>
            <boxGeometry args={[0.36, 0.1, 0.2]} />
            <meshLambertMaterial color={ITEM_PALETTE.birdWing} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Lantern() {
  return (
    <group>
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.035, 0.05, 0.9, 6]} />
        <meshLambertMaterial color={ITEM_PALETTE.lanternPost} flatShading />
      </mesh>
      <mesh position={[0, 1.02, 0]}>
        <boxGeometry args={[0.22, 0.26, 0.22]} />
        <meshBasicMaterial color={ITEM_PALETTE.lanternGlass} />
      </mesh>
      <mesh position={[0, 1.21, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.21, 0.14, 4]} />
        <meshLambertMaterial color={ITEM_PALETTE.lanternPost} flatShading />
      </mesh>
    </group>
  );
}

const MODELS: Record<SlotItemId, () => React.JSX.Element> = {
  mango_tree: MangoTree,
  flower_bed: FlowerBed,
  fountain: Fountain,
  birds: Birds,
  lantern: Lantern,
};

/** The golden glow of a confirmed mission: a gold ring on the grass and a soft halo. */
function GoldenGlow() {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[0.62, 0.78, 24]} />
        <meshBasicMaterial
          color={ITEM_PALETTE.gold}
          polygonOffset
          polygonOffsetFactor={-3}
          polygonOffsetUnits={-3}
        />
      </mesh>
      <mesh position={[0, 0.7, 0]} scale={[1, 1.15, 1]}>
        <sphereGeometry args={[0.75, 14, 10]} />
        <meshBasicMaterial color={ITEM_PALETTE.gold} transparent opacity={0.2} depthWrite={false} />
      </mesh>
    </>
  );
}

/** The rewards a child has earned, each on its own spot in the garden. */
export function GardenItems({ items }: { items: readonly GardenPlacement[] }) {
  return (
    <>
      {items.map((placement) => {
        if (placement.item === "masjid_piece") {
          return (
            <group key={placement.lessonId} position={[placement.x, MASJID_HEIGHT, placement.z]}>
              <group>
                <MasjidModel count={placement.pieces ?? 0} />
              </group>
              {placement.golden ? (
                <group scale={2}>
                  <GoldenGlow />
                </group>
              ) : null}
            </group>
          );
        }
        const Model = MODELS[placement.item];
        return (
          <group key={placement.lessonId} position={[placement.x, 0, placement.z]}>
            <Model />
            {placement.golden ? <GoldenGlow /> : null}
          </group>
        );
      })}
    </>
  );
}
