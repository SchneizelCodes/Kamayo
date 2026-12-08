"use client";

import React, { Suspense, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Float, Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { Check, Lock, X } from 'lucide-react';
import Maya3D, { Accessory } from './Maya3D';
import { SHOP, SLOT_LABEL, type ShopItem, type Wear } from '../../game/shop';

// Tiangge (2026-12-08): the shop is its own little 3D market stall. Every item turns on a pedestal
// around EEVEE; tap one and she tries it on in the middle. Shells only buy looks, never learning.
function Banderitas() {
  const cols = ['#e0603a', '#f2b134', '#1d8a72', '#7cc3e8', '#fbf6ea'];
  return <group position={[0, 0.6, 0]} scale={0.55}>{Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[-0.9 + i * 0.3, -Math.sin((i / 6) * Math.PI) * 0.18, 0]} rotation={[0, 0, Math.PI]}><coneGeometry args={[0.12, 0.24, 3]}/><meshStandardMaterial color={cols[i % 5]} side={THREE.DoubleSide}/></mesh>)}</group>;
}
function Pedestal({ item, at, active, owned, onPick, tag }: { item: ShopItem; at: [number, number, number]; active: boolean; owned: boolean; onPick: () => void; tag: boolean }) {
  const spin = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (spin.current) spin.current.rotation.y += dt * (active ? 1.6 : 0.6); });
  // Each accessory is modelled where it sits on EEVEE; move it back to the pedestal's centre.
  const offset: Record<string, [number, number, number]> = { 'party-hat': [0, -0.42, 0], salakot: [0, -0.3, 0], 'flower-crown': [0, -0.3, 0], lei: [0, -0.78, 0], scarf: [0, -0.8, 0], balloon: [-0.6, -1.55, 0.1], parol: [-0.7, -1.55, 0], jeepney: [0.75, 0, -0.1] };
  const preview = item.id === 'banderitas' ? <Banderitas/> : <group scale={1.3}><group position={offset[item.id] ?? [0, 0, 0]}><Accessory id={item.id}/></group></group>;
  return <group position={at} onClick={e => { e.stopPropagation(); onPick(); }} onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }}>
    <mesh position={[0, -0.25, 0]} receiveShadow castShadow><cylinderGeometry args={[0.42, 0.48, 0.5, 8]}/><meshStandardMaterial color={active ? '#f2d38a' : '#efe6d2'} roughness={0.7}/></mesh>
    <Float speed={2} rotationIntensity={0.2} floatIntensity={0.6}><group ref={spin} position={[0, 0.35, 0]}>{preview}</group></Float>
    {tag && <Html position={[0, -0.62, 0.55]} center zIndexRange={[20, 10]}><button type="button" className={`tg-tag ${active ? 'on' : ''}`} onClick={onPick}>{owned ? <Check size={13}/> : <span>🐚 {item.price}</span>}{item.name}</button></Html>}
  </group>;
}
function Stall() {
  return <group>
    <mesh position={[0, -0.52, 0]} receiveShadow><cylinderGeometry args={[4.6, 4.2, 0.3, 12]}/><meshStandardMaterial color="#9cc48a" roughness={0.9}/></mesh>
    <mesh position={[0, -1.6, 0]}><coneGeometry args={[4.1, 2.2, 12]}/><meshStandardMaterial color="#b98a68" flatShading roughness={0.95}/></mesh>
    {[[-3.6, -2.2], [3.6, -2.2]].map(([x, z], i) => <mesh key={i} position={[x, 1.0, z]}><cylinderGeometry args={[0.08, 0.1, 3.2, 8]}/><meshStandardMaterial color="#9b6a48"/></mesh>)}
    <mesh position={[0, 2.7, -2.2]} rotation={[0.35, 0, 0]}><boxGeometry args={[7.8, 0.1, 1.6]}/><meshStandardMaterial color="#e0603a"/></mesh>
    {Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[-3.5 + i * 1, 2.66, -1.5]} rotation={[0.35, 0, 0]}><boxGeometry args={[0.5, 0.11, 1.62]}/><meshStandardMaterial color="#fbf6ea"/></mesh>)}
  </group>;
}
export function Tiangge({ shells, owned, wear, cleared, onBuy, onEquip, onClose, mayaWear }: {
  shells: number; owned: string[]; wear: Wear; cleared: number; onBuy: (item: ShopItem) => void; onEquip: (item: ShopItem | null, slot?: ShopItem['slot']) => void; onClose: () => void; mayaWear: Wear;
}) {
  const [sel, setSel] = useState<ShopItem>(SHOP[0]);
  // Drop the HTML labels a frame before the canvas goes, so drei never removes a label from a parent that is already gone.
  const [leaving, setLeaving] = useState(false);
  const leave = () => { setLeaving(true); window.setTimeout(onClose, 40); };
  const trying: Wear = sel.slot === 'world' ? mayaWear : { ...mayaWear, [sel.slot]: sel.id };
  const has = owned.includes(sel.id); const worn = wear[sel.slot] === sel.id; const lockedBy = sel.needs && cleared < sel.needs ? sel.needs : 0;
  const n = SHOP.length;
  return <div className="tg" role="dialog" aria-modal="true" aria-label="Tiangge shop">
    <Canvas className="tg-canvas" shadows dpr={[1, 1.75]} camera={{ position: [0, 3.6, 10.5], fov: 40 }}>
      <color attach="background" args={['#f6e9d2']}/>
      <hemisphereLight args={['#fff6e3', '#9fbf9a', 0.8]}/>
      <directionalLight position={[5, 9, 6]} intensity={2} castShadow shadow-mapSize={[1024, 1024]}/>
      <Suspense fallback={null}>
        <Stall/>
        <group position={[0, -0.12, -1.7]}><mesh position={[0, -0.14, 0]} receiveShadow><cylinderGeometry args={[0.9, 1, 0.26, 10]}/><meshStandardMaterial color="#e0a43a" roughness={0.6}/></mesh><Maya3D mood="cheer" scale={1.15} wear={trying}/></group>
        {SHOP.map((it, i) => { const a = -1.2 + (i / (n - 1)) * 2.4; return <Pedestal key={it.id} item={it} active={sel.id === it.id} owned={owned.includes(it.id)} onPick={() => setSel(it)} tag={!leaving} at={[Math.sin(a) * 4.1, 0, 1.3 - (1 - Math.cos(a)) * 2.6]}/>; })}
        <ContactShadows position={[0, -0.36, 0]} opacity={0.35} scale={10} blur={2.4}/>
      </Suspense>
      <OrbitControls enablePan={false} enableZoom={false} minPolarAngle={1.0} maxPolarAngle={1.45} minAzimuthAngle={-0.6} maxAzimuthAngle={0.6} target={[0, 0.6, 0]} autoRotate autoRotateSpeed={0.4}/>
    </Canvas>
    <header className="tg-head"><button type="button" className="g-round" onClick={leave} aria-label="Leave the shop"><X size={20}/></button><div><span>TIANGGE</span><h2>Spend your shells</h2></div><b className="tg-shells" aria-label={`${shells} shells`}>🐚 {shells}</b></header>
    <section className="tg-panel" aria-live="polite">
      <span className="tg-slot">{SLOT_LABEL[sel.slot]}</span>
      <h3>{sel.name}</h3><p>{sel.blurb}</p>
      {lockedBy ? <button type="button" className="secondary-button" disabled><Lock size={15}/> Clear {lockedBy} levels to unlock</button>
        : has ? <button type="button" className="button green-button" onClick={() => onEquip(worn ? null : sel, sel.slot)}>{worn ? 'Take it off' : sel.slot === 'world' ? 'Put it up' : 'Wear it'}</button>
        : <button type="button" className="button green-button" disabled={shells < sel.price} onClick={() => onBuy(sel)}>Buy for 🐚 {sel.price}</button>}
      {!has && !lockedBy && shells < sel.price && <small>{sel.price - shells} more shells. Each star earns 10, each new level 5 more.</small>}
      <small className="tg-note">Looks only. Lessons, hints and reviews are always free.</small>
    </section>
  </div>;
}
