import React from 'react';
import {AbsoluteFill} from 'remotion';
import specs from './transition-cues.json';

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

export function SceneTransition({ms, fps, bounds}: {ms: number; fps: number; bounds: number[]}) {
  const index = specs.findIndex(({lead, tail}, i) => {
    const cut = bounds[i + 1];
    return ms > cut - lead && ms < cut + tail;
  });
  if (index < 0) return null;

  const {id, lead, tail, color, accent, direction} = specs[index];
  // Center on the first frame showing the incoming scene, including half-frame cuts.
  const cut = Math.ceil(bounds[index + 1] * fps / 1000) * 1000 / fps;
  const outgoing = ms < cut;
  const coverage = 112 * (1 - smooth(Math.abs(ms - cut) / (outgoing ? lead : tail)));
  if (coverage <= 0) return null;
  const fromNearEdge = (direction !== 'left' && direction !== 'up') === outgoing;
  const edge = fromNearEdge ? coverage : 100 - coverage;
  const tip = edge + (fromNearEdge ? 1 : -1) * (direction === 'diagonal' ? 10 : 0);
  const polygon = direction === 'down' || direction === 'up'
    ? fromNearEdge ? `0 0,100% 0,100% ${edge}%,0 ${edge}%` : `0 ${edge}%,100% ${edge}%,100% 100%,0 100%`
    : fromNearEdge ? `0 0,${edge}% 0,${tip}% 100%,0 100%` : `${edge}% 0,100% 0,100% 100%,${tip}% 100%`;

  return <AbsoluteFill aria-hidden data-transition={id} style={{
    pointerEvents: 'none',
    clipPath: `polygon(${polygon})`,
    background: `radial-gradient(ellipse at 54% 52%, ${accent}52, transparent 74%), ${color}`,
  }}/>;
}
