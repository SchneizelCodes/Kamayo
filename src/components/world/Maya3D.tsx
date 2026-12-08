"use client";

import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// EEVEE in 3D (2026-12-07): built from her clay model sheet (front, side, cheering): an egg-shaped
// cream body, a rust cap over the crown, mauve cheek spots, a small dark beak and bib, brown wings
// with darker bars and a light wing bar, a dark tail and pink legs. She never signs: her moods are
// body language only (hop, cheer with both wings up, think with a head tilt, droop, fly).
export type MayaMood = 'idle' | 'hop' | 'cheer' | 'think' | 'sad' | 'fly';

const clay = (color: string, rough = 0.82) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });

import type { Wear } from '../../game/shop';

/** Shop cosmetics EEVEE can wear (2026-12-08). Built from simple clay shapes like EEVEE herself. */
export function Accessory({ id }: { id: string }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { const o = g.current; if (!o) return; const t = clock.elapsedTime; if (id === 'balloon' || id === 'parol') { o.position.y = 1.55 + Math.sin(t * 1.6) * 0.08; o.rotation.y = Math.sin(t * 0.8) * 0.4; } if (id === 'jeepney') o.position.x = -0.75 + Math.sin(t * 2) * 0.03; });
  if (id === 'party-hat') return <group position={[0, 0.42, -0.02]} rotation={[-0.15, 0, 0.12]}><mesh castShadow><coneGeometry args={[0.16, 0.42, 24]}/><meshStandardMaterial color="#e0603a" roughness={0.7}/></mesh><mesh position={[0, 0.23, 0]}><sphereGeometry args={[0.05, 12, 10]}/><meshStandardMaterial color="#f2d38a"/></mesh></group>;
  if (id === 'salakot') return <group position={[0, 0.36, -0.03]} rotation={[-0.2, 0, 0]}><mesh castShadow><coneGeometry args={[0.62, 0.28, 32, 1, true]}/><meshStandardMaterial color="#d6b06f" roughness={0.9} side={THREE.DoubleSide}/></mesh><mesh position={[0, 0.15, 0]}><sphereGeometry args={[0.05, 10, 8]}/><meshStandardMaterial color="#8a5a2b"/></mesh></group>;
  if (id === 'flower-crown') return <group position={[0, 0.3, -0.03]} rotation={[-0.25, 0, 0]}>{Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36]}><sphereGeometry args={[0.065, 10, 8]}/><meshStandardMaterial color={i % 3 === 0 ? '#e0473f' : '#fbf6ea'} roughness={0.6}/></mesh>; })}</group>;
  if (id === 'lei') return <group position={[0, 0.78, 0.04]} rotation={[0.35, 0, 0]}>{Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4]}><sphereGeometry args={[0.05, 8, 6]}/><meshStandardMaterial color={i % 4 === 0 ? '#7cc37a' : '#fbf6ea'} roughness={0.6}/></mesh>; })}</group>;
  if (id === 'scarf') return <group position={[0, 0.8, 0.03]} rotation={[0.3, 0, 0]}>{[0, 1, 2, 3].map(i => <mesh key={i} position={[0, -i * 0.035 + 0.05, 0]}><torusGeometry args={[0.41, 0.022, 8, 32]}/><meshStandardMaterial color={['#c4652c', '#e0a43a', '#1d6b58', '#e0603a'][i]} roughness={0.85}/></mesh>)}<mesh position={[0.2, -0.18, 0.36]} rotation={[0.2, 0, 0.3]}><boxGeometry args={[0.1, 0.26, 0.03]}/><meshStandardMaterial color="#e0a43a"/></mesh></group>;
  if (id === 'balloon') return <group ref={g} position={[0.6, 1.55, -0.1]}><mesh><sphereGeometry args={[0.2, 20, 16]}/><meshStandardMaterial color="#7cc3e8" roughness={0.3}/></mesh><mesh position={[-0.12, -0.5, 0.02]} rotation={[0, 0, 0.35]}><cylinderGeometry args={[0.004, 0.004, 0.62, 4]}/><meshBasicMaterial color="#555"/></mesh></group>;
  if (id === 'parol') return <group ref={g} position={[0.7, 1.55, 0]}>
    <mesh><extrudeGeometry args={[starShape(0.24, 0.11), { depth: 0.06, bevelEnabled: false }]}/><meshStandardMaterial color="#f2b134" emissive="#f2a13a" emissiveIntensity={1.4} toneMapped={false}/></mesh>
    {[-0.08, 0, 0.08].map((x, i) => <mesh key={i} position={[x, -0.32, 0.03]}><boxGeometry args={[0.025, 0.22, 0.01]}/><meshStandardMaterial color={['#e0603a', '#f5d27a', '#1d8a72'][i]}/></mesh>)}
    <pointLight color="#ffc46b" intensity={1.2} distance={3}/></group>;
  if (id === 'jeepney') return <group ref={g} position={[-0.75, 0, 0.1]} scale={0.32}><mesh position={[0, 0.45, 0]} castShadow><boxGeometry args={[1.2, 0.55, 0.6]}/><meshStandardMaterial color="#e0a43a"/></mesh><mesh position={[0, 0.82, 0]}><boxGeometry args={[1.25, 0.08, 0.66]}/><meshStandardMaterial color="#1d6b58"/></mesh><mesh position={[0.66, 0.38, 0]}><boxGeometry args={[0.25, 0.36, 0.56]}/><meshStandardMaterial color="#c4652c"/></mesh>{[-0.4, 0.45].map(x => [-0.3, 0.3].map(z => <mesh key={`${x}${z}`} position={[x, 0.14, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.14, 0.14, 0.08, 14]}/><meshStandardMaterial color="#2a2a2a"/></mesh>))}</group>;
  return null;
}
function starShape(R: number, r: number) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r : R; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) s.lineTo(x, y); else s.moveTo(x, y); } s.closePath(); return s; }

export default function Maya3D({ mood = 'idle', scale = 1, wear }: { mood?: MayaMood; scale?: number; wear?: Wear }) {
  const m = useMemo(() => ({
    body: clay('#efe2c6'), belly: clay('#f6ecd8'), cap: clay('#c4652c', 0.78), cheek: clay('#8f6a6c'), beak: clay('#7d6e66', 0.6),
    bib: clay('#4f3f3c'), eye: new THREE.MeshStandardMaterial({ color: '#1d1613', roughness: 0.25 }), glint: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    wing: clay('#a8896f'), bar: clay('#6c5244'), light: clay('#e6d3b4'), tail: clay('#6a5143'), leg: clay('#dc9a86', 0.7), mouth: clay('#c0565a', 0.6),
  }), []);
  const root = useRef<THREE.Group>(null); const head = useRef<THREE.Group>(null);
  const wingL = useRef<THREE.Group>(null); const wingR = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null); const mouth = useRef<THREE.Mesh>(null);
  const blinkAt = useRef(2);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const ease = (cur: number, to: number, k = 10) => cur + (to - cur) * Math.min(1, dt * k);
    const flap = mood === 'fly' ? Math.sin(t * 28) * 0.9 : mood === 'cheer' ? Math.sin(t * 16) * 0.35 : 0;
    // wings: rest along the body, up for cheer/fly, one to the chin for think, low for sad
    const restL = mood === 'cheer' || mood === 'fly' ? 2.2 : mood === 'sad' ? -0.25 : mood === 'think' ? 0.2 : 0.08;
    const restR = mood === 'cheer' || mood === 'fly' ? 2.2 : mood === 'sad' ? -0.25 : mood === 'think' ? 1.9 : 0.08;
    if (wingL.current) wingL.current.rotation.z = ease(wingL.current.rotation.z, restL + flap);
    if (wingR.current) { wingR.current.rotation.z = ease(wingR.current.rotation.z, -(restR + flap)); wingR.current.rotation.y = ease(wingR.current.rotation.y, mood === 'think' ? -0.9 : 0); }
    if (head.current) {
      head.current.rotation.z = ease(head.current.rotation.z, mood === 'think' ? 0.32 : mood === 'sad' ? -0.08 : Math.sin(t * 0.7) * 0.05);
      head.current.rotation.x = ease(head.current.rotation.x, mood === 'sad' ? 0.28 : mood === 'cheer' ? -0.18 : 0);
      head.current.rotation.y = ease(head.current.rotation.y, mood === 'idle' ? Math.sin(t * 0.45) * 0.25 : 0, 3);
    }
    // blink; happy eyes squint into arcs while cheering
    if (t > blinkAt.current + 0.12) blinkAt.current = t + 2 + Math.random() * 3;
    const blink = t > blinkAt.current ? 0.1 : 1;
    if (eyes.current) eyes.current.scale.y = ease(eyes.current.scale.y, mood === 'cheer' ? 0.25 : blink, 30);
    if (mouth.current) mouth.current.scale.setScalar(ease(mouth.current.scale.x, mood === 'cheer' ? 1 : 0.001, 12));
    if (root.current) {
      const breathe = 1 + Math.sin(t * 2.4) * 0.018;
      const bounce = mood === 'cheer' ? Math.abs(Math.sin(t * 7)) * 0.12 : mood === 'fly' ? Math.sin(t * 5) * 0.06 : 0;
      root.current.position.y = bounce; root.current.scale.set(scale / breathe, scale * breathe, scale / breathe);
    }
  });
  const wing = (side: 1 | -1, ref: React.RefObject<THREE.Group | null>) => (
    <group ref={ref} position={[side * 0.4, 0.78, -0.02]}>
      <group position={[side * 0.08, -0.28, 0]} rotation={[0.12, 0, side * -0.12]}>
        <mesh material={m.wing} scale={[0.13, 0.34, 0.27]}><sphereGeometry args={[1, 24, 18]}/></mesh>
        {[-0.05, 0.06, 0.16].map((y, i) => <mesh key={i} material={m.bar} position={[side * 0.1, y - 0.06, -0.03 + i * 0.02]} rotation={[0.3, 0, side * 0.5]} scale={[0.025, 0.11, 0.03]}><sphereGeometry args={[1, 10, 8]}/></mesh>)}
        <mesh material={m.light} position={[side * 0.11, 0.07, 0.07]} rotation={[0.9, 0, side * 0.3]} scale={[0.02, 0.1, 0.025]}><sphereGeometry args={[1, 10, 8]}/></mesh>
      </group>
    </group>
  );
  return <group ref={root} dispose={null}>
    {/* legs */}
    {[-1, 1].map(s => <group key={s} position={[s * 0.15, 0, 0.02]}>
      <mesh material={m.leg} position={[0, 0.12, 0]}><cylinderGeometry args={[0.028, 0.032, 0.24, 8]}/></mesh>
      {[-0.5, 0, 0.5].map((a, i) => <mesh key={i} material={m.leg} position={[Math.sin(a) * 0.07, 0.015, Math.cos(a) * 0.07]} rotation={[Math.PI / 2, 0, -a]}><capsuleGeometry args={[0.02, 0.1, 4, 8]}/></mesh>)}
    </group>)}
    {/* tail */}
    <mesh material={m.tail} position={[0, 0.42, -0.5]} rotation={[-0.9, 0, 0]} scale={[0.14, 0.32, 0.05]}><sphereGeometry args={[1, 16, 12]}/></mesh>
    {/* body */}
    <mesh material={m.body} position={[0, 0.66, 0]} scale={[0.5, 0.58, 0.5]} castShadow><sphereGeometry args={[1, 40, 32]}/></mesh>
    <mesh material={m.belly} position={[0, 0.58, 0.16]} scale={[0.4, 0.44, 0.38]}><sphereGeometry args={[1, 32, 24]}/></mesh>
    {wing(1, wingL)}{wing(-1, wingR)}
    {/* head (part of the egg, with the cap and face) */}
    <group ref={head} position={[0, 0.98, 0.02]}>
      <mesh material={m.cap} position={[0, 0.07, -0.04]} rotation={[-0.35, 0, 0]} scale={[0.47, 0.42, 0.47]}><sphereGeometry args={[1, 40, 24, 0, Math.PI * 2, 0, 1.25]}/></mesh>
      <group ref={eyes}>
        {[-1, 1].map(s => <group key={s} position={[s * 0.15, 0.0, 0.39]}>
          <mesh material={m.eye} scale={[0.045, 0.06, 0.03]}><sphereGeometry args={[1, 16, 12]}/></mesh>
          <mesh material={m.glint} position={[0.015, 0.02, 0.025]} scale={0.012}><sphereGeometry args={[1, 8, 6]}/></mesh>
        </group>)}
      </group>
      {[-1, 1].map(s => <mesh key={s} material={m.cheek} position={[s * 0.27, -0.1, 0.31]} rotation={[0, s * 0.6, 0]} scale={[0.06, 0.05, 0.02]}><sphereGeometry args={[1, 12, 10]}/></mesh>)}
      <mesh material={m.beak} position={[0, -0.05, 0.45]} rotation={[Math.PI / 2 + 0.25, 0, 0]}><coneGeometry args={[0.055, 0.14, 12]}/></mesh>
      <mesh material={m.bib} position={[0, -0.17, 0.4]} scale={[0.08, 0.07, 0.03]}><sphereGeometry args={[1, 12, 10]}/></mesh>
      <mesh ref={mouth} material={m.mouth} position={[0, -0.12, 0.44]} scale={0.001}><sphereGeometry args={[0.04, 12, 10]}/></mesh>
      {wear?.hat && <Accessory id={wear.hat}/>}
    </group>
    {wear?.neck && <Accessory id={wear.neck}/>}
    {wear?.buddy && <Accessory id={wear.buddy}/>}
  </group>;
}
