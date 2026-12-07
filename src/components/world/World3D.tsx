"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Billboard, CameraControls, Html, useTexture, useVideoTexture } from '@react-three/drei';
import * as THREE from 'three';
import { curriculum } from '../../curriculum';
import { levels } from '../../learning';
import { materialVideoUrl } from '../../materials';
import type { Round } from '../../game/rounds';

// Kamayo's 3D world (2026-12-07). One live scene, the Kamay Archipelago: five clay islands over a
// sea of clouds. The game never changes page; it moves the camera between shots instead:
// establishing wide on the hub, an arcing dolly into an island, an over-the-shoulder track along
// the stepping stones, a two-shot of Maya and the signer window for each question, a punch-in on a
// right answer and a crane up when a level is cleared. Maya is her own 2D clay art, standing in the
// world as camera-facing cut-outs, so the character stays exactly as drawn.

export const ISLANDS: [number, number, number][] = [[-13, 0.6, -2], [-6.5, -0.6, 4], [0, 1.2, -5], [6.5, -0.6, 4], [13, 0.6, -2]];
const TOP_R = 3.4;
const GRASS = ['#9cc48d', '#a7c98f', '#93bf8f', '#a3c79a', '#9fc690'];
const ROCK = ['#bf8d69', '#b5845f', '#c4936d', '#b98a68', '#c08f6a'];

export type Shot =
  | { kind: 'sky' }
  | { kind: 'hub' }
  | { kind: 'island'; stage: number }
  | { kind: 'level'; stage: number; level: number };
export type Pose = 'front' | 'hop' | 'cheer' | 'think' | 'confetti' | 'sad' | 'walk';
const POSE_FILE: Record<Pose, string> = { front: 'front', hop: 'pose-hopping', cheer: 'pose-cheering', think: 'pose-thinking', confetti: 'pose-confetti', sad: 'pose-sad', walk: 'pose-walking' };

/** Stepping stones spiral in from the rim; level n of a stage sits at stone n. */
export function stonePos(stage: number, n: number): THREE.Vector3 {
  const [x, y, z] = ISLANDS[stage];
  const a = 1.4 + n * 0.62, r = TOP_R - 0.55 - n * 0.115;
  return new THREE.Vector3(x + Math.cos(a) * r, y + 0.34 + n * 0.012, z + Math.sin(a) * r);
}
/** The level stage floats off the island's front edge, facing the camera. */
export function stagePoints(stage: number) {
  const [x, y, z] = ISLANDS[stage];
  const base = new THREE.Vector3(x, y + 0.2, z + TOP_R + 1.6);
  return {
    start: base.clone(),
    answers: [new THREE.Vector3(x - 2.1, y + 0.05, z + TOP_R + 3.2), new THREE.Vector3(x, y - 0.05, z + TOP_R + 3.7), new THREE.Vector3(x + 2.1, y + 0.05, z + TOP_R + 3.2)],
    board: new THREE.Vector3(x, y + 2.35, z + TOP_R + 0.4),
  };
}

function seeded(seed: number) { let s = seed * 7919 + 17; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

/* ---------------- Sky, sun and cloud sea ---------------- */
function Sky() {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { top: { value: new THREE.Color('#9fd3d6') }, mid: { value: new THREE.Color('#e9f1e4') }, bottom: { value: new THREE.Color('#fbf3e2') } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.15 ? mix(mid, top, smoothstep(0.15, 0.7, h)) : mix(bottom, mid, smoothstep(-0.25, 0.15, h)); gl_FragColor = vec4(c, 1.0); }',
  }), []);
  return <mesh material={mat}><sphereGeometry args={[160, 32, 16]}/></mesh>;
}
function Sun() {
  return <Billboard position={[18, 26, -90]}><mesh><circleGeometry args={[11, 48]}/><meshBasicMaterial color="#ffe4a3" transparent opacity={0.95} fog={false}/></mesh><mesh position={[0, 0, -0.1]}><circleGeometry args={[18, 48]}/><meshBasicMaterial color="#fff1c9" transparent opacity={0.35} fog={false}/></mesh></Billboard>;
}
function CloudPuff({ position, scale = 1, speed = 0.2, seed = 1 }: { position: [number, number, number]; scale?: number; speed?: number; seed?: number }) {
  const ref = useRef<THREE.Group>(null);
  const balls = useMemo(() => { const r = seeded(seed); return Array.from({ length: 6 }, (_, i) => ({ p: [(i - 2.5) * 0.9 + r() * 0.4, r() * 0.5, (r() - 0.5) * 1.0] as [number, number, number], s: 0.8 + r() * 0.7 })); }, [seed]);
  useFrame((_, dt) => { if (!ref.current) return; ref.current.position.x += dt * speed; if (ref.current.position.x > 60) ref.current.position.x = -60; });
  return <group ref={ref} position={position} scale={scale}>{balls.map((b, i) => <mesh key={i} position={b.p} scale={[b.s, b.s * 0.72, b.s]}><sphereGeometry args={[1, 18, 12]}/><meshStandardMaterial color="#ffffff" roughness={1} emissive="#fff6ea" emissiveIntensity={0.6}/></mesh>)}</group>;
}
function CloudSea() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = 140;
  useEffect(() => {
    const m = ref.current; if (!m) return; const r = seeded(4); const o = new THREE.Object3D();
    for (let i = 0; i < count; i++) { o.position.set((r() - 0.5) * 120, -7 - r() * 2.5, (r() - 0.5) * 90 - 10); const s = 3 + r() * 5; o.scale.set(s, s * 0.45, s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
    m.instanceMatrix.needsUpdate = true;
  }, []);
  return <instancedMesh ref={ref} args={[undefined, undefined, count]}><sphereGeometry args={[1, 16, 10]}/><meshStandardMaterial color="#ffffff" roughness={1} emissive="#fff6ea" emissiveIntensity={0.75}/></instancedMesh>;
}

/* ---------------- Islands ---------------- */
function useRockGeometry(seed: number) {
  return useMemo(() => {
    const g = new THREE.ConeGeometry(TOP_R * 0.97, TOP_R * 1.9, 28, 6, true);
    g.rotateX(Math.PI); g.translate(0, -TOP_R * 0.95 - 0.18, 0);
    const p = g.attributes.position as THREE.BufferAttribute; const r = seeded(seed);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < -0.3) { const k = 0.82 + r() * 0.3; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, y + (r() - 0.5) * 0.35); } }
    g.computeVertexNormals(); return g;
  }, [seed]);
}
function Tree({ position, s }: { position: [number, number, number]; s: number }) {
  return <group position={position} scale={s}>
    <mesh position={[0, 0.35, 0]}><cylinderGeometry args={[0.07, 0.1, 0.7, 8]}/><meshStandardMaterial color="#8a5d43" roughness={0.9}/></mesh>
    <mesh position={[0, 0.95, 0]} scale={[1, 1.2, 1]}><sphereGeometry args={[0.42, 16, 12]}/><meshStandardMaterial color="#6f9e74" roughness={0.85}/></mesh>
  </group>;
}
function Island({ stage, done, stars, onSelect, active, dim }: { stage: number; done: number; stars: Record<number, number>; onSelect?: () => void; active: boolean; dim: boolean }) {
  const [x, y, z] = ISLANDS[stage];
  const rock = useRockGeometry(stage + 3);
  const group = useRef<THREE.Group>(null);
  const medal = useTexture(`/visual/medallions/stage-${stage + 1}.webp`);
  const [hover, setHover] = useState(false);
  const trees = useMemo(() => { const r = seeded(stage * 11 + 5); return Array.from({ length: 9 }, () => { const a = r() * Math.PI * 2, rr = TOP_R - 0.25 - r() * 0.3; return { p: [Math.cos(a) * rr, 0.18, Math.sin(a) * rr] as [number, number, number], s: 0.7 + r() * 0.5 }; }); }, [stage]);
  useFrame(({ clock }) => { if (group.current) group.current.position.y = y + Math.sin(clock.elapsedTime * 0.6 + stage) * 0.12; });
  return <group ref={group} position={[x, y, z]}
    onClick={onSelect ? e => { e.stopPropagation(); onSelect(); } : undefined}
    onPointerOver={onSelect ? e => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; } : undefined}
    onPointerOut={onSelect ? () => { setHover(false); document.body.style.cursor = ''; } : undefined}>
    <mesh position={[0, 0, 0]}><cylinderGeometry args={[TOP_R, TOP_R * 0.98, 0.36, 48]}/><meshStandardMaterial color={hover ? '#b6d8a4' : GRASS[stage]} roughness={0.85}/></mesh>
    <mesh geometry={rock}><meshStandardMaterial color={ROCK[stage]} roughness={0.95} flatShading/></mesh>
    {trees.map((t, i) => <Tree key={i} position={t.p} s={t.s}/>)}
    {/* stepping stones: gold when cleared */}
    {Array.from({ length: 20 }, (_, n) => {
      const p = stonePos(stage, n).sub(new THREE.Vector3(x, y, z)); const id = stage * 20 + n + 1; const s = stars[id] ?? 0; const check = n % 5 === 4;
      return <mesh key={n} position={[p.x, 0.2, p.z]} scale={[1, 1, 1]}><cylinderGeometry args={[check ? 0.3 : 0.24, check ? 0.32 : 0.26, 0.12, 20]}/><meshStandardMaterial color={s ? '#e8b44a' : check ? '#d39a7b' : '#e9e2cf'} roughness={0.7}/></mesh>;
    })}
    <Billboard position={[0, 3.0, 0]}><mesh scale={active ? 2.1 : 1.8}><planeGeometry args={[1, 1]}/><meshBasicMaterial map={medal} transparent toneMapped={false} opacity={dim || active ? 0 : 1}/></mesh></Billboard>
    {!dim && <Html position={[0, -0.2, TOP_R + 0.2]} center zIndexRange={[10, 0]} wrapperClass="w3-label-wrap"><button type="button" className="w3-island-tag" onClick={onSelect} tabIndex={0}><b>{stage + 1}</b>{curriculum[stage].title}{done > 0 && <em>★ {done}/20</em>}</button></Html>}
  </group>;
}

/* ---------------- Maya ---------------- */
function MayaSprite({ pose, target, hopKey }: { pose: Pose; target: THREE.Vector3; hopKey: number }) {
  const tex = useTexture(Object.values(POSE_FILE).map(f => `/visual/maya/${f}.webp`));
  const map = tex[Object.keys(POSE_FILE).indexOf(pose)];
  const ref = useRef<THREE.Group>(null);
  const from = useRef(target.clone()); const to = useRef(target.clone()); const t0 = useRef(-1);
  useEffect(() => { if (!ref.current) return; from.current = ref.current.position.clone(); to.current = target.clone(); t0.current = -1; }, [target.x, target.y, target.z, hopKey]);
  useFrame(({ clock }) => {
    const g = ref.current; if (!g) return;
    if (t0.current < 0) t0.current = clock.elapsedTime;
    const k = Math.min(1, (clock.elapsedTime - t0.current) / 0.55);
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const dist = from.current.distanceTo(to.current);
    g.position.lerpVectors(from.current, to.current, e);
    g.position.y += Math.sin(Math.PI * k) * Math.min(1.6, 0.4 + dist * 0.25) + Math.sin(clock.elapsedTime * 2.2) * 0.04;
    const squash = k < 1 ? 1 + Math.sin(Math.PI * k) * 0.08 : 1 + Math.sin(clock.elapsedTime * 3) * 0.015;
    g.scale.set(1 / squash, squash, 1);
  });
  const aspect = map.image ? (map.image as HTMLImageElement).width / (map.image as HTMLImageElement).height : 1;
  return <group ref={ref} position={target.toArray()}>
    <Billboard position={[0, 0.75, 0]}><mesh scale={[1.5 * aspect, 1.5, 1]}><planeGeometry args={[1, 1]}/><meshBasicMaterial map={map} transparent alphaTest={0.05} toneMapped={false}/></mesh></Billboard>
    <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.42, 24]}/><meshBasicMaterial color="#000" transparent opacity={0.12} depthWrite={false}/></mesh>
  </group>;
}

/* ---------------- Confetti burst ---------------- */
function Confetti({ at, fire }: { at: THREE.Vector3; fire: number }) {
  const ref = useRef<THREE.InstancedMesh>(null); const n = 60;
  const parts = useRef<{ p: THREE.Vector3; v: THREE.Vector3; r: number }[]>([]); const start = useRef(-10);
  const colors = useMemo(() => ['#f2b134', '#1d8a72', '#e0603a', '#7cc3e8', '#f5d27a', '#9b7bd0'], []);
  useEffect(() => {
    if (!fire) return; const r = seeded(fire);
    parts.current = Array.from({ length: n }, () => ({ p: at.clone().add(new THREE.Vector3(0, 1.2, 0)), v: new THREE.Vector3((r() - 0.5) * 6, 3 + r() * 4, (r() - 0.5) * 4), r: r() * 6 }));
    start.current = performance.now() / 1000;
    const m = ref.current; if (m) for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color(colors[i % colors.length]));
    if (m?.instanceColor) m.instanceColor.needsUpdate = true;
  }, [fire]);
  useFrame((_, dt) => {
    const m = ref.current; if (!m) return; const o = new THREE.Object3D(); const age = performance.now() / 1000 - start.current;
    for (let i = 0; i < n; i++) {
      const q = parts.current[i];
      if (!q || age > 2.2) { o.scale.setScalar(0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); continue; }
      q.v.y -= 9 * dt; q.v.multiplyScalar(0.985); q.p.addScaledVector(q.v, dt); q.r += dt * 8;
      o.position.copy(q.p); o.rotation.set(q.r, q.r * 0.7, 0); o.scale.setScalar(Math.max(0, 1 - age / 2.2)); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[undefined, undefined, n]}><boxGeometry args={[0.09, 0.14, 0.02]}/><meshBasicMaterial toneMapped={false}/></instancedMesh>;
}

/* ---------------- The level stage ---------------- */
function SignerWindow({ clipId, at }: { clipId: string; at: THREE.Vector3 }) {
  const tex = useVideoTexture(materialVideoUrl(clipId), { muted: true, loop: true, start: true, crossOrigin: 'anonymous', playsInline: true });
  return <group position={at.toArray()}>
    <mesh position={[0, 0, -0.06]}><boxGeometry args={[1.75, 2.25, 0.1]}/><meshStandardMaterial color="#e9dcc2" roughness={0.8}/></mesh>
    <mesh><planeGeometry args={[1.5, 2.0]}/><meshBasicMaterial map={tex} toneMapped={false}/></mesh>
    <Html position={[0, -1.28, 0]} center className="w3-chip">Team signer · FSL review pending</Html>
  </group>;
}
function PictureBoard({ url, at }: { url: string; at: THREE.Vector3 }) {
  const tex = useTexture(url); const img = tex.image as HTMLImageElement | undefined; const a = img ? img.width / img.height : 1.3;
  const h = 1.9, w = h * a;
  return <group position={at.toArray()}>
    <mesh position={[0, 0, -0.06]}><boxGeometry args={[w + 0.25, h + 0.25, 0.1]}/><meshStandardMaterial color="#e9dcc2" roughness={0.8}/></mesh>
    <mesh><planeGeometry args={[w, h]}/><meshBasicMaterial map={tex} toneMapped={false}/></mesh>
  </group>;
}
function WordBoard({ word, at }: { word: string; at: THREE.Vector3 }) {
  return <group position={at.toArray()}>
    <mesh position={[0, 0, -0.06]}><boxGeometry args={[3.2, 1.3, 0.14]}/><meshStandardMaterial color="#c98b6b" roughness={0.85}/></mesh>
    <Html center transform distanceFactor={4.2} position={[0, 0, 0.02]} className="w3-carved">“{word}”</Html>
  </group>;
}
function AnswerStone({ at, label, image, state, onPick, index }: { at: THREE.Vector3; label?: string; image?: string; state: 'idle' | 'picked' | 'right' | 'wrong' | 'reveal'; onPick: () => void; index: number }) {
  const ref = useRef<THREE.Group>(null);
  const color = state === 'right' ? '#6cc48a' : state === 'wrong' ? '#e08a63' : state === 'picked' ? '#f2d38a' : state === 'reveal' ? '#9fdcb2' : '#efe6d2';
  useFrame(({ clock }) => { const g = ref.current; if (!g) return; const dip = state === 'wrong' ? -0.18 : 0; g.position.y = at.y + dip + Math.sin(clock.elapsedTime * 1.4 + index) * 0.06; });
  return <group ref={ref} position={at.toArray()}>
    <mesh onClick={e => { e.stopPropagation(); onPick(); }} onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }}>
      <cylinderGeometry args={[0.95, 0.75, 0.42, 6]}/><meshStandardMaterial color={color} roughness={0.7}/>
    </mesh>
    <mesh position={[0, -0.55, 0]}><coneGeometry args={[0.7, 0.9, 6]}/><meshStandardMaterial color="#b98a68" roughness={0.95} flatShading/></mesh>
    <Html position={[0, image ? 1.35 : 0.85, 0]} center zIndexRange={[20, 10]}>
      <button type="button" className={`w3-answer ${state}`} onClick={onPick} aria-pressed={state === 'picked'}>
        <span className="w3-answer-letter">{String.fromCharCode(65 + index)}</span>{image ? <img src={image} alt={label ?? ''}/> : label}
      </button>
    </Html>
  </group>;
}

/* ---------------- Camera director ---------------- */
const SHOTS = {
  sky: { pos: [0, 30, 40], look: [0, 4, -6] },
  hub: { pos: [0, 9.5, 27], look: [0, 0.2, -1] },
};
function Director({ shot, punch, shake, calm }: { shot: Shot; punch: number; shake: number; calm: boolean }) {
  const ref = useRef<CameraControls>(null);
  const { size } = useThree();
  const portrait = size.height > size.width;
  const lastShot = useRef<string>('');
  const aim = (s: Shot): [number[], number[]] => {
    const far = portrait ? 1.7 : 1;
    if (s.kind === 'sky') return [SHOTS.sky.pos, SHOTS.sky.look];
    if (s.kind === 'hub') return [[0, 9.5 * far, 27 * far], SHOTS.hub.look];
    const [x, y, z] = ISLANDS[s.stage];
    if (s.kind === 'island') return [[x + 0.5, y + 8.5 * (portrait ? 1.4 : 1), z + 9.5 * (portrait ? 1.5 : 1)], [x, y + 0.3, z + 0.6]];
    const st = stagePoints(s.stage);
    return [[x, y + 4.6, z + TOP_R + 12.5 * (portrait ? 1.55 : 1)], [x, st.board.y - 1.1, st.start.z + 1.0]];
  };
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const key = JSON.stringify(shot) + portrait;
    const [p, l] = aim(shot);
    const first = lastShot.current === '';
    c.smoothTime = calm ? 0.05 : shot.kind === 'level' ? 0.55 : 0.9;
    void c.setLookAt(p[0], p[1], p[2], l[0], l[1], l[2], !first && !calm);
    lastShot.current = key;
  }, [JSON.stringify(shot), portrait, calm]);
  // Punch-in on a right answer: a quick dolly toward Maya, then back.
  useEffect(() => {
    const c = ref.current; if (!c || !punch || calm || shot.kind !== 'level') return;
    void c.dolly(3.2, true); const t = window.setTimeout(() => { void c.dolly(-3.2, true); }, 900); return () => window.clearTimeout(t);
  }, [punch]);
  useEffect(() => {
    const c = ref.current; if (!c || !shake || calm) return; let i = 0;
    const id = window.setInterval(() => { void c.truck(i % 2 ? 0.12 : -0.12, 0, true); if (++i > 5) window.clearInterval(id); }, 55);
    return () => window.clearInterval(id);
  }, [shake]);
  // Hub drift: a slow orbit keeps the wide shot alive.
  useFrame((_, dt) => { const c = ref.current; if (c && shot.kind === 'hub' && !calm) void c.rotate(dt * 0.012 * Math.sin(performance.now() / 9000), 0, false); });
  return <CameraControls ref={ref} makeDefault enabled={false}/>;
}

/* ---------------- The whole world ---------------- */
export interface WorldProps {
  shot: Shot; calm: boolean; stars: Record<number, number>; doneByStage: number[];
  mayaAt: THREE.Vector3; mayaPose: Pose; hopKey: number; confetti: number; punch: number; shake: number;
  onIsland: (stage: number) => void; onStone: (level: number) => void;
  round: Round | null; answerStates: ('idle' | 'picked' | 'right' | 'wrong' | 'reveal')[]; onAnswer: (i: number) => void;
  nextLevel: number; mayaBubble?: React.ReactNode;
}
function Stones({ stage, nextLevel, onStone, stars }: { stage: number; nextLevel: number; onStone: (l: number) => void; stars: Record<number, number> }) {
  return <>{Array.from({ length: 20 }, (_, n) => {
    const id = stage * 20 + n + 1; const p = stonePos(stage, n); const lv = levels.find(l => l.id === id)!; const s = stars[id] ?? 0;
    return <Html key={id} position={[p.x, p.y + 0.35, p.z]} center zIndexRange={[15, 5]}>
      <button type="button" className={`w3-stone ${s ? 'done' : ''} ${id === nextLevel ? 'next' : ''} ${lv.checkpoint ? 'check' : ''}`} onClick={() => onStone(id)} aria-label={`Level ${id}: ${lv.title}${s ? `, ${s} stars` : ''}`} title={lv.title}>{s ? '★' : lv.checkpoint ? '✦' : id}</button>
    </Html>;
  })}</>;
}
function Scene(p: WorldProps) {
  const focusStage = p.shot.kind === 'island' || p.shot.kind === 'level' ? p.shot.stage : -1;
  const st = focusStage >= 0 ? stagePoints(focusStage) : null;
  const r = p.round;
  return <>
    <Sky/><Sun/>
    <fog attach="fog" args={['#f3efe2', 38, 120]}/>
    <hemisphereLight args={['#fff6e3', '#b6c9a8', 1.1]}/>
    <directionalLight position={[12, 20, 14]} intensity={1.6} color="#fff1dc"/>
    <CloudSea/>
    {[[-30, 6, -40, 3, 0.25], [24, 9, -50, 3.6, 0.18], [-8, 12, -60, 2.4, 0.3], [40, 4, -25, 2.6, 0.22], [-44, 3, -20, 2.8, 0.2], [6, 16, -30, 1.8, 0.35]].map(([x, y, z, s, v], i) => <CloudPuff key={i} position={[x, y, z]} scale={s} speed={v} seed={i + 2}/>)}
    {ISLANDS.map((_, i) => <Island key={i} stage={i} done={p.doneByStage[i] ?? 0} stars={p.stars} active={focusStage === i} dim={p.shot.kind === 'level'}
      onSelect={p.shot.kind === 'hub' || (p.shot.kind === 'island' && p.shot.stage !== i) ? () => p.onIsland(i) : undefined}/>)}
    {p.shot.kind === 'island' && <Stones stage={p.shot.stage} nextLevel={p.nextLevel} onStone={p.onStone} stars={p.stars}/>}
    {p.shot.kind === 'level' && st && <>
      <mesh position={[st.start.x, st.start.y - 0.12, st.start.z]}><cylinderGeometry args={[0.8, 0.6, 0.3, 6]}/><meshStandardMaterial color="#e9e2cf" roughness={0.7}/></mesh>
      {r?.kind === 'clip' && <SignerWindow key={r.clipId} clipId={r.clipId} at={st.board}/>}
      {r?.kind === 'picture' && <PictureBoard key={r.imageUrl} url={r.imageUrl} at={st.board}/>}
      {r?.kind === 'word' && <WordBoard word={r.word} at={st.board}/>}
      {r && (r.kind === 'pick-picture'
        ? r.images.map((im, i) => <AnswerStone key={im.id} at={st.answers[i]} image={im.url} label={im.alt} index={i} state={p.answerStates[i] ?? 'idle'} onPick={() => p.onAnswer(i)}/>)
        : r.options.map((o, i) => <AnswerStone key={o} at={st.answers[i]} label={o} index={i} state={p.answerStates[i] ?? 'idle'} onPick={() => p.onAnswer(i)}/>))}
    </>}
    {p.shot.kind === 'hub' && <group position={[0, 0.55, 11]}><mesh><cylinderGeometry args={[1.1, 0.9, 0.35, 28]}/><meshStandardMaterial color="#a7c98f" roughness={0.85}/></mesh><mesh position={[0, -0.75, 0]}><coneGeometry args={[0.95, 1.3, 14]}/><meshStandardMaterial color="#c08f6a" roughness={0.95} flatShading/></mesh></group>}
    {p.shot.kind !== 'sky' && <MayaSprite pose={p.mayaPose} target={p.mayaAt} hopKey={p.hopKey}/>}
    {p.mayaBubble && p.shot.kind !== 'level' && p.shot.kind !== 'sky' && <Html position={[p.mayaAt.x, p.mayaAt.y + 2.2, p.mayaAt.z]} center zIndexRange={[25, 15]}>{p.mayaBubble}</Html>}
    <Confetti at={p.mayaAt} fire={p.confetti}/>
    <Director shot={p.shot} punch={p.punch} shake={p.shake} calm={p.calm}/>
  </>;
}
export default function World3D(p: WorldProps) {
  return <Canvas className="w3-canvas" dpr={[1, 1.75]} camera={{ fov: 42, near: 0.1, far: 400, position: [0, 30, 40] }} gl={{ antialias: true, powerPreference: 'high-performance' }}>
    <Suspense fallback={null}><Scene {...p}/></Suspense>
  </Canvas>;
}
