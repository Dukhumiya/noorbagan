import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { Group } from "three";

import { ITEM_PALETTE, MASJID_PALETTE } from "../palette";
import { Birds } from "./GardenItems";

/** A piece that has just been built rises gently out of the ground, once. */
function Piece({ rise, children }: { rise: boolean; children: ReactNode }) {
  const group = useRef<Group>(null);
  const progress = useRef(rise ? 0 : 1);
  useLayoutEffect(() => {
    if (group.current) group.current.scale.y = rise ? 0.02 : 1;
  }, [rise]);
  useFrame((state, delta) => {
    if (progress.current >= 1 || !group.current) return;
    progress.current = Math.min(1, progress.current + Math.min(delta, 0.05) / 1.6);
    const k = progress.current;
    group.current.scale.y = 0.02 + 0.98 * (k * k * (3 - 2 * k));
    state.invalidate();
  });
  return <group ref={group}>{children}</group>;
}

const wall = <meshLambertMaterial color={MASJID_PALETTE.wall} flatShading />;

/**
 * A small Bangladeshi village masjid from simple shapes, about 2.6 wide, its open front
 * towards +z. `count` pieces stand, in the order the masjid grows; with `rise`, the newest
 * one grows in.
 */
export function MasjidModel({ count, rise = false }: { count: number; rise?: boolean }) {
  const piece = (number: number, children: ReactNode) =>
    count >= number ? (
      <Piece key={number} rise={rise && count === number}>
        {children}
      </Piece>
    ) : null;
  return (
    <group>
      {piece(
        1,
        <mesh position={[0, 0.07, 0]}>
          <boxGeometry args={[2.6, 0.14, 2.4]} />
          <meshLambertMaterial color={MASJID_PALETTE.floor} flatShading />
        </mesh>,
      )}
      {piece(
        2,
        <>
          <mesh position={[0, 0.59, -0.95]}>
            <boxGeometry args={[2.2, 0.9, 0.1]} />
            {wall}
          </mesh>
          {([-1, 1] as const).map((side) => (
            <group key={side}>
              <mesh position={[side * 1.05, 0.59, -0.2]}>
                <boxGeometry args={[0.1, 0.9, 1.5]} />
                {wall}
              </mesh>
              <mesh position={[side * 0.8, 0.59, 0.5]}>
                <boxGeometry args={[0.6, 0.9, 0.1]} />
                {wall}
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.95, 0.5]}>
            <boxGeometry args={[1, 0.18, 0.1]} />
            <meshLambertMaterial color={MASJID_PALETTE.trim} flatShading />
          </mesh>
        </>,
      )}
      {piece(
        3,
        <>
          <mesh position={[0, 0.52, -1.0]}>
            <cylinderGeometry args={[0.28, 0.28, 0.76, 10]} />
            <meshLambertMaterial color={MASJID_PALETTE.mihrab} flatShading />
          </mesh>
          <mesh position={[0, 0.9, -1.0]}>
            <sphereGeometry args={[0.28, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshLambertMaterial color={MASJID_PALETTE.trim} flatShading />
          </mesh>
        </>,
      )}
      {piece(
        4,
        <>
          <mesh position={[0, 1.08, -0.2]}>
            <boxGeometry args={[2.4, 0.08, 1.7]} />
            <meshLambertMaterial color={MASJID_PALETTE.trim} flatShading />
          </mesh>
          <mesh position={[0, 1.12, -0.25]}>
            <sphereGeometry args={[0.58, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshLambertMaterial color={MASJID_PALETTE.dome} flatShading />
          </mesh>
          <mesh position={[0, 1.76, -0.25]}>
            <sphereGeometry args={[0.06, 8, 6]} />
            <meshLambertMaterial color={ITEM_PALETTE.gold} flatShading />
          </mesh>
        </>,
      )}
      {piece(
        5,
        <group position={[1.12, 0.14, 0.98]}>
          <mesh position={[0, 0.95, 0]}>
            <cylinderGeometry args={[0.13, 0.17, 1.9, 10]} />
            {wall}
          </mesh>
          <mesh position={[0, 1.6, 0]}>
            <cylinderGeometry args={[0.22, 0.22, 0.06, 10]} />
            <meshLambertMaterial color={MASJID_PALETTE.trim} flatShading />
          </mesh>
          <mesh position={[0, 2.06, 0]}>
            <coneGeometry args={[0.17, 0.32, 10]} />
            <meshLambertMaterial color={MASJID_PALETTE.dome} flatShading />
          </mesh>
        </group>,
      )}
      {piece(
        6,
        <>
          {MASJID_PALETTE.mats.map((color, index) => (
            <group key={color}>
              <mesh position={[(index - 1) * 0.6, 0.15, -0.2]}>
                <boxGeometry args={[0.45, 0.02, 0.9]} />
                <meshLambertMaterial color={color} flatShading />
              </mesh>
              <mesh position={[(index - 1) * 0.6, 0.15, 0.86]}>
                <boxGeometry args={[0.42, 0.02, 0.5]} />
                <meshLambertMaterial color={color} flatShading />
              </mesh>
            </group>
          ))}
        </>,
      )}
      {piece(
        7,
        <>
          <mesh position={[0, 0.82, 0.58]}>
            <cylinderGeometry args={[0.01, 0.01, 0.12, 4]} />
            <meshLambertMaterial color={ITEM_PALETTE.lanternPost} />
          </mesh>
          <mesh position={[0, 0.7, 0.58]}>
            <boxGeometry args={[0.13, 0.16, 0.13]} />
            <meshBasicMaterial color={ITEM_PALETTE.lanternGlass} />
          </mesh>
        </>,
      )}
      {count >= 8 ? (
        <group position={[0, 0.9, -0.2]}>
          <Birds />
        </group>
      ) : null}
    </group>
  );
}
