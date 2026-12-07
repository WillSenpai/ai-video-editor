import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill} from 'remotion';
import {gsap} from 'gsap';
import {ParticleOpening} from './particle-opening';
import cueMap from './cue-map.json';
const {cues}=cueMap;

export function OpeningMotion({ms}: {ms: number}) {
  const root = useRef<HTMLDivElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);

  useLayoutEffect(() => {
    const context = gsap.context((scope) => {
      const select = (name: string) => scope.selector!(`[data-element="s1-${name}"]`);
      const track = gsap.timeline({paused: true, defaults: {ease: 'power3.out'}});
      for (const cue of Object.values(cues)) {
        track.addLabel(cue.id, cue.startMs / 1000);
      }

      track
        .to(select('claude'), {opacity: 1, y: 0, duration: .23}, cues.claude.id)
        .to(select('code'), {opacity: 1, y: 0, duration: .23}, cues.code.id)
        .to(select('question'), {opacity: 1, y: 0, duration: .32}, cues.question.id)
        .to(select('light'), {x: -18, y: -8, opacity: .76, duration: .53}, cues.claude.id)
        .to(select('light'), {x: -4, y: 4, scale: 1.14, duration: 2.94, ease: 'sine.inOut'}, cues.question.id)
        .to([...select('title'), ...select('question')], {opacity: 0, y: -7, duration: .2, ease: 'power2.in'}, (cues.question.endMs - 200) / 1000)
        .to(select('light'), {x: 34, y: -4, opacity: .44, duration: 1.96, ease: 'sine.inOut'}, cues.answer.id)
        .to(select('next'), {opacity: 1, y: 0, duration: .34}, cues.next.id)
        .to(select('light'), {x: 56, y: -16, opacity: .26, duration: 2.74, ease: 'sine.out'}, cues.next.id)
        .to(select('next'), {opacity: 0, y: -7, duration: .2, ease: 'power2.in'}, (cues.next.endMs - 200) / 1000)
        .to(select('light'), {x: 110, y: -22, opacity: .18, duration: 1.035, ease: 'sine.inOut'}, cues.next.endMs / 1000);
      timeline.current = track;
    }, root);
    return () => {
      context.revert();
      timeline.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    timeline.current?.time(ms / 1000);
  }, [ms]);

  const textStyle: React.CSSProperties = {
    position: 'absolute', left: 94, right: 94, textAlign: 'center',
    fontSize: 39, fontWeight: 700, lineHeight: 1.12,
    letterSpacing: '-.025em', opacity: 0, transform: 'translateY(12px)',
  };
  const wordStyle: React.CSSProperties = {
    opacity: 0, transform: 'translateY(12px)', display: 'inline-block',
  };

  return (
    <AbsoluteFill ref={root} data-element="s1-opening" style={{
      overflow: 'hidden', color: '#f6f2e9', fontFamily: 'Arial, sans-serif',
    }}>
      <AbsoluteFill data-element="s1-background" style={{
        background: 'radial-gradient(ellipse at 50% 42%, #29201d 0%, #161313 53%, #100e0e 100%)',
      }}/>
      <AbsoluteFill data-element="s1-light" style={{
        opacity: .55,
        background: 'radial-gradient(ellipse 205px 275px at 50% 43%, #a65b354f, #7d421724 48%, transparent 79%)',
      }}/>
      <ParticleOpening ms={ms}/>
      <div data-element="s1-title" style={{
        position: 'absolute', top: 110, width: '100%', textAlign: 'center',
        fontSize: 51, fontWeight: 800, lineHeight: 1.08, letterSpacing: '-.045em',
      }}>
        <span data-element="s1-claude" style={wordStyle}>Claude</span>{' '}
        <span data-element="s1-code" style={{...wordStyle, color: '#efa785'}}>Code</span>
      </div>
      <div data-element="s1-question" style={{...textStyle, top: 535}}>
        È davvero la<br/>migliore IA?
      </div>
      <div data-element="s1-next" style={{...textStyle, top: 472}}>
        Perché interessa<br/>a tante persone?
      </div>
    </AbsoluteFill>
  );
}
