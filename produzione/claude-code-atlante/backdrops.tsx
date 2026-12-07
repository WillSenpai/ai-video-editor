import React from 'react';

const grades = [
 ['#100c18','#683d40','#ff956e'], ['#0b151c','#1d4652','#62d6de'],
 ['#10182c','#253d69','#94c1ff'], ['#170f24','#492554','#e9a3ff'],
 ['#101e1c','#2d4c3a','#a5e3a2'], ['#21131a','#60382e','#ffad79'],
 ['#101723','#384368','#f8d59b'],
] as const;
const seq = (n:number) => Array.from({length:n}, (_,i)=>i);

export function Backdrop({scene,t}:{scene:number;t:number}) {
 const [base,depth,light]=grades[scene];
 const phase=t*.44, drift=Math.sin(phase), slide=Math.cos(phase*.71);
 return <svg aria-hidden data-backdrop={scene+1} viewBox="0 0 540 960" style={{position:'absolute',inset:0,width:'100%',height:'100%'}}>
  <defs>
   <radialGradient id="atlas-depth" cx={`${48+18*drift}%`} cy={`${45+11*slide}%`} r="75%">
    <stop stopColor={depth}/><stop offset="1" stopColor={base}/>
   </radialGradient>
   <linearGradient id="atlas-ray"><stop stopColor={light} stopOpacity="0"/><stop offset=".55" stopColor={light} stopOpacity=".23"/><stop offset="1" stopColor={light} stopOpacity="0"/></linearGradient>
   <linearGradient id="atlas-edge" x2="0%" y2="100%"><stop stopColor="#090b13" stopOpacity=".7"/><stop offset=".32" stopColor="#090b13" stopOpacity="0"/><stop offset=".64" stopColor="#090b13" stopOpacity="0"/><stop offset="1" stopColor="#090b13" stopOpacity=".83"/></linearGradient>
  </defs>
  <rect width="540" height="960" fill="url(#atlas-depth)"/>
  <g fill="none" stroke={light}>
   {scene===0&&seq(7).map(i=><path key={i} fill="url(#atlas-ray)" stroke="none" d={`M${-340+i*180+60*drift} 0 h90 l310 960 h-105Z`} opacity={.42+.18*Math.sin(phase+i)}/>)}
   {scene===1&&<g opacity=".24">
    {seq(10).map(i=><path key={i} d={`M270 450 L${-600+i*191+60*drift} 960`}/>)}
    {seq(9).map(i=>{const p=(i/9+t*.12)%1;return <path key={i} d={`M0 ${450+510*p**2}H540`}/>})}
   </g>}
   {scene===2&&<g opacity=".22" transform={`translate(${drift*53} ${slide*27}) rotate(-11 270 480)`}>
    {seq(14).map(i=><path key={i} d={`M${-90+i*58} -180v1300`}/>)}
    {seq(17).map(i=><path key={i} d={`M-160 ${-100+i*73}h870`} strokeDasharray={i%3?'4 9':undefined}/>)}
   </g>}
   {scene===3&&seq(4).map(i=><path key={i} stroke="none" fill="url(#atlas-ray)" opacity=".57" d={`M${i*175-75+drift*65} 0 h48 L${520-i*150+slide*75} 960 h-235Z`}/>)}
   {scene===4&&seq(8).map(i=><path key={i} opacity=".23" d={`M-40 ${180+i*97}h${148+i*11}l105 65h${47+i*16}l107 -62h160`} strokeDasharray="5 10 20 10" strokeDashoffset={-t*(12+i*2)}/>)}
   {scene===5&&<g opacity=".26">
    {seq(16).map(i=><path key={i} d={`M0 ${i*64}h540`} strokeDasharray="2 12"/>)}
    <rect x={-160+((t*83)%700)} width="160" height="960" fill="url(#atlas-ray)" stroke="none"/>
    <path d={`M${((t*83)%700)-80} 0v960`} opacity=".6"/>
   </g>}
   {scene===6&&seq(8).map(i=>{const r=135+(((i*75+t*34)%600));return <ellipse key={i} cx={270+30*drift} cy={485+50*slide} rx={r} ry={r*.75} strokeDasharray={i%2?'2 7':undefined} opacity={.23*(1-(r-135)/600)}/>})}
  </g>
  <rect width="540" height="960" fill="url(#atlas-edge)"/>
 </svg>;
}
