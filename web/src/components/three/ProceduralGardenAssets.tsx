import React, { useMemo } from 'react';
import * as THREE from 'three';
import type { SceneItem } from '../../api/client';
import { getAssetFootprint } from './GardenCatalog';
import {
  getBarkTextures,
  getFoliageLeafTexture,
  getPoolTileTextures,
  getStoneTextures,
  getStuccoTextures,
  getWaterCausticTexture,
  getWaterRippleBump,
  getWoodTextures,
} from './ProceduralTextures';

interface AssetProps {
  item: SceneItem;
  isSelected: boolean;
  nightGlow?: boolean;
}

interface LeafCardSpec {
  pos: [number, number, number];
  rot: [number, number, number];
  scale: number;
  tint: string;
}

const DECIDUOUS_CARDS: LeafCardSpec[] = [
  { pos: [0, 3.8, 0], rot: [0.35, 0.2, 0.1], scale: 2.1, tint: '#ffffff' },
  { pos: [0, 3.85, 0], rot: [0.25, 1.75, -0.15], scale: 2.05, tint: '#eef6e8' },
  { pos: [0.95, 3.35, 0.48], rot: [0.45, 0.8, 0.25], scale: 1.7, tint: '#f3f9ee' },
  { pos: [0.92, 3.4, 0.45], rot: [-0.3, 2.2, 0.2], scale: 1.65, tint: '#dfeed8' },
  { pos: [-0.95, 3.4, 0.35], rot: [0.4, -0.7, -0.25], scale: 1.68, tint: '#e4f0dc' },
  { pos: [-0.92, 3.42, 0.38], rot: [-0.35, 1.1, -0.2], scale: 1.6, tint: '#ffffff' },
  { pos: [0.4, 3.45, -0.88], rot: [-0.45, 0.4, 0.15], scale: 1.72, tint: '#d9ebd1' },
  { pos: [0.38, 3.48, -0.85], rot: [0.3, 2.0, -0.15], scale: 1.65, tint: '#eef6e8' },
  { pos: [-0.55, 3.3, -0.8], rot: [-0.38, -0.9, 0.2], scale: 1.6, tint: '#d2e5ca' },
  { pos: [-0.52, 3.32, -0.78], rot: [0.28, 0.65, -0.2], scale: 1.55, tint: '#eaf3e4' },
  { pos: [1.22, 2.95, -0.22], rot: [0.55, 1.2, 0.3], scale: 1.38, tint: '#f6fbf2' },
  { pos: [-1.18, 2.98, -0.18], rot: [0.5, -1.1, -0.3], scale: 1.38, tint: '#e7f2e0' },
  { pos: [0.08, 4.3, 0.12], rot: [0.15, 0.5, 0.1], scale: 1.55, tint: '#ffffff' },
  { pos: [0.08, 4.28, 0.12], rot: [-0.2, 2.1, -0.1], scale: 1.5, tint: '#eef6e8' },
  { pos: [-0.28, 2.85, 0.96], rot: [0.58, 0.15, -0.1], scale: 1.35, tint: '#e5f1de' },
  { pos: [0.45, 2.88, 0.92], rot: [0.52, 1.4, 0.18], scale: 1.32, tint: '#f3f9ee' },
  { pos: [0, 3.2, 0], rot: [1.25, 0.4, 0], scale: 2.15, tint: '#dcead4' },
  { pos: [0.55, 3.7, -0.3], rot: [1.1, 1.4, 0.2], scale: 1.65, tint: '#f0f7ea' },
  { pos: [-0.55, 3.65, 0.25], rot: [1.15, -1.2, -0.2], scale: 1.65, tint: '#e3efd9' },
];

const MAPLE_CARDS: LeafCardSpec[] = [
  { pos: [0, 2.55, 0], rot: [1.32, 0.3, 0.05], scale: 1.95, tint: '#ffffff' },
  { pos: [0, 2.6, 0], rot: [1.05, 1.8, -0.08], scale: 1.85, tint: '#f4dada' },
  { pos: [0.92, 2.22, 0.38], rot: [1.38, 0.9, 0.18], scale: 1.5, tint: '#ffecec' },
  { pos: [0.88, 2.26, 0.36], rot: [1.0, 2.4, -0.1], scale: 1.45, tint: '#ebcbcb' },
  { pos: [-0.88, 2.38, -0.25], rot: [1.35, -0.8, -0.18], scale: 1.52, tint: '#e8c4c4' },
  { pos: [-0.84, 2.42, -0.24], rot: [0.98, 1.1, 0.1], scale: 1.45, tint: '#ffffff' },
  { pos: [0.18, 2.9, -0.45], rot: [1.28, 0.5, 0.08], scale: 1.38, tint: '#ffe8e8' },
  { pos: [-0.36, 1.96, 0.68], rot: [1.36, -0.4, 0.12], scale: 1.32, tint: '#f5d8d8' },
  { pos: [0.42, 2.02, -0.78], rot: [1.34, 1.6, -0.12], scale: 1.28, tint: '#e5bfbf' },
];

const SHRUB_CARDS: LeafCardSpec[] = [
  { pos: [0, 0.44, 0], rot: [0.35, 0.1, 0.1], scale: 1.15, tint: '#ffffff' },
  { pos: [0, 0.44, 0], rot: [-0.35, 1.65, -0.1], scale: 1.12, tint: '#e6f2e0' },
  { pos: [0.28, 0.38, 0.18], rot: [0.45, 0.9, 0.2], scale: 0.92, tint: '#f1f8ed' },
  { pos: [-0.26, 0.4, -0.18], rot: [-0.4, 2.3, -0.2], scale: 0.9, tint: '#dcebd5' },
  { pos: [0, 0.64, 0], rot: [1.3, 0.6, 0], scale: 1.05, tint: '#eef6e9' },
  { pos: [-0.2, 0.34, 0.24], rot: [0.55, -0.7, 0.15], scale: 0.85, tint: '#e0eed8' },
];

export const ProceduralGardenAsset: React.FC<AssetProps> = ({
  item,
  isSelected,
  nightGlow = false,
}) => {
  const bark = useMemo(() => getBarkTextures(), []);
  const cedar = useMemo(() => getWoodTextures('cedar'), []);
  const teak = useMemo(() => getWoodTextures('teak'), []);
  const darkWood = useMemo(() => getWoodTextures('dark'), []);
  const limestone = useMemo(() => getStoneTextures('limestone', 2), []);
  const travertine = useMemo(() => getStoneTextures('travertine', 2), []);
  const slate = useMemo(() => getStoneTextures('slate', 3), []);
  const stucco = useMemo(() => getStuccoTextures(), []);
  const poolTiles = useMemo(() => getPoolTileTextures(), []);
  const causticTex = useMemo(() => getWaterCausticTexture(), []);
  const waterBump = useMemo(() => getWaterRippleBump(), []);

  const deciduousTex = useMemo(() => getFoliageLeafTexture('deciduous'), []);
  const mapleTex = useMemo(() => getFoliageLeafTexture('maple'), []);
  const shrubTex = useMemo(() => getFoliageLeafTexture('shrub'), []);
  const palmTex = useMemo(() => getFoliageLeafTexture('palm'), []);
  const vineTex = useMemo(() => getFoliageLeafTexture('vine'), []);

  const ringRadius = Math.max(0.95, getAssetFootprint(item.type) * 0.96);

  const renderMesh = () => {
    switch (item.type) {
      case 'tree_deciduous':
        return (
          <group>
            {/* Flared Root Buttresses */}
            {[0, 1, 2, 3].map((rIdx) => (
              <mesh
                key={rIdx}
                position={[
                  Math.cos((rIdx * Math.PI) / 2) * 0.22,
                  0.16,
                  Math.sin((rIdx * Math.PI) / 2) * 0.22,
                ]}
                rotation={[
                  Math.sin((rIdx * Math.PI) / 2) * 0.4,
                  0,
                  -Math.cos((rIdx * Math.PI) / 2) * 0.4,
                ]}
                castShadow
                receiveShadow
              >
                <cylinderGeometry args={[0.08, 0.16, 0.48, 7]} />
                <meshStandardMaterial map={bark.map} bumpMap={bark.bumpMap} bumpScale={0.045} roughness={0.92} />
              </mesh>
            ))}
            {/* Lower & Upper Curved Bark Trunk */}
            <mesh position={[0, 0.95, 0]} rotation={[0.04, 0, -0.03]} castShadow receiveShadow>
              <cylinderGeometry args={[0.18, 0.27, 1.9, 10]} />
              <meshStandardMaterial map={bark.map} bumpMap={bark.bumpMap} bumpScale={0.045} roughness={0.92} />
            </mesh>
            <mesh position={[-0.04, 2.25, 0.05]} rotation={[-0.06, 0, 0.05]} castShadow receiveShadow>
              <cylinderGeometry args={[0.11, 0.18, 1.2, 9]} />
              <meshStandardMaterial map={bark.map} bumpMap={bark.bumpMap} bumpScale={0.04} roughness={0.92} />
            </mesh>
            {/* Primary & Secondary Structural Branches */}
            {[
              { pos: [0.48, 2.6, 0.24] as [number, number, number], rot: [0.24, 0, -0.62] as [number, number, number], len: 1.45, r: 0.085 },
              { pos: [-0.5, 2.65, 0.18] as [number, number, number], rot: [0.2, 0, 0.64] as [number, number, number], len: 1.4, r: 0.082 },
              { pos: [0.18, 2.7, -0.48] as [number, number, number], rot: [-0.58, 0, -0.18] as [number, number, number], len: 1.35, r: 0.075 },
              { pos: [-0.26, 2.48, -0.4] as [number, number, number], rot: [-0.48, 0, 0.46] as [number, number, number], len: 1.25, r: 0.072 },
              { pos: [-0.1, 2.45, 0.48] as [number, number, number], rot: [0.6, 0, 0.14] as [number, number, number], len: 1.15, r: 0.068 },
              { pos: [0.75, 3.15, 0.4] as [number, number, number], rot: [0.15, 0, -0.4] as [number, number, number], len: 0.85, r: 0.045 },
              { pos: [-0.72, 3.2, 0.28] as [number, number, number], rot: [0.1, 0, 0.45] as [number, number, number], len: 0.82, r: 0.045 },
            ].map((b, idx) => (
              <mesh key={idx} position={b.pos} rotation={b.rot} castShadow>
                <cylinderGeometry args={[b.r * 0.52, b.r, b.len, 7]} />
                <meshStandardMaterial map={bark.map} bumpMap={bark.bumpMap} bumpScale={0.03} roughness={0.92} />
              </mesh>
            ))}
            {/* Alpha-Cutout Layered Botanical Foliage Sprays */}
            {DECIDUOUS_CARDS.map((card, idx) => (
              <mesh
                key={idx}
                position={card.pos}
                rotation={card.rot}
                castShadow
                receiveShadow
              >
                <planeGeometry args={[card.scale, card.scale]} />
                <meshStandardMaterial
                  map={deciduousTex}
                  color={card.tint}
                  alphaTest={0.42}
                  side={THREE.DoubleSide}
                  roughness={0.82}
                />
              </mesh>
            ))}
          </group>
        );

      case 'tree_maple':
        return (
          <group>
            {/* Sinuous Multi-Stem Japanese Maple Trunk */}
            <mesh position={[-0.08, 0.72, 0]} rotation={[0.06, 0, 0.18]} castShadow receiveShadow>
              <cylinderGeometry args={[0.095, 0.17, 1.5, 9]} />
              <meshStandardMaterial map={bark.map} bumpMap={bark.bumpMap} bumpScale={0.03} color="#786b61" roughness={0.9} />
            </mesh>
            <mesh position={[0.14, 0.82, 0.06]} rotation={[-0.08, 0, -0.24]} castShadow receiveShadow>
              <cylinderGeometry args={[0.075, 0.135, 1.65, 9]} />
              <meshStandardMaterial map={bark.map} bumpMap={bark.bumpMap} bumpScale={0.03} color="#786b61" roughness={0.9} />
            </mesh>
            {[
              { pos: [0.46, 1.75, 0.2] as [number, number, number], rot: [0.25, 0, -0.82] as [number, number, number], len: 1.15 },
              { pos: [-0.48, 1.85, -0.15] as [number, number, number], rot: [-0.15, 0, 0.84] as [number, number, number], len: 1.2 },
              { pos: [-0.16, 1.65, 0.4] as [number, number, number], rot: [0.72, 0, 0.25] as [number, number, number], len: 0.95 },
              { pos: [0.24, 1.7, -0.42] as [number, number, number], rot: [-0.68, 0, -0.28] as [number, number, number], len: 0.92 },
            ].map((b, i) => (
              <mesh key={i} position={b.pos} rotation={b.rot} castShadow>
                <cylinderGeometry args={[0.03, 0.06, b.len, 7]} />
                <meshStandardMaterial color="#5c5046" roughness={0.9} />
              </mesh>
            ))}
            {MAPLE_CARDS.map((card, idx) => (
              <mesh
                key={idx}
                position={card.pos}
                rotation={card.rot}
                castShadow
                receiveShadow
              >
                <planeGeometry args={[card.scale, card.scale]} />
                <meshStandardMaterial
                  map={mapleTex}
                  color={card.tint}
                  alphaTest={0.42}
                  side={THREE.DoubleSide}
                  roughness={0.78}
                />
              </mesh>
            ))}
          </group>
        );

      case 'tree_palm':
        return (
          <group>
            {/* Segmented Curved Ringed Palm Trunk */}
            {Array.from({ length: 10 }, (_, idx) => {
              const t = idx / 9;
              const y = 0.22 + idx * 0.4;
              const x = Math.sin(t * 1.15) * 0.42;
              const rBot = 0.21 - t * 0.085;
              const rTop = 0.19 - t * 0.085;
              return (
                <mesh
                  key={idx}
                  position={[x, y, 0]}
                  rotation={[0, 0, -Math.cos(t * 1.15) * 0.13]}
                  castShadow
                  receiveShadow
                >
                  <cylinderGeometry args={[rTop, rBot, 0.43, 10]} />
                  <meshStandardMaterial map={bark.map} bumpMap={bark.bumpMap} bumpScale={0.045} color="#9e8772" roughness={0.92} />
                </mesh>
              );
            })}
            {/* Crownshaft & 12 Arching Pinnate Fronds */}
            <group position={[0.38, 3.92, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.13, 0.125, 0.48, 8]} />
                <meshStandardMaterial color="#4c7338" roughness={0.84} />
              </mesh>
              {Array.from({ length: 12 }, (_, idx) => {
                const angle = (idx / 12) * Math.PI * 2 + (idx % 2) * 0.12;
                const tilt = idx % 3 === 0 ? 0.26 : idx % 3 === 1 ? -0.05 : -0.3;
                return (
                  <group key={idx} rotation={[0, angle, tilt]}>
                    <mesh
                      position={[1.05, 0.14, 0]}
                      rotation={[Math.PI / 2 - 0.35, 0, 0]}
                      castShadow
                      receiveShadow
                    >
                      <planeGeometry args={[2.15, 0.95]} />
                      <meshStandardMaterial
                        map={palmTex}
                        alphaTest={0.38}
                        side={THREE.DoubleSide}
                        roughness={0.76}
                      />
                    </mesh>
                    <mesh
                      position={[1.05, 0.14, 0]}
                      rotation={[-Math.PI / 2 + 0.55, 0, 0]}
                      castShadow
                    >
                      <planeGeometry args={[2.15, 0.85]} />
                      <meshStandardMaterial
                        map={palmTex}
                        alphaTest={0.38}
                        side={THREE.DoubleSide}
                        roughness={0.76}
                      />
                    </mesh>
                  </group>
                );
              })}
            </group>
          </group>
        );

      case 'shrub_round':
        return (
          <group>
            {/* Woody Inner Stems */}
            {[
              [0, 0.2, 0, 0.12],
              [0.12, 0.18, 0.1, -0.25],
              [-0.12, 0.18, -0.08, 0.22],
            ].map(([sx, sy, sz, rotZ], i) => (
              <mesh key={i} position={[sx, sy, sz]} rotation={[0, 0, rotZ]}>
                <cylinderGeometry args={[0.025, 0.04, 0.36, 6]} />
                <meshStandardMaterial color="#4e3d2e" roughness={0.92} />
              </mesh>
            ))}
            {SHRUB_CARDS.map((card, idx) => (
              <mesh key={idx} position={card.pos} rotation={card.rot} castShadow receiveShadow>
                <planeGeometry args={[card.scale, card.scale]} />
                <meshStandardMaterial
                  map={shrubTex}
                  color={card.tint}
                  alphaTest={0.42}
                  side={THREE.DoubleSide}
                  roughness={0.85}
                />
              </mesh>
            ))}
          </group>
        );

      case 'flower_bed':
        return (
          <group>
            <mesh position={[0, 0.11, 0]} receiveShadow castShadow>
              <boxGeometry args={[3.55, 0.22, 1.4]} />
              <meshStandardMaterial map={limestone.map} bumpMap={limestone.bumpMap} bumpScale={0.025} roughness={0.86} />
            </mesh>
            <mesh position={[0, 0.21, 0]} receiveShadow>
              <boxGeometry args={[3.26, 0.04, 1.12]} />
              <meshStandardMaterial color="#38291d" roughness={0.96} />
            </mesh>
            {[-1.2, -0.6, 0, 0.6, 1.2].map((px, i) => {
              const pz = i % 2 === 0 ? 0.16 : -0.16;
              const bloomColor = ['#e86f7c', '#f2c14e', '#9c6ade', '#f48fb1', '#e86f7c'][i];
              return (
                <group key={px} position={[px, 0.24, pz]}>
                  <mesh position={[0, 0.26, 0]} rotation={[0.25, i * 0.7, 0]} castShadow>
                    <planeGeometry args={[0.7, 0.65]} />
                    <meshStandardMaterial map={shrubTex} alphaTest={0.42} side={THREE.DoubleSide} roughness={0.85} />
                  </mesh>
                  <mesh position={[0, 0.26, 0]} rotation={[-0.25, i * 0.7 + 1.4, 0]} castShadow>
                    <planeGeometry args={[0.7, 0.65]} />
                    <meshStandardMaterial map={shrubTex} alphaTest={0.42} side={THREE.DoubleSide} roughness={0.85} />
                  </mesh>
                  {[
                    [0, 0.42, 0],
                    [-0.12, 0.36, 0.1],
                    [0.14, 0.38, -0.08],
                  ].map(([bx, by, bz], bIdx) => (
                    <group key={bIdx} position={[bx, by, bz]}>
                      <mesh position={[0, -0.1, 0]}>
                        <cylinderGeometry args={[0.01, 0.012, 0.2, 5]} />
                        <meshStandardMaterial color="#3a6b35" roughness={0.85} />
                      </mesh>
                      <mesh>
                        <icosahedronGeometry args={[0.075, 0]} />
                        <meshStandardMaterial color={bloomColor} roughness={0.55} />
                      </mesh>
                    </group>
                  ))}
                </group>
              );
            })}
          </group>
        );

      case 'planter_pot':
        return (
          <group>
            <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.25, 0.28, 0.08, 18]} />
              <meshStandardMaterial color="#9e5739" roughness={0.82} />
            </mesh>
            <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.35, 0.22, 0.6, 18]} />
              <meshStandardMaterial color="#b56746" roughness={0.78} />
            </mesh>
            <mesh position={[0, 0.63, 0]} castShadow>
              <cylinderGeometry args={[0.39, 0.37, 0.08, 18]} />
              <meshStandardMaterial color="#c47451" roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.62, 0]}>
              <cylinderGeometry args={[0.32, 0.32, 0.04, 16]} />
              <meshStandardMaterial color="#36271c" roughness={0.95} />
            </mesh>
            {Array.from({ length: 10 }, (_, idx) => {
              const angle = (idx / 10) * Math.PI * 2;
              const tilt = idx % 2 === 0 ? -0.38 : -0.62;
              return (
                <group key={idx} position={[0, 0.66, 0]} rotation={[0, angle, 0]}>
                  <mesh position={[0.17, 0.28, 0]} rotation={[0, 0, tilt]} castShadow>
                    <coneGeometry args={[0.07, 0.66, 4]} />
                    <meshStandardMaterial color={idx % 2 === 0 ? '#3c7d45' : '#4e9157'} roughness={0.74} />
                  </mesh>
                </group>
              );
            })}
          </group>
        );

      case 'pool_rect':
        return (
          <group>
            {/* Mosaic Tiled Basin Floor & Interior Walls */}
            <mesh position={[0, 0.04, 0]} receiveShadow>
              <boxGeometry args={[4.2, 0.04, 8.0]} />
              <meshStandardMaterial map={poolTiles.map} bumpMap={poolTiles.bumpMap} bumpScale={0.015} roughness={0.35} />
            </mesh>
            {/* Animated Underwater Caustic Pattern Layer */}
            <mesh position={[0, 0.065, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[4.0, 7.8]} />
              <meshBasicMaterial map={causticTex} transparent opacity={0.42} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {/* Mitered Travertine Coping Frame */}
            <mesh position={[-2.26, 0.12, 0]} receiveShadow castShadow>
              <boxGeometry args={[0.5, 0.24, 8.84]} />
              <meshStandardMaterial map={travertine.map} bumpMap={travertine.bumpMap} bumpScale={0.02} roughness={0.7} />
            </mesh>
            <mesh position={[2.26, 0.12, 0]} receiveShadow castShadow>
              <boxGeometry args={[0.5, 0.24, 8.84]} />
              <meshStandardMaterial map={travertine.map} bumpMap={travertine.bumpMap} bumpScale={0.02} roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.12, -4.18]} receiveShadow castShadow>
              <boxGeometry args={[4.05, 0.24, 0.5]} />
              <meshStandardMaterial map={travertine.map} bumpMap={travertine.bumpMap} bumpScale={0.02} roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.12, 4.18]} receiveShadow castShadow>
              <boxGeometry args={[4.05, 0.24, 0.5]} />
              <meshStandardMaterial map={travertine.map} bumpMap={travertine.bumpMap} bumpScale={0.02} roughness={0.7} />
            </mesh>
            {/* Submerged Entry Steps */}
            <mesh position={[0, 0.1, -3.55]} receiveShadow>
              <boxGeometry args={[3.95, 0.06, 0.62]} />
              <meshStandardMaterial map={poolTiles.map} color="#58b0c4" roughness={0.32} />
            </mesh>
            {/* Stainless Handrail */}
            <mesh position={[1.7, 0.44, -3.7]} castShadow>
              <cylinderGeometry args={[0.03, 0.03, 0.66, 10]} />
              <meshStandardMaterial color="#e0e6e8" metalness={0.9} roughness={0.18} />
            </mesh>
            <mesh position={[1.7, 0.74, -3.9]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.03, 0.03, 0.46, 10]} />
              <meshStandardMaterial color="#e0e6e8" metalness={0.9} roughness={0.18} />
            </mesh>
            {/* Sun Lounger Pair on Pool Deck */}
            {[-1.5, 1.5].map((lz) => (
              <group key={lz} position={[-3.05, 0, lz]} rotation={[0, Math.PI / 2, 0]}>
                <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
                  <boxGeometry args={[0.72, 0.08, 1.85]} />
                  <meshStandardMaterial map={teak.map} roughness={0.76} />
                </mesh>
                <mesh position={[0, 0.25, 0.15]} castShadow>
                  <boxGeometry args={[0.66, 0.08, 1.2]} />
                  <meshStandardMaterial color="#f2ede2" roughness={0.88} />
                </mesh>
                <mesh position={[0, 0.44, -0.62]} rotation={[0.52, 0, 0]} castShadow>
                  <boxGeometry args={[0.66, 0.08, 0.62]} />
                  <meshStandardMaterial color="#f2ede2" roughness={0.88} />
                </mesh>
              </group>
            ))}
            {/* Reflective Rippling Water Surface */}
            <mesh position={[0, 0.17, 0]} receiveShadow>
              <boxGeometry args={[4.02, 0.02, 7.86]} />
              <meshPhysicalMaterial
                color="#2698b5"
                roughness={0.05}
                metalness={0.12}
                clearcoat={1}
                clearcoatRoughness={0.04}
                reflectivity={0.98}
                envMapIntensity={1.6}
                bumpMap={waterBump}
                bumpScale={0.018}
                transparent
                opacity={0.78}
              />
            </mesh>
            {nightGlow && (
              <pointLight position={[0, 0.4, 0]} color="#49d6f2" intensity={2.2} distance={8} />
            )}
          </group>
        );

      case 'pond_lotus':
        return (
          <group>
            <mesh position={[0, 0.05, 0]} receiveShadow>
              <cylinderGeometry args={[2.35, 2.35, 0.06, 28]} />
              <meshStandardMaterial color="#15353a" roughness={0.62} />
            </mesh>
            {Array.from({ length: 18 }, (_, idx) => {
              const angle = (idx / 18) * Math.PI * 2;
              const rx = Math.cos(angle) * 2.42;
              const rz = Math.sin(angle) * 2.42;
              const sz = 0.38 + (idx % 3) * 0.12;
              return (
                <mesh
                  key={idx}
                  position={[rx, 0.16, rz]}
                  rotation={[idx * 0.3, angle, idx * 0.2]}
                  scale={[1.25, 0.72, 1]}
                  castShadow
                  receiveShadow
                >
                  <dodecahedronGeometry args={[sz, 1]} />
                  <meshStandardMaterial
                    map={slate.map}
                    bumpMap={slate.bumpMap}
                    bumpScale={0.03}
                    color={idx % 2 === 0 ? '#8c877d' : '#736f67'}
                    roughness={0.9}
                  />
                </mesh>
              );
            })}
            {/* Pondside Reeds */}
            {[
              [1.85, 0, -1.1],
              [2.02, 0, -0.85],
              [-1.9, 0, 1.05],
            ].map(([rx, ry, rz], idx) => (
              <group key={idx} position={[rx, ry, rz]}>
                {[-0.08, 0, 0.09].map((ox, j) => (
                  <mesh key={j} position={[ox, 0.45, j * 0.05]} rotation={[0.08 * j, 0, -0.06 * ox]} castShadow>
                    <cylinderGeometry args={[0.012, 0.02, 0.9, 5]} />
                    <meshStandardMaterial color="#46783b" roughness={0.85} />
                  </mesh>
                ))}
              </group>
            ))}
            <mesh position={[0, 0.14, 0]} receiveShadow>
              <cylinderGeometry args={[2.28, 2.28, 0.03, 28]} />
              <meshPhysicalMaterial
                color="#1f555c"
                roughness={0.06}
                metalness={0.18}
                clearcoat={1}
                clearcoatRoughness={0.05}
                envMapIntensity={1.5}
                bumpMap={waterBump}
                bumpScale={0.02}
                transparent
                opacity={0.88}
              />
            </mesh>
            {[
              [-0.65, 0.17, 0.45],
              [0.52, 0.17, 0.85],
              [0.12, 0.17, -0.58],
              [-0.95, 0.17, -0.45],
            ].map(([lx, ly, lz], i) => (
              <mesh key={i} position={[lx, ly, lz]} rotation={[0, i * 1.1, 0]}>
                <cylinderGeometry args={[0.28, 0.28, 0.015, 14, 1, false, 0, Math.PI * 1.82]} />
                <meshStandardMaterial color={i % 2 === 0 ? '#427c3d' : '#4e8c48'} roughness={0.72} />
              </mesh>
            ))}
            {[
              [0.52, 0.22, 0.85],
              [-0.65, 0.22, 0.45],
            ].map(([fx, fy, fz], idx) => (
              <group key={idx} position={[fx, fy, fz]}>
                {[0, 1, 2, 3, 4].map((p) => (
                  <mesh key={p} rotation={[0.45, (p / 5) * Math.PI * 2, 0]}>
                    <coneGeometry args={[0.07, 0.14, 4]} />
                    <meshStandardMaterial color="#f6b4ca" roughness={0.45} />
                  </mesh>
                ))}
              </group>
            ))}
          </group>
        );

      case 'waterfall_wall':
        return (
          <group>
            <mesh position={[0, 1.25, -0.35]} castShadow receiveShadow>
              <boxGeometry args={[4.2, 2.5, 0.56]} />
              <meshStandardMaterial map={slate.map} bumpMap={slate.bumpMap} bumpScale={0.055} roughness={0.88} />
            </mesh>
            <mesh position={[0, 2.54, -0.35]} castShadow receiveShadow>
              <boxGeometry args={[4.38, 0.12, 0.7]} />
              <meshStandardMaterial map={travertine.map} bumpMap={travertine.bumpMap} bumpScale={0.02} roughness={0.74} />
            </mesh>
            <mesh position={[0, 1.56, 0.02]} castShadow>
              <boxGeometry args={[1.68, 0.08, 0.36]} />
              <meshStandardMaterial color="#8f989b" metalness={0.88} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0.98, 0.17]}>
              <boxGeometry args={[1.56, 1.15, 0.04]} />
              <meshPhysicalMaterial
                color="#8ee0f2"
                roughness={0.06}
                clearcoat={1}
                envMapIntensity={1.5}
                bumpMap={waterBump}
                bumpScale={0.032}
                transparent
                opacity={0.72}
              />
            </mesh>
            <mesh position={[0, 0.22, 0.58]} castShadow receiveShadow>
              <boxGeometry args={[4.45, 0.44, 1.36]} />
              <meshStandardMaterial map={limestone.map} bumpMap={limestone.bumpMap} bumpScale={0.03} roughness={0.84} />
            </mesh>
            <mesh position={[0, 0.45, 0.58]} receiveShadow>
              <boxGeometry args={[4.05, 0.04, 1.05]} />
              <meshPhysicalMaterial
                color="#2a8fa8"
                roughness={0.05}
                clearcoat={1}
                envMapIntensity={1.5}
                bumpMap={waterBump}
                bumpScale={0.02}
                transparent
                opacity={0.88}
              />
            </mesh>
            <mesh position={[0, 0.48, 0.18]}>
              <boxGeometry args={[1.62, 0.05, 0.2]} />
              <meshStandardMaterial color="#eef9fc" roughness={0.4} transparent opacity={0.82} />
            </mesh>
          </group>
        );

      case 'pergola_lounge':
        return (
          <group>
            {/* Planked Teak Deck + Perimeter Fascia */}
            <mesh position={[0, 0.11, 0]} receiveShadow castShadow>
              <boxGeometry args={[4.5, 0.22, 4.1]} />
              <meshStandardMaterial map={teak.map} bumpMap={teak.bumpMap} bumpScale={0.03} roughness={0.8} />
            </mesh>
            {/* Woven Outdoor Area Rug */}
            <mesh position={[0, 0.225, 0.1]} receiveShadow>
              <boxGeometry args={[3.1, 0.015, 2.5]} />
              <meshStandardMaterial color="#d8d0c1" roughness={0.95} />
            </mesh>
            {/* 4 Posts with Stone Plinths & Diagonal Knee Braces */}
            {[
              [-1.98, -1.78, 1, 1],
              [1.98, -1.78, -1, 1],
              [-1.98, 1.78, 1, -1],
              [1.98, 1.78, -1, -1],
            ].map(([px, pz, bxDir, bzDir], idx) => (
              <group key={idx} position={[px, 0, pz]}>
                <mesh position={[0, 0.28, 0]} castShadow>
                  <boxGeometry args={[0.28, 0.16, 0.28]} />
                  <meshStandardMaterial map={limestone.map} roughness={0.85} />
                </mesh>
                <mesh position={[0, 1.52, 0]} castShadow>
                  <boxGeometry args={[0.18, 2.5, 0.18]} />
                  <meshStandardMaterial map={darkWood.map} bumpMap={darkWood.bumpMap} bumpScale={0.025} roughness={0.8} />
                </mesh>
                <mesh position={[bxDir * 0.26, 2.48, 0]} rotation={[0, 0, bxDir * 0.75]} castShadow>
                  <boxGeometry args={[0.09, 0.56, 0.09]} />
                  <meshStandardMaterial map={darkWood.map} roughness={0.82} />
                </mesh>
                <mesh position={[0, 2.48, bzDir * 0.26]} rotation={[bzDir * -0.75, 0, 0]} castShadow>
                  <boxGeometry args={[0.09, 0.56, 0.09]} />
                  <meshStandardMaterial map={darkWood.map} roughness={0.82} />
                </mesh>
              </group>
            ))}
            <mesh position={[0, 2.8, -1.78]} castShadow>
              <boxGeometry args={[4.55, 0.2, 0.2]} />
              <meshStandardMaterial map={darkWood.map} bumpMap={darkWood.bumpMap} bumpScale={0.025} roughness={0.8} />
            </mesh>
            <mesh position={[0, 2.8, 1.78]} castShadow>
              <boxGeometry args={[4.55, 0.2, 0.2]} />
              <meshStandardMaterial map={darkWood.map} bumpMap={darkWood.bumpMap} bumpScale={0.025} roughness={0.8} />
            </mesh>
            {[-1.8, -1.4, -1.0, -0.6, -0.2, 0.2, 0.6, 1.0, 1.4, 1.8].map((rx) => (
              <mesh key={rx} position={[rx, 2.95, 0]} castShadow>
                <boxGeometry args={[0.085, 0.15, 4.24]} />
                <meshStandardMaterial map={cedar.map} bumpMap={cedar.bumpMap} bumpScale={0.02} roughness={0.78} />
              </mesh>
            ))}
            {[-1.35, 1.35].map((lx) => (
              <group key={lx} position={[lx, 2.52, 1.3]}>
                <mesh position={[0, 0.18, 0]}>
                  <cylinderGeometry args={[0.015, 0.015, 0.36, 6]} />
                  <meshStandardMaterial color="#2b2d2c" metalness={0.7} roughness={0.3} />
                </mesh>
                <mesh>
                  <cylinderGeometry args={[0.11, 0.09, 0.24, 6]} />
                  <meshStandardMaterial
                    color="#fff0c2"
                    emissive="#ffbc59"
                    emissiveIntensity={nightGlow ? 2.4 : 0.45}
                    roughness={0.2}
                  />
                </mesh>
              </group>
            ))}
            {/* Outdoor Sofa & Pillows */}
            <group position={[0, 0.23, -0.88]}>
              <mesh position={[0, 0.16, 0]} castShadow>
                <boxGeometry args={[2.55, 0.14, 0.96]} />
                <meshStandardMaterial map={teak.map} roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.32, 0.04]} castShadow>
                <boxGeometry args={[2.36, 0.2, 0.84]} />
                <meshStandardMaterial color="#ede7da" roughness={0.9} />
              </mesh>
              <mesh position={[0, 0.58, -0.35]} castShadow>
                <boxGeometry args={[2.38, 0.42, 0.2]} />
                <meshStandardMaterial color="#e3dccb" roughness={0.9} />
              </mesh>
              {[-1.2, 1.2].map((ax) => (
                <mesh key={ax} position={[ax, 0.36, 0]} castShadow>
                  <boxGeometry args={[0.12, 0.38, 0.92]} />
                  <meshStandardMaterial map={teak.map} roughness={0.8} />
                </mesh>
              ))}
              {[-0.82, 0.82].map((px) => (
                <mesh key={px} position={[px, 0.52, -0.15]} rotation={[0.2, px > 0 ? -0.25 : 0.25, 0]} castShadow>
                  <boxGeometry args={[0.36, 0.3, 0.12]} />
                  <meshStandardMaterial color="#2f5949" roughness={0.85} />
                </mesh>
              ))}
            </group>
            <mesh position={[0, 0.47, 0.52]} castShadow>
              <boxGeometry args={[1.24, 0.08, 0.7]} />
              <meshStandardMaterial map={darkWood.map} roughness={0.78} />
            </mesh>
            {[
              [-0.5, 0.33, 0.24],
              [0.5, 0.33, 0.24],
              [-0.5, 0.33, 0.8],
              [0.5, 0.33, 0.8],
            ].map(([tx, ty, tz], i) => (
              <mesh key={i} position={[tx, ty, tz]} castShadow>
                <boxGeometry args={[0.07, 0.22, 0.07]} />
                <meshStandardMaterial map={darkWood.map} roughness={0.8} />
              </mesh>
            ))}
          </group>
        );

      case 'gazebo':
        return (
          <group>
            <mesh position={[0, 0.13, 0]} receiveShadow castShadow>
              <boxGeometry args={[3.9, 0.26, 3.9]} />
              <meshStandardMaterial map={teak.map} bumpMap={teak.bumpMap} bumpScale={0.025} roughness={0.82} />
            </mesh>
            <mesh position={[0, 0.06, 2.15]} receiveShadow castShadow>
              <boxGeometry args={[1.6, 0.12, 0.45]} />
              <meshStandardMaterial map={limestone.map} roughness={0.85} />
            </mesh>
            {[
              [-1.7, 1.38, -1.7],
              [1.7, 1.38, -1.7],
              [-1.7, 1.38, 1.7],
              [1.7, 1.38, 1.7],
            ].map(([px, py, pz], idx) => (
              <mesh key={idx} position={[px, py, pz]} castShadow>
                <boxGeometry args={[0.17, 2.45, 0.17]} />
                <meshStandardMaterial map={darkWood.map} bumpMap={darkWood.bumpMap} bumpScale={0.02} roughness={0.82} />
              </mesh>
            ))}
            <mesh position={[0, 2.6, 0]} castShadow>
              <boxGeometry args={[3.95, 0.14, 3.95]} />
              <meshStandardMaterial map={darkWood.map} roughness={0.82} />
            </mesh>
            <mesh position={[0, 3.3, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
              <coneGeometry args={[3.05, 1.32, 4]} />
              <meshStandardMaterial color="#4e4038" roughness={0.88} />
            </mesh>
            <mesh position={[0, 4.02, 0]} castShadow>
              <sphereGeometry args={[0.1, 10, 10]} />
              <meshStandardMaterial color="#C7A76C" metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.85, 0]} castShadow>
              <cylinderGeometry args={[0.52, 0.52, 0.05, 20]} />
              <meshStandardMaterial map={travertine.map} roughness={0.65} />
            </mesh>
            <mesh position={[0, 0.54, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.18, 0.62, 10]} />
              <meshStandardMaterial color="#2f3533" metalness={0.6} roughness={0.35} />
            </mesh>
            {[-0.78, 0.78].map((cx) => (
              <group key={cx} position={[cx, 0.26, 0]} rotation={[0, cx < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
                <mesh position={[0, 0.38, 0]} castShadow>
                  <boxGeometry args={[0.42, 0.06, 0.42]} />
                  <meshStandardMaterial map={cedar.map} roughness={0.8} />
                </mesh>
                <mesh position={[0, 0.62, -0.18]} castShadow>
                  <boxGeometry args={[0.42, 0.44, 0.06]} />
                  <meshStandardMaterial map={cedar.map} roughness={0.8} />
                </mesh>
              </group>
            ))}
          </group>
        );

      case 'bridge_arch':
        return (
          <group>
            {Array.from({ length: 13 }, (_, i) => {
              const bx = -1.44 + i * 0.24;
              const archY = 0.54 - bx * bx * 0.18;
              return (
                <mesh
                  key={i}
                  position={[bx, archY, 0]}
                  rotation={[0, 0, -bx * 0.24]}
                  castShadow
                  receiveShadow
                >
                  <boxGeometry args={[0.2, 0.09, 1.48]} />
                  <meshStandardMaterial map={teak.map} bumpMap={teak.bumpMap} bumpScale={0.025} roughness={0.82} />
                </mesh>
              );
            })}
            {[-0.7, 0.7].map((rz) => (
              <group key={rz}>
                {[-1.25, -0.42, 0.42, 1.25].map((px) => {
                  const baseY = 0.54 - px * px * 0.18;
                  return (
                    <mesh key={px} position={[px, baseY + 0.36, rz]} castShadow>
                      <boxGeometry args={[0.09, 0.72, 0.09]} />
                      <meshStandardMaterial map={darkWood.map} roughness={0.84} />
                    </mesh>
                  );
                })}
                <mesh position={[-0.65, 1.08, rz]} rotation={[0, 0, 0.18]} castShadow>
                  <boxGeometry args={[1.42, 0.08, 0.1]} />
                  <meshStandardMaterial map={darkWood.map} roughness={0.84} />
                </mesh>
                <mesh position={[0.65, 1.08, rz]} rotation={[0, 0, -0.18]} castShadow>
                  <boxGeometry args={[1.42, 0.08, 0.1]} />
                  <meshStandardMaterial map={darkWood.map} roughness={0.84} />
                </mesh>
              </group>
            ))}
          </group>
        );

      case 'bench_arbor':
        return (
          <group>
            <mesh position={[0, 0.04, 0]} receiveShadow>
              <cylinderGeometry args={[1.55, 1.6, 0.08, 24]} />
              <meshStandardMaterial map={limestone.map} bumpMap={limestone.bumpMap} bumpScale={0.02} roughness={0.86} />
            </mesh>
            {[-1.12, 1.12].map((px) => (
              <group key={px}>
                <mesh position={[px, 1.28, -0.22]} castShadow>
                  <boxGeometry args={[0.14, 2.45, 0.14]} />
                  <meshStandardMaterial map={darkWood.map} roughness={0.84} />
                </mesh>
                <mesh position={[px, 1.28, 0.22]} castShadow>
                  <boxGeometry args={[0.14, 2.45, 0.14]} />
                  <meshStandardMaterial map={darkWood.map} roughness={0.84} />
                </mesh>
              </group>
            ))}
            {[-0.95, -0.45, 0.05, 0.55, 0.95].map((rx) => (
              <mesh key={rx} position={[rx, 2.56, 0]} castShadow>
                <boxGeometry args={[0.09, 0.14, 1.1]} />
                <meshStandardMaterial map={cedar.map} roughness={0.82} />
              </mesh>
            ))}
            {/* Alpha-Cutout Climbing Vine Foliage Cards */}
            {[
              [-1.08, 1.85, 0.24, 0.2, 0.1],
              [-0.7, 2.66, 0.14, 1.2, 0.2],
              [0.05, 2.68, -0.05, 1.35, -0.15],
              [0.78, 2.66, 0.16, 1.25, 0.2],
              [1.08, 1.9, -0.2, 0.2, 1.4],
            ].map(([vx, vy, vz, rx, ry], idx) => (
              <mesh key={idx} position={[vx, vy, vz]} rotation={[rx, ry, 0]} castShadow>
                <planeGeometry args={[1.05, 0.95]} />
                <meshStandardMaterial map={vineTex} alphaTest={0.42} side={THREE.DoubleSide} roughness={0.82} />
              </mesh>
            ))}
            <mesh position={[0, 0.46, 0.05]} castShadow>
              <boxGeometry args={[1.65, 0.1, 0.52]} />
              <meshStandardMaterial map={teak.map} roughness={0.78} />
            </mesh>
            <mesh position={[0, 0.78, -0.18]} rotation={[-0.14, 0, 0]} castShadow>
              <boxGeometry args={[1.65, 0.54, 0.09]} />
              <meshStandardMaterial map={teak.map} roughness={0.78} />
            </mesh>
            {[-0.74, 0.74].map((lx) => (
              <mesh key={lx} position={[lx, 0.28, 0.05]} castShadow>
                <boxGeometry args={[0.09, 0.42, 0.48]} />
                <meshStandardMaterial map={darkWood.map} roughness={0.82} />
              </mesh>
            ))}
          </group>
        );

      case 'house_patio':
        return (
          <group>
            {/* Stone Foundation Plinth */}
            <mesh position={[0, 0.2, -0.95]} castShadow receiveShadow>
              <boxGeometry args={[7.5, 0.4, 2.15]} />
              <meshStandardMaterial map={slate.map} bumpMap={slate.bumpMap} bumpScale={0.035} roughness={0.88} />
            </mesh>
            {/* Rear Exterior Stucco Shell */}
            <mesh position={[0, 2.05, -1.75]} castShadow receiveShadow>
              <boxGeometry args={[7.4, 3.35, 0.42]} />
              <meshStandardMaterial map={stucco.map} bumpMap={stucco.bumpMap} bumpScale={0.015} roughness={0.86} />
            </mesh>
            {/* Left Stone Structural Wing Wall */}
            <mesh position={[-3.32, 2.08, -0.78]} castShadow receiveShadow>
              <boxGeometry args={[0.78, 3.45, 2.1]} />
              <meshStandardMaterial map={slate.map} bumpMap={slate.bumpMap} bumpScale={0.04} roughness={0.86} />
            </mesh>
            {/* Right Stucco Wing + Cedar Cladding Feature Pier */}
            <mesh position={[3.22, 2.08, -0.82]} castShadow receiveShadow>
              <boxGeometry args={[0.96, 3.45, 2.0]} />
              <meshStandardMaterial map={stucco.map} bumpMap={stucco.bumpMap} bumpScale={0.015} roughness={0.86} />
            </mesh>
            <mesh position={[-2.25, 2.05, -0.02]} castShadow receiveShadow>
              <boxGeometry args={[1.25, 3.3, 0.18]} />
              <meshStandardMaterial map={cedar.map} bumpMap={cedar.bumpMap} bumpScale={0.03} roughness={0.76} />
            </mesh>
            {/* Recessed Living Room Interior (Visible through Sliding Glass) */}
            <mesh position={[0.6, 0.43, -0.88]} receiveShadow>
              <boxGeometry args={[4.45, 0.08, 1.55]} />
              <meshStandardMaterial map={teak.map} roughness={0.72} />
            </mesh>
            {/* Interior Sofa & Warm Feature Wall */}
            <mesh position={[0.6, 1.95, -1.46]}>
              <boxGeometry args={[4.3, 2.8, 0.08]} />
              <meshStandardMaterial
                color="#e8dfd0"
                emissive={nightGlow ? '#ffd8a1' : '#ffe8c8'}
                emissiveIntensity={nightGlow ? 0.42 : 0.08}
                roughness={0.85}
              />
            </mesh>
            <mesh position={[0.55, 0.72, -1.05]} castShadow>
              <boxGeometry args={[2.1, 0.46, 0.72]} />
              <meshStandardMaterial color="#d8cfc0" roughness={0.9} />
            </mesh>
            {/* Multi-Track Dark Bronze Sliding Glass Door System */}
            <mesh position={[0.58, 0.43, -0.06]}>
              <boxGeometry args={[4.28, 0.05, 0.14]} />
              <meshStandardMaterial color="#262b29" metalness={0.65} roughness={0.35} />
            </mesh>
            <mesh position={[0.58, 3.02, -0.06]}>
              <boxGeometry args={[4.28, 0.08, 0.14]} />
              <meshStandardMaterial color="#262b29" metalness={0.65} roughness={0.35} />
            </mesh>
            <mesh position={[0.58, 1.72, -0.06]}>
              <boxGeometry args={[4.18, 2.54, 0.035]} />
              <meshPhysicalMaterial
                color="#8db3c2"
                metalness={0.1}
                roughness={0.04}
                clearcoat={1}
                reflectivity={0.98}
                envMapIntensity={1.7}
                transparent
                opacity={0.42}
              />
            </mesh>
            {[-1.52, -0.47, 0.58, 1.63, 2.68].map((mx) => (
              <mesh key={mx} position={[mx, 1.72, -0.05]} castShadow>
                <boxGeometry args={[0.065, 2.58, 0.09]} />
                <meshStandardMaterial color="#222625" metalness={0.65} roughness={0.35} />
              </mesh>
            ))}
            {/* Cantilevered Roof Fascia, Parapet, Timber Soffit & Gutter */}
            <mesh position={[0, 3.85, -0.45]} castShadow receiveShadow>
              <boxGeometry args={[7.95, 0.28, 3.15]} />
              <meshStandardMaterial color="#2f3634" roughness={0.65} metalness={0.22} />
            </mesh>
            <mesh position={[0, 4.02, -0.45]} castShadow>
              <boxGeometry args={[7.7, 0.1, 2.9]} />
              <meshStandardMaterial color="#444b48" roughness={0.8} />
            </mesh>
            {/* Cedar Soffit Underside */}
            <mesh position={[0, 3.69, 0.35]}>
              <boxGeometry args={[7.5, 0.04, 1.4]} />
              <meshStandardMaterial map={cedar.map} roughness={0.78} />
            </mesh>
            {/* Upper Clerestory Architectural Volume */}
            <mesh position={[-1.05, 4.35, -1.05]} castShadow receiveShadow>
              <boxGeometry args={[4.6, 0.72, 1.75]} />
              <meshStandardMaterial map={stucco.map} roughness={0.85} />
            </mesh>
            <mesh position={[-1.05, 4.76, -1.0]} castShadow>
              <boxGeometry args={[4.95, 0.14, 2.05]} />
              <meshStandardMaterial color="#2f3634" roughness={0.65} metalness={0.22} />
            </mesh>
            {/* Recessed Soffit Downlights & Architectural Wall Sconces */}
            {[-2.4, -0.8, 0.8, 2.4].map((lx) => (
              <mesh key={lx} position={[lx, 3.66, 0.68]}>
                <cylinderGeometry args={[0.075, 0.075, 0.03, 12]} />
                <meshStandardMaterial
                  color="#fff3cf"
                  emissive="#ffca72"
                  emissiveIntensity={nightGlow ? 2.5 : 0.4}
                />
              </mesh>
            ))}
            {[-2.25, 3.22].map((sx) => (
              <mesh key={sx} position={[sx, 1.95, 0.16]} castShadow>
                <boxGeometry args={[0.1, 0.26, 0.08]} />
                <meshStandardMaterial
                  color="#2b302e"
                  emissive="#ffbe5c"
                  emissiveIntensity={nightGlow ? 1.4 : 0.15}
                />
              </mesh>
            ))}
            {nightGlow && (
              <pointLight position={[0.5, 2.8, 0.8]} color="#ffd08a" intensity={2.4} distance={9} />
            )}
            {/* Rain Downspout on Right Wing */}
            <mesh position={[3.68, 2.0, -1.75]} castShadow>
              <cylinderGeometry args={[0.04, 0.04, 3.7, 8]} />
              <meshStandardMaterial color="#2b302e" metalness={0.6} roughness={0.4} />
            </mesh>
            {/* Stepped Limestone Veranda & Contemporary Patio Armchairs */}
            <mesh position={[0, 0.14, 0.92]} receiveShadow castShadow>
              <boxGeometry args={[7.4, 0.28, 2.2]} />
              <meshStandardMaterial map={travertine.map} bumpMap={travertine.bumpMap} bumpScale={0.02} roughness={0.75} />
            </mesh>
            <mesh position={[0.45, 0.06, 2.2]} receiveShadow castShadow>
              <boxGeometry args={[3.8, 0.12, 0.48]} />
              <meshStandardMaterial map={travertine.map} roughness={0.76} />
            </mesh>
            {[-2.45, -1.45].map((cx) => (
              <group key={cx} position={[cx, 0.28, 1.05]} rotation={[0, cx < -2 ? 0.3 : -0.25, 0]}>
                <mesh position={[0, 0.18, 0]} castShadow>
                  <boxGeometry args={[0.68, 0.12, 0.68]} />
                  <meshStandardMaterial map={teak.map} roughness={0.78} />
                </mesh>
                <mesh position={[0, 0.28, 0.02]} castShadow>
                  <boxGeometry args={[0.6, 0.1, 0.58]} />
                  <meshStandardMaterial color="#eee8dc" roughness={0.9} />
                </mesh>
                <mesh position={[0, 0.48, -0.25]} castShadow>
                  <boxGeometry args={[0.62, 0.38, 0.12]} />
                  <meshStandardMaterial color="#e5ded0" roughness={0.9} />
                </mesh>
              </group>
            ))}
          </group>
        );

      case 'path_tile':
        return (
          <group>
            <mesh position={[0, 0.02, 0]} receiveShadow>
              <boxGeometry args={[1.45, 0.04, 0.95]} />
              <meshStandardMaterial color="#8c8678" roughness={0.95} />
            </mesh>
            <mesh position={[0, 0.055, 0]} receiveShadow castShadow>
              <boxGeometry args={[1.34, 0.07, 0.84]} />
              <meshStandardMaterial map={travertine.map} bumpMap={travertine.bumpMap} bumpScale={0.02} roughness={0.8} />
            </mesh>
          </group>
        );

      case 'stepping_stone':
        return (
          <mesh position={[0, 0.04, 0]} scale={[1.15, 1, 0.92]} receiveShadow castShadow>
            <cylinderGeometry args={[0.54, 0.58, 0.08, 7]} />
            <meshStandardMaterial map={limestone.map} bumpMap={limestone.bumpMap} bumpScale={0.025} roughness={0.88} />
          </mesh>
        );

      case 'bollard_light':
        return (
          <group>
            <mesh position={[0, 0.02, 0]} castShadow>
              <cylinderGeometry args={[0.14, 0.16, 0.04, 12]} />
              <meshStandardMaterial color="#252928" metalness={0.6} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.36, 0]} castShadow>
              <cylinderGeometry args={[0.085, 0.09, 0.68, 12]} />
              <meshStandardMaterial color="#2b302e" metalness={0.55} roughness={0.42} />
            </mesh>
            <mesh position={[0, 0.62, 0]}>
              <cylinderGeometry args={[0.088, 0.088, 0.14, 12]} />
              <meshStandardMaterial
                color="#fff0bd"
                emissive="#ffbd59"
                emissiveIntensity={nightGlow ? 2.8 : 0.65}
                roughness={0.2}
              />
            </mesh>
            <mesh position={[0, 0.72, 0]} castShadow>
              <cylinderGeometry args={[0.1, 0.1, 0.05, 12]} />
              <meshStandardMaterial color="#252928" metalness={0.6} roughness={0.4} />
            </mesh>
            {nightGlow && (
              <pointLight position={[0, 0.65, 0]} color="#ffc870" intensity={2.4} distance={5.5} />
            )}
          </group>
        );

      case 'boulder':
        return (
          <group>
            <mesh position={[0, 0.32, 0]} scale={[1.25, 0.76, 1.0]} rotation={[0.2, 0.5, 0.1]} castShadow receiveShadow>
              <dodecahedronGeometry args={[0.56, 1]} />
              <meshStandardMaterial map={slate.map} bumpMap={slate.bumpMap} bumpScale={0.045} color="#8c887f" roughness={0.94} />
            </mesh>
            <mesh position={[0.45, 0.18, 0.25]} scale={[0.7, 0.55, 0.65]} rotation={[0.4, 1.2, 0]} castShadow receiveShadow>
              <dodecahedronGeometry args={[0.4, 1]} />
              <meshStandardMaterial map={slate.map} bumpMap={slate.bumpMap} bumpScale={0.045} color="#76736c" roughness={0.95} />
            </mesh>
          </group>
        );
    }
  };

  return (
    <group>
      {renderMesh()}
      {isSelected && (
        <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={10}>
          <ringGeometry args={[ringRadius, ringRadius + 0.16, 48]} />
          <meshBasicMaterial color="#C7A76C" depthWrite={false} />
        </mesh>
      )}
    </group>
  );
};
