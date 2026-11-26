import React, { useMemo } from 'react';
import type { SceneItem } from '../../api/client';
import { getAssetFootprint } from './GardenCatalog';
import {
  getBarkTextures,
  getStoneTextures,
  getWaterRippleBump,
  getWoodTextures,
} from './ProceduralTextures';

interface AssetProps {
  item: SceneItem;
  isSelected: boolean;
  nightGlow?: boolean;
}

const DECIDUOUS_CLUSTERS: Array<{
  pos: [number, number, number];
  scale: [number, number, number];
  color: string;
}> = [
  { pos: [0, 3.65, 0], scale: [1.15, 0.88, 1.1], color: '#2e6939' },
  { pos: [0.85, 3.25, 0.45], scale: [0.9, 0.72, 0.85], color: '#3b7b44' },
  { pos: [-0.88, 3.3, 0.35], scale: [0.86, 0.7, 0.82], color: '#295d32' },
  { pos: [0.35, 3.35, -0.82], scale: [0.85, 0.72, 0.88], color: '#34713e' },
  { pos: [-0.52, 3.2, -0.75], scale: [0.8, 0.68, 0.8], color: '#24542c' },
  { pos: [1.15, 2.85, -0.25], scale: [0.68, 0.56, 0.68], color: '#42874b' },
  { pos: [-1.1, 2.9, -0.15], scale: [0.65, 0.55, 0.68], color: '#316a3a' },
  { pos: [0.1, 4.05, 0.2], scale: [0.76, 0.58, 0.76], color: '#458b4e' },
  { pos: [-0.25, 2.75, 0.92], scale: [0.66, 0.52, 0.62], color: '#397742' },
];

const MAPLE_TIERS: Array<{
  pos: [number, number, number];
  scale: [number, number, number];
  color: string;
}> = [
  { pos: [0, 2.55, 0], scale: [1.25, 0.42, 1.15], color: '#9c2c2c' },
  { pos: [0.85, 2.2, 0.35], scale: [0.92, 0.34, 0.88], color: '#b53b31' },
  { pos: [-0.82, 2.35, -0.25], scale: [0.95, 0.35, 0.9], color: '#872121' },
  { pos: [0.15, 2.85, -0.45], scale: [0.78, 0.3, 0.75], color: '#c44a3c' },
  { pos: [-0.35, 1.95, 0.68], scale: [0.75, 0.28, 0.72], color: '#a3322c' },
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
  const waterBump = useMemo(() => getWaterRippleBump(), []);
  const ringRadius = Math.max(0.95, getAssetFootprint(item.type) * 0.95);

  const renderMesh = () => {
    switch (item.type) {
      case 'tree_deciduous':
        return (
          <group>
            {/* Flared Root Collar */}
            <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.24, 0.38, 0.45, 9]} />
              <meshStandardMaterial map={bark.map} bumpMap={bark.bumpMap} bumpScale={0.04} roughness={0.92} />
            </mesh>
            {/* Main Tapered Trunk */}
            <mesh position={[0, 1.35, 0]} rotation={[0.03, 0, -0.02]} castShadow receiveShadow>
              <cylinderGeometry args={[0.16, 0.25, 2.2, 10]} />
              <meshStandardMaterial map={bark.map} bumpMap={bark.bumpMap} bumpScale={0.04} roughness={0.92} />
            </mesh>
            {/* Primary & Secondary Structural Branches */}
            {[
              { pos: [0.42, 2.35, 0.2] as [number, number, number], rot: [0.22, 0, -0.58] as [number, number, number], len: 1.25, r: 0.085 },
              { pos: [-0.45, 2.4, 0.15] as [number, number, number], rot: [0.18, 0, 0.62] as [number, number, number], len: 1.2, r: 0.08 },
              { pos: [0.15, 2.45, -0.42] as [number, number, number], rot: [-0.55, 0, -0.15] as [number, number, number], len: 1.15, r: 0.075 },
              { pos: [-0.22, 2.25, -0.35] as [number, number, number], rot: [-0.45, 0, 0.42] as [number, number, number], len: 1.05, r: 0.07 },
            ].map((b, idx) => (
              <mesh key={idx} position={b.pos} rotation={b.rot} castShadow>
                <cylinderGeometry args={[b.r * 0.6, b.r, b.len, 7]} />
                <meshStandardMaterial map={bark.map} bumpMap={bark.bumpMap} bumpScale={0.03} roughness={0.92} />
              </mesh>
            ))}
            {/* Organic Layered Foliage Clusters */}
            {DECIDUOUS_CLUSTERS.map((c, idx) => (
              <mesh
                key={idx}
                position={c.pos}
                scale={c.scale}
                rotation={[idx * 0.4, idx * 0.9, idx * 0.2]}
                castShadow
                receiveShadow
              >
                <icosahedronGeometry args={[0.78, 1]} />
                <meshStandardMaterial color={c.color} roughness={0.86} />
              </mesh>
            ))}
          </group>
        );

      case 'tree_maple':
        return (
          <group>
            {/* Sinuous Multi-Stem Japanese Maple Trunk */}
            <mesh position={[-0.08, 0.75, 0]} rotation={[0.05, 0, 0.16]} castShadow receiveShadow>
              <cylinderGeometry args={[0.1, 0.18, 1.55, 9]} />
              <meshStandardMaterial map={bark.map} bumpMap={bark.bumpMap} bumpScale={0.03} color="#75685e" roughness={0.9} />
            </mesh>
            <mesh position={[0.14, 0.85, 0.06]} rotation={[-0.08, 0, -0.22]} castShadow receiveShadow>
              <cylinderGeometry args={[0.08, 0.14, 1.7, 9]} />
              <meshStandardMaterial map={bark.map} bumpMap={bark.bumpMap} bumpScale={0.03} color="#75685e" roughness={0.9} />
            </mesh>
            {/* Spreading Ornamental Branches */}
            {[
              { pos: [0.45, 1.75, 0.2] as [number, number, number], rot: [0.25, 0, -0.78] as [number, number, number], len: 1.1 },
              { pos: [-0.48, 1.85, -0.15] as [number, number, number], rot: [-0.15, 0, 0.82] as [number, number, number], len: 1.15 },
              { pos: [-0.15, 1.65, 0.38] as [number, number, number], rot: [0.68, 0, 0.25] as [number, number, number], len: 0.9 },
            ].map((b, i) => (
              <mesh key={i} position={b.pos} rotation={b.rot} castShadow>
                <cylinderGeometry args={[0.035, 0.065, b.len, 7]} />
                <meshStandardMaterial color="#594d44" roughness={0.9} />
              </mesh>
            ))}
            {/* Horizontal Tiered Crimson Foliage Pads */}
            {MAPLE_TIERS.map((tier, idx) => (
              <mesh key={idx} position={tier.pos} scale={tier.scale} rotation={[0, idx * 0.7, 0]} castShadow receiveShadow>
                <icosahedronGeometry args={[0.72, 1]} />
                <meshStandardMaterial color={tier.color} roughness={0.8} />
              </mesh>
            ))}
          </group>
        );

      case 'tree_palm':
        return (
          <group>
            {/* Segmented Ringed Curved Palm Trunk */}
            {Array.from({ length: 8 }, (_, idx) => {
              const t = idx / 7;
              const y = 0.24 + idx * 0.45;
              const x = Math.sin(t * 1.1) * 0.35;
              const rBot = 0.22 - t * 0.08;
              const rTop = 0.2 - t * 0.08;
              return (
                <mesh
                  key={idx}
                  position={[x, y, 0]}
                  rotation={[0, 0, -Math.cos(t * 1.1) * 0.12]}
                  castShadow
                  receiveShadow
                >
                  <cylinderGeometry args={[rTop, rBot, 0.48, 9]} />
                  <meshStandardMaterial map={bark.map} bumpMap={bark.bumpMap} bumpScale={0.04} color="#9c8570" roughness={0.92} />
                </mesh>
              );
            })}
            {/* Crownshaft & Arching Pinnate Fronds */}
            <group position={[0.32, 3.65, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.14, 0.13, 0.42, 8]} />
                <meshStandardMaterial color="#4a7038" roughness={0.85} />
              </mesh>
              {Array.from({ length: 10 }, (_, idx) => {
                const angle = (idx / 10) * Math.PI * 2;
                const pitch = idx % 2 === 0 ? 0.12 : -0.18;
                return (
                  <group key={idx} rotation={[0, angle, 0]}>
                    <group rotation={[0, 0, pitch]}>
                      <mesh position={[0.65, 0.12, 0]} rotation={[0, 0, -0.15]} castShadow>
                        <boxGeometry args={[1.3, 0.035, 0.18]} />
                        <meshStandardMaterial color="#3c7d3f" roughness={0.78} />
                      </mesh>
                      <mesh position={[1.42, -0.16, 0]} rotation={[0, 0, -0.58]} castShadow>
                        <boxGeometry args={[0.95, 0.03, 0.28]} />
                        <meshStandardMaterial color="#498f49" roughness={0.78} />
                      </mesh>
                      <mesh position={[2.0, -0.58, 0]} rotation={[0, 0, -0.95]} castShadow>
                        <boxGeometry args={[0.55, 0.025, 0.18]} />
                        <meshStandardMaterial color="#367038" roughness={0.8} />
                      </mesh>
                    </group>
                  </group>
                );
              })}
            </group>
          </group>
        );

      case 'shrub_round':
        return (
          <group>
            {[
              { pos: [0, 0.42, 0] as [number, number, number], s: [0.62, 0.52, 0.6] as [number, number, number], c: '#316435' },
              { pos: [0.36, 0.34, 0.22] as [number, number, number], s: [0.46, 0.4, 0.44] as [number, number, number], c: '#3f7841' },
              { pos: [-0.32, 0.38, -0.2] as [number, number, number], s: [0.45, 0.42, 0.46] as [number, number, number], c: '#29572d' },
              { pos: [0.1, 0.64, -0.1] as [number, number, number], s: [0.4, 0.35, 0.38] as [number, number, number], c: '#48884a' },
            ].map((tuft, idx) => (
              <mesh
                key={idx}
                position={tuft.pos}
                scale={tuft.s}
                rotation={[idx * 0.5, idx * 0.8, 0]}
                castShadow
                receiveShadow
              >
                <icosahedronGeometry args={[0.72, 1]} />
                <meshStandardMaterial color={tuft.c} roughness={0.88} />
              </mesh>
            ))}
          </group>
        );

      case 'flower_bed':
        return (
          <group>
            {/* Stone Edging Border */}
            <mesh position={[0, 0.11, 0]} receiveShadow castShadow>
              <boxGeometry args={[3.5, 0.22, 1.38]} />
              <meshStandardMaterial map={limestone.map} bumpMap={limestone.bumpMap} bumpScale={0.025} roughness={0.86} />
            </mesh>
            {/* Dark Mulch Soil */}
            <mesh position={[0, 0.21, 0]} receiveShadow>
              <boxGeometry args={[3.22, 0.04, 1.1]} />
              <meshStandardMaterial color="#3b2c20" roughness={0.96} />
            </mesh>
            {/* Layered Botanical Tufts & Blossoms */}
            {[-1.2, -0.6, 0, 0.6, 1.2].map((px, i) => {
              const pz = i % 2 === 0 ? 0.18 : -0.18;
              const bloomColor = ['#e86f7c', '#f2c14e', '#9c6ade', '#f48fb1', '#e86f7c'][i];
              return (
                <group key={px} position={[px, 0.24, pz]}>
                  <mesh position={[0, 0.18, 0]} scale={[0.42, 0.32, 0.38]} castShadow>
                    <icosahedronGeometry args={[0.65, 1]} />
                    <meshStandardMaterial color={i % 2 === 0 ? '#356d38' : '#448046'} roughness={0.86} />
                  </mesh>
                  {[
                    [0, 0.36, 0],
                    [-0.12, 0.32, 0.1],
                    [0.14, 0.34, -0.08],
                  ].map(([bx, by, bz], bIdx) => (
                    <mesh key={bIdx} position={[bx, by, bz]}>
                      <icosahedronGeometry args={[0.09, 0]} />
                      <meshStandardMaterial color={bloomColor} roughness={0.55} />
                    </mesh>
                  ))}
                </group>
              );
            })}
          </group>
        );

      case 'planter_pot':
        return (
          <group>
            {/* Terracotta Urn Body + Rim */}
            <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.34, 0.22, 0.64, 16]} />
              <meshStandardMaterial color="#b36544" roughness={0.78} />
            </mesh>
            <mesh position={[0, 0.62, 0]} castShadow>
              <cylinderGeometry args={[0.38, 0.36, 0.08, 16]} />
              <meshStandardMaterial color="#c47451" roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.61, 0]}>
              <cylinderGeometry args={[0.31, 0.31, 0.04, 14]} />
              <meshStandardMaterial color="#36271c" roughness={0.95} />
            </mesh>
            {/* Radiating Agave / Tropical Sword Leaves */}
            {Array.from({ length: 8 }, (_, idx) => {
              const angle = (idx / 8) * Math.PI * 2;
              return (
                <group key={idx} position={[0, 0.65, 0]} rotation={[0, angle, 0]}>
                  <mesh position={[0.16, 0.28, 0]} rotation={[0, 0, -0.42]} castShadow>
                    <coneGeometry args={[0.075, 0.64, 4]} />
                    <meshStandardMaterial color={idx % 2 === 0 ? '#3c7c45' : '#4e9157'} roughness={0.75} />
                  </mesh>
                </group>
              );
            })}
          </group>
        );

      case 'pool_rect':
        return (
          <group>
            {/* Recessed Mosaic Basin Floor */}
            <mesh position={[0, 0.04, 0]} receiveShadow>
              <boxGeometry args={[4.2, 0.04, 8.0]} />
              <meshStandardMaterial color="#1d6d85" roughness={0.4} />
            </mesh>
            {/* Travertine Mitered Coping Frame (4 sides) */}
            <mesh position={[-2.25, 0.11, 0]} receiveShadow castShadow>
              <boxGeometry args={[0.48, 0.22, 8.8]} />
              <meshStandardMaterial map={travertine.map} bumpMap={travertine.bumpMap} bumpScale={0.02} roughness={0.72} />
            </mesh>
            <mesh position={[2.25, 0.11, 0]} receiveShadow castShadow>
              <boxGeometry args={[0.48, 0.22, 8.8]} />
              <meshStandardMaterial map={travertine.map} bumpMap={travertine.bumpMap} bumpScale={0.02} roughness={0.72} />
            </mesh>
            <mesh position={[0, 0.11, -4.16]} receiveShadow castShadow>
              <boxGeometry args={[4.05, 0.22, 0.48]} />
              <meshStandardMaterial map={travertine.map} bumpMap={travertine.bumpMap} bumpScale={0.02} roughness={0.72} />
            </mesh>
            <mesh position={[0, 0.11, 4.16]} receiveShadow castShadow>
              <boxGeometry args={[4.05, 0.22, 0.48]} />
              <meshStandardMaterial map={travertine.map} bumpMap={travertine.bumpMap} bumpScale={0.02} roughness={0.72} />
            </mesh>
            {/* Submerged Entry Steps */}
            <mesh position={[0, 0.09, -3.55]} receiveShadow>
              <boxGeometry args={[3.95, 0.06, 0.6]} />
              <meshStandardMaterial color="#67b6c9" roughness={0.35} />
            </mesh>
            {/* Stainless Pool Handrail */}
            <mesh position={[1.7, 0.42, -3.7]} castShadow>
              <cylinderGeometry args={[0.03, 0.03, 0.65, 8]} />
              <meshStandardMaterial color="#d8dee0" metalness={0.88} roughness={0.2} />
            </mesh>
            <mesh position={[1.7, 0.72, -3.9]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.03, 0.03, 0.45, 8]} />
              <meshStandardMaterial color="#d8dee0" metalness={0.88} roughness={0.2} />
            </mesh>
            {/* Reflective Rippling Water Surface */}
            <mesh position={[0, 0.16, 0]} receiveShadow>
              <boxGeometry args={[4.02, 0.02, 7.85]} />
              <meshPhysicalMaterial
                color="#2698b5"
                roughness={0.06}
                metalness={0.12}
                clearcoat={1}
                clearcoatRoughness={0.05}
                reflectivity={0.95}
                bumpMap={waterBump}
                bumpScale={0.015}
                transparent
                opacity={0.84}
              />
            </mesh>
            {nightGlow && (
              <pointLight position={[0, 0.35, 0]} color="#49d6f2" intensity={1.8} distance={7} />
            )}
          </group>
        );

      case 'pond_lotus':
        return (
          <group>
            {/* Dark Pond Liner Basin */}
            <mesh position={[0, 0.05, 0]} receiveShadow>
              <cylinderGeometry args={[2.35, 2.35, 0.06, 28]} />
              <meshStandardMaterial color="#17383d" roughness={0.6} />
            </mesh>
            {/* Natural River Boulder Rim */}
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
                  <dodecahedronGeometry args={[sz, 0]} />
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
            {/* Reflective Rippling Pond Water */}
            <mesh position={[0, 0.14, 0]} receiveShadow>
              <cylinderGeometry args={[2.28, 2.28, 0.03, 28]} />
              <meshPhysicalMaterial
                color="#20575e"
                roughness={0.08}
                metalness={0.18}
                clearcoat={1}
                clearcoatRoughness={0.06}
                bumpMap={waterBump}
                bumpScale={0.018}
                transparent
                opacity={0.9}
              />
            </mesh>
            {/* Lily Pads & Multi-Petal Lotus Blooms */}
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
            {/* Stacked-Stone Feature Wall */}
            <mesh position={[0, 1.25, -0.35]} castShadow receiveShadow>
              <boxGeometry args={[4.2, 2.5, 0.56]} />
              <meshStandardMaterial map={slate.map} bumpMap={slate.bumpMap} bumpScale={0.05} roughness={0.88} />
            </mesh>
            {/* Travertine Coping Cap */}
            <mesh position={[0, 2.54, -0.35]} castShadow receiveShadow>
              <boxGeometry args={[4.36, 0.12, 0.68]} />
              <meshStandardMaterial map={travertine.map} bumpMap={travertine.bumpMap} bumpScale={0.02} roughness={0.75} />
            </mesh>
            {/* Stainless Spillway Weir Lip */}
            <mesh position={[0, 1.56, 0.02]} castShadow>
              <boxGeometry args={[1.65, 0.08, 0.34]} />
              <meshStandardMaterial color="#9aa3a6" metalness={0.85} roughness={0.22} />
            </mesh>
            {/* Cascading Animated Water Sheet */}
            <mesh position={[0, 0.98, 0.16]}>
              <boxGeometry args={[1.56, 1.15, 0.04]} />
              <meshPhysicalMaterial
                color="#8ee0f2"
                roughness={0.08}
                clearcoat={1}
                bumpMap={waterBump}
                bumpScale={0.03}
                transparent
                opacity={0.72}
              />
            </mesh>
            {/* Stone Catch Basin */}
            <mesh position={[0, 0.22, 0.58]} castShadow receiveShadow>
              <boxGeometry args={[4.45, 0.44, 1.36]} />
              <meshStandardMaterial map={limestone.map} bumpMap={limestone.bumpMap} bumpScale={0.03} roughness={0.84} />
            </mesh>
            <mesh position={[0, 0.45, 0.58]} receiveShadow>
              <boxGeometry args={[4.05, 0.04, 1.05]} />
              <meshPhysicalMaterial
                color="#2a8fa8"
                roughness={0.06}
                clearcoat={1}
                bumpMap={waterBump}
                bumpScale={0.02}
                transparent
                opacity={0.88}
              />
            </mesh>
            {/* Foam Splash Accent */}
            <mesh position={[0, 0.48, 0.18]}>
              <boxGeometry args={[1.6, 0.05, 0.18]} />
              <meshStandardMaterial color="#eef9fc" roughness={0.4} transparent opacity={0.82} />
            </mesh>
          </group>
        );

      case 'pergola_lounge':
        return (
          <group>
            {/* Planked Cedar Deck */}
            <mesh position={[0, 0.11, 0]} receiveShadow castShadow>
              <boxGeometry args={[4.5, 0.22, 4.1]} />
              <meshStandardMaterial map={teak.map} bumpMap={teak.bumpMap} bumpScale={0.03} roughness={0.82} />
            </mesh>
            {/* 4 Posts with Stone Base Plinths */}
            {[
              [-1.98, -1.78],
              [1.98, -1.78],
              [-1.98, 1.78],
              [1.98, 1.78],
            ].map(([px, pz], idx) => (
              <group key={idx} position={[px, 0, pz]}>
                <mesh position={[0, 0.28, 0]} castShadow>
                  <boxGeometry args={[0.28, 0.16, 0.28]} />
                  <meshStandardMaterial map={limestone.map} roughness={0.85} />
                </mesh>
                <mesh position={[0, 1.52, 0]} castShadow>
                  <boxGeometry args={[0.18, 2.5, 0.18]} />
                  <meshStandardMaterial map={darkWood.map} bumpMap={darkWood.bumpMap} bumpScale={0.025} roughness={0.82} />
                </mesh>
              </group>
            ))}
            {/* Perimeter Beams & Slatted Shade Rafters */}
            <mesh position={[0, 2.8, -1.78]} castShadow>
              <boxGeometry args={[4.5, 0.2, 0.2]} />
              <meshStandardMaterial map={darkWood.map} bumpMap={darkWood.bumpMap} bumpScale={0.025} roughness={0.82} />
            </mesh>
            <mesh position={[0, 2.8, 1.78]} castShadow>
              <boxGeometry args={[4.5, 0.2, 0.2]} />
              <meshStandardMaterial map={darkWood.map} bumpMap={darkWood.bumpMap} bumpScale={0.025} roughness={0.82} />
            </mesh>
            {[-1.8, -1.35, -0.9, -0.45, 0, 0.45, 0.9, 1.35, 1.8].map((rx) => (
              <mesh key={rx} position={[rx, 2.95, 0]} castShadow>
                <boxGeometry args={[0.09, 0.16, 4.2]} />
                <meshStandardMaterial map={cedar.map} bumpMap={cedar.bumpMap} bumpScale={0.02} roughness={0.8} />
              </mesh>
            ))}
            {/* Hanging Brass Lanterns */}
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
                    emissiveIntensity={nightGlow ? 2.2 : 0.4}
                    roughness={0.2}
                  />
                </mesh>
              </group>
            ))}
            {/* Teak & Linen Outdoor Sofa + Accent Pillows */}
            <group position={[0, 0.22, -0.88]}>
              <mesh position={[0, 0.16, 0]} castShadow>
                <boxGeometry args={[2.5, 0.14, 0.96]} />
                <meshStandardMaterial map={teak.map} roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.32, 0.04]} castShadow>
                <boxGeometry args={[2.32, 0.2, 0.84]} />
                <meshStandardMaterial color="#ede7da" roughness={0.9} />
              </mesh>
              <mesh position={[0, 0.58, -0.35]} castShadow>
                <boxGeometry args={[2.34, 0.42, 0.2]} />
                <meshStandardMaterial color="#e3dccb" roughness={0.9} />
              </mesh>
              {[-1.18, 1.18].map((ax) => (
                <mesh key={ax} position={[ax, 0.36, 0]} castShadow>
                  <boxGeometry args={[0.12, 0.38, 0.92]} />
                  <meshStandardMaterial map={teak.map} roughness={0.8} />
                </mesh>
              ))}
              {[-0.8, 0.8].map((px) => (
                <mesh key={px} position={[px, 0.52, -0.15]} rotation={[0.2, px > 0 ? -0.25 : 0.25, 0]} castShadow>
                  <boxGeometry args={[0.36, 0.3, 0.12]} />
                  <meshStandardMaterial color="#2f5949" roughness={0.85} />
                </mesh>
              ))}
            </group>
            {/* Slatted Coffee Table */}
            <mesh position={[0, 0.46, 0.52]} castShadow>
              <boxGeometry args={[1.2, 0.08, 0.68]} />
              <meshStandardMaterial map={darkWood.map} roughness={0.78} />
            </mesh>
            {[
              [-0.5, 0.32, 0.24],
              [0.5, 0.32, 0.24],
              [-0.5, 0.32, 0.8],
              [0.5, 0.32, 0.8],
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
            {/* Raised Cedar Deck & Front Entry Step */}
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
            {/* Hipped Shingle Roof & Finial */}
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
            {/* Bistro Table & Two Chairs */}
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
            {/* Individually Spaced Arched Timber Planks */}
            {Array.from({ length: 11 }, (_, i) => {
              const bx = -1.35 + i * 0.27;
              const archY = 0.52 - (bx * bx) * 0.19;
              return (
                <mesh
                  key={i}
                  position={[bx, archY, 0]}
                  rotation={[0, 0, -bx * 0.24]}
                  castShadow
                  receiveShadow
                >
                  <boxGeometry args={[0.23, 0.09, 1.48]} />
                  <meshStandardMaterial map={teak.map} bumpMap={teak.bumpMap} bumpScale={0.025} roughness={0.82} />
                </mesh>
              );
            })}
            {/* Curved Side Stringers & Railings */}
            {[-0.7, 0.7].map((rz) => (
              <group key={rz}>
                {[-1.25, -0.42, 0.42, 1.25].map((px) => {
                  const baseY = 0.52 - (px * px) * 0.19;
                  return (
                    <mesh key={px} position={[px, baseY + 0.36, rz]} castShadow>
                      <boxGeometry args={[0.09, 0.72, 0.09]} />
                      <meshStandardMaterial map={darkWood.map} roughness={0.84} />
                    </mesh>
                  );
                })}
                <mesh position={[-0.65, 1.06, rz]} rotation={[0, 0, 0.18]} castShadow>
                  <boxGeometry args={[1.42, 0.08, 0.1]} />
                  <meshStandardMaterial map={darkWood.map} roughness={0.84} />
                </mesh>
                <mesh position={[0.65, 1.06, rz]} rotation={[0, 0, -0.18]} castShadow>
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
            {/* Flagstone Pad */}
            <mesh position={[0, 0.04, 0]} receiveShadow>
              <cylinderGeometry args={[1.55, 1.6, 0.08, 24]} />
              <meshStandardMaterial map={limestone.map} bumpMap={limestone.bumpMap} bumpScale={0.02} roughness={0.86} />
            </mesh>
            {/* Arbor Posts & Rafters */}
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
            {/* Climbing Vine Foliage Clusters */}
            {[
              [-1.08, 1.85, 0.22],
              [-0.75, 2.66, 0.15],
              [0.05, 2.68, -0.1],
              [0.82, 2.66, 0.18],
              [1.08, 1.9, -0.18],
            ].map(([vx, vy, vz], idx) => (
              <mesh key={idx} position={[vx, vy, vz]} scale={[0.45, 0.3, 0.42]} castShadow>
                <icosahedronGeometry args={[0.68, 1]} />
                <meshStandardMaterial color={idx % 2 === 0 ? '#3f783b' : '#528f48'} roughness={0.85} />
              </mesh>
            ))}
            {/* Contoured Garden Bench */}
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
            <mesh position={[0, 0.22, -0.95]} castShadow receiveShadow>
              <boxGeometry args={[7.1, 0.44, 1.8]} />
              <meshStandardMaterial map={slate.map} bumpMap={slate.bumpMap} bumpScale={0.03} roughness={0.88} />
            </mesh>
            {/* Architectural Stucco Facade */}
            <mesh position={[0, 2.05, -0.95]} castShadow receiveShadow>
              <boxGeometry args={[7.0, 3.3, 1.7]} />
              <meshStandardMaterial color="#f2ede3" roughness={0.88} />
            </mesh>
            {/* Timber Cladding Accent Pier */}
            <mesh position={[-2.65, 2.05, -0.07]} castShadow>
              <boxGeometry args={[1.45, 3.25, 0.1]} />
              <meshStandardMaterial map={cedar.map} bumpMap={cedar.bumpMap} bumpScale={0.025} roughness={0.78} />
            </mesh>
            {/* Cantilevered Roof Fascia & Timber Soffit */}
            <mesh position={[0, 3.82, -0.45]} castShadow>
              <boxGeometry args={[7.6, 0.26, 2.85]} />
              <meshStandardMaterial color="#313936" roughness={0.7} metalness={0.18} />
            </mesh>
            {/* Sliding Glass Doors with Dark Bronze Mullions & Warm Interior Glow */}
            <mesh position={[0.45, 1.62, -0.14]}>
              <boxGeometry args={[4.1, 2.45, 0.08]} />
              <meshStandardMaterial
                color="#2c3d42"
                emissive={nightGlow ? '#ffd596' : '#000000'}
                emissiveIntensity={nightGlow ? 0.55 : 0}
                roughness={0.8}
              />
            </mesh>
            <mesh position={[0.45, 1.62, -0.07]}>
              <boxGeometry args={[3.95, 2.32, 0.04]} />
              <meshPhysicalMaterial
                color="#7fa9b8"
                metalness={0.15}
                roughness={0.06}
                clearcoat={1}
                reflectivity={0.95}
                transparent
                opacity={0.72}
              />
            </mesh>
            {/* Window Mullions */}
            {[-1.52, -0.2, 1.12, 2.42].map((mx) => (
              <mesh key={mx} position={[mx, 1.62, -0.05]}>
                <boxGeometry args={[0.07, 2.38, 0.08]} />
                <meshStandardMaterial color="#272c2a" metalness={0.5} roughness={0.4} />
              </mesh>
            ))}
            {/* Tiled Limestone Veranda & Steps */}
            <mesh position={[0, 0.14, 0.88]} receiveShadow castShadow>
              <boxGeometry args={[7.1, 0.28, 2.05]} />
              <meshStandardMaterial map={travertine.map} bumpMap={travertine.bumpMap} bumpScale={0.02} roughness={0.76} />
            </mesh>
            <mesh position={[0, 0.06, 2.08]} receiveShadow castShadow>
              <boxGeometry args={[3.4, 0.12, 0.45]} />
              <meshStandardMaterial map={travertine.map} roughness={0.78} />
            </mesh>
          </group>
        );

      case 'path_tile':
        return (
          <group>
            <mesh position={[0, 0.02, 0]} receiveShadow>
              <boxGeometry args={[1.45, 0.04, 0.95]} />
              <meshStandardMaterial color="#968f80" roughness={0.95} />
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
                emissiveIntensity={nightGlow ? 2.6 : 0.7}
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
              <meshStandardMaterial map={slate.map} bumpMap={slate.bumpMap} bumpScale={0.04} color="#8c887f" roughness={0.94} />
            </mesh>
            <mesh position={[0.45, 0.18, 0.25]} scale={[0.7, 0.55, 0.65]} rotation={[0.4, 1.2, 0]} castShadow receiveShadow>
              <dodecahedronGeometry args={[0.4, 0]} />
              <meshStandardMaterial map={slate.map} bumpMap={slate.bumpMap} bumpScale={0.04} color="#76736c" roughness={0.95} />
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
