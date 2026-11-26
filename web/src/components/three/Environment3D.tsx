import React, { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer, Sky } from '@react-three/drei';
import {
  getGrassTextures,
  getGravelTextures,
  getStoneTextures,
  getWaterRippleBump,
  getWoodTextures,
} from './ProceduralTextures';
import type { GardenScene } from '../../api/client';

interface Environment3DProps {
  scene: GardenScene;
  onDeselect: () => void;
}

const DISTANT_TREES = Array.from({ length: 28 }, (_, i) => {
  const angle = (i / 28) * Math.PI * 2;
  const dist = 28 + (i % 3) * 6;
  return {
    x: Math.cos(angle) * dist,
    z: Math.sin(angle) * dist,
    height: 4.5 + (i % 4) * 1.4,
    radius: 2.0 + (i % 3) * 0.7,
    shade: i % 2 === 0 ? '#294c31' : '#335c39',
  };
});

export const Environment3D: React.FC<Environment3DProps> = ({ scene, onDeselect }) => {
  const azRad = (scene.sunAzimuth * Math.PI) / 180;
  const elRad = (scene.sunElevation * Math.PI) / 180;
  const sunDist = 42;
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
  const waterBump = useMemo(() => getWaterRippleBump(), []);

  useFrame((_, delta) => {
    waterBump.offset.x = (waterBump.offset.x + delta * 0.015) % 1;
    waterBump.offset.y = (waterBump.offset.y + delta * 0.01) % 1;
  });

  const skyColor = isTwilight ? '#1e2c3a' : isGolden ? '#f2d9b8' : '#d6e8f2';
  const sunColor = isTwilight ? '#ff9f68' : isGolden ? '#ffd296' : '#fff7e6';
  const sunIntensity = isTwilight ? 0.7 : isGolden ? 1.85 : 2.15;

  const halfW = scene.lotWidth / 2;
  const halfD = scene.lotDepth / 2;

  return (
    <>
      <color attach="background" args={[skyColor]} />
      <fogExp2 attach="fog" args={[skyColor, isTwilight ? 0.012 : 0.0085]} />

      <Sky
        distance={450000}
        sunPosition={sunPos}
        turbidity={isTwilight ? 9 : isGolden ? 6.5 : 3.2}
        rayleigh={isTwilight ? 3.2 : isGolden ? 2.1 : 0.9}
        mieCoefficient={0.0045}
        mieDirectionalG={0.82}
      />

      {/* Procedural HDRI environment map for realistic water, glass & metal reflections */}
      <Environment resolution={256} frames={1}>
        <group rotation={[-Math.PI / 3, 0, 1]}>
          <Lightformer
            form="circle"
            intensity={isTwilight ? 1.2 : 3.5}
            color={sunColor}
            scale={14}
            position={[0, 14, -10]}
          />
          <Lightformer
            form="rect"
            intensity={isTwilight ? 0.7 : 1.4}
            color="#d8ecff"
            scale={[40, 16, 1]}
            position={[0, 12, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={0.55}
            color="#5b7a4a"
            scale={[40, 40, 1]}
            position={[0, -6, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          />
        </group>
      </Environment>

      {/* Multi-source architectural lighting */}
      <hemisphereLight
        args={[
          isTwilight ? '#5b7294' : '#dff0ff',
          isTwilight ? '#233022' : '#4a613b',
          isTwilight ? 0.45 : 0.75,
        ]}
      />
      <directionalLight
        position={sunPos}
        intensity={sunIntensity}
        color={sunColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-radius={3}
        shadow-bias={-0.00035}
        shadow-normalBias={0.025}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-camera-near={1}
        shadow-camera-far={95}
      />
      {/* Subtle cool sky fill opposite the sun for soft architectural bounce */}
      <directionalLight
        position={[-sunPos[0] * 0.6, 12, -sunPos[2] * 0.6]}
        intensity={isTwilight ? 0.2 : 0.35}
        color="#c4ddf5"
      />

      {/* Active Garden Lot Terrain with PBR Grass/Gravel/Stone Texture */}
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

      {/* Surrounding Natural Landscape Terrain Apron */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.05, 0]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta > 5) return;
          onDeselect();
        }}
      >
        <circleGeometry args={[120, 48]} />
        <meshStandardMaterial
          map={outerMeadowTex.map}
          bumpMap={outerMeadowTex.bumpMap}
          bumpScale={0.025}
          color="#8ba678"
          roughness={0.96}
        />
      </mesh>

      {/* Gentle Rolling Horizon Hills */}
      {[
        { pos: [-45, -1.5, -52] as [number, number, number], r: 28, sy: 0.22 },
        { pos: [28, -1.5, -58] as [number, number, number], r: 34, sy: 0.25 },
        { pos: [56, -1.5, 18] as [number, number, number], r: 30, sy: 0.2 },
        { pos: [-54, -1.5, 22] as [number, number, number], r: 26, sy: 0.18 },
      ].map((hill, idx) => (
        <mesh
          key={idx}
          position={hill.pos}
          scale={[1, hill.sy, 1]}
          receiveShadow
        >
          <sphereGeometry args={[hill.r, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#4c6e44" roughness={0.95} />
        </mesh>
      ))}

      {/* Distant Perimeter Treeline Silhouette */}
      {DISTANT_TREES.map((t, idx) => (
        <group key={idx} position={[t.x, 0, t.z]}>
          <mesh position={[0, t.height * 0.28, 0]}>
            <cylinderGeometry args={[0.16, 0.26, t.height * 0.56, 6]} />
            <meshStandardMaterial color="#4b3a2e" roughness={0.95} />
          </mesh>
          <mesh position={[0, t.height * 0.68, 0]}>
            <icosahedronGeometry args={[t.radius, 1]} />
            <meshStandardMaterial color={t.shade} roughness={0.92} />
          </mesh>
        </group>
      ))}

      {/* Architectural Lot Perimeter Plinth & Cedar Privacy Fence */}
      {/* North/Back Wall */}
      <group position={[0, 0, -halfD]}>
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[scene.lotWidth + 0.4, 0.4, 0.34]} />
          <meshStandardMaterial
            map={wallStoneTex.map}
            bumpMap={wallStoneTex.bumpMap}
            bumpScale={0.03}
            roughness={0.85}
          />
        </mesh>
        <mesh position={[0, 0.95, 0]} castShadow receiveShadow>
          <boxGeometry args={[scene.lotWidth + 0.1, 1.15, 0.14]} />
          <meshStandardMaterial
            map={fenceWoodTex.map}
            bumpMap={fenceWoodTex.bumpMap}
            bumpScale={0.025}
            roughness={0.82}
          />
        </mesh>
      </group>

      {/* West Wall */}
      <group position={[-halfW, 0, 0]}>
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.34, 0.4, scene.lotDepth + 0.4]} />
          <meshStandardMaterial
            map={wallStoneTex.map}
            bumpMap={wallStoneTex.bumpMap}
            bumpScale={0.03}
            roughness={0.85}
          />
        </mesh>
        <mesh position={[0, 0.95, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 1.15, scene.lotDepth]} />
          <meshStandardMaterial
            map={fenceWoodTex.map}
            bumpMap={fenceWoodTex.bumpMap}
            bumpScale={0.025}
            roughness={0.82}
          />
        </mesh>
      </group>

      {/* East Wall */}
      <group position={[halfW, 0, 0]}>
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.34, 0.4, scene.lotDepth + 0.4]} />
          <meshStandardMaterial
            map={wallStoneTex.map}
            bumpMap={wallStoneTex.bumpMap}
            bumpScale={0.03}
            roughness={0.85}
          />
        </mesh>
        <mesh position={[0, 0.95, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 1.15, scene.lotDepth]} />
          <meshStandardMaterial
            map={fenceWoodTex.map}
            bumpMap={fenceWoodTex.bumpMap}
            bumpScale={0.025}
            roughness={0.82}
          />
        </mesh>
      </group>

      {/* South/Front Low Curb with Entry Pillars */}
      <group position={[0, 0, halfD]}>
        <mesh position={[-halfW / 2 - 0.9, 0.18, 0]} castShadow receiveShadow>
          <boxGeometry args={[halfW - 1.4, 0.36, 0.3]} />
          <meshStandardMaterial
            map={wallStoneTex.map}
            bumpMap={wallStoneTex.bumpMap}
            bumpScale={0.03}
            roughness={0.85}
          />
        </mesh>
        <mesh position={[halfW / 2 + 0.9, 0.18, 0]} castShadow receiveShadow>
          <boxGeometry args={[halfW - 1.4, 0.36, 0.3]} />
          <meshStandardMaterial
            map={wallStoneTex.map}
            bumpMap={wallStoneTex.bumpMap}
            bumpScale={0.03}
            roughness={0.85}
          />
        </mesh>
        {[-1.7, 1.7].map((px) => (
          <group key={px} position={[px, 0, 0]}>
            <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.58, 1.1, 0.58]} />
              <meshStandardMaterial
                map={wallStoneTex.map}
                bumpMap={wallStoneTex.bumpMap}
                bumpScale={0.03}
                roughness={0.85}
              />
            </mesh>
            <mesh position={[0, 1.15, 0]} castShadow>
              <boxGeometry args={[0.68, 0.1, 0.68]} />
              <meshStandardMaterial color="#b9ae9a" roughness={0.75} />
            </mesh>
          </group>
        ))}
      </group>
    </>
  );
};
