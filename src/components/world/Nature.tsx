"use client";

import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// Clay-and-paper nature for the archipelago (2026-12-07). Everything is generated in code so it
// downloads as a few kilobytes: organic island slabs with a soil lip and banded rock, wind-swept
// grass blades (one instanced draw per island), round clay trees, bushes, flowers, rocks, and one
// Filipino landmark per island.

export function seeded(seed: number) { let s = (seed * 7919 + 17) % 2147483647; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
const clay = (color: string, rough = 0.85, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });

/** Radius of the island outline at angle a: a circle with gentle bumps, the same for every part of one island. */
export function outline(seed: number, R: number) {
  const r = seeded(seed); const k = [r() * 6, r() * 6, r() * 6];
  return (a: number) => R * (1 + 0.06 * Math.sin(3 * a + k[0]) + 0.04 * Math.sin(5 * a + k[1]) + 0.025 * Math.sin(9 * a + k[2]));
}
function slab(edge: (a: number) => number, depth: number, bevel: number) {
  const s = new THREE.Shape(); const N = 96;
  for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2; const r = edge(a); const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i === 0) s.moveTo(x, y); else s.lineTo(x, y); }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 4 });
  g.rotateX(-Math.PI / 2); g.translate(0, -depth, 0); g.computeVertexNormals(); return g;
}
function rockGeometry(edge: (a: number) => number, height: number, seed: number) {
  const g = new THREE.CylinderGeometry(1, 0.06, height, 64, 10, true);
  g.translate(0, -height / 2, 0);
  const p = g.attributes.position as THREE.BufferAttribute; const r = seeded(seed);
  const colors: number[] = []; const a1 = new THREE.Color('#c99a74'), a2 = new THREE.Color('#ad7f5e'), a3 = new THREE.Color('#8f6a52');
  const jitter = new Map<string, number>();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x); const k = Math.hypot(x, z);
    const key = `${Math.round(a * 100)}:${Math.round(y * 100)}`; if (!jitter.has(key)) jitter.set(key, 0.86 + r() * 0.28);
    const t = -y / height; const lumpy = jitter.get(key)! * (1 - 0.15 * Math.sin(t * 9 + a * 3));
    const rr = edge(a) * k * lumpy * (t < 0.04 ? 1 : 1);
    p.setXYZ(i, Math.cos(a) * rr, y + (t > 0.05 ? (r() - 0.5) * 0.18 : 0), Math.sin(a) * rr);
    const band = Math.sin(t * 22 + Math.sin(a * 2) * 1.5); const c = band > 0.35 ? a1 : band > -0.4 ? a2 : a3; colors.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); g.computeVertexNormals(); return g;
}

/* ---- wind grass: one instanced draw per island, swaying in the vertex shader ---- */
const grassMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, base: { value: new THREE.Color('#5f8f55') }, tip: { value: new THREE.Color('#c4dc8f') } },
  side: THREE.DoubleSide,
  vertexShader: `uniform float uTime; varying float vH; varying float vShade;
    void main(){ vH = uv.y; vec4 w = instanceMatrix * vec4(position,1.0); vec4 wp = modelMatrix * w;
      float sway = sin(uTime*1.7 + wp.x*0.9 + wp.z*0.6) * 0.12 + sin(uTime*3.1 + wp.x*2.3) * 0.04;
      w.x += sway * uv.y * uv.y; w.z += sway * 0.5 * uv.y * uv.y; vShade = fract(sin(dot(wp.xz, vec2(12.9898,78.233))) * 43758.5453);
      gl_Position = projectionMatrix * viewMatrix * modelMatrix * w; }`,
  fragmentShader: `uniform vec3 base; uniform vec3 tip; varying float vH; varying float vShade;
    void main(){ vec3 c = mix(base, tip, smoothstep(0.0, 1.0, vH)); c *= 0.9 + vShade*0.2; gl_FragColor = vec4(c,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
function bladeGeometry() {
  const g = new THREE.BufferGeometry();
  const v = new Float32Array([-0.035, 0, 0, 0.035, 0, 0, -0.022, 0.12, 0, 0.022, 0.12, 0, 0, 0.26, 0]);
  const uv = new Float32Array([0, 0, 1, 0, 0, 0.5, 1, 0.5, 0.5, 1]);
  g.setAttribute('position', new THREE.BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]); g.computeVertexNormals(); return g;
}
export function Grass({ edge, seed, count, avoid }: { edge: (a: number) => number; seed: number; count: number; avoid?: (x: number, z: number) => boolean }) {
  const geo = useMemo(bladeGeometry, []);
  const mesh = useMemo(() => {
    const im = new THREE.InstancedMesh(geo, grassMat, count); const r = seeded(seed); const o = new THREE.Object3D(); let n = 0;
    for (let i = 0; i < count * 3 && n < count; i++) {
      const a = r() * Math.PI * 2; const rr = Math.sqrt(r()) * edge(a) * 0.96; const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      if (avoid && avoid(x, z)) continue;
      o.position.set(x, 0.0, z); o.rotation.set(0, r() * Math.PI, (r() - 0.5) * 0.3); const s = 0.6 + r() * 0.9; o.scale.set(s, s * (0.8 + r() * 0.6), s); o.updateMatrix(); im.setMatrixAt(n++, o.matrix);
    }
    im.count = n; im.frustumCulled = false; return im;
  }, [geo, seed, count]);
  useFrame(({ clock }) => { grassMat.uniforms.uTime.value = clock.elapsedTime; });
  return <primitive object={mesh}/>;
}

/* ---- props ---- */
const M = {
  trunk: clay('#8a5d43', 0.9), leafA: clay('#6f9e6a'), leafB: clay('#87b273'), leafC: clay('#5d8a5b'), bush: clay('#7aa86a'),
  rock: clay('#b9ad9c', 0.95, { flatShading: true }), petalA: clay('#f3a3b4', 0.7), petalB: clay('#ffe08a', 0.7), petalC: clay('#ffffff', 0.7),
  wood: clay('#a06a46', 0.9), thatch: clay('#d8b46a', 0.95), wall: clay('#f1e4c9', 0.9), red: clay('#d4573f', 0.7), blue: clay('#4d8fc4', 0.6), yellow: clay('#f2c14e', 0.7), tire: clay('#3a3330', 0.8), glass: clay('#bfe3ef', 0.3), lantern: new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#ffb648', emissiveIntensity: 2.2, toneMapped: false }),
};
export function Tree({ position, s = 1, seed = 1 }: { position: [number, number, number]; s?: number; seed?: number }) {
  const r = seeded(seed); const leaves = [M.leafA, M.leafB, M.leafC];
  const blobs = Array.from({ length: 4 }, (_, i) => ({ p: [(r() - 0.5) * 0.45, 1.0 + r() * 0.35 + (i === 3 ? 0.25 : 0), (r() - 0.5) * 0.45] as [number, number, number], s: 0.32 + r() * 0.18, m: leaves[i % 3] }));
  return <group position={position} scale={s}>
    <mesh material={M.trunk} position={[0, 0.42, 0]} castShadow><cylinderGeometry args={[0.07, 0.11, 0.85, 8]}/></mesh>
    {blobs.map((b, i) => <mesh key={i} material={b.m} position={b.p} scale={b.s} castShadow><icosahedronGeometry args={[1, 2]}/></mesh>)}
  </group>;
}
export function Bush({ position, s = 1 }: { position: [number, number, number]; s?: number }) {
  return <group position={position} scale={s}>{[[0, 0.12, 0, 0.2], [0.17, 0.09, 0.05, 0.15], [-0.15, 0.08, 0.04, 0.14]].map(([x, y, z, k], i) => <mesh key={i} material={M.bush} position={[x, y, z]} scale={k} castShadow><icosahedronGeometry args={[1, 1]}/></mesh>)}</group>;
}
export function Flowers({ edge, seed, count }: { edge: (a: number) => number; seed: number; count: number }) {
  const r = seeded(seed + 99); const mats = [M.petalA, M.petalB, M.petalC];
  return <>{Array.from({ length: count }, (_, i) => { const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * edge(a) * 0.9; return <mesh key={i} material={mats[i % 3]} position={[Math.cos(a) * rr, 0.12, Math.sin(a) * rr]} scale={0.045}><icosahedronGeometry args={[1, 0]}/></mesh>; })}</>;
}
export function Rock({ position, s = 1 }: { position: [number, number, number]; s?: number }) {
  return <mesh material={M.rock} position={position} scale={[s, s * 0.7, s]} castShadow><dodecahedronGeometry args={[0.22, 0]}/></mesh>;
}

/** One landmark per island: arch, bahay kubo, sari-sari store, jeepney, story tree. */
export function Landmark({ stage }: { stage: number }) {
  if (stage === 0) return <group>
    <mesh material={M.leafA} position={[0, 0, 0]} rotation={[0, 0, 0]} castShadow><torusGeometry args={[0.8, 0.12, 12, 40, Math.PI]}/></mesh>
    {Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return <mesh key={i} material={i % 2 ? M.leafB : M.leafC} position={[Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0.08]} rotation={[0, 0, a + Math.PI / 2]} scale={[0.09, 0.22, 0.05]} castShadow><sphereGeometry args={[1, 10, 8]}/></mesh>; })}
  </group>;
  if (stage === 1) return <group>
    {[[-0.45, -0.35], [0.45, -0.35], [-0.45, 0.35], [0.45, 0.35]].map(([x, z], i) => <mesh key={i} material={M.wood} position={[x, 0.25, z]} castShadow><cylinderGeometry args={[0.045, 0.05, 0.5, 6]}/></mesh>)}
    <mesh material={M.wall} position={[0, 0.72, 0]} castShadow><boxGeometry args={[1.1, 0.5, 0.85]}/></mesh>
    <mesh material={M.wood} position={[0, 0.66, 0.43]}><boxGeometry args={[0.28, 0.38, 0.02]}/></mesh>
    <mesh material={M.thatch} position={[0, 1.24, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[0.95, 0.6, 4]}/></mesh>
    <mesh material={M.wood} position={[0, 0.42, 0.62]} rotation={[-0.6, 0, 0]}><boxGeometry args={[0.3, 0.04, 0.45]}/></mesh>
  </group>;
  if (stage === 2) return <group>
    <mesh material={M.wall} position={[0, 0.45, 0]} castShadow><boxGeometry args={[1.2, 0.9, 0.8]}/></mesh>
    <mesh material={M.wood} position={[0, 0.4, 0.41]}><boxGeometry args={[0.9, 0.36, 0.02]}/></mesh>
    {Array.from({ length: 6 }, (_, i) => <mesh key={i} material={i % 2 ? M.red : M.wall} position={[-0.5 + i * 0.2, 0.98, 0.55]} rotation={[0.6, 0, 0]} castShadow><boxGeometry args={[0.2, 0.03, 0.45]}/></mesh>)}
    <mesh material={M.yellow} position={[0, 1.15, 0.38]}><boxGeometry args={[0.8, 0.18, 0.04]}/></mesh>
    {[-0.3, 0, 0.3].map((x, i) => <mesh key={i} material={[M.red, M.blue, M.yellow][i]} position={[x, 0.7, 0.45]} scale={0.06}><sphereGeometry args={[1, 10, 8]}/></mesh>)}
  </group>;
  if (stage === 3) return <group rotation={[0, -0.5, 0]}>
    <mesh material={M.blue} position={[0, 0.42, 0]} castShadow><boxGeometry args={[1.5, 0.48, 0.7]}/></mesh>
    <mesh material={M.wall} position={[0.1, 0.78, 0]} castShadow><boxGeometry args={[1.2, 0.26, 0.68]}/></mesh>
    <mesh material={M.glass} position={[0.73, 0.62, 0]}><boxGeometry args={[0.05, 0.22, 0.6]}/></mesh>
    <mesh material={M.yellow} position={[0.1, 0.48, 0.36]}><boxGeometry args={[1.3, 0.06, 0.02]}/></mesh>
    <mesh material={M.red} position={[0.1, 0.92, 0]}><boxGeometry args={[1.3, 0.04, 0.72]}/></mesh>
    {[[-0.5, 0.36], [0.5, 0.36], [-0.5, -0.36], [0.5, -0.36]].map(([x, z], i) => <mesh key={i} material={M.tire} position={[x, 0.16, z]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.16, 0.16, 0.1, 16]}/></mesh>)}
    <mesh material={M.yellow} position={[0.78, 0.95, 0]} scale={[0.04, 0.12, 0.04]}><sphereGeometry args={[1, 8, 6]}/></mesh>
  </group>;
  return <group>
    <mesh material={M.trunk} position={[0, 0.7, 0]} castShadow><cylinderGeometry args={[0.16, 0.28, 1.4, 10]}/></mesh>
    {[[0, 1.7, 0, 0.75], [0.55, 1.45, 0.2, 0.5], [-0.55, 1.5, -0.1, 0.55], [0.1, 2.05, -0.3, 0.5]].map(([x, y, z, k], i) => <mesh key={i} material={i % 2 ? M.leafA : M.leafC} position={[x, y, z]} scale={k} castShadow><icosahedronGeometry args={[1, 2]}/></mesh>)}
    {[[0.6, 1.1, 0.4], [-0.5, 1.15, 0.45], [0.2, 1.05, -0.6], [-0.3, 1.2, -0.5]].map(([x, y, z], i) => <group key={i} position={[x, y, z]}><mesh material={M.trunk} position={[0, 0.1, 0]}><cylinderGeometry args={[0.005, 0.005, 0.2, 4]}/></mesh><mesh material={M.lantern} scale={0.07}><sphereGeometry args={[1, 12, 10]}/></mesh></group>)}
  </group>;
}

/** The island body: grass slab with a bevel, a soil lip and banded rock below. */
export function IslandBody({ seed, R, grass }: { seed: number; R: number; grass: string }) {
  const edge = useMemo(() => outline(seed, R), [seed, R]);
  const top = useMemo(() => slab(edge, 0.22, 0.09), [edge]);
  const soil = useMemo(() => slab(a => edge(a) * 1.005, 0.16, 0.05), [edge]);
  const rock = useMemo(() => rockGeometry(edge, R * 1.75, seed), [edge, R, seed]);
  const grassM = useMemo(() => clay(grass, 0.9), [grass]);
  const soilM = useMemo(() => clay('#8b6247', 0.95), []);
  const rockM = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }), []);
  return <group>
    <mesh geometry={top} material={grassM} position={[0, 0.05, 0]} receiveShadow castShadow/>
    <mesh geometry={soil} material={soilM} position={[0, -0.2, 0]}/>
    <mesh geometry={rock} material={rockM} position={[0, -0.34, 0]} castShadow/>
  </group>;
}

/** A soft cloud texture made at runtime, so no image has to download. */
let cloudTex: THREE.CanvasTexture | null = null;
export function cloudTexture() {
  if (cloudTex) return cloudTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  const r = seeded(3);
  for (let i = 0; i < 18; i++) { const x = 34 + r() * 60, y = 40 + r() * 48, rad = 18 + r() * 26; const grd = g.createRadialGradient(x, y, 0, x, y, rad); grd.addColorStop(0, 'rgba(255,255,255,0.55)'); grd.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = grd; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill(); }
  cloudTex = new THREE.CanvasTexture(c); return cloudTex;
}
