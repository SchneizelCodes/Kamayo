"use client";

import React, { useState } from 'react';
import { ArrowRight, Check, Play } from 'lucide-react';
import { stages } from '../learning';

// Island world map (2026-12-07). The home screen is the last shot of the opening scene: five floating
// stage islands rendered in Blender EEVEE, with EEVEE in front. Each island is a button. Tapping one
// zooms the camera toward it, then opens that stage. Positions come from Blender's camera projection
// of each island (scene_proj.py), so the buttons sit exactly on the art in both layouts.
const SPOTS = {
  wide: [[0.1655, 0.4193], [0.2937, 0.6179], [0.5, 0.3556], [0.7062, 0.6312], [0.8342, 0.4374]],
  tall: [[0.2758, 0.3248], [0.7079, 0.2762], [0.2577, 0.5608], [0.7235, 0.4661], [0.5, 0.642]],
} as const;
const MAYA = { wide: [0.5, 0.7714], tall: [0.5, 0.9097] } as const;

export default function WorldMap({ action, onIsland, onMaya, completedByStage, playWhoosh }: {
  action: { label: string; detail: string; kind: string };
  onIsland: (stage: number) => void;
  onMaya: () => void;
  completedByStage: number[];
  playWhoosh: () => void;
}) {
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const still = () => typeof window === 'undefined' || document.documentElement.dataset.motion === 'reduce' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fly = (x: number, y: number, then: () => void) => {
    playWhoosh();
    if (still()) { then(); return; }
    setZoom({ x, y });
    window.setTimeout(() => { setZoom(null); then(); }, 520);
  };
  const spots = (layout: 'wide' | 'tall') => <div className={`wm-spots wm-spots--${layout}`}>
    {stages.map((title, i) => {
      const [x, y] = SPOTS[layout][i]; const done = completedByStage[i] ?? 0;
      return <button key={title} type="button" className="wm-island" style={{ left: `${x * 100}%`, top: `${y * 100}%`, '--d': `${i * 0.35}s` } as React.CSSProperties}
        onClick={() => fly(x, y, () => onIsland(i))} aria-label={`Stage ${i + 1}: ${title}. ${done} of 20 levels done.`}>
        <span className="wm-ring" aria-hidden="true"/>
        <span className="wm-tag"><b>{i + 1}</b><span>{title}</span>{done > 0 && <em><Check size={12}/>{done}/20</em>}</span>
      </button>;
    })}
    <button type="button" className="wm-maya" style={{ left: `${MAYA[layout][0] * 100}%`, top: `${MAYA[layout][1] * 100}%` }} onClick={() => fly(MAYA[layout][0], MAYA[layout][1], onMaya)} aria-label={`${action.label}. ${action.detail}`}>
      <span className="wm-bubble" data-kind={action.kind}><Play size={13} fill="currentColor"/>{action.label}</span>
    </button>
  </div>;
  return <section className="world-map" aria-labelledby="wm-title">
    <h2 id="wm-title" className="sr-only">Choose an island</h2>
    <div className={`wm-stage ${zoom ? 'is-zooming' : ''}`} style={zoom ? { '--zx': `${zoom.x * 100}%`, '--zy': `${zoom.y * 100}%` } as React.CSSProperties : undefined}>
      <picture className="wm-art" aria-hidden="true">
        <source media="(max-width: 700px)" srcSet="/intro/kamayo-intro-tall-end.webp"/>
        <img src="/intro/kamayo-intro-wide-end.webp" alt="" width={1920} height={1080} decoding="async"/>
      </picture>
      <div className="wm-layout wm-layout--wide">{spots('wide')}</div>
      <div className="wm-layout wm-layout--tall">{spots('tall')}</div>
      <span className="wm-cloud wm-cloud--a" aria-hidden="true"/><span className="wm-cloud wm-cloud--b" aria-hidden="true"/>
    </div>
    <div className="wm-caption"><div><span className="eyebrow">CHOOSE AN ISLAND</span><p>Five islands, one hundred levels. Tap an island to explore it, or tap EEVEE to pick up where you left off.</p></div><button type="button" className="button dark-button next-action" data-kind={action.kind} onClick={onMaya}>{action.label}<ArrowRight size={18}/></button></div>
  </section>;
}
