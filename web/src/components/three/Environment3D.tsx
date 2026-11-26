import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer, Sky } from '@react-three/drei';
import * as THREE from 'three';
import {
  getAsphaltTextures,
  getBarkTextures,
  getConcreteTextures,
  getFoliageLeafTexture,
  getGrassTextures,
  getGrassTuftTexture,
  getGravelTextures,
  getStoneTextures,
  getStuccoTextures,
  getWaterCausticTexture,
  getWaterRippleBump,
  getWoodTextures,
} from './ProceduralTextures';
import type { GardenScene, SceneItem } from '../../api/client';

export type RenderQuality = 'ultra' | 'balanced';

interface Environment3DProps {
  scene: GardenScene;
  quality?: RenderQuality;
  onDeselect: () => void;
}

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Merge two crossed planes so every grass tuft / tree card has full 3D volume. */
function createCrossedQuadGeometry(width: number, height: number, yOffset = 0): THREE.BufferGeometry {
  const g1 = new THREE.PlaneGeometry(width, height);
  g1.translate(0, yOffset, 0);
  const g2 = new THREE.PlaneGeometry(width, height);
  g2.rotateY(Math.PI / 2);
  g2.translate(0, yOffset, 0);

  const pos1 = g1.attributes.position.array as Float32Array;
  const pos2 = g2.attributes.position.array as Float32Array;
  const norm1 = g1.attributes.normal.array as Float32Array;
  const norm2 = g2.attributes.normal.array as Float32Array;
  const uv1 = g1.attributes.uv.array as Float32Array;
  const uv2 = g2.attributes.uv.array as Float32Array;
  const idx1 = g1.index!.array;
  const idx2 = g2.index!.array;

  const merged = new THREE.BufferGeometry();
  const positions = new Float32Array(pos1.length + pos2.length);
  positions.set(pos1, 0);
  positions.set(pos2, pos1.length);

  const normals = new Float32Array(norm1.length + norm2.length);
  normals.set(norm1, 0);
  normals.set(norm2, norm1.length);

  const uvs = new Float32Array(uv1.length + uv2.length);
  uvs.set(uv1, 0);
  uvs.set(uv2, uv1.length);

  const vertCount1 = pos1.length / 3;
  const indices = new Uint16Array(idx1.length + idx2.length);
  indices.set(idx1, 0);
  for (let i = 0; i < idx2.length; i++) {
    indices[idx1.length + i] = idx2[i] + vertCount1;
  }

  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  g1.dispose();
  g2.dispose();
  return merged;
}

function isInsideExclusionZone(tx: number, tz: number, items: SceneItem[]): boolean {
  for (const item of items) {
    const sc = item.scale || 1;
    const dx = tx - item.x;
    const dz = tz - item.z;
    const cos = Math.cos(-item.rotationY);
    const sin = Math.sin(-item.rotationY);
    const lx = dx * cos - dz * sin;
    const lz = dx * sin + dz * cos;

    switch (item.type) {
      case 'pool_rect':
        if (Math.abs(lx) < 2.6 * sc && Math.abs(lz) < 4.55 * sc) return true;
        break;
      case 'pond_lotus':
        if (lx * lx + lz * lz < (2.75 * sc) ** 2) return true;
        break;
      case 'house_patio':
        if (Math.abs(lx) < 3.95 * sc && lz > -2.1 * sc && lz < 2.55 * sc) return true;
        break;
      case 'pergola_lounge':
        if (Math.abs(lx) < 2.4 * sc && Math.abs(lz) < 2.2 * sc) return true;
        break;
      case 'gazebo':
        if (Math.abs(lx) < 2.15 * sc && Math.abs(lz) < 2.35 * sc) return true;
        break;
      case 'waterfall_wall':
        if (Math.abs(lx) < 2.35 * sc && lz > -0.8 * sc && lz < 1.4 * sc) return true;
        break;
      case 'bench_arbor':
        if (lx * lx + lz * lz < (1.68 * sc) ** 2) return true;
        break;
      case 'flower_bed':
        if (Math.abs(lx) < 1.9 * sc && Math.abs(lz) < 0.85 * sc) return true;
        break;
      case 'path_tile':
        if (Math.abs(lx) < 0.82 * sc && Math.abs(lz) < 0.58 * sc) return true;
        break;
      case 'stepping_stone':
        if (lx * lx + lz * lz < (0.68 * sc) ** 2) return true;
        break;
      case 'boulder':
        if (lx * lx + lz * lz < (0.85 * sc) ** 2) return true;
        break;
      default:
        break;
    }
  }
  return false;
}

const InstancedLawnTufts: React.FC<{
  lotWidth: number;
  lotDepth: number;
  items: SceneItem[];
  count: number;
  visible: boolean;
}> = ({ lotWidth, lotDepth, items, count, visible }) => {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const tuftTex = useMemo(() => getGrassTuftTexture(), []);
  const geom = useMemo(() => createCrossedQuadGeometry(0.44, 0.24, 0.11), []);

  useEffect(() => {
    return () => geom.dispose();
  }, [geom]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || !visible) return;

    const rand = seededRand(8801);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const usableW = Math.max(4, lotWidth - 1.5);
    const usableD = Math.max(4, lotDepth - 1.5);

    let placed = 0;
    let attempts = 0;
    const maxAttempts = count * 8;

    while (placed < count && attempts < maxAttempts) {
      attempts += 1;
      const tx = (rand() - 0.5) * usableW;
      const tz = (rand() - 0.5) * usableD;
      if (isInsideExclusionZone(tx, tz, items)) continue;

      dummy.position.set(tx, 0.0, tz);
      dummy.rotation.set(0, rand() * Math.PI, 0);
      const s = 0.72 + rand() * 0.65;
      dummy.scale.set(s, 0.8 + rand() * 0.65, s);
      dummy.updateMatrix();
      mesh.setMatrixAt(placed, dummy.matrix);

      color.setHSL(0.27 + (rand() - 0.5) * 0.04, 0.42 + rand() * 0.12, 0.44 + rand() * 0.14);
      mesh.setColorAt(placed, color);
      placed += 1;
    }

    // Zero out any unused instances if lot is densely paved
    dummy.scale.set(0, 0, 0);
    dummy.updateMatrix();
    for (let i = placed; i < count; i++) {
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [lotWidth, lotDepth, items, count, visible]);

  if (!visible) return null;

  return (
    <instancedMesh ref={meshRef} args={[geom, undefined, count]} receiveShadow>
      <meshStandardMaterial
        map={tuftTex}
        alphaTest={0.35}
        side={THREE.DoubleSide}
        roughness={0.88}
      />
    </instancedMesh>
  );
};

const InstancedSurroundTrees: React.FC<{
  halfW: number;
  halfD: number;
}> = ({ halfW, halfD }) => {
  const trunkRef = useRef<THREE.InstancedMesh | null>(null);
  const canopyRef = useRef<THREE.InstancedMesh | null>(null);

  const barkTex = useMemo(() => getBarkTextures(), []);
  const leafTex = useMemo(() => getFoliageLeafTexture('deciduous'), []);
  const trunkGeom = useMemo(() => new THREE.CylinderGeometry(0.14, 0.24, 3.2, 8), []);
  const canopyGeom = useMemo(() => createCrossedQuadGeometry(4.2, 4.0, 0), []);

  useEffect(() => {
    return () => {
      trunkGeom.dispose();
      canopyGeom.dispose();
    };
  }, [trunkGeom, canopyGeom]);

  const positions = useMemo(() => {
    const rand = seededRand(9902);
    const pts: Array<{ x: number; z: number; scale: number; rot: number }> = [];
    // Street trees along front boulevard verge
    for (let sx = -26; sx <= 26; sx += 11) {
      if (Math.abs(sx) < 4.5) continue; // Keep driveway clear
      pts.push({ x: sx + (rand() - 0.5) * 1.2, z: halfD + 2.8, scale: 0.95 + rand() * 0.25, rot: rand() * Math.PI });
    }
    // Neighbourhood & distant woodland treeline
    for (let i = 0; i < 34; i++) {
      const ang = (i / 34) * Math.PI * 2;
      const dist = Math.max(halfW, halfD) + 18 + (i % 4) * 7;
      const px = Math.cos(ang) * dist;
      const pz = Math.sin(ang) * dist;
      // Keep road strip clear
      if (pz > halfD + 2.0 && pz < halfD + 13.5) continue;
      pts.push({ x: px, z: pz, scale: 1.05 + (i % 3) * 0.3, rot: rand() * Math.PI });
    }
    return pts;
  }, [halfW, halfD]);

  useEffect(() => {
    const trunks = trunkRef.current;
    const canopies = canopyRef.current;
    if (!trunks || !canopies) return;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    positions.forEach((p, idx) => {
      dummy.position.set(p.x, 1.55 * p.scale, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, 3.8 * p.scale, p.z);
      dummy.rotation.set(0.12, p.rot, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      canopies.setMatrixAt(idx, dummy.matrix);

      color.setHSL(0.28 + (idx % 3) * 0.015, 0.36, 0.85 - (idx % 4) * 0.07);
      canopies.setColorAt(idx, color);
    });
    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
  }, [positions]);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[trunkGeom, undefined, positions.length]} castShadow receiveShadow>
        <meshStandardMaterial map={barkTex.map} bumpMap={barkTex.bumpMap} bumpScale={0.03} roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={canopyRef} args={[canopyGeom, undefined, positions.length]} castShadow receiveShadow>
        <meshStandardMaterial
          map={leafTex}
          alphaTest={0.4}
          side={THREE.DoubleSide}
          roughness={0.84}
        />
      </instancedMesh>
    </group>
  );
};

const NeighbourResidence: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  wallColor?: string;
  roofColor?: string;
  nightGlow?: boolean;
}> = ({
  position,
  rotationY = 0,
  wallColor = '#e6e0d5',
  roofColor = '#3a403e',
  nightGlow = false,
}) => {
  const stucco = useMemo(() => getStuccoTextures(), []);
  const wood = useMemo(() => getWoodTextures('cedar'), []);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Main Residential Volume */}
      <mesh position={[0, 1.9, 0]} castShadow receiveShadow>
        <boxGeometry args={[9.4, 3.8, 7.6]} />
        <meshStandardMaterial map={stucco.map} color={wallColor} roughness={0.88} />
      </mesh>
      {/* Secondary Garage / Wing */}
      <mesh position={[6.1, 1.5, 0.6]} castShadow receiveShadow>
        <boxGeometry args={[3.4, 3.0, 6.2]} />
        <meshStandardMaterial map={stucco.map} color="#ded8cc" roughness={0.88} />
      </mesh>
      {/* Contemporary Flat Roof Overhangs */}
      <mesh position={[0, 3.92, 0.2]} castShadow>
        <boxGeometry args={[10.2, 0.26, 8.4]} />
        <meshStandardMaterial color={roofColor} roughness={0.72} metalness={0.18} />
      </mesh>
      <mesh position={[6.1, 3.1, 0.65]} castShadow>
        <boxGeometry args={[3.9, 0.22, 6.7]} />
        <meshStandardMaterial color={roofColor} roughness={0.72} metalness={0.18} />
      </mesh>
      {/* Garage Timber Door */}
      <mesh position={[6.1, 1.15, 3.72]}>
        <boxGeometry args={[2.5, 2.1, 0.08]} />
        <meshStandardMaterial map={wood.map} roughness={0.78} />
      </mesh>
      {/* Recessed Windows with Glass & Frames */}
      {[-2.4, 1.4].map((wx) => (
        <group key={wx} position={[wx, 2.05, 3.82]}>
          <mesh>
            <boxGeometry args={[2.4, 1.7, 0.06]} />
            <meshStandardMaterial color="#252928" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, 0.02]}>
            <boxGeometry args={[2.22, 1.52, 0.04]} />
            <meshPhysicalMaterial
              color="#7da0ad"
              emissive={nightGlow ? '#ffd9a0' : '#000000'}
              emissiveIntensity={nightGlow ? 0.32 : 0}
              roughness={0.08}
              clearcoat={1}
              reflectivity={0.95}
            />
          </mesh>
        </group>
      ))}
      {/* Neighbour Lawn & Perimeter Hedge */}
      <mesh position={[1.5, 0.02, 5.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 4.2]} />
        <meshStandardMaterial color="#4e7340" roughness={0.95} />
      </mesh>
      <mesh position={[-1.4, 0.55, 6.8]} castShadow receiveShadow>
        <boxGeometry args={[7.2, 1.1, 0.85]} />
        <meshStandardMaterial color="#345c32" roughness={0.92} />
      </mesh>
    </group>
  );
};

export const Environment3D: React.FC<Environment3DProps> = ({
  scene,
  quality = 'ultra',
  onDeselect,
}) => {
  const azRad = (scene.sunAzimuth * Math.PI) / 180;
  const elRad = (scene.sunElevation * Math.PI) / 180;
  const sunDist = 48;
  const sunPos: [number, number, number] = [
    Math.cos(elRad) * Math.sin(azRad) * sunDist,
    Math.max(2.5, Math.sin(elRad) * sunDist),
    Math.cos(elRad) * Math.cos(azRad) * sunDist,
  ];

  const isGolden = scene.sunElevation >= 15 && scene.sunElevation < 32;
  const isTwilight = scene.sunElevation < 15;

  const groundTextures = useMemo(() => {
    if (scene.groundStyle === 'zen_gravel') return getGravelTextures();
    if (scene.groundStyle === 'terracotta_courtyard') return getStoneTextures('limestone', 8);
    if (scene.groundStyle === 'natural_meadow') return getGrassTextures('natural_meadow');
    return getGrassTextures('lush_lawn');
  }, [scene.groundStyle]);

  const outerMeadowTex = useMemo(() => getGrassTextures('natural_meadow'), []);
  const wallStoneTex = useMemo(() => getStoneTextures('travertine', 4), []);
  const fenceWoodTex = useMemo(() => getWoodTextures('cedar'), []);
  const asphaltTex = useMemo(() => getAsphaltTextures(), []);
  const concreteTex = useMemo(() => getConcreteTextures(10, 1), []);
  const drivewayTex = useMemo(() => getConcreteTextures(2, 3), []);
  const waterBump = useMemo(() => getWaterRippleBump(), []);
  const causticTex = useMemo(() => getWaterCausticTexture(), []);

  // Sculpted surrounding rolling terrain (flat around neighborhood, gentle hills in distance)
  const terrainGeom = useMemo(() => {
    const geom = new THREE.PlaneGeometry(190, 190, 52, 52);
    geom.rotateX(-Math.PI / 2);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const dist = Math.hypot(x, z);
      if (dist > 34) {
        const blend = Math.min(1, (dist - 34) / 28);
        const h =
          (Math.sin(x * 0.055) * Math.cos(z * 0.048) * 3.8 +
            Math.sin(x * 0.11 + z * 0.09) * 1.2 +
            1.6) *
          blend;
        pos.setY(i, Math.max(-0.08, h) - 0.08);
      } else {
        pos.setY(i, -0.06);
      }
    }
    geom.computeVertexNormals();
    return geom;
  }, []);

  useEffect(() => {
    return () => terrainGeom.dispose();
  }, [terrainGeom]);

  useFrame((_, delta) => {
    waterBump.offset.x = (waterBump.offset.x + delta * 0.015) % 1;
    waterBump.offset.y = (waterBump.offset.y + delta * 0.01) % 1;
    causticTex.offset.x = (causticTex.offset.x + delta * 0.022) % 1;
    causticTex.offset.y = (causticTex.offset.y - delta * 0.014) % 1;
  });

  const skyColor = isTwilight ? '#1b2838' : isGolden ? '#efd5b2' : '#d5e7f2';
  const sunColor = isTwilight ? '#ff9f68' : isGolden ? '#ffd194' : '#fff7e8';
  const sunIntensity = isTwilight ? 0.75 : isGolden ? 1.95 : 2.25;

  const halfW = scene.lotWidth / 2;
  const halfD = scene.lotDepth / 2;
  const shadowSize = quality === 'ultra' ? 2048 : 1024;
  const grassCount = quality === 'ultra' ? 1200 : 450;

  return (
    <>
      <color attach="background" args={[skyColor]} />
      <fogExp2 attach="fog" args={[skyColor, isTwilight ? 0.01 : 0.0068]} />

      <Sky
        distance={450000}
        sunPosition={sunPos}
        turbidity={isTwilight ? 9.5 : isGolden ? 6.8 : 3.0}
        rayleigh={isTwilight ? 3.4 : isGolden ? 2.2 : 0.85}
        mieCoefficient={0.0042}
        mieDirectionalG={0.82}
      />

      {/* Procedural HDRI environment map for physically accurate water, glass & metal reflections */}
      <Environment resolution={256} frames={1}>
        <group rotation={[-Math.PI / 3, 0, 1]}>
          <Lightformer
            form="circle"
            intensity={isTwilight ? 1.3 : 3.8}
            color={sunColor}
            scale={15}
            position={[0, 15, -10]}
          />
          <Lightformer
            form="rect"
            intensity={isTwilight ? 0.7 : 1.5}
            color="#d8ecff"
            scale={[42, 18, 1]}
            position={[0, 12, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={0.55}
            color="#557544"
            scale={[42, 42, 1]}
            position={[0, -6, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          />
        </group>
      </Environment>

      {/* Multi-source architectural lighting */}
      <hemisphereLight
        args={[
          isTwilight ? '#5c7596' : '#e2f1ff',
          isTwilight ? '#222e21' : '#4b633c',
          isTwilight ? 0.45 : 0.78,
        ]}
      />
      <directionalLight
        position={sunPos}
        intensity={sunIntensity}
        color={sunColor}
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-radius={3}
        shadow-bias={-0.00035}
        shadow-normalBias={0.025}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
        shadow-camera-near={1}
        shadow-camera-far={110}
      />
      <directionalLight
        position={[-sunPos[0] * 0.6, 14, -sunPos[2] * 0.6]}
        intensity={isTwilight ? 0.22 : 0.36}
        color="#c4ddf5"
      />

      {/* Active Garden Lot Terrain */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta > 5) return;
          onDeselect();
        }}
      >
        <planeGeometry args={[scene.lotWidth, scene.lotDepth]} />
        <meshStandardMaterial
          map={groundTextures.map}
          bumpMap={groundTextures.bumpMap}
          bumpScale={scene.groundStyle === 'zen_gravel' ? 0.045 : 0.035}
          roughness={scene.groundStyle === 'terracotta_courtyard' ? 0.8 : 0.92}
          metalness={0.02}
        />
      </mesh>

      {/* GPU Instanced 3D Grass Tufts on Lawn / Meadow Lots */}
      <InstancedLawnTufts
        lotWidth={scene.lotWidth}
        lotDepth={scene.lotDepth}
        items={scene.items}
        count={grassCount}
        visible={scene.groundStyle === 'lush_lawn' || scene.groundStyle === 'natural_meadow'}
      />

      {/* Sculpted Surrounding Residential Terrain */}
      <mesh
        geometry={terrainGeom}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta > 5) return;
          onDeselect();
        }}
      >
        <meshStandardMaterial
          map={outerMeadowTex.map}
          bumpMap={outerMeadowTex.bumpMap}
          bumpScale={0.025}
          color="#819b6f"
          roughness={0.96}
        />
      </mesh>

      {/* Landscaped Mulch Border Strips Inside Perimeter Fence */}
      <mesh position={[0, 0.02, -halfD + 0.42]} receiveShadow>
        <boxGeometry args={[scene.lotWidth - 0.5, 0.04, 0.72]} />
        <meshStandardMaterial color="#3c2b1e" roughness={0.96} />
      </mesh>
      <mesh position={[-halfW + 0.42, 0.02, 0]} receiveShadow>
        <boxGeometry args={[0.72, 0.04, scene.lotDepth - 0.5]} />
        <meshStandardMaterial color="#3c2b1e" roughness={0.96} />
      </mesh>
      <mesh position={[halfW - 0.42, 0.02, 0]} receiveShadow>
        <boxGeometry args={[0.72, 0.04, scene.lotDepth - 0.5]} />
        <meshStandardMaterial color="#3c2b1e" roughness={0.96} />
      </mesh>

      {/* Residential Streetscape: Sidewalk, Curbs, Asphalt Road & Driveway */}
      <group position={[0, 0, halfD]}>
        {/* Parkway Grass Verge */}
        <mesh position={[0, -0.02, 2.7]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[86, 1.8]} />
          <meshStandardMaterial map={outerMeadowTex.map} color="#7e9c6c" roughness={0.95} />
        </mesh>

        {/* Concrete Sidewalk */}
        <mesh position={[0, 0.015, 1.35]} receiveShadow>
          <boxGeometry args={[86, 0.07, 1.75]} />
          <meshStandardMaterial map={concreteTex.map} bumpMap={concreteTex.bumpMap} bumpScale={0.02} roughness={0.85} />
        </mesh>

        {/* Concrete Street Curb */}
        <mesh position={[0, 0.03, 3.65]} castShadow receiveShadow>
          <boxGeometry args={[86, 0.16, 0.24]} />
          <meshStandardMaterial map={concreteTex.map} roughness={0.86} />
        </mesh>

        {/* Asphalt Residential Road */}
        <mesh position={[0, -0.04, 7.45]} receiveShadow>
          <boxGeometry args={[96, 0.06, 7.4]} />
          <meshStandardMaterial map={asphaltTex.map} bumpMap={asphaltTex.bumpMap} bumpScale={0.025} roughness={0.88} />
        </mesh>

        {/* Dashed Center Road Markings */}
        {[-32, -24, -16, -8, 0, 8, 16, 24, 32].map((lx) => (
          <mesh key={lx} position={[lx, -0.005, 7.45]}>
            <boxGeometry args={[3.4, 0.01, 0.14]} />
            <meshStandardMaterial color="#d9d5c5" roughness={0.75} />
          </mesh>
        ))}

        {/* Opposite Curb & Sidewalk */}
        <mesh position={[0, 0.03, 11.25]} receiveShadow>
          <boxGeometry args={[86, 0.16, 0.24]} />
          <meshStandardMaterial map={concreteTex.map} roughness={0.86} />
        </mesh>
        <mesh position={[0, 0.01, 12.4]} receiveShadow>
          <boxGeometry args={[86, 0.06, 2.1]} />
          <meshStandardMaterial map={concreteTex.map} roughness={0.86} />
        </mesh>

        {/* Architectural Driveway & Walkway Apron */}
        <mesh position={[0, 0.026, 1.9]} receiveShadow>
          <boxGeometry args={[3.4, 0.06, 3.7]} />
          <meshStandardMaterial map={drivewayTex.map} bumpMap={drivewayTex.bumpMap} bumpScale={0.02} roughness={0.8} />
        </mesh>

        {/* Street Lamps */}
        {[-12, 12].map((sx) => (
          <group key={sx} position={[sx, 0, 3.35]}>
            <mesh position={[0, 1.9, 0]} castShadow>
              <cylinderGeometry args={[0.055, 0.08, 3.8, 10]} />
              <meshStandardMaterial color="#252928" metalness={0.65} roughness={0.35} />
            </mesh>
            <mesh position={[0, 3.85, 0.25]} castShadow>
              <boxGeometry args={[0.24, 0.12, 0.62]} />
              <meshStandardMaterial color="#252928" metalness={0.65} roughness={0.35} />
            </mesh>
            <mesh position={[0, 3.78, 0.35]}>
              <boxGeometry args={[0.18, 0.03, 0.34]} />
              <meshStandardMaterial
                color="#fff1c7"
                emissive="#ffca6d"
                emissiveIntensity={isTwilight || isGolden ? 2.4 : 0.2}
              />
            </mesh>
            {(isTwilight || isGolden) && (
              <pointLight position={[0, 3.5, 0.4]} color="#ffd080" intensity={2.2} distance={10} />
            )}
          </group>
        ))}
      </group>

      {/* Neighbouring Residential Properties (Secondary Contextual Architecture) */}
      <NeighbourResidence
        position={[-halfW - 14.5, 0, -2.5]}
        wallColor="#e8e2d7"
        roofColor="#3b4240"
        nightGlow={isTwilight}
      />
      <NeighbourResidence
        position={[halfW + 14.5, 0, -1.5]}
        wallColor="#dcd6ca"
        roofColor="#463e38"
        nightGlow={isTwilight}
      />
      <NeighbourResidence
        position={[-7.5, 0, halfD + 21.5]}
        rotationY={Math.PI}
        wallColor="#e4ded2"
        roofColor="#363c3a"
        nightGlow={isTwilight}
      />

      {/* Instanced Botanical Street & Surrounding Trees */}
      <InstancedSurroundTrees halfW={halfW} halfD={halfD} />

      {/* Architectural Lot Perimeter Plinth, Cedar Louver Fence & Stone Pilasters */}
      {/* North/Back Wall */}
      <group position={[0, 0, -halfD]}>
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[scene.lotWidth + 0.4, 0.4, 0.34]} />
          <meshStandardMaterial map={wallStoneTex.map} bumpMap={wallStoneTex.bumpMap} bumpScale={0.03} roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.98, 0]} castShadow receiveShadow>
          <boxGeometry args={[scene.lotWidth + 0.1, 1.2, 0.14]} />
          <meshStandardMaterial map={fenceWoodTex.map} bumpMap={fenceWoodTex.bumpMap} bumpScale={0.025} roughness={0.8} />
        </mesh>
        {[-halfW, -halfW / 2, 0, halfW / 2, halfW].map((px, idx) => (
          <mesh key={idx} position={[px, 0.85, 0]} castShadow>
            <boxGeometry args={[0.38, 1.7, 0.38]} />
            <meshStandardMaterial map={wallStoneTex.map} roughness={0.82} />
          </mesh>
        ))}
      </group>

      {/* West Wall */}
      <group position={[-halfW, 0, 0]}>
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.34, 0.4, scene.lotDepth + 0.4]} />
          <meshStandardMaterial map={wallStoneTex.map} bumpMap={wallStoneTex.bumpMap} bumpScale={0.03} roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.98, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 1.2, scene.lotDepth]} />
          <meshStandardMaterial map={fenceWoodTex.map} bumpMap={fenceWoodTex.bumpMap} bumpScale={0.025} roughness={0.8} />
        </mesh>
        {[-halfD / 2, 0, halfD / 2].map((pz, idx) => (
          <mesh key={idx} position={[0, 0.85, pz]} castShadow>
            <boxGeometry args={[0.38, 1.7, 0.38]} />
            <meshStandardMaterial map={wallStoneTex.map} roughness={0.82} />
          </mesh>
        ))}
      </group>

      {/* East Wall */}
      <group position={[halfW, 0, 0]}>
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.34, 0.4, scene.lotDepth + 0.4]} />
          <meshStandardMaterial map={wallStoneTex.map} bumpMap={wallStoneTex.bumpMap} bumpScale={0.03} roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.98, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 1.2, scene.lotDepth]} />
          <meshStandardMaterial map={fenceWoodTex.map} bumpMap={fenceWoodTex.bumpMap} bumpScale={0.025} roughness={0.8} />
        </mesh>
        {[-halfD / 2, 0, halfD / 2].map((pz, idx) => (
          <mesh key={idx} position={[0, 0.85, pz]} castShadow>
            <boxGeometry args={[0.38, 1.7, 0.38]} />
            <meshStandardMaterial map={wallStoneTex.map} roughness={0.82} />
          </mesh>
        ))}
      </group>

      {/* South/Front Entry Wall, Stone Pillars & Open Cedar/Steel Gates */}
      <group position={[0, 0, halfD]}>
        <mesh position={[-halfW / 2 - 0.9, 0.22, 0]} castShadow receiveShadow>
          <boxGeometry args={[halfW - 1.4, 0.44, 0.32]} />
          <meshStandardMaterial map={wallStoneTex.map} bumpMap={wallStoneTex.bumpMap} bumpScale={0.03} roughness={0.85} />
        </mesh>
        <mesh position={[halfW / 2 + 0.9, 0.22, 0]} castShadow receiveShadow>
          <boxGeometry args={[halfW - 1.4, 0.44, 0.32]} />
          <meshStandardMaterial map={wallStoneTex.map} bumpMap={wallStoneTex.bumpMap} bumpScale={0.03} roughness={0.85} />
        </mesh>
        {/* Front Cedar Slatted Fence Wings */}
        <mesh position={[-halfW / 2 - 0.9, 0.72, 0]} castShadow>
          <boxGeometry args={[halfW - 1.6, 0.65, 0.1]} />
          <meshStandardMaterial map={fenceWoodTex.map} roughness={0.8} />
        </mesh>
        <mesh position={[halfW / 2 + 0.9, 0.72, 0]} castShadow>
          <boxGeometry args={[halfW - 1.6, 0.65, 0.1]} />
          <meshStandardMaterial map={fenceWoodTex.map} roughness={0.8} />
        </mesh>
        {/* Entry Pillars with Warm Pillar Lights & Open Gate Leaves */}
        {[-1.75, 1.75].map((px) => (
          <group key={px} position={[px, 0, 0]}>
            <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.62, 1.4, 0.62]} />
              <meshStandardMaterial map={wallStoneTex.map} bumpMap={wallStoneTex.bumpMap} bumpScale={0.03} roughness={0.84} />
            </mesh>
            <mesh position={[0, 1.46, 0]} castShadow>
              <boxGeometry args={[0.72, 0.12, 0.72]} />
              <meshStandardMaterial color="#b9ae9a" roughness={0.75} />
            </mesh>
            <mesh position={[0, 1.62, 0]}>
              <boxGeometry args={[0.24, 0.18, 0.24]} />
              <meshStandardMaterial
                color="#fff1c7"
                emissive="#ffbe5c"
                emissiveIntensity={isTwilight || isGolden ? 2.2 : 0.3}
              />
            </mesh>
            {/* Open Entry Gate Leaf */}
            <mesh
              position={[px < 0 ? 0.32 : -0.32, 0.66, -0.72]}
              rotation={[0, px < 0 ? 1.38 : -1.38, 0]}
              castShadow
            >
              <boxGeometry args={[1.38, 1.05, 0.08]} />
              <meshStandardMaterial map={fenceWoodTex.map} roughness={0.78} />
            </mesh>
          </group>
        ))}
      </group>
    </>
  );
};
