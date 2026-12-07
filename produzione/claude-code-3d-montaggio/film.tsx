import React from 'react';
import {AbsoluteFill,Audio,Composition,registerRoot,staticFile,useCurrentFrame} from 'remotion';
import captions from '../claude-code-crt-integrale/caption.json';
const B=[0,9230,21850,35120,48335,60665,73925,86710];
const C=[[120,310,650,3590],[10690,14110,14850,20210],[24050,26430,28230,30650],[35120,37420,41700,47055],[48335,57355,58215,59715],[62065,64245,66545,68685],[73925,76800,82500,85160]];
const words=[['Claude','Code','È davvero il migliore?','Dipende dal compito'],['La risposta','Il resto del lavoro','Apri il progetto','Modifica i file'],['Una pagina web','Modifica i file','Esegui i comandi','Controlla il risultato'],['Oltre il codice','Collega gli strumenti','Animazioni e video','Definisci i permessi'],['Dividi il lavoro','Ricerca','Scrittura e grafica','Revisione'],['Può sbagliare','Ci sono dei limiti','Correggi il risultato','Valuta le alternative'],['Il migliore in assoluto?','Dipende dal progetto','Tempo · Costo · Qualità','Funziona per te?']];
const color=['#ffc078','#73f0d5','#ffbd85','#d6aaff','#84eedc','#ff9c81','#ffe3ad'];
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const ease=(x:number)=>1-(1-clamp(x))**3;
const wave=(x:number)=>Math.sin(x);
const trace=(p:number)=>({pathLength:1,strokeDasharray:1,strokeDashoffset:1-clamp(p)});
function Visual({s,t}:{s:number,t:number}){
 const time=(t-B[s])/1000, phase=(at:number,d=650)=>ease((t-at)/d);const a=color[s];
 const step=C[s].reduce((k,v,i)=>t>=v?i:k,-1), beat=step<0?B[s]:C[s][step], kick=1-ease((t-beat)/400);
 const shot=step<0?0:step, age=(t-beat)/1000;
 const base={fill:'none',stroke:a,strokeWidth:3,strokeLinecap:'round' as const};
 const lens=step%2===0?1.08:.88;
 const b=phase(B[s],620);
 const transform='perspective(620px) translate3d('+((shot%2?1:-1)*(18+wave(age)*9))+'px,'+(-6+7*wave(time))+'px,0) rotateX('+((s===2?6:13)+7*wave(age*.8))+'deg) rotateY('+((shot%2?14:-13)+10*wave(age*.7))+'deg) scale('+(lens+.23*kick+.035*wave(time))+')';
 const text=(x:number,y:number,str:string,size=15)=> <text x={x} y={y} fill="#fff4dd" fontSize={size} textAnchor="middle" fontWeight="700" letterSpacing="1.5">{str}</text>;
 return <div aria-hidden style={{position:'absolute',top:265,left:16,right:16,height:480,transform,opacity:b,transformOrigin:'50% 50%'}}>
 <svg viewBox="0 0 508 480" width="100%" height="100%" style={{overflow:'visible'}}>
 <defs><radialGradient id="halo"><stop stopColor={a} stopOpacity=".32"/><stop offset="1" stopColor={a} stopOpacity="0"/></radialGradient><linearGradient id="glass"><stop stopColor={a} stopOpacity=".58"/><stop offset="1" stopColor="#102432"/></linearGradient><filter id="glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter><clipPath id="page"><rect x="90" y="99" width="328" height="270" rx="20"/></clipPath></defs>
 <ellipse cx="254" cy="255" rx="245" ry="208" fill="url(#halo)"/>
 <g filter="url(#glow)">
 {s===0&&<>
 {Array.from({length:6},(_,i)=><path key={i} d="M 75 240 Q 134 63 325 88 Q 470 110 432 264 Q 364 427 183 388 Q 71 353 75 240Z" {...base} {...trace(phase(B[s]+i*75,1100))} opacity={.24+i*.11} transform={'translate(254 240) rotate('+(time*36+i*31)+') scale('+(0.49+i*.11)+') translate(-254 -240)'}/>)}
 <circle cx={254+120*wave(time*2.4)} cy={240+55*Math.cos(time*2.4)} r="7" fill={a}/>
 <circle cx="254" cy="240" r={19+47*phase(3590)} fill="url(#glass)" stroke={a} strokeWidth="2"/>
 {step>=3&&text(254,245,'>_')}
 </>}
 {s===1&&<>
 {[-1,0,1].map((j,i)=>{const y=240+j*103,p=phase(14850+i*160,1000);return <g key={j}>
 <path d={'M 67 242 C 199 '+(270-j*44)+' 206 '+y+' 404 '+y} {...base} {...trace(p)} strokeWidth={4+i*2}/>
 <circle cx="404" cy={y} r={17+5*wave(time*3+i)} fill="url(#glass)" stroke={a} opacity={p}/>
 <circle cx="67" cy="242" r="12" fill={a}/>
 {p>.78&&text(400,y-33,['PAGINA','SCRIPT','STILI'][i],13)}
 </g>;})}
 {step<2&&<path d="M70 242 Q254 64 438 242 M70 242 Q254 410 438 242" {...base} {...trace(b)} transform={'rotate('+(time*22)+' 254 242)'}/>}
 </>}
 {s===2&&<>
 <rect x="90" y="99" width="328" height="270" rx="20" fill="#101923" stroke={a} strokeWidth="3"/>
 <path d="M90 141h328" {...base}/><circle cx="113" cy="121" r="4" fill={a}/><circle cx="128" cy="121" r="4" fill={a}/><circle cx="143" cy="121" r="4" fill={a}/>
 <g clipPath="url(#page)">
 <path d="M94 281 192 168 255 236 333 160 419 244 419 333 94 333Z" fill="url(#glass)" opacity={phase(24050)} transform={'translate('+(-150*(1-phase(24050)))+' 0)'}/>
 {[0,1,2].map(i=><path key={i} d={'M 126 '+(285+i*13)+' h'+(112-i*17)} {...base} {...trace(phase(26430+i*120))}/>)}
 <rect x="294" y="289" width={98*phase(28230)} height="25" rx="12" fill={a} />
 {step>=3&&<path d="m327 301 10 7 20-13" fill="none" stroke="#151616" strokeWidth="4"/>}
 </g></>}
 {s===3&&<>
 <path d="M-50 341Q109 116 259 271T556 129" stroke={a} strokeWidth="43" opacity=".19" fill="none"/>
 {[0,1,2,3,4,5].map(i=>{const x=((i*105+time*88)%638)-55,y=240+75*wave(x/99);return <g key={i} transform={'translate('+x+' '+y+') rotate('+(29*Math.cos(x/99))+')'} opacity={.38+.57*phase(37420+i*90)}><rect width="88" height="60" x="-44" y="-30" rx="5" fill="url(#glass)" stroke={a}/><path d="m-35 12 16-21 12 13 16-18 27 27" {...base}/><circle cx="24" cy="-14" r="4" fill={a}/></g>;})}
 {step>=3&&<path d="M229 124v-19a25 25 0 0 1 50 0v19m-61 1h72v54h-72z" {...base}/>}
 </>}
 {s===4&&<>
 {[0,1,2,3].map(i=>{const theta=time*(.8+i*.22)+i*1.5,r=63+i*34,p=phase([48335,57355,58215,59715][i]);return <g key={i} opacity={.27+.73*p}><ellipse cx="254" cy="240" rx={r} ry={r*.62} transform={'rotate('+(i*31+time*9)+' 254 240)'} {...base}/><circle cx={254+r*wave(theta)} cy={240+r*.62*Math.cos(theta)} r={6+4*p} fill={a}/></g>;})}
 <circle cx="254" cy="240" r={23+13*phase(59715)} fill="url(#glass)" stroke={a} strokeWidth="2"/>
 {step>=3&&text(254,246,'OK')}
 </>}
 {s===5&&<>
 <path d="M58 369 158 258 218 294 278 179 340 222 453 108" stroke={a} opacity=".27" fill="none" strokeWidth="24"/>
 <path d="M58 369 158 258 218 294 245 242" {...base} {...trace(phase(62065,500))} strokeWidth="5"/>
 <path d="M277 187 340 222 453 108" {...base} {...trace(phase(62065,820))} strokeWidth="5"/>
 <path d="M245 242 277 187" stroke={step>=2?'#8dffd6':'#ff534f'} fill="none" strokeWidth={step>=2?8:4} {...trace(phase(step>=2?66545:64245,700))}/>
 <circle cx="259" cy="214" r={(18+9*wave(time*3))*(.6+.4*phase(64245))} fill="none" stroke={step>=2?'#8dffd6':'#ff534f'} strokeWidth="2"/>
 </>}
 {s===6&&<>
 {[0,1,2].map(i=>{const x=254+(i-1)*127,r=54+6*wave(time*2+i),p=phase(82500+i*155,600);return <g key={i} opacity={.28+.72*p}><circle cx={x} cy="240" r={r} {...base}/><circle cx={x} cy="240" r={r-9} {...base} {...trace(.32+.68*p)} transform={'rotate('+(time*75+i*80)+' '+x+' 240)'}/>{text(x,245,['TEMPO','COSTO','QUALITÀ'][i],12)}</g>;})}
 <path d="M59 315 Q254 383 449 315" {...base} {...trace(phase(85160,700))}/>
 </>}
 </g>
 </svg></div>;
}
function Film(){
 const f=useCurrentFrame(),t=f*10,s=Math.max(0,B.findIndex(x=>t<x)-1), a=color[s];
 const stage=C[s].reduce((k,v,i)=>t>=v?i:k,-1), at=stage<0?B[s]:C[s][stage], ramp=ease((t-at)/270);
 const cap=captions.find(([x,y])=>t>=Number(x)&&t<Number(y));
 const first=s===0&&stage<3;
 return <AbsoluteFill style={{background:'radial-gradient(ellipse at 50% 53%,#202237,#09091a 58%,#05050e)',color:'#fbf1de',fontFamily:'Arial,sans-serif',overflow:'hidden'}}>
 <Audio src={staticFile('voce-sfx-musica.m4a')}/>
 <Visual s={s} t={t}/>
 <AbsoluteFill style={{background:'linear-gradient(180deg,#080811 0%,transparent 38%,transparent 68%,#080811 95%)',pointerEvents:'none'}}/>
 <div style={{position:'absolute',top:105,left:46,right:40}}>
 <div style={{color:a,fontFamily:'monospace',fontSize:16,letterSpacing:4,marginBottom:20}}>CLAUDE CODE / {String(s+1).padStart(2,'0')}</div>
 {first?<><div style={{fontSize:70,fontWeight:900,letterSpacing:-5,lineHeight:.94}}><span style={{display:'inline-block',opacity:ease((t-120)/170),transform:'translateY('+(16*(1-ease((t-120)/170)))+'px)'}}>Claude</span>{' '}<span style={{display:'inline-block',opacity:ease((t-310)/170),transform:'translateY('+(19*(1-ease((t-310)/170)))+'px)'}}>Code</span></div>{stage===2&&<div style={{fontSize:35,fontWeight:750,marginTop:18,opacity:ramp}}>È davvero il migliore?</div>}</>:
 <div style={{fontSize:s===6?51:60,lineHeight:.98,fontWeight:850,letterSpacing:-2.5,clipPath:'inset(0 '+(100*(1-ramp))+'% 0 0)',transform:'translateY('+((1-ramp)*12)+'px)'}}>{words[s][Math.max(0,stage)]}</div>}
 </div>
 {cap&&<div style={{position:'absolute',bottom:83,left:54,right:54,textAlign:'center',fontSize:23,lineHeight:1.25,fontWeight:650,color:'#fff4da',textShadow:'0 2px 8px #000'}}>{cap[2]}</div>}
 </AbsoluteFill>;
}
registerRoot(()=> <Composition id="ClaudeCodeMotionFilm" component={Film} durationInFrames={8671} fps={100} width={540} height={960}/>);
