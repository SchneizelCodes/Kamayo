"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Billboard, CameraControls, Cloud, Clouds, Environment, Html, Lightformer, PerformanceMonitor, Sparkles as Fireflies, Stars, useGLTF, useTexture } from '@react-three/drei';
import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import { curriculum } from '../../curriculum';
import { levels } from '../../learning';
import { materialPosterUrl, materialVideoUrl, materialWebmUrl } from '../../materials';
import type { Round } from '../../game/rounds';
import Maya3D, { type MayaMood } from './Maya3D';
import type { Wear } from '../../game/shop';
import { Bush, Flowers, Grass, IslandBody, Rock, Tree, outline, seeded } from './Nature';

/* Blender-made landmarks (scripts/blender/landmarks.py), exported as GLB and Meshopt-compressed. */
const MODELS = ['arch', 'kubo', 'store', 'jeepney', 'storytree'] as const;
const MODEL_SCALE = [1.0, 1.05, 1.05, 1.0, 1.05];
function Model({ name, scale = 1 }: { name: string; scale?: number }) {
  const { scene } = useGLTF(`/world/models/${name}.glb`, false, true);
  const copy = useMemo(() => { const c = scene.clone(true); c.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return c; }, [scene]);
  return <primitive object={copy} scale={scale}/>;
}
export function preloadModels() { for (const n of [...MODELS, 'library']) useGLTF.preload(`/world/models/${n}.glb`, false, true); }

// Kamayo's 3D world, v2 (2026-12-07). One live scene, the Kamay Archipelago: five clay islands with
// wind-swept grass, trees and a Filipino landmark each, over a sea of soft clouds. The game never
// changes page; the camera moves between shots: a live opening (crane down through the clouds while
// the islands rise and EEVEE flies in), an establishing wide on the hub, an arcing dolly into an
// island, a two-shot of EEVEE and the signboard for each question, a punch-in on a right answer and
// a crane up when a level is cleared. Lighting is soft sun plus a generated sky environment, with
// ambient occlusion, gentle bloom, filmic tone mapping and a vignette on capable devices.

export const LIBRARY: [number, number, number] = [-5.2, 0.2, 12.5];
export const ISLANDS: [number, number, number][] = [[-13, 0.6, -2], [-6.5, -0.6, 4], [0, 1.2, -5], [6.5, -0.6, 4], [13, 0.6, -2]];
const TOP_R = 3.4;
const GRASS = ['#93c084', '#9cc48a', '#8fbd86', '#98c38c', '#96c287'];
const LANDMARK_AT: [number, number][] = [[0.2, -1.9], [-1.5, -1.3], [1.4, -1.5], [-1.6, -1.2], [0.1, -1.6]];

export type Shot =
  | { kind: 'opening' }
  | { kind: 'title' }
  | { kind: 'hub'; focus?: number }
  | { kind: 'island'; stage: number }
  | { kind: 'level'; stage: number; level: number }
  | { kind: 'library' }
  | { kind: 'celebrate'; stage: number };
export type Pose = MayaMood;

/** Stepping stones spiral in from the rim; level n of a stage sits at stone n. */
export function stonePos(stage: number, n: number): THREE.Vector3 {
  const [x, y, z] = ISLANDS[stage];
  const a = 1.4 + n * 0.62, r = TOP_R - 0.6 - n * 0.11;
  return new THREE.Vector3(x + Math.cos(a) * r, y + 0.33, z + Math.sin(a) * r);
}
/** The level stage floats off the island's front edge, facing the camera. */
export function stagePoints(stage: number, narrow = false) {
  const [x, y, z] = ISLANDS[stage];
  if (narrow) return {
    start: new THREE.Vector3(x, y + 0.2, z + TOP_R + 1.4),
    answers: [new THREE.Vector3(x - 1.45, y + 0.05, z + TOP_R + 3.0), new THREE.Vector3(x, y - 0.05, z + TOP_R + 4.1), new THREE.Vector3(x + 1.45, y + 0.05, z + TOP_R + 3.0)],
    board: new THREE.Vector3(x, y + 2.35, z + TOP_R + 0.3),
  };
  return {
    start: new THREE.Vector3(x, y + 0.2, z + TOP_R + 1.6),
    answers: [new THREE.Vector3(x - 2.1, y + 0.05, z + TOP_R + 3.2), new THREE.Vector3(x, y - 0.05, z + TOP_R + 3.7), new THREE.Vector3(x + 2.1, y + 0.05, z + TOP_R + 3.2)],
    board: new THREE.Vector3(x, y + 2.35, z + TOP_R + 0.4),
  };
}
const OPENING_SECONDS = 7.2;
const easeOutBack = (k: number) => { const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
const clamp01 = (k: number) => Math.max(0, Math.min(1, k));

/* ---------------- Time of day (2026-12-08) ---------------- */
// Four looks the learner can pick (or follow the Manila clock): soft pink morning, clear afternoon,
// golden evening and a starry night. Each sets the sky, sun or moon, lights, fog and clouds.
export type Daytime = 'morning' | 'afternoon' | 'evening' | 'night';
export const DAYTIME: Record<Daytime, { top: string; mid: string; bottom: string; sun: [number, number, number]; sunColor: string; sunGlow: number; hemi: [string, string, number]; key: [string, number]; fog: string; cloud: string; env: number; stars: boolean }> = {
  morning: { top: '#9ec9e8', mid: '#f4dfe6', bottom: '#ffe6cf', sun: [-0.6, 0.12, -0.8], sunColor: '#ffd7b0', sunGlow: 1.3, hemi: ['#ffe9e0', '#a9c3a6', 0.6], key: ['#ffd9bd', 1.8], fog: '#f2e6e6', cloud: '#fff4f0', env: 0.9, stars: false },
  afternoon: { top: '#7fc4cf', mid: '#dcefe6', bottom: '#fff1d9', sun: [0.25, 0.32, -0.92], sunColor: '#ffdb99', sunGlow: 1.6, hemi: ['#fff6e3', '#9fbf9a', 0.55], key: ['#fff0d6', 2.2], fog: '#eaf1e6', cloud: '#ffffff', env: 1, stars: false },
  evening: { top: '#5b6fa8', mid: '#f0a27a', bottom: '#ffcf8a', sun: [0.7, 0.06, -0.7], sunColor: '#ffb066', sunGlow: 2.2, hemi: ['#ffc59a', '#7d8f87', 0.5], key: ['#ffb27a', 1.6], fog: '#f3c3a1', cloud: '#ffe0c8', env: 0.75, stars: false },
  night: { top: '#0d1636', mid: '#24336a', bottom: '#3d3f6e', sun: [-0.3, 0.45, -0.85], sunColor: '#e8f0ff', sunGlow: 0.9, hemi: ['#5c6fb0', '#1f2a3a', 0.45], key: ['#b9c8ff', 0.75], fog: '#1c2548', cloud: '#7d87b8', env: 0.35, stars: true },
};
export function daytimeNow(d = new Date()): Daytime {
  const h = Number(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hour12: false, timeZone: 'Asia/Manila' }).format(d)) % 24;
  return h >= 5 && h < 10 ? 'morning' : h >= 10 && h < 16 ? 'afternoon' : h >= 16 && h < 19 ? 'evening' : 'night';
}

/* ---------------- Sky ---------------- */
function Sky({ t }: { t: Daytime }) {
  const look = DAYTIME[t];
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#7fc4cf') }, mid: { value: new THREE.Color('#dcefe6') }, bottom: { value: new THREE.Color('#fff1d9') }, sun: { value: new THREE.Vector3(0.25, 0.32, -0.92).normalize() }, sunColor: { value: new THREE.Color('#ffdb99') }, glow: { value: 1.6 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; uniform vec3 sun; uniform vec3 sunColor; uniform float glow; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.1 ? mix(mid, top, smoothstep(0.1, 0.75, h)) : mix(bottom, mid, smoothstep(-0.3, 0.1, h)); float s = max(dot(normalize(vP), sun), 0.0); c += sunColor * (pow(s, 600.0) * glow + pow(s, 12.0) * 0.25); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}',
  }), []);
  // Ease between looks so changing the time of day is a soft fade, not a cut.
  useFrame((_, dt) => {
    const u = mat.uniforms; const k = Math.min(1, dt * 2.5);
    (u.top.value as THREE.Color).lerp(new THREE.Color(look.top), k); (u.mid.value as THREE.Color).lerp(new THREE.Color(look.mid), k); (u.bottom.value as THREE.Color).lerp(new THREE.Color(look.bottom), k);
    (u.sunColor.value as THREE.Color).lerp(new THREE.Color(look.sunColor), k); (u.sun.value as THREE.Vector3).lerp(new THREE.Vector3(...look.sun).normalize(), k).normalize(); u.glow.value += (look.sunGlow - u.glow.value) * k;
  });
  return <mesh material={mat} renderOrder={-1}><sphereGeometry args={[180, 32, 16]}/></mesh>;
}
/** Lights and fog follow the time of day. */
function DayLights({ t, high }: { t: Daytime; high: boolean }) {
  const look = DAYTIME[t]; const hemi = useRef<THREE.HemisphereLight>(null); const key = useRef<THREE.DirectionalLight>(null);
  const { scene } = useThree();
  useFrame((_, dt) => {
    const k = Math.min(1, dt * 2.5);
    if (hemi.current) { hemi.current.color.lerp(new THREE.Color(look.hemi[0]), k); hemi.current.groundColor.lerp(new THREE.Color(look.hemi[1]), k); hemi.current.intensity += (look.hemi[2] - hemi.current.intensity) * k; }
    if (key.current) { key.current.color.lerp(new THREE.Color(look.key[0]), k); key.current.intensity += (look.key[1] - key.current.intensity) * k; }
    if (scene.fog) (scene.fog as THREE.Fog).color.lerp(new THREE.Color(look.fog), k);
  });
  return <>
    <hemisphereLight ref={hemi} args={['#fff6e3', '#9fbf9a', 0.55]}/>
    <directionalLight ref={key} position={[14, 22, 12]} intensity={2.2} color="#fff0d6" castShadow={high}
      shadow-mapSize={[2048, 2048]} shadow-camera-left={-22} shadow-camera-right={22} shadow-camera-top={16} shadow-camera-bottom={-14} shadow-camera-near={1} shadow-camera-far={70} shadow-bias={-0.0004} shadow-normalBias={0.03}/>
    {look.stars && <><Stars radius={120} depth={40} count={2500} factor={4} saturation={0} fade speed={0.6}/>
      <Fireflies count={60} scale={[34, 6, 22]} position={[0, 2, 1]} size={4} speed={0.3} color="#ffe9a8"/>
      <mesh position={[-48, 62, -120]}><sphereGeometry args={[4.5, 24, 16]}/><meshBasicMaterial color="#f4f1e0" toneMapped={false}/></mesh></>}
  </>;
}

/* ---------------- Islands ---------------- */
function Island({ stage, done, stars, onSelect, active, dim, riseStart, locked }: { stage: number; done: number; stars: Record<number, number>; onSelect?: () => void; active: boolean; dim: boolean; riseStart: number; locked: boolean }) {
  const [x, y, z] = ISLANDS[stage];
  const group = useRef<THREE.Group>(null);
  const medal = useTexture(`/visual/medallions/stage-${stage + 1}.webp`);
  const [hover, setHover] = useState(false);
  const edge = useMemo(() => outline(stage + 3, TOP_R), [stage]);
  const lm = LANDMARK_AT[stage];
  const stones = useMemo(() => Array.from({ length: 20 }, (_, n) => stonePos(stage, n).sub(new THREE.Vector3(x, y, z))), [stage]);
  const avoid = useMemo(() => (px: number, pz: number) => stones.some(s => Math.hypot(s.x - px, s.z - pz) < 0.32) || Math.hypot(px - lm[0], pz - lm[1]) < 0.95, [stones]);
  const props = useMemo(() => {
    const r = seeded(stage * 11 + 5); const trees: { p: [number, number, number]; s: number; seed: number }[] = []; const bushes: { p: [number, number, number]; s: number }[] = []; const rocks: { p: [number, number, number]; s: number }[] = [];
    for (let i = 0; i < 40 && trees.length < 7; i++) { const a = r() * Math.PI * 2, rr = edge(a) * (0.78 + r() * 0.14); const px = Math.cos(a) * rr, pz = Math.sin(a) * rr; if (avoid(px, pz) || pz > 1.6) continue; trees.push({ p: [px, 0.12, pz], s: 0.75 + r() * 0.45, seed: stage * 31 + i }); }
    for (let i = 0; i < 40 && bushes.length < 6; i++) { const a = r() * Math.PI * 2, rr = edge(a) * (0.7 + r() * 0.22); const px = Math.cos(a) * rr, pz = Math.sin(a) * rr; if (avoid(px, pz)) continue; bushes.push({ p: [px, 0.1, pz], s: 0.8 + r() * 0.6 }); }
    for (let i = 0; i < 20 && rocks.length < 4; i++) { const a = r() * Math.PI * 2, rr = edge(a) * (0.6 + r() * 0.3); const px = Math.cos(a) * rr, pz = Math.sin(a) * rr; if (avoid(px, pz)) continue; rocks.push({ p: [px, 0.14, pz], s: 0.6 + r() * 0.8 }); }
    return { trees, bushes, rocks };
  }, [stage]);
  useFrame(({ clock }) => {
    const g = group.current; if (!g) return;
    const k = riseStart < 0 ? 1 : clamp01((performance.now() / 1000 - riseStart - 1.6 - stage * 0.35) / 1.3);
    g.position.y = y + Math.sin(clock.elapsedTime * 0.6 + stage) * 0.12 - (1 - easeOutBack(k)) * 12;
  });
  return <group ref={group} position={[x, y, z]}
    onClick={onSelect ? e => { e.stopPropagation(); onSelect(); } : undefined}
    onPointerOver={onSelect ? e => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; } : undefined}
    onPointerOut={onSelect ? () => { setHover(false); document.body.style.cursor = ''; } : undefined}>
    <IslandBody seed={stage + 3} R={TOP_R} grass={locked ? (hover ? '#c9cdbf' : '#b7bcae') : hover ? '#b3d89f' : GRASS[stage]}/>
    <group position={[0, 0.27, 0]}>
      <Grass edge={edge} seed={stage * 13 + 1} count={1400} avoid={avoid}/>
      <Flowers edge={edge} seed={stage} count={26}/>
      {props.trees.map((t, i) => <Tree key={i} position={t.p} s={t.s} seed={t.seed}/>)}
      {props.bushes.map((b, i) => <Bush key={i} position={b.p} s={b.s}/>)}
      {props.rocks.map((b, i) => <Rock key={i} position={b.p} s={b.s}/>)}
      <group position={[lm[0], 0, lm[1]]} rotation={[0, (stage - 2) * 0.25, 0]}><Model name={MODELS[stage]} scale={MODEL_SCALE[stage]}/></group>
      {stones.map((p, n) => { const id = stage * 20 + n + 1; const s = stars[id] ?? 0; const check = n % 5 === 4; return <mesh key={n} position={[p.x, 0.03, p.z]} rotation={[0, n, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[check ? 0.3 : 0.24, check ? 0.33 : 0.27, 0.12, 7]}/><meshStandardMaterial color={s ? '#ecb84b' : check ? '#d59d7f' : '#ece5d3'} roughness={0.75} emissive={s ? '#7a4d00' : '#000'} emissiveIntensity={s ? 0.25 : 0}/>
      </mesh>; })}
    </group>
    <Billboard position={[0, 3.6, 0]}><mesh scale={1.9}><planeGeometry args={[1, 1]}/><meshBasicMaterial map={medal} transparent toneMapped={false} opacity={dim || active ? 0 : 1} depthWrite={false}/></mesh></Billboard>
    {!dim && riseStart < 0 && <Html position={[0, -0.25, TOP_R + 0.2]} center zIndexRange={[10, 0]}><button type="button" data-tut={stage === 0 ? 'island' : undefined} className={`w3-island-tag ${locked ? 'locked' : ''}`} onClick={onSelect} aria-label={locked ? `${curriculum[stage].title}, locked. Clear the island before it first.` : undefined}><b>{locked ? '🔒' : stage + 1}</b>{curriculum[stage].title}{!locked && done > 0 && <em>★ {done}/20</em>}</button></Html>}
  </group>;
}

/* ---------------- EEVEE: 3D, hopping on arcs, dust when she lands ---------------- */
function MayaActor({ mood, target, hopKey, from, size = 1.05, wear }: { mood: MayaMood; target: THREE.Vector3; hopKey: number; from?: THREE.Vector3; size?: number; wear?: Wear }) {
  const ref = useRef<THREE.Group>(null); const body = useRef<THREE.Group>(null);
  const a = useRef((from ?? target).clone()); const b = useRef(target.clone()); const t0 = useRef(-1); const dur = useRef(0.55);
  const dust = useRef<THREE.Group>(null); const dustAt = useRef(-10);
  const { camera } = useThree();
  useEffect(() => { if (!ref.current) return; a.current = ref.current.position.clone(); b.current = target.clone(); t0.current = -1; dur.current = Math.min(2.4, 0.45 + a.current.distanceTo(b.current) * 0.06); }, [target.x, target.y, target.z, hopKey]);
  useFrame(({ clock }) => {
    const g = ref.current; if (!g) return; const now = clock.elapsedTime;
    if (t0.current < 0) t0.current = now;
    const k = clamp01((now - t0.current) / dur.current); const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const dist = a.current.distanceTo(b.current);
    g.position.lerpVectors(a.current, b.current, e);
    g.position.y += Math.sin(Math.PI * k) * Math.min(3, 0.35 + dist * 0.22);
    if (k >= 1 && dustAt.current < t0.current && dist > 0.2) dustAt.current = now;
    // squash on take-off and landing, stretch in the air
    const air = Math.sin(Math.PI * k); const land = clamp01(1 - (now - dustAt.current) / 0.25);
    if (body.current) body.current.scale.set(1 + land * 0.18 - air * 0.06, 1 - land * 0.2 + air * 0.1, 1 + land * 0.18 - air * 0.06);
    // face the camera on the ground plane, toward the target while travelling
    const look = k < 1 && dist > 0.2 ? b.current : camera.position; const yaw = Math.atan2(look.x - g.position.x, look.z - g.position.z);
    g.rotation.y += (yaw - g.rotation.y) * 0.15;
    if (dust.current) { const dt = now - dustAt.current; dust.current.visible = dt < 0.5; dust.current.position.set(b.current.x, b.current.y + 0.05, b.current.z); dust.current.scale.setScalar(0.4 + dt * 2.4); dust.current.children.forEach(c => { ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.5 - dt); }); }
  });
  return <>
    <group ref={ref} position={(from ?? target).toArray()}>
      <group ref={body}><Maya3D mood={mood} scale={size} wear={wear}/></group>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.45, 24]}/><meshBasicMaterial color="#2a3a2a" transparent opacity={0.16} depthWrite={false}/></mesh>
    </group>
    <group ref={dust} visible={false}>{Array.from({ length: 7 }, (_, i) => { const a2 = (i / 7) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a2) * 0.35, 0.05, Math.sin(a2) * 0.35]} scale={0.12}><sphereGeometry args={[1, 8, 6]}/><meshBasicMaterial color="#fff6e6" transparent opacity={0.5} depthWrite={false}/></mesh>; })}</group>
  </>;
}

/* ---------------- Confetti ---------------- */
function Confetti({ at, fire }: { at: THREE.Vector3; fire: number }) {
  const ref = useRef<THREE.InstancedMesh>(null); const n = 70;
  const parts = useRef<{ p: THREE.Vector3; v: THREE.Vector3; r: number }[]>([]); const start = useRef(-10);
  useEffect(() => {
    if (!fire) return; const r = seeded(fire);
    parts.current = Array.from({ length: n }, () => ({ p: at.clone().add(new THREE.Vector3(0, 1.3, 0)), v: new THREE.Vector3((r() - 0.5) * 6, 3 + r() * 4.5, (r() - 0.5) * 4), r: r() * 6 }));
    start.current = performance.now() / 1000;
    const cols = ['#f2b134', '#1d8a72', '#e0603a', '#7cc3e8', '#f5d27a', '#9b7bd0'];
    const m = ref.current; if (m) { for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color(cols[i % cols.length])); if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }, [fire]);
  useFrame((_, dt) => {
    const m = ref.current; if (!m) return; const o = new THREE.Object3D(); const age = performance.now() / 1000 - start.current;
    for (let i = 0; i < n; i++) { const q = parts.current[i]; if (!q || age > 2.4) { o.scale.setScalar(0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); continue; }
      q.v.y -= 9 * dt; q.v.multiplyScalar(0.985); q.p.addScaledVector(q.v, dt); q.r += dt * 8; o.position.copy(q.p); o.rotation.set(q.r, q.r * 0.7, 0); o.scale.setScalar(Math.max(0, 1 - age / 2.4)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
    m.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false}><boxGeometry args={[0.09, 0.14, 0.02]}/><meshBasicMaterial toneMapped={false}/></instancedMesh>;
}

/* ---------------- Level stage ---------------- */
function Frame({ w, h, children, at }: { w: number; h: number; children: React.ReactNode; at: THREE.Vector3 }) {
  return <group position={at.toArray()}>
    <mesh position={[0, 0, -0.07]} castShadow><boxGeometry args={[w + 0.3, h + 0.3, 0.12]}/><meshStandardMaterial color="#b9825c" roughness={0.85}/></mesh>
    <mesh position={[0, 0, -0.02]}><boxGeometry args={[w + 0.12, h + 0.12, 0.04]}/><meshStandardMaterial color="#f3e7cf" roughness={0.8}/></mesh>
    {[-1, 1].map(s => <mesh key={s} position={[s * (w / 2 + 0.05), -h / 2 - 0.9, -0.08]} castShadow><cylinderGeometry args={[0.06, 0.07, 1.8, 8]}/><meshStandardMaterial color="#9b6a48" roughness={0.9}/></mesh>)}
    {children}
  </group>;
}
// The signer clip is a real <video> placed in the scene with a CSS 3D transform, not a WebGL
// texture: the browser draws it at full resolution, so it stays sharp (the texture was being
// shrunk without mipmaps and run through ambient occlusion, which left blur and stripes), and it
// no longer suspends the whole scene while it loads (the old cause of a blank world mid-level).
// 300 css px × distanceFactor 2 / 400 = 1.5 world units, the frame's width.
function SignerWindow({ clipId, at }: { clipId: string; at: THREE.Vector3 }) {
  const webm = materialWebmUrl(clipId);
  return <Frame w={1.5} h={2.0} at={at}>
    <Html transform distanceFactor={2} position={[0, 0, 0.012]} zIndexRange={[12, 6]} className="w3-signer" pointerEvents="none">
      <video key={clipId} width={300} height={400} autoPlay muted loop playsInline preload="auto" poster={materialPosterUrl(clipId)} disablePictureInPicture>
        <source src={materialVideoUrl(clipId)} type="video/mp4"/>{webm && <source src={webm} type="video/webm"/>}
      </video>
    </Html>
    <Html position={[0, -1.32, 0.05]} center className="w3-chip">Team signer · FSL review pending</Html>
  </Frame>;
}
function PictureBoard({ url, at }: { url: string; at: THREE.Vector3 }) {
  const tex = useTexture(url); const img = tex.image as HTMLImageElement | undefined; const a = img ? img.width / img.height : 1.3; const h = 1.9;
  return <Frame w={h * a} h={h} at={at}><mesh><planeGeometry args={[h * a, h]}/><meshBasicMaterial map={tex} toneMapped={false}/></mesh></Frame>;
}
function WordBoard({ word, at }: { word: string; at: THREE.Vector3 }) {
  return <Frame w={3} h={1.1} at={at}><Html center transform distanceFactor={4.2} position={[0, 0, 0.03]} className="w3-carved">“{word}”</Html></Frame>;
}
function AnswerStone({ at, label, image, state, onPick, index }: { at: THREE.Vector3; label?: string; image?: string; state: 'idle' | 'picked' | 'right' | 'wrong' | 'reveal'; onPick: () => void; index: number }) {
  const ref = useRef<THREE.Group>(null); const mat = useRef<THREE.MeshStandardMaterial>(null);
  const color = state === 'right' ? '#6cc48a' : state === 'wrong' ? '#e08a63' : state === 'picked' ? '#f2d38a' : state === 'reveal' ? '#9fdcb2' : '#efe6d2';
  useFrame(({ clock }) => { const g = ref.current; if (!g) return; const dip = state === 'wrong' ? -0.22 : 0; g.position.y += (at.y + dip + Math.sin(clock.elapsedTime * 1.4 + index) * 0.06 - g.position.y) * 0.2; if (mat.current) mat.current.emissiveIntensity = state === 'right' ? 0.6 + Math.sin(clock.elapsedTime * 8) * 0.2 : state === 'picked' ? 0.25 : 0; });
  return <group ref={ref} position={at.toArray()}>
    <mesh onClick={e => { e.stopPropagation(); onPick(); }} onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }} castShadow receiveShadow>
      <cylinderGeometry args={[0.95, 0.78, 0.42, 7]}/><meshStandardMaterial ref={mat} color={color} roughness={0.7} emissive={color} emissiveIntensity={0}/>
    </mesh>
    <mesh position={[0, -0.62, 0]} castShadow><coneGeometry args={[0.72, 1.0, 7]}/><meshStandardMaterial color="#b98a68" roughness={0.95} flatShading/></mesh>
    <Html position={[0, image ? 1.35 : 0.85, 0]} center zIndexRange={[20, 10]}>
      <button type="button" className={`w3-answer ${state}`} onClick={onPick} aria-pressed={state === 'picked'}><span className="w3-answer-letter">{String.fromCharCode(65 + index)}</span>{image ? <img src={image} alt={label ?? ''}/> : label}</button>
    </Html>
  </group>;
}

/* ---------------- Camera director ---------------- */
function Director({ shot, punch, shake, calm, openingStart }: { shot: Shot; punch: number; shake: number; calm: boolean; openingStart: number }) {
  const ref = useRef<CameraControls>(null);
  const { size, camera } = useThree();
  const portrait = size.height > size.width;
  const first = useRef(true);
  const path = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(6, 46, 62), new THREE.Vector3(3, 26, 46), new THREE.Vector3(-1, 13, 34), new THREE.Vector3(0, 9.5, 27)]), []);
  const aim = (s: Shot): [number[], number[]] => {
    const far = portrait ? 1.7 : 1;
    if (s.kind === 'opening' || s.kind === 'title') return [[0, 7.5 * far, 24 * far], [0, 1.6, 0]];
    if (s.kind === 'hub' && portrait) { const [x, y, z] = ISLANDS[s.focus ?? 2]; return [[x * 0.9, y + 6.5, z + 17], [x, y + 0.6, z + 1]]; }
    if (s.kind === 'hub') return [[0, 9.5 * far, 27 * far], [0, 0.2, -1]];
    if (s.kind === 'library') return [[LIBRARY[0] + 1.6, LIBRARY[1] + 2.6, LIBRARY[2] + 5.5 * (portrait ? 1.4 : 1)], [LIBRARY[0], LIBRARY[1] + 1.0, LIBRARY[2]]];
    if (s.kind === 'celebrate') { const [x, y, z] = ISLANDS[s.stage]; return [[x, y + 6, z + 11 * (portrait ? 1.5 : 1)], [x, y + 1.2, z]]; }
    const [x, y, z] = ISLANDS[s.stage];
    if (s.kind === 'island') return [[x + 0.5, y + 8.5 * (portrait ? 1.4 : 1), z + 9.5 * (portrait ? 1.5 : 1)], [x, y + 0.3, z + 0.6]];
    const st = stagePoints(s.stage, portrait);
    return [[x, y + 4.8, z + TOP_R + 12.5 * (portrait ? 1.6 : 1)], [x, st.board.y - 1.0, st.start.z + 1.2]];
  };
  useEffect(() => {
    const c = ref.current; if (!c || shot.kind === 'opening') return;
    const [p, l] = aim(shot);
    c.smoothTime = calm ? 0.05 : shot.kind === 'level' ? 0.55 : shot.kind === 'title' ? 1.6 : 0.95;
    void c.setLookAt(p[0], p[1], p[2], l[0], l[1], l[2], !first.current && !calm);
    first.current = false;
  }, [JSON.stringify(shot), portrait, calm]);
  // FOV kick + dolly on a right answer; small truck shake on a wrong one.
  const kick = useRef(0);
  useEffect(() => { if (!punch || calm || shot.kind !== 'level') return; kick.current = 1; const c = ref.current; if (c) { void c.dolly(3, true); const t = window.setTimeout(() => void c.dolly(-3, true), 900); return () => window.clearTimeout(t); } }, [punch]);
  useEffect(() => { const c = ref.current; if (!c || !shake || calm) return; let i = 0; const id = window.setInterval(() => { void c.truck(i % 2 ? 0.14 : -0.14, i % 2 ? -0.05 : 0.05, true); if (++i > 5) window.clearInterval(id); }, 50); return () => window.clearInterval(id); }, [shake]);
  useFrame((_, dt) => {
    const c = ref.current; if (!c) return;
    if (shot.kind === 'opening') {
      // Live opening: crane down a spline through the clouds toward the archipelago.
      const k = calm ? 1 : clamp01((performance.now() / 1000 - openingStart) / OPENING_SECONDS); const e = 1 - Math.pow(1 - k, 3);
      const p = path.getPointAt(e); const look = new THREE.Vector3(0, THREE.MathUtils.lerp(-2, 0.4, e), THREE.MathUtils.lerp(-8, -1, e));
      void c.setLookAt(p.x, p.y * (portrait ? 1.1 : 1), p.z * (portrait ? 1.5 : 1), look.x, look.y, look.z, false);
    }
    if (shot.kind === 'hub' && !portrait && !calm) void c.rotate(dt * 0.012 * Math.sin(performance.now() / 9000), 0, false);
    if (shot.kind === 'celebrate' && !calm) void c.rotate(dt * 0.45, 0, false);
    const pc = camera as THREE.PerspectiveCamera; kick.current = Math.max(0, kick.current - dt * 2.5); const fov = 42 - kick.current * 4;
    if (Math.abs(pc.fov - fov) > 0.01) { pc.fov = fov; pc.updateProjectionMatrix(); }
  });
  return <CameraControls ref={ref} makeDefault enabled={false}/>;
}

/* ---------------- The whole world ---------------- */
// The canvas is opaque (alpha: false): soft cloud sprites otherwise lowered the canvas alpha and let
// the page background show through as pale blobs, most visibly at night on the low-quality path.
export interface WorldProps {
  shot: Shot; calm: boolean; stars: Record<number, number>; doneByStage: number[];
  mayaAt: THREE.Vector3; mayaPose: Pose; hopKey: number; confetti: number; punch: number; shake: number; openingStart: number;
  onIsland: (stage: number) => void; onStone: (level: number) => void;
  round: Round | null; answerStates: ('idle' | 'picked' | 'right' | 'wrong' | 'reveal')[]; onAnswer: (i: number) => void;
  nextLevel: number; mayaBubble?: React.ReactNode; quality: 'high' | 'low'; onQuality: (q: 'high' | 'low') => void;
  onLibrary: () => void; paused: boolean; desktopEffects: boolean; narrow: boolean;
  daytime: Daytime; islandOpen: boolean[]; levelOpen: (id: number) => boolean; reviewCount: number; wear: Wear;
}
function Stones({ stage, nextLevel, onStone, stars, open }: { stage: number; nextLevel: number; onStone: (l: number) => void; stars: Record<number, number>; open: (id: number) => boolean }) {
  return <>{Array.from({ length: 20 }, (_, n) => {
    const id = stage * 20 + n + 1; const p = stonePos(stage, n); const lv = levels.find(l => l.id === id)!; const s = stars[id] ?? 0;
    return <Html key={id} position={[p.x, p.y + 0.38, p.z]} center zIndexRange={[15, 5]}>
      <button type="button" className={`w3-stone ${s ? 'done' : ''} ${id === nextLevel ? 'next' : ''} ${lv.checkpoint ? 'check' : ''} ${open(id) ? '' : 'locked'}`} onClick={() => onStone(id)} aria-label={`Level ${id}: ${lv.title}${s ? `, ${s} stars` : open(id) ? '' : ', locked'}`} title={open(id) ? lv.title : 'Clear the level before this one first'}>{s ? '★' : !open(id) ? '🔒' : lv.checkpoint ? '✦' : id}</button>
    </Html>;
  })}</>;
}
function LibraryIslet({ onOpen, label }: { onOpen: () => void; label: number | false }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current) g.current.position.y = LIBRARY[1] + Math.sin(clock.elapsedTime * 0.8 + 2) * 0.1; });
  return <group ref={g} position={LIBRARY} onClick={e => { e.stopPropagation(); onOpen(); }} onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }}>
    <mesh receiveShadow castShadow><cylinderGeometry args={[1.35, 1.15, 0.32, 10]}/><meshStandardMaterial color="#9cc48a" roughness={0.85}/></mesh>
    <mesh position={[0, -0.9, 0]} castShadow><coneGeometry args={[1.2, 1.6, 10]}/><meshStandardMaterial color="#b98a68" roughness={0.95} flatShading/></mesh>
    <group position={[0, 0.16, 0]} rotation={[0, 0.5, 0]}><Model name="library" scale={1.05}/></group>
    {label && <Html position={[0, -0.35, 1.45]} center zIndexRange={[10, 0]}><button type="button" className="w3-island-tag" onClick={onOpen} data-tut="review"><b>🎬</b>Review grove{label > 0 && <em className="due">{label} to review</em>}</button></Html>}
  </group>;
}
/** Fiesta flags strung between the islands over the hub (Tiangge decor). */
function FiestaFlags() {
  const cols = ['#e0603a', '#f2b134', '#1d8a72', '#7cc3e8', '#fbf6ea'];
  return <>{[[-13, -6.5], [-6.5, 0], [0, 6.5], [6.5, 13]].map(([a, b], k) => { const A = ISLANDS[ISLANDS.findIndex(v => v[0] === a)], B = ISLANDS[ISLANDS.findIndex(v => v[0] === b)];
    return Array.from({ length: 14 }, (_, i) => { const u = (i + 0.5) / 14; const x = A[0] + (B[0] - A[0]) * u, z = A[2] + (B[2] - A[2]) * u, y = A[1] + (B[1] - A[1]) * u + 4.2 - Math.sin(u * Math.PI) * 1.1;
      return <mesh key={`${k}-${i}`} position={[x, y, z]} rotation={[0, Math.atan2(B[0] - A[0], B[2] - A[2]) + Math.PI / 2, Math.PI]}><coneGeometry args={[0.22, 0.45, 3]}/><meshStandardMaterial color={cols[(i + k) % 5]} side={THREE.DoubleSide}/></mesh>; }); })}</>;
}
/** The island's medallion rises and spins above it when a unit or island is cleared. */
function Badge({ stage }: { stage: number }) {
  const tex = useTexture(`/visual/medallions/stage-${stage + 1}.webp`); const g = useRef<THREE.Group>(null); const t0 = useRef(-1);
  const [x, y, z] = ISLANDS[stage];
  useFrame(({ clock }) => { const o = g.current; if (!o) return; if (t0.current < 0) t0.current = clock.elapsedTime; const k = clamp01((clock.elapsedTime - t0.current) / 1.4); o.position.y = y + 1 + easeOutBack(k) * 3.2; o.rotation.y = clock.elapsedTime * 2.2; o.scale.setScalar(0.4 + easeOutBack(k) * 1.4); });
  return <group ref={g} position={[x, y + 1, z]}>
    <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.62, 0.62, 0.1, 40]}/><meshStandardMaterial color="#e0a43a" metalness={0.6} roughness={0.3} emissive="#7a4d00" emissiveIntensity={0.4}/></mesh>
    {[1, -1].map(s => <mesh key={s} position={[0, 0, s * 0.056]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}><circleGeometry args={[0.52, 40]}/><meshBasicMaterial map={tex} toneMapped={false}/></mesh>)}
  </group>;
}
function Scene(p: WorldProps) {
  const focusStage = p.shot.kind === 'island' || p.shot.kind === 'level' ? p.shot.stage : -1;
  const st = focusStage >= 0 ? stagePoints(focusStage, p.narrow) : null; const r = p.round; const high = p.quality === 'high';
  const rise = p.shot.kind === 'opening' ? p.openingStart : -1;
  return <>
    <Sky t={p.daytime}/>
    <fog attach="fog" args={[DAYTIME[p.daytime].fog, 45, 140]}/>
    <DayLights t={p.daytime} high={high}/>
    <Environment key={p.daytime} resolution={64} frames={1} environmentIntensity={DAYTIME[p.daytime].env}>
      <Lightformer intensity={1.4} color={DAYTIME[p.daytime].top} position={[0, 8, 0]} rotation-x={Math.PI / 2} scale={[20, 20, 1]}/>
      <Lightformer intensity={1.1} color={DAYTIME[p.daytime].sunColor} position={[10, 3, -6]} scale={[10, 5, 1]}/>
      <Lightformer intensity={0.6} color={DAYTIME[p.daytime].hemi[1]} position={[-10, -2, 4]} scale={[10, 5, 1]}/>
    </Environment>
    {/* sea of clouds below, puffs around */}
    <Clouds key={p.daytime} texture="/world/cloud.png" limit={high ? 260 : 140} frustumCulled={false} material={THREE.MeshBasicMaterial}>
      <Cloud seed={1} segments={high ? 70 : 40} bounds={[70, 2, 40]} volume={26} position={[0, -9, -6]} color={DAYTIME[p.daytime].cloud} fade={80} speed={0.08} opacity={0.9}/>
      <Cloud seed={2} segments={20} bounds={[10, 3, 3]} volume={9} position={[-30, 7, -34]} color={DAYTIME[p.daytime].cloud} speed={0.12}/>
      <Cloud seed={3} segments={20} bounds={[12, 3, 3]} volume={10} position={[28, 10, -44]} color={DAYTIME[p.daytime].cloud} speed={0.1}/>
      <Cloud seed={4} segments={16} bounds={[8, 2, 3]} volume={7} position={[-6, 15, -50]} color={DAYTIME[p.daytime].cloud} speed={0.14}/>
      {p.shot.kind === 'opening' && <Cloud seed={5} segments={30} bounds={[18, 4, 8]} volume={14} position={[2, 20, 40]} color={DAYTIME[p.daytime].cloud} speed={0.2}/>}
    </Clouds>
    {ISLANDS.map((_, i) => <Island key={i} stage={i} locked={!p.islandOpen[i]} done={p.doneByStage[i] ?? 0} stars={p.stars} active={focusStage === i} dim={p.shot.kind === 'level'} riseStart={rise}
      onSelect={p.shot.kind === 'hub' || (p.shot.kind === 'island' && p.shot.stage !== i) ? () => p.onIsland(i) : undefined}/>)}
    {p.shot.kind === 'island' && <Stones stage={p.shot.stage} nextLevel={p.nextLevel} onStone={p.onStone} stars={p.stars} open={p.levelOpen}/>}
    {p.shot.kind === 'level' && st && <>
      <mesh position={[st.start.x, st.start.y - 0.12, st.start.z]} receiveShadow castShadow><cylinderGeometry args={[0.8, 0.6, 0.3, 7]}/><meshStandardMaterial color="#ece5d3" roughness={0.7}/></mesh>
      {r?.kind === 'clip' && <SignerWindow key={r.clipId} clipId={r.clipId} at={st.board}/>}
      {r?.kind === 'picture' && <Suspense fallback={null}><PictureBoard key={r.imageUrl} url={r.imageUrl} at={st.board}/></Suspense>}
      {r?.kind === 'word' && <WordBoard word={r.word} at={st.board}/>}
      {r && (r.kind === 'pick-picture'
        ? r.images.map((im, i) => <AnswerStone key={im.id} at={st.answers[i]} image={im.url} label={im.alt} index={i} state={p.answerStates[i] ?? 'idle'} onPick={() => p.onAnswer(i)}/>)
        : r.options.map((o, i) => <AnswerStone key={o} at={st.answers[i]} label={o} index={i} state={p.answerStates[i] ?? 'idle'} onPick={() => p.onAnswer(i)}/>))}
    </>}
    {/* hub perch */}
    {(p.shot.kind === 'hub' || p.shot.kind === 'opening' || p.shot.kind === 'title') && <group position={[0, 0.55, 11]}>
      <mesh receiveShadow castShadow><cylinderGeometry args={[1.1, 0.95, 0.32, 9]}/><meshStandardMaterial color="#9cc48a" roughness={0.85}/></mesh>
      <mesh position={[0, -0.75, 0]} castShadow><coneGeometry args={[1.0, 1.3, 9]}/><meshStandardMaterial color="#b98a68" roughness={0.95} flatShading/></mesh>
    </group>}
    {(p.shot.kind === 'hub' || p.shot.kind === 'library') && <LibraryIslet onOpen={p.onLibrary} label={p.shot.kind === 'hub' ? p.reviewCount : false}/>}
    {p.shot.kind === 'celebrate' && <Badge stage={p.shot.stage}/>}
    <MayaActor mood={p.mayaPose} target={p.mayaAt} hopKey={p.hopKey} from={new THREE.Vector3(16, 10, 18)} size={p.shot.kind === 'island' || p.shot.kind === 'celebrate' ? 0.72 : 1.05} wear={p.wear}/>
    {p.wear.world === 'banderitas' && <FiestaFlags/>}
    {p.mayaBubble && (p.shot.kind === 'hub') && <Html position={[p.mayaAt.x, p.mayaAt.y + 2.0, p.mayaAt.z]} center zIndexRange={[25, 15]}>{p.mayaBubble}</Html>}
    <Confetti at={p.mayaAt} fire={p.confetti}/>
    <Director shot={p.shot} punch={p.punch} shake={p.shake} calm={p.calm} openingStart={p.openingStart}/>
    {high && p.desktopEffects && <EffectComposer multisampling={4} enableNormalPass={false}>
      <N8AO aoRadius={1.2} intensity={2.2} distanceFalloff={0.8} halfRes quality="performance"/>
      <Bloom mipmapBlur luminanceThreshold={0.95} intensity={0.55}/>
      <Vignette offset={0.32} darkness={0.42}/>
      <ToneMapping mode={ToneMappingMode.NEUTRAL}/>
    </EffectComposer>}
    <PerformanceMonitor onDecline={() => p.onQuality('low')} flipflops={2}/>
  </>;
}
export default function World3D(p: WorldProps) {
  const high = p.quality === 'high';
  return <Canvas className="w3-canvas" frameloop={p.paused ? 'demand' : 'always'} shadows={high} dpr={high ? [1, p.desktopEffects ? 1.75 : 1.4] : [0.75, 1]} camera={{ fov: 42, near: 0.1, far: 420, position: [6, 46, 62] }}
    gl={{ antialias: !high, alpha: false, powerPreference: 'high-performance', toneMapping: high ? THREE.NoToneMapping : THREE.NeutralToneMapping }}>
    <Suspense fallback={null}><Scene {...p}/></Suspense>
  </Canvas>;
}
