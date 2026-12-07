// «Quante ore ti restano davvero?» v0, versione senza voce (richiesta di William, 23/11/2026).
// Le scene riusano le tecniche della libreria motion-knowledge (stesse spec, stesso motore) dentro <Sequence>;
// la griglia delle 168 ore è l'unico elemento su misura e usa l'easing condiviso. Emoji: Lottie Telegram locali.
// Tempi di regia stimati (nessuna registrazione): vedi ../scheda-scene.md.
import React from 'react';
import {AbsoluteFill, Composition, Sequence, registerRoot, useCurrentFrame} from 'remotion';
import {Lottie} from '@remotion/lottie';
import {AlberoSpec} from '../../../motion-knowledge/runtimes/remotion/MotionSpecComposition';
import {risolviSpec} from '../../../motion-knowledge/runtimes/shared/motionspec.mjs';
import {easing} from '../../../motion-knowledge/runtimes/shared/easing.mjs';

import maskedText from '../../../motion-knowledge/library/techniques/masked-text-reveal/motion-spec.json';
import charStagger from '../../../motion-knowledge/library/techniques/character-stagger/motion-spec.json';
import counter from '../../../motion-knowledge/library/techniques/number-counter-expression/motion-spec.json';
import lightSweep from '../../../motion-knowledge/library/techniques/light-sweep-text/motion-spec.json';
import freeform from '../../../motion-knowledge/library/techniques/freeform-mask-reveal/motion-spec.json';
import ellissi from '../../../motion-knowledge/library/techniques/hypnotic-repeater-ellipses/motion-spec.json';
import trimDraw from '../../../motion-knowledge/library/techniques/trim-path-draw/motion-spec.json';

import valigetta from './emoji/valigetta.json';
import pensiero from './emoji/pensiero.json';
import clessidra from './emoji/clessidra.json';
import sonno from './emoji/sonno.json';
import caffe from './emoji/caffe.json';
import casa from './emoji/casa.json';
import festa from './emoji/festa.json';
import sbadiglio from './emoji/sbadiglio.json';
import occhi from './emoji/occhi.json';
import sollievo from './emoji/sollievo.json';
import croce from './emoji/croce.json';
import mani from './emoji/mani.json';
import muscolo from './emoji/muscolo.json';
import idea from './emoji/idea.json';
import sole from './emoji/sole.json';

const AVORIO = '#f4efe6', NERO = '#121010', ARANCIO = '#e8743b', NOTTE = '#14131f', T = 'transparent';
const FPS = 30, DURATA = 1410;
const e = (n: string) => easing(n) as (u: number) => number;
const clamp = (x: number) => Math.min(1, Math.max(0, x));

/** Una tecnica della libreria come livello: spec + parametri, spostata in verticale di dy px. */
const Tecnica: React.FC<{spec: any; params: Record<string, unknown>; dy?: number}> = ({spec, params, dy = 0}) => {
  const f = useCurrentFrame();
  const R = React.useMemo(() => risolviSpec(spec, params), [spec, params]);
  return (
    <AbsoluteFill style={{transform: `translateY(${dy}px)`}}>
      <AlberoSpec R={R} f={f} />
    </AbsoluteFill>
  );
};

/** Emoji animata Telegram (Lottie) centrata in x, con ingresso a molla. */
const Emoji: React.FC<{data: any; y: number; size?: number; x?: number}> = ({data, y, size = 260, x = 540}) => {
  const f = useCurrentFrame();
  const s = e('back.out(1.7)')(clamp(f / 12));
  return (
    <div style={{position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, transform: `scale(${s})`}}>
      <Lottie animationData={data} loop style={{width: '100%', height: '100%'}} />
    </div>
  );
};

const Livello: React.FC<{da: number; per: number; children: React.ReactNode}> = ({da, per, children}) => (
  <Sequence from={da} durationInFrames={per} layout="none">{children}</Sequence>
);

// ---------- griglia delle 168 ore ----------
// categorie: 0-39 lavoro, 40-95 sonno, 96-120 tragitto e faccende, 121-167 libere (47)
const COL = 12, CELLA = 64, PASSO = 74;
const fasi = {comparsa: 0, lavoro: 90, sonno: 180, faccende: 270, libere: 390, sera: 480, notifiche: 570, piene: 660, fine: 780};
const categoria = (i: number) => (i < 40 ? 'lavoro' : i < 96 ? 'sonno' : i < 121 ? 'faccende' : 'libere');
const COLORI: Record<string, string> = {lavoro: '#8b8680', sonno: '#2c3e74', faccende: '#b9a27a', libere: ARANCIO};

const Griglia: React.FC = () => {
  const f = useCurrentFrame();
  const scuro = clamp((f - fasi.sera) / 12);
  return (
    <div style={{position: 'absolute', left: (1080 - COL * PASSO) / 2 + 5, top: 520, width: COL * PASSO, height: 14 * PASSO}}>
      {Array.from({length: 168}, (_, i) => {
        const cat = categoria(i);
        const r = Math.floor(i / COL), c = i % COL;
        // comparsa a scaglioni
        let scala = e('expo.out')(clamp((f - i * 0.25) / 12));
        let colore = '#d9d2c5', opac = 1, dx = 0, dy = 0;
        const inizioCat = (fasi as any)[cat] as number;
        if (cat !== 'libere') {
          // la categoria si colora, poi si spegne (resta l'impronta: si vede cosa si perde)
          const u = clamp((f - inizioCat - (i % 40) * 0.4) / 10);
          if (f >= inizioCat) colore = COLORI[cat];
          opac = 1 - 0.82 * e('power3.in')(clamp((f - inizioCat - 40 - (i % 40) * 0.3) / 14));
          scala *= 1 - 0.25 * u * 0 + 0;
        } else {
          if (f >= fasi.libere) colore = ARANCIO;
          const k = i - 121; // 0..46
          if (k < 24) opac = 1 - 0.8 * e('power2.inOut')(clamp((f - fasi.sera - k * 0.8) / 16)); // la sera: stanchezza
          else if (k < 35) {
            // notifiche: tremano e si sgretolano
            const t = f - fasi.notifiche - (k - 24) * 2;
            if (t > 0) { dx = Math.sin(t * 2.1 + k) * 6 * (1 - clamp(t / 40)); dy = Math.cos(t * 1.7 + k) * 6 * (1 - clamp(t / 40)); }
            opac = 1 - 0.85 * e('power3.in')(clamp(t / 30));
          } else {
            // le ore piene: si illuminano
            const t = f - fasi.piene;
            if (t > 0) scala *= 1 + 0.12 * Math.sin(clamp(t / 30) * Math.PI);
          }
        }
        if (scuro > 0 && cat !== 'libere') opac *= 1 - 0.5 * scuro;
        const uscita = 1 - e('power3.in')(clamp((f - fasi.fine) / 20));
        return (
          <div key={i} style={{position: 'absolute', left: c * PASSO + dx, top: r * PASSO + dy, width: CELLA, height: CELLA, borderRadius: 14,
            background: colore, opacity: opac * uscita, transform: `scale(${scala})`}} />
        );
      })}
    </div>
  );
};

/** Sfondo: avorio → notte per «la sera» e le notifiche (dal fotogramma 648) → avorio prima di «non è pigrizia». */
const Sfondo: React.FC = () => {
  const f = useCurrentFrame();
  const notte = clamp((f - 648) / 14) * (1 - clamp((f - 998) / 12));
  const mix = (a: string, b: string, u: number) => {
    const h = (s: string) => [1, 3, 5].map((k) => parseInt(s.slice(k, k + 2), 16));
    const [x, y] = [h(a), h(b)];
    return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * u)).join(',')})`;
  };
  return <AbsoluteFill style={{background: mix(AVORIO, NOTTE, notte)}} />;
};

const testo = (t: string, extra: Record<string, unknown> = {}) => ({text: t, background: T, color: NERO, fontSize: 110, ...extra});

const OreLibere: React.FC = () => (
  <AbsoluteFill style={{fontFamily: 'Arial Black'}}>
    <Sfondo />

    {/* S1 gancio: 40 ORE a settimana */}
    <Livello da={0} per={95}>
      <Tecnica spec={maskedText} params={testo('40 ORE', {fontSize: 250, durationInFrames: 30})} dy={-60} />
      <Sequence from={14} layout="none"><Tecnica spec={charStagger} params={{text: 'A SETTIMANA', background: T, color: ARANCIO, fontSize: 96, durationInFrames: 28}} dy={140} /></Sequence>
      <Emoji data={valigetta} y={560} size={300} />
    </Livello>

    {/* S2 domanda */}
    <Livello da={95} per={80}>
      <Tecnica spec={maskedText} params={testo('QUANTE NE', {fontSize: 130})} dy={-80} />
      <Sequence from={8} layout="none"><Tecnica spec={maskedText} params={testo('RESTANO?', {fontSize: 150, color: ARANCIO})} dy={80} /></Sequence>
      <Emoji data={pensiero} y={1350} size={280} />
    </Livello>

    {/* S3-S5 griglia delle 168 ore (da 175 a 1000) */}
    <Livello da={175} per={830}>
      <Griglia />
    </Livello>
    {/* contatore in alto e didascalie in basso, una per fase */}
    {[
      {da: 175, per: 90, a: 168, from: 1, lab: 'ORE IN UNA SETTIMANA', emo: clessidra},
      {da: 265, per: 90, a: 128, from: 168, lab: '−40 LAVORO', emo: valigetta},
      {da: 355, per: 90, a: 72, from: 128, lab: '−56 SONNO', emo: sonno},
      {da: 445, per: 120, a: 47, from: 72, lab: '−25 TRAGITTO E FACCENDE', emo: caffe, emo2: casa},
      {da: 565, per: 90, a: 47, from: 47, lab: 'ORE LIBERE', emo: festa},
    ].map((s) => (
      <Livello key={s.da} da={s.da} per={s.per}>
        <Tecnica spec={counter} params={{da: s.from, a: s.a, durationInFrames: 40, background: T, color: NERO, fontSize: 230}} dy={-720} />
        <Tecnica spec={maskedText} params={testo(s.lab, {fontSize: s.lab.length > 16 ? 64 : 84, durationInFrames: 24})} dy={630} />
        <Emoji data={s.emo} y={1730} x={s.emo2 ? 440 : 540} size={220} />
        {s.emo2 ? <Emoji data={s.emo2} y={1730} x={640} size={220} /> : null}
      </Livello>
    ))}
    {/* la sera e le notifiche (fondo scuro) */}
    <Livello da={655} per={90}>
      <Tecnica spec={maskedText} params={testo('MA LA SERA SEI STANCO', {fontSize: 70, color: AVORIO, durationInFrames: 24})} dy={-700} />
      <Emoji data={sbadiglio} y={1740} size={240} />
    </Livello>
    <Livello da={745} per={90}>
      <Tecnica spec={maskedText} params={testo('E LE NOTIFICHE…', {fontSize: 84, color: AVORIO, durationInFrames: 24})} dy={-700} />
      <Emoji data={occhi} y={1740} size={240} />
    </Livello>
    <Livello da={835} per={170}>
      <Tecnica spec={lightSweep} params={{text: 'ORE PIENE', background: T, colore: '#b9b2a8', luce: '#ffffff', fontSize: 150, durationInFrames: 50}} dy={-700} />
      <Sequence from={40} layout="none"><Tecnica spec={maskedText} params={testo('MOLTE MENO', {fontSize: 90, color: ARANCIO, durationInFrames: 24})} dy={-560} /></Sequence>
      <Emoji data={sollievo} y={1740} size={240} />
    </Livello>

    {/* S6 non è pigrizia: parola barrata */}
    <Livello da={1005} per={110}>
      <Tecnica spec={maskedText} params={testo('NON È', {fontSize: 110})} dy={-170} />
      <Sequence from={6} layout="none"><Tecnica spec={maskedText} params={testo('PIGRIZIA', {fontSize: 170})} dy={0} /></Sequence>
      <Sequence from={30} layout="none"><Tecnica spec={trimDraw} params={{background: T, color: ARANCIO, durationInFrames: 20}} dy={0} /></Sequence>
      <Emoji data={croce} y={1400} size={260} />
    </Livello>

    {/* S7 persone, corpo, idee */}
    {[
      {da: 1115, t: 'PERSONE', emo: mani},
      {da: 1150, t: 'CORPO', emo: muscolo},
      {da: 1185, t: 'IDEE', emo: idea},
    ].map((s, k) => (
      <Livello key={s.t} da={s.da} per={1230 - s.da}>
        <Tecnica spec={charStagger} params={{text: s.t, background: T, color: k === 2 ? ARANCIO : NERO, fontSize: 140, durationInFrames: 22}} dy={-420 + k * 300} />
        <Emoji data={s.emo} y={540 + k * 300} x={990} size={150} />
      </Livello>
    ))}

    {/* S8 più ore libere, più vita */}
    <Livello da={1230} per={100}>
      <Tecnica spec={freeform} params={{text: 'PIÙ ORE LIBERE', fontSize: 110, background: T, coloreA: ARANCIO, coloreB: ARANCIO, color: AVORIO, durationInFrames: 40}} />
      <Sequence from={10} layout="none"><Tecnica spec={ellissi} params={{background: T, coloreAnello: AVORIO, copie: 12, durationInFrames: 80}} dy={-80} /></Sequence>
      <Emoji data={sole} y={1500} size={280} />
    </Livello>

    {/* S9 domanda finale */}
    <Livello da={1330} per={80}>
      <Tecnica spec={maskedText} params={testo('QUANTE ORE PIENE', {fontSize: 84})} dy={-90} />
      <Sequence from={8} layout="none"><Tecnica spec={maskedText} params={testo('HAI AVUTO?', {fontSize: 130, color: ARANCIO})} dy={70} /></Sequence>
      <Emoji data={pensiero} y={1350} size={260} />
    </Livello>
  </AbsoluteFill>
);

const Root: React.FC = () => (
  <Composition id="OreLibere" component={OreLibere} width={1080} height={1920} fps={FPS} durationInFrames={DURATA} />
);
registerRoot(Root);
