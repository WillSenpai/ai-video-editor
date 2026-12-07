import React from 'react';

type Props = {scene: number; ms: number; cues: number[]};
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => 1 - (1 - clamp(x)) ** 3;
const smooth = (x: number) => { const k = clamp(x); return k * k * (3 - 2 * k); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const mono = 'Consolas, monospace';

function Junction({ms, cues}: Props) {
  const t = (ms - cues[0]) / 1000;
  const on = ease((ms - cues[0]) / 660);
  const print = ease((ms - cues[1]) / 540);
  const shift = smooth((ms - cues[2]) / 740);
  const file = ease((ms - cues[3]) / 770);
  const run = clamp((ms - cues[2] - 410) / 830);
  const paths = ['M218 0H298L358 -72H432','M218 0H432','M218 0H298L358 72H432'];
  return <g transform={`translate(${15 - shift * 26 + Math.sin(t * .85) * 6} ${480 + 8 * Math.cos(t * .7)}) rotate(${-5 + shift * 8} 270 0)`}>
    <defs>
      <linearGradient id="atlas-paper" x2="0" y2="1"><stop stopColor="#fff1cb"/><stop offset="1" stopColor="#e7c08b"/></linearGradient>
      <linearGradient id="atlas-metal" x2="0" y2="1"><stop stopColor="#4d4247"/><stop offset=".51" stopColor="#201f2a"/><stop offset="1" stopColor="#0b0f19"/></linearGradient>
      <clipPath id="atlas-paper-cut"><rect x="85" y="-150" width="140" height="145"/></clipPath>
    </defs>
    <g opacity={on * (1 - .45 * shift)} transform={`translate(${-32 * (1 - on)} 0)`}>
      <g clipPath="url(#atlas-paper-cut)" transform={`translate(0 ${36 * shift})`}>
        <g transform={`translate(0 ${lerp(25, 0, print)})`}>
          <path d="M97 -132h112v129l-13 9-12-9-13 9-13-9-13 9-13-9-13 9-12-9-10 7Z" fill="url(#atlas-paper)" stroke="#fff1cb"/>
          <text x="109" y="-104" fill="#2d2030" fontSize="14" fontFamily={mono} fontWeight="700">CHAT</text>
          <path d="M110 -88h65m-65 13h82m-82 13h58m-58 13h78" pathLength="1" fill="none" stroke="#563549" strokeDasharray="1" strokeDashoffset={1 - print} strokeWidth="3" strokeLinecap="round"/>
        </g>
      </g>
      <rect x="74" y="-40" width="154" height="81" rx="14" fill="url(#atlas-metal)" stroke="#b48065" strokeWidth="2"/>
      <path d="M94 -15h112" stroke="#0c111c" strokeWidth="8" strokeLinecap="round"/>
      <path d="M94 -17h112" stroke="#d8a373" strokeOpacity=".72" strokeWidth="2"/>
      <circle cx="98" cy="17" r="4" fill="#ffd797" opacity={print}/>
    </g>
    <g opacity={shift}>
      {paths.map((d,i)=><g key={d}>
        <path d={d} fill="none" stroke="#0c121d" strokeWidth="19" strokeLinejoin="round"/>
        <path d={d} fill="none" stroke="#805a54" strokeWidth="12" strokeLinejoin="round"/>
        <path d={d} pathLength="1" fill="none" stroke="#ffd283" strokeWidth="4" strokeDasharray={`${run} 1`} strokeLinecap="round" opacity={i===1?1:file*.8}/>
      </g>)}
      <g transform={`translate(221 0) rotate(${lerp(-75,0,shift)+file*34})`}>
        <circle r="35" fill="url(#atlas-metal)" stroke="#f2af70" strokeWidth="2"/>
        <circle r="25" fill="none" stroke="#d49d7e" strokeWidth="4" strokeDasharray="3 7"/>
        <path d="M-12 0h24" stroke="#ffe8b0" strokeWidth="4" strokeLinecap="round"/>
      </g>
      {['HTML','CSS','JS'].map((label,i)=><g key={label} transform={`translate(${407 + 22*(1-file)} ${72*(i-1)})`} opacity={.30+.7*file}>
        <path d="M-12 -21h40l10 10v33h-50Z" fill="#ffd592" stroke="#ffedd0"/>
        <path d="M28 -21v10h10" fill="none" stroke="#805a54"/>
        <text x="12" y="9" fill="#291b28" textAnchor="middle" fontSize="13" fontFamily={mono} fontWeight="700">{label}</text>
      </g>)}
      <text x="288" y="-103" fill="#ffe0a1" fontFamily={mono} fontSize="13" letterSpacing="2">REPOSITORY</text>
    </g>
  </g>;
}

function ExplodedBrowser({ms, cues}: Props) {
  const t = (ms - cues[0]) / 1000;
  const shell = ease((ms - cues[0]) / 720);
  const markup = ease((ms - cues[1]) / 810);
  const events = ease((ms - cues[2]) / 880);
  const result = smooth((ms - cues[3]) / 1030);
  const pointer = smooth((ms - cues[3] - 630) / 600);
  const tap = Math.exp(-(((ms - cues[3] - 1240) / 290) ** 2));
  return <g transform={`translate(${270 + 9*Math.sin(t*.88)} ${421 + 8*Math.sin(t*.67)}) scale(${.92+.12*result}) rotate(${-9+9*result+3*Math.sin(t*.6)})`}>
    <defs>
      <linearGradient id="atlas-glass" x2="0" y2="1"><stop stopColor="#173b4c"/><stop offset="1" stopColor="#091a29"/></linearGradient>
      <linearGradient id="atlas-hero" x2="1" y2="1"><stop stopColor="#73f1e8"/><stop offset="1" stopColor="#287299"/></linearGradient>
    </defs>
    <g transform={`skewY(${-9*(1-result)}) scale(${.87+.13*shell})`} opacity={shell}>
      <path d="M-150 -109h300v229h-300Z" fill="#031424" transform="translate(9 12)" opacity=".72"/>
      <rect x="-150" y="-109" width="300" height="229" rx="12" fill="url(#atlas-glass)" stroke="#88f0ec" strokeWidth="2"/>
      <path d="M-149 -72h298" stroke="#76c2cc"/>
      <circle cx="-132" cy="-90" r="4" fill="#81ecdf"/><circle cx="-118" cy="-90" r="4" fill="#548d9b"/><circle cx="-104" cy="-90" r="4" fill="#548d9b"/>
      <path d="M-79 -90h95" stroke="#6d9da9" strokeWidth="4" strokeLinecap="round"/>
    </g>
    <g opacity={markup} transform={`translate(${-57*(1-result)-38*(1-markup)} ${43*(1-result)})`}>
      <path d="M-130 -54h260v150h-260Z" fill="#0e2e40" stroke="#70d6d7" strokeDasharray={result>.96?undefined:'4 4'}/>
      <path d="M-117 -40h154V22h-154Z" fill="url(#atlas-hero)"/>
      <path d="M46 -40h70v62H46Z" fill="#255366"/>
      <path d="M-114 42h125m-125 11h95" stroke="#aee9e7" strokeWidth="3.5" strokeLinecap="round"/>
      <path d="M60 -2q11-29 29-10l24 20H53Z" fill="#79b5c1"/>
    </g>
    <g opacity={events} transform={`translate(${69*(1-result)+35*(1-events)} ${-58*(1-result)})`}>
      <path d="M-116 68h95v20h-95Z" fill={tap>.3?'#ffe6a2':'#7cf6e4'} stroke="#c5fff8"/>
      <path d="M31 47H79L95 38H115m-56 19h56m-75 11h75" fill="none" stroke="#9dfff0" strokeWidth="2" strokeLinecap="round" opacity={1-result}/>
      <path d="M-101 78h54" stroke="#10454f" strokeWidth="3" strokeLinecap="round"/>
    </g>
    <rect x="-150" y="-109" width="300" height="229" rx="12" pathLength="1" fill="none" stroke="#d0fff1" strokeWidth="2.5" strokeDasharray="1" strokeDashoffset={1-result} opacity={result}/>
    <g transform={`translate(${lerp(124,-46,pointer)} ${lerp(113,79,pointer)})`} opacity={result}>
      <circle r={8+19*tap} fill="none" stroke="#fff0b6" opacity={tap*.75}/>
      <path d="M0 0l10 26 4-11 11-3Z" fill="#fff6df" stroke="#0a272f" strokeWidth="1.6"/>
    </g>
  </g>;
}

function OpticalBench({ms, cues}: Props) {
  const t = (ms - cues[0]) / 1000;
  const code = ease((ms - cues[0]) / 650);
  const matte = ease((ms - cues[1]) / 870);
  const lens = smooth((ms - cues[2]) / 880);
  const picture = ease((ms - cues[3]) / 940);
  const drift = 7*Math.sin(t*.9);
  return <g transform={`translate(${(1-picture)*14} ${485+8*Math.sin(t*.58)}) rotate(${lerp(-11,1,picture)} 270 0)`}>
    <defs>
      <linearGradient id="atlas-beam"><stop stopColor="#df88ff" stopOpacity=".18"/><stop offset=".52" stopColor="#f0b7ff" stopOpacity=".52"/><stop offset="1" stopColor="#c691ff" stopOpacity=".08"/></linearGradient>
      <linearGradient id="atlas-optics" x2="1" y2="1"><stop stopColor="#ffdeff"/><stop offset=".48" stopColor="#aa72ee"/><stop offset="1" stopColor="#422047"/></linearGradient>
      <clipPath id="atlas-projection"><rect x="352" y="-89" width="115" height="178" rx="6"/></clipPath>
    </defs>
    <g opacity={code}>
      <path d="M78 91H466m-358 12h326" stroke="#9d699d" strokeOpacity=".37" strokeWidth="2"/>
      <path d="M89 68l22-33h36l20 33Z" fill="#231b36" stroke="#9773ab"/>
      <g transform={`translate(${-33*(1-code)} ${-8+drift*.4})`}>
        <path d="M85 -55l69 15v81L85 26Z" fill="#38224a" stroke="#cb9ceb" strokeWidth="1.8"/>
        <path d="M101 -25l-8 6 8 10m20 -14 8 10-8 6m-9-20-5 24" fill="none" stroke="#ffe5ff" strokeWidth="2" strokeLinecap="round"/>
      </g>
    </g>
    <g opacity={matte}>
      {[-1,1].map((side,i)=><g key={side} transform={`translate(${(i*26+168)+(1-matte)*side*36} ${(1-matte)*side*44})`}>
        <path d="M0 -53l46 12v88L0 35Z" fill={i?'#d6a0e2':'#59396e'} fillOpacity=".22" stroke="#e9ace9" strokeOpacity={i?.8:.43}/>
        <path d="M5 25l13-26 12 18 10-12" fill="none" stroke="#edb6ff" strokeWidth="1.9" opacity=".72"/>
      </g>)}
    </g>
    <g opacity={lens}>
      <path d="M140 -23L271 -14 465 -89 465 89 271 14 140 25Z" fill="url(#atlas-beam)" opacity={.68 + .2*Math.sin(t*4)}/>
      <path d={`M148 0L269 ${drift*.38} 452 ${drift*2.2}`} fill="none" stroke="#ffdbff" strokeOpacity=".42" strokeWidth="2"/>
      <g transform={`translate(268 0) rotate(${-24+24*lens})`}>
        <ellipse rx="25" ry="66" fill="#151625" stroke="#ba8dd3" strokeWidth="4"/>
        <ellipse cx="9" rx="21" ry="58" fill="url(#atlas-optics)" stroke="#ffe4fa" strokeWidth="1.7"/>
        <ellipse cx="10" rx="12" ry="45" fill="none" stroke="#dab4ff" strokeWidth="1.4" opacity=".62"/>
        <path d="M8 -45Q-6 -24-5 0" fill="none" stroke="#fff5ff" strokeWidth="3" strokeLinecap="round"/>
      </g>
    </g>
    <g transform={`translate(${32*(1-picture)} 0)`} opacity={picture}>
      <rect x="352" y="-89" width="115" height="178" rx="6" fill="#2e2247" stroke="#f1c8ff" strokeWidth="2"/>
      <g clipPath="url(#atlas-projection)">
        <circle cx="427" cy={-45+drift*.8} r="23" fill="#ffd9a8"/>
        <path d={`M343 69l21 -45 31 -34 21 27 23 -20 42 37v58H345Z`} fill="#aa75cf" transform={`translate(${drift*.6} 0)`}/>
        <path d="M343 66l44-38 34 23 24-13 35 38v25H343Z" fill="#563988"/>
        <path d="M348 66h123" stroke="#f4bbff" strokeOpacity=".6"/>
      </g>
    </g>
  </g>;
}

export function ObjectsA(props: Props) {
  if (props.scene === 1) return <Junction {...props}/>;
  if (props.scene === 2) return <ExplodedBrowser {...props}/>;
  if (props.scene === 3) return <OpticalBench {...props}/>;
  return null;
}
