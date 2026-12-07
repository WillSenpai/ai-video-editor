import React from 'react';
import {AbsoluteFill, Easing, interpolate} from 'remotion';
import {ParticleOpening} from '../claude-code-s1-motion-v2/particle-opening';
import cue from './cue-map.json';

/*
 * S1 · motion V3, tipografia cinetica.
 * Ogni blocco di testo è una parola o un gruppo di parole legato a un cue del parlato (cue-map.json).
 * Reveal a maschera: il blocco sale da sotto la propria linea di base e l'uscita prosegue verso l'alto.
 * Tutto è funzione pura del tempo locale `ms`: nessun clock indipendente, ricerca avanti e indietro identica.
 */
type Block = {
  id: string; el: string; row: string; text: string; words: string[];
  startMs: number; enterMs: number; exitMs: number; leaveMs: number;
  accent?: boolean; emphasis?: boolean;
};
type Row = {top: number; fontSize: number; weight: number; lineHeight: number; tracking: string};

const IVORY = '#f6f2e9';
const COPPER = '#efa785';
const enterEase = Easing.bezier(0.2, 0, 0, 1);   // motion-design, archetipo Corporate
const leaveEase = Easing.bezier(0.3, 0, 1, 1);
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

function MaskBlock({b, ms}: {b: Block; ms: number}) {
  const inP = enterEase(interpolate(ms, [b.startMs, b.startMs + b.enterMs], [0, 1], clamp));
  const outP = leaveEase(interpolate(ms, [b.exitMs, b.exitMs + b.leaveMs], [0, 1], clamp));
  const y = (1 - inP) * 125 - outP * 125;                  // percentuale dell'altezza del blocco (125: supera il padding della maschera)
  // fuori dalla finestra di vita il blocco è del tutto nascosto: niente punte che sporgono dalla maschera
  const alive = ms >= b.startMs && ms < b.exitMs + b.leaveMs;
  // enfasi: +3 % di scala che torna a 1 mentre il blocco atterra (Corporate: overshoot 0-3 %)
  const pop = b.emphasis
    ? 1 + 0.03 * Math.sin(Math.PI * interpolate(ms, [b.startMs + 120, b.startMs + b.enterMs + 240], [0, 1], clamp))
    : 1;
  const accent = b.accent || b.emphasis;
  return (
    <span data-element={`s1-${b.el}`} data-cue={b.id} style={{
      display: 'inline-block', overflow: 'hidden', verticalAlign: 'top',
      padding: '.12em .04em', margin: '-.12em -.04em',
      transform: `scale(${pop})`, transformOrigin: '50% 75%',
      visibility: alive ? 'visible' : 'hidden',
    }}>
      <span style={{
        display: 'inline-block', whiteSpace: 'pre',
        transform: `translateY(${y}%)`, willChange: 'transform',
        color: accent ? COPPER : IVORY,
        ...(b.emphasis ? {fontFamily: 'Georgia, "Times New Roman", serif', fontStyle: 'italic', fontWeight: 700, letterSpacing: '-.01em'} : {}),
      }}>{b.text}</span>
    </span>
  );
}

export function OpeningMotion({ms}: {ms: number}) {
  const rows = cue.rows as Record<string, Row>;
  const blocks = cue.blocks as Block[];
  const L = cue.light;
  const lx = interpolate(ms, L.times, L.x, clamp);
  const ly = interpolate(ms, L.times, L.y, clamp);
  const lo = interpolate(ms, L.times, L.opacity, clamp);
  return (
    <AbsoluteFill data-element="s1-opening" style={{overflow: 'hidden', color: IVORY, fontFamily: 'Arial, sans-serif'}}>
      <AbsoluteFill data-element="s1-background" style={{
        background: 'radial-gradient(ellipse at 50% 42%, #29201d 0%, #161313 53%, #100e0e 100%)',
      }}/>
      <AbsoluteFill data-element="s1-light" style={{
        opacity: lo, transform: `translate(${lx}px, ${ly}px)`,
        background: 'radial-gradient(ellipse 205px 275px at 50% 43%, #a65b354f, #7d421724 48%, transparent 79%)',
      }}/>
      <ParticleOpening ms={ms}/>
      {Object.entries(rows).map(([name, r]) => (
        <div key={name} data-element={`s1-row-${name}`} style={{
          position: 'absolute', top: r.top, left: 40, right: 40, display: 'flex',
          justifyContent: 'center', gap: '.26em', fontSize: r.fontSize, fontWeight: r.weight,
          lineHeight: r.lineHeight, letterSpacing: r.tracking, textAlign: 'center',
        }}>
          {blocks.filter(b => b.row === name).map(b => <MaskBlock key={b.id} b={b} ms={ms}/>)}
        </div>
      ))}
    </AbsoluteFill>
  );
}
