import React from 'react';

type SceneProps = {scene: number; ms: number; cues: readonly number[]};
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (n: number) => 1 - (1 - clamp(n)) ** 3;
const smooth = (n: number) => {
  const p = clamp(n);
  return p * p * (3 - 2 * p);
};
const impulse = (ms: number, at: number) => smooth((ms-at)/120) * (1-smooth((ms-at-150)/470));
const brass = '#ffbd78';
const mist = '#a4abba';
const black = '#111720';
const ice = '#85e5d0';
const ivory = '#eeead5';
const red = '#ff8078';
const mono = 'Consolas, monospace';

function Dispatch({ms, cues}: SceneProps) {
  const [assign, ...tasks] = cues;
  const open = ease((ms - assign) / 640);
  const aim = tasks.reduce((x, at, i) => x + (i === 0 ? -5 : 5) * impulse(ms, at), 0);
  const ports = ['RICERCA', 'SCRITTURA', 'GRAFICA', 'REVISIONE'];
  const icons = ['M-8 3l-6 6M1 0a8 8 0 1 0-16 0 8 8 0 1 0 16 0', 'M-12 9l3-8L4-12l6 6L-3 7zM0-8l6 6', 'M-13 10l7-15 7 8 6-12 7 19z', 'M-13 0l8 8 16-17'];
  return <g data-object="dispatch" transform={`translate(270 450) rotate(${-7 + 2*Math.sin((ms-assign)/2400)+aim})`}>
    <defs>
      <linearGradient id="ab-casing" x2="1" y2="1"><stop stopColor="#42414a"/><stop offset=".44" stopColor="#252a33"/><stop offset="1" stopColor="#151820"/></linearGradient>
      <linearGradient id="ab-rails"><stop stopColor="#51545b"/><stop offset=".48" stopColor="#969287"/><stop offset="1" stopColor="#292d37"/></linearGradient>
    </defs>
    <ellipse cy="157" rx="195" ry="27" fill="#080b11" opacity=".75"/>
    <path d="M-178 135H166l16 17H-165z" fill="#34313a"/>
    <path d="M-165 152h347v14h-347z" fill="#11141b" stroke="#56524f"/>
    <g transform={`translate(0 ${-17*(1-open)})`}>
      <path d="M-172-76l27-44H128l45 49v72l-31 30h-288l-26-33z" fill="#11151d" stroke="#646875" strokeWidth="2"/>
      <path d="M-171-75h342l-24 83h-294z" fill="url(#ab-casing)" stroke="#898579" strokeWidth="1.4"/>
      <path d="M-145-120h273l44 45h-343z" fill="#3c3d44" stroke="#72717a"/>
      <path d="M-113-107h222l18 20h-248z" fill={black} stroke="#a8a49a" strokeWidth="2"/>
      <path d="M-136-22h274v12h-274z" fill="#191c25" stroke="#807b6e"/>
      <path d="M-135-15H137" stroke={brass} strokeOpacity={.45+.5*open} strokeWidth="2"/>
      <text x="0" y="-41" fill={ivory} fontFamily={mono} fontSize="18" letterSpacing="4" textAnchor="middle">SMISTATORE</text>
      <g opacity={open} transform={`translate(0 ${-53*(1-open)})`}>
        <path d="M-38-161h54l22 22v45h-76z" fill="#d7c3a0" stroke="#ffe3b4" strokeWidth="2"/>
        <path d="M16-161v22h22m-62 4h27m-27 10h42m-42 10h39" fill="none" stroke="#50463c" strokeWidth="2"/>
      </g>
    </g>
    {ports.map((port, i) => {
      const x = -129 + i*86;
      const at = tasks[i];
      const p = smooth((ms-at)/570);
      const active = ease((ms-at)/460);
      const tint = [brass, ice, '#c9a5fa', '#d9e994'][i];
      return <g key={port} transform={`translate(${x} 0)`}>
        <path d="M-27 14h54l11 54h-76z" fill="#242b35" stroke="#6b6e77"/>
        <path d="M-12 17l-8 51m31-51l10 51" stroke="url(#ab-rails)" strokeWidth="5"/>
        <path d="M-33 67h66l7 11v52h-80V78z" fill="url(#ab-casing)" stroke={active > 0 ? tint : '#6f7277'} strokeOpacity={.45+.5*active}/>
        <path d="M-37 104h74" stroke="#69747d"/>
        <circle cx="0" cy="92" r="3" fill={tint} opacity={.2+.8*active}/>
        <g opacity={active} transform={`translate(0 ${12+p*79}) scale(${0.72+.28*p})`}>
          <rect x="-19" y="-16" width="38" height="32" rx="4" fill="#1b232e" stroke={tint}/>
          <path d={icons[i]} transform={i===0?'translate(5 -1)':undefined} fill="none" stroke={tint} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/>
        </g>
        <text x="0" y="120" fill={active > 0 ? ivory : mist} fontFamily={mono} fontSize={i===1?'10.5':'11.5'} fontWeight="bold" textAnchor="middle">{port}</text>
      </g>;
    })}
  </g>;
}

function Bench({ms, cues}: SceneProps) {
  const [fault, limit, repair, alternate] = cues;
  const find = smooth((ms-fault)/800);
  const gauge = smooth((ms-limit)/620);
  const fix = smooth((ms-repair)/940);
  const fork = smooth((ms-alternate)/740);
  const peg = 90 - 110*find + 20*fix;
  const close = find*(1-fix)*18;
  const hot = 'url(#ab-fault)';
  return <g data-object="diagnostic-bench" transform={`translate(269 499) rotate(${-8+5*fix+3*fork})`}>
    <defs>
      <linearGradient id="ab-fault"><stop stopColor={red}/><stop offset=".52" stopColor="#fed58c"/><stop offset="1" stopColor={red}/></linearGradient>
      <linearGradient id="ab-bench" x2="1" y2="1"><stop stopColor="#454854"/><stop offset="1" stopColor="#181c26"/></linearGradient>
      <linearGradient id="ab-scan" x1="0" y1="0" x2="0" y2="1"><stop stopColor={brass} stopOpacity=".08"/><stop offset="1" stopColor={fix>.75?ice:red} stopOpacity=".62"/></linearGradient>
    </defs>
    <path d="M-175-39h268l79 45v75l-47 22h-279l-29-27z" fill="url(#ab-bench)" stroke="#797984" strokeWidth="2"/>
    <path d="M-175-39H93l79 45H-188z" fill="#3b414e" stroke="#837f85"/>
    <path d="M-161 61H138l18-24" fill="none" stroke="#595b68" strokeWidth="3"/>
    <path d="M-161 47h299" fill="none" stroke="#777989" opacity=".6"/>
    <path d="M-101 1h184l28-27H-64z" fill={black} stroke="#b1a591"/>
    <path d="M-73-6L-40-23H-9l12 10 -12 13h-71z" fill="#a48d7e" stroke="#dfc49e"/>
    <path d="M11 0H64l17-23H12L3-13z" fill="#746878" stroke="#c3acc0"/>
    <path d="M0-20 6-16-3-10 4-6-1 0" fill="none" stroke={hot} strokeWidth="3" opacity={find*(1-fix)}/>
    <path d="M-9-21 18-21 4 2H-26z" fill="#c1e5d2" stroke={ice} strokeWidth="2" opacity={fix} transform={`translate(0 ${-52*(1-fix)})`}/>
    <path d="M-155-35v-65h27v64m-12-50h261v-14h-261" fill="url(#ab-bench)" stroke="#a09b9d" strokeWidth="2"/>
    <g transform={`translate(${peg} -89)`} opacity={1-.65*fork}>
      <path d="M-24-11h47l-3 28H-24z" fill="#a38d78" stroke={ivory}/>
      <path d="M-13 16h25v16h-25z" fill="#988477" stroke="#d7c6b3"/>
      <path d={`M-19 28v${close}h8m30-${close}v${close}h-8`} fill="none" stroke="#b4c0ce" strokeWidth="3"/>
      <path d="M-10 34h20l16 48h-52z" fill="url(#ab-scan)" opacity={find*(1-.85*fork)}/>
    </g>
    <g transform="translate(122 -34)" opacity={gauge*(1-fork)}>
      <path d="M-31 0a31 31 0 0 1 62 0" fill="#111720" stroke="#a18f86" strokeWidth="2"/>
      <path d="M-23-2a23 23 0 0 1 46 0" fill="none" stroke={red} strokeOpacity=".7" strokeWidth="4" strokeDasharray="3 5"/>
      <path d="M0 0v-24" stroke="#ffe8bb" strokeWidth="2.5" transform={`rotate(${-74+134*gauge-93*fix})`}/>
      <circle r="3" fill={ivory}/>
    </g>
    <g transform="translate(-139 25)" opacity={find}>
      <circle cy="-2" r="7" fill={fix>.75?ice:red}/>
      <text x="16" y="4" fill={ivory} fontFamily={mono} fontSize="17" fontWeight="bold">{fix>.75?'CORRETTO':gauge>.5?'CONTROLLA':'ERRORE'}</text>
    </g>
    <g transform={`translate(${106+30*(1-fork)} ${116-7*(1-fork)})`} opacity={fork}>
      <path d="M0-57V-39l-14 12h-30" fill="none" stroke={ice} strokeWidth="2" pathLength="1" strokeDasharray="1" strokeDashoffset={1-fork}/>
      <path d="M-96-14h133l14 14-14 14H-96z" fill={black} stroke={ice}/>
      <text x="-79" y="5" fill={ice} fontFamily={mono} fontSize="14" fontWeight="bold" letterSpacing="1.3">VIA CODEX</text>
    </g>
  </g>;
}

function Criteria({ms, cues}: SceneProps) {
  const [question, arrange, time, cost, quality, finish] = cues;
  const open = ease((ms-question)/850);
  const spread = ease((ms-arrange)/1250);
  const recentre = smooth((ms-finish)/900);
  const beats = [time, cost, quality];
  const colors = [brass, '#e9cf81', ice];
  const labels = ['TEMPO','COSTI','QUALITÀ'];
  const xPos = [-117, 126, 5];
  const yPos = [-51,-51,94];
  return <g data-object="choice-tools" transform="translate(267 399)">
    <defs>
      <radialGradient id="ab-glass" cx=".37" cy=".29"><stop stopColor="#94e0d6" stopOpacity=".76"/><stop offset=".6" stopColor="#2e6877" stopOpacity=".75"/><stop offset="1" stopColor="#152a36"/></radialGradient>
      <linearGradient id="ab-metal" x2="0" y2="1"><stop stopColor="#a5a49e"/><stop offset=".36" stopColor="#393f49"/><stop offset="1" stopColor="#1a1e27"/></linearGradient>
    </defs>
    <path d="M-176 10-159-111H154L175 10 77 162H-78z" fill="none" stroke="#87919f" opacity={.32*spread*(1-recentre)} strokeDasharray="2 7"/>
    {labels.map((label, i) => {
      const selected = ease((ms-beats[i])/310);
      const bump = impulse(ms, beats[i]);
      const tilt = [-12, 7, -9][i]*(1-spread)+[5,-8,3][i]*spread;
      const x = [-31,33,3][i]*(1-spread) + xPos[i]*spread;
      const y = [-47,1,51][i]*(1-spread) + yPos[i]*spread;
      const size = (.42+.54*spread) * (.92+.08*selected+.085*bump);
      return <g key={label} transform={`translate(${x} ${y}) rotate(${tilt+3*bump}) scale(${size})`} opacity={open} color={colors[i]}>
        <ellipse cy="34" rx="63" ry="19" fill="#070c13" opacity=".67"/>
        {i===0 && <>
          <path d="M-11-46v-15h22v15m18 9 9-8 7 8-9 8" stroke="#a9afb7" fill="url(#ab-metal)" strokeWidth="2.5"/>
          <circle r="46" fill="url(#ab-metal)" stroke={colors[i]} strokeOpacity={.4+.5*selected} strokeWidth="2.5"/>
          <circle r="38" fill="#111721" stroke="#aeb5bd"/>
          <circle r="30" fill="none" stroke="#e3ddca" strokeWidth="4" strokeDasharray="1 6.85"/>
          <path d="M0 6V-25l-3 7m3-7 3 7" transform={`rotate(${-46+95*selected})`} fill="none" stroke={colors[i]} strokeWidth="2.5"/>
          <circle r="4" fill={colors[i]}/>
        </>}
        {i===1 && <>
          {[1,0].map((n)=><g key={n} transform={`translate(${-12+37*n+9*bump*n} ${2+17*n-13*bump*n})`}>
            <path d="M-41-6h82v14a41 15 0 0 1-82 0z" fill="#705b3b" stroke="#e9cf81"/>
            <ellipse cy="-6" rx="41" ry="15" fill="#ae8750" stroke="#fff3b4" strokeWidth="2"/>
            <ellipse cy="-6" rx="30" ry="9" fill="none" stroke="#e9cd89"/>
            <path d="M-5-12h15m-18 6h14m-19 6h16" stroke="#614521" strokeWidth="1.8"/>
          </g>)}
        </>}
        {i===2 && <>
          <path d="M24 24l37 29-8 10-39-30z" fill="url(#ab-metal)" stroke="#c0b4b1" strokeWidth="2"/>
          <circle r="40" fill="url(#ab-metal)" stroke={colors[i]} strokeOpacity={.35+.6*selected} strokeWidth="2.5"/>
          <circle r="32" fill="url(#ab-glass)" stroke="#afc9d4" strokeWidth="1.5"/>
          <path d="M-24 0h48M0-24v48" stroke="#c4ebee" strokeOpacity={.3+.6*selected} strokeWidth="1.4"/>
          <circle r={16-6*selected} fill="none" stroke={colors[i]} strokeWidth="1.5"/>
          <path d="M-23-12q7-12 22-12" fill="none" stroke="#ecffff" opacity=".7" strokeWidth="2.5" strokeLinecap="round"/>
        </>}
        <text x={i===2?-21:0} y="72" fill={selected ? ivory : mist} fontFamily={mono} fontWeight="bold" fontSize="17" letterSpacing="2" textAnchor="middle" opacity={.75*spread+.25*selected}>{label}</text>
      </g>;
    })}
    <path d="M-74-140h148" stroke={ice} strokeWidth="1.5" opacity={recentre*.7}/>
  </g>;
}

export function ObjectsB(props: SceneProps) {
  switch (props.scene) {
    case 4: return <Dispatch {...props}/>;
    case 5: return <Bench {...props}/>;
    case 6: return <Criteria {...props}/>;
    default: return null;
  }
}
