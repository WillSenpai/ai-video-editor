import React from 'react';
import captions from './ciclo-90-captions.json';
import {AbsoluteFill, Audio, Composition, Sequence, interpolate, registerRoot, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

const scenes = [
 {start:0,end:480,n:'00',phase:'LA DOMANDA',title:'Perché l’economia',accent:'non cresce sempre?',chip:'UN CICLO, PIÙ FASI',detail:'L’attività economica cambia nel tempo.',caption:['Perché l’economia non cresce sempre?','L’attività economica attraversa fasi diverse nel tempo.'],cut:76},
 {start:480,end:718,n:'01',phase:'ESPANSIONE',title:'L’economia',accent:'si espande',chip:'PRODUZIONE E LAVORO',detail:'L’attività cresce e l’occupazione tende ad aumentare.',caption:['Nell’espansione, produzione e occupazione','tendono ad aumentare.'],cut:80},
 {start:718,end:1050,n:'02',phase:'PICCO',title:'La crescita arriva',accent:'a un picco',chip:'UN MASSIMO LOCALE',detail:'L’attività raggiunge un massimo; i prezzi possono salire.',caption:['Al picco, l’attività raggiunge un massimo','e possono emergere pressioni sui prezzi.'],cut:75},
 {start:1050,end:1479,n:'03',phase:'CONTRAZIONE',title:'L’attività',accent:'diminuisce',chip:'UNA FASE DI CALO',detail:'La produzione scende e la disoccupazione può aumentare.',caption:['Nella contrazione, l’attività diminuisce','e la disoccupazione può aumentare.'],cut:70},
 {start:1479,end:2175,n:'04',phase:'MINIMO E RIPRESA',title:'Dopo il minimo,',accent:'la ripresa',chip:'L’ATTIVITÀ RIPARTE',detail:'Dopo il punto più basso può iniziare una nuova crescita.',caption:['Dopo il minimo, l’economia può iniziare','una nuova ripresa.'],cut:64},
 {start:2175,end:2700,n:'05',phase:'DA RICORDARE',title:'Ogni ciclo',accent:'è diverso',chip:'NESSUNA PREVISIONE CERTA',detail:'Durata e intensità cambiano da un ciclo all’altro.',caption:['Ogni ciclo è diverso: durata e intensità','non sono prevedibili con precisione.'],cut:70},
];
const capFiles=['nuovo-will-0-alternativa.wav','nuovo-will-1.wav','nuovo-will-2.wav','nuovo-will-3.wav','nuovo-will-4.wav','will-studio-finale.wav'];
const curve='M20 242 C75 237 91 213 125 218 S186 174 221 180 S264 138 302 135 S339 103 371 122 S405 106 433 130 S470 174 501 168 S529 222 558 211 S590 260 622 252 S651 283 680 266 S728 230 760 206';
const marks=[[0,0],[221,180],[371,122],[558,211],[680,266],[760,206]];
// Cue times include the one-second pre-roll; timings come from the local transcript.
const cues = [
 {at:0,label:'LA DOMANDA',text:'Perché il lavoro cambia con l’economia?'},
 {at:107,label:'LE AZIENDE ASSUMONO',text:'Nei periodi favorevoli può crescere il lavoro.'},
 {at:179,label:'LE AZIENDE TAGLIANO',text:'Nei periodi difficili il personale può diminuire.'},
 {at:290,label:'IL CICLO ECONOMICO',text:'Crescita e rallentamento si alternano nel tempo.'},
 {at:485,label:'ESPANSIONE',text:'Le imprese producono di più.'},
 {at:585,label:'INVESTIMENTI',text:'Gli investimenti possono aumentare.'},
 {at:669,label:'OCCUPAZIONE',text:'Spesso cresce anche l’occupazione.'},
 {at:736,label:'PICCO',text:'La crescita raggiunge un punto di svolta.'},
 {at:960,label:'OSSERVARE I DATI',text:'Il picco si riconosce osservando i dati nel tempo.'},
 {at:1103,label:'CONTRAZIONE',text:'L’attività economica diminuisce.'},
 {at:1218,label:'VENDITE E INVESTIMENTI',text:'Le imprese possono vendere meno e rinviare investimenti.'},
 {at:1310,label:'PERSONALE',text:'Le imprese possono ridurre il personale.'},
 {at:1489,label:'RECESSIONE',text:'Un calo ampio e prolungato può essere una recessione.'},
 {at:1547,label:'MINIMO',text:'Il punto in cui la discesa del ciclo termina.'},
 {at:1671,label:'LE DIFFICOLTÀ RESTANO',text:'Persone e imprese possono sentirne ancora gli effetti.'},
 {at:1973,label:'RIPRESA',text:'Può iniziare una nuova fase di crescita.'},
 {at:2016,label:'DOMANDA E PRODUZIONE',text:'La crescita può variare tra settori.'},
 {at:2324,label:'NESSUN CALENDARIO FISSO',text:'I cicli non hanno una durata prestabilita.'},
 {at:2370,label:'DURATA E INTENSITÀ',text:'Ogni ciclo può essere diverso.'},
 {at:2476,label:'NON È UNA PREVISIONE',text:'Riconoscere il ciclo non basta a prevedere il futuro.'},
];
const C={orange:'#ec5c2b',ink:'#1b1a18',bg:'#f3f0e7',muted:'#8f897d',line:'#e2ddd2',card:'#fffefa',dark:'#252631'};
const cl={extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
function Mascot({frame,phase}:{frame:number,phase:number}){
 const bob=Math.sin(frame/11)*5;
 return <div style={{position:'absolute',right:12,top:-155,transform:`translateY(${bob}px) rotate(${phase%2?4:-4}deg) scale(.85)`}}><svg width="140" height="145" viewBox="0 0 140 145">
  <path d="M70 7 L83 29 L109 25 L111 51 L134 65 L116 83 L121 109 L95 110 L81 135 L62 118 L36 126 L30 101 L7 90 L20 67 L11 45 L37 39 L49 15 Z" fill="#f9c55a" stroke="#292820" strokeWidth="5" strokeLinejoin="round"/>
  <circle cx="55" cy="68" r="5" fill="#292820"/><circle cx="83" cy="68" r="5" fill="#292820"/><path d="M55 87 Q70 98 85 87" fill="none" stroke="#292820" strokeWidth="5" strokeLinecap="round"/>
  <path d="M13 22 l-8 -8 M123 22 l8 -8" stroke="#ec5c2b" strokeWidth="4" strokeLinecap="round"/>
 </svg></div>
}
function Mini({type,frame}:{type:number,frame:number}) {
 const prog=interpolate(frame,[8,46],[.05,1],cl);
 if(type===1) return <svg width="180" height="125" viewBox="0 0 180 125"><path d="M12 106 H169" stroke="#d7d2c7" strokeWidth="4"/>{[30,68,106,144].map((x,i)=><rect key={x} x={x} y={100-(i+1)*18*prog} width="22" height={(i+1)*18*prog} rx="5" fill={i===3?C.orange:'#e7ad83'}/>)}<path d="M32 35 l22 -12 l25 8 l42 -19" fill="none" stroke={C.ink} strokeWidth="4"/><path d="M112 12 l10 -1 l-3 10" fill="none" stroke={C.ink} strokeWidth="4"/></svg>;
 if(type===2) return <svg width="165" height="125" viewBox="0 0 165 125"><path d="M20 100 L80 25 L144 100" fill="none" stroke={C.orange} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/><circle cx="80" cy="25" r="11" fill={C.orange}/><path d="M30 105 H135" stroke="#d7d2c7" strokeWidth="4" strokeDasharray="4 8"/></svg>;
 if(type===3) return <svg width="180" height="125" viewBox="0 0 180 125"><path d="M20 25 L65 44 L93 48 L150 97" fill="none" stroke={C.orange} strokeWidth="8" strokeLinecap="round"/><path d="M137 94 L152 99 L151 82" fill="none" stroke={C.orange} strokeWidth="6" strokeLinecap="round"/></svg>;
 if(type===4) return <svg width="180" height="125" viewBox="0 0 180 125"><path d="M18 30 C50 36 55 97 93 97 S135 50 162 35" fill="none" stroke={C.orange} strokeWidth="8" strokeLinecap="round"/><circle cx="93" cy="97" r="9" fill={C.orange}/></svg>;
 if(type===5) return <svg width="170" height="125" viewBox="0 0 170 125"><path d="M23 86 C48 9 85 112 112 32 S148 45 153 55" fill="none" stroke={C.orange} strokeWidth="7" strokeLinecap="round"/><circle cx="24" cy="86" r="7" fill={C.ink}/><circle cx="153" cy="55" r="7" fill={C.ink}/></svg>;
 return <svg width="180" height="125" viewBox="0 0 180 125"><circle cx="88" cy="60" r="45" fill="#fff4e9" stroke={C.orange} strokeWidth="5"/><path d="M58 65 C67 40 79 90 94 62 S118 47 123 52" fill="none" stroke={C.ink} strokeWidth="6" strokeLinecap="round"/></svg>;
}
function Scene({s,i,frame}:{s:typeof scenes[number],i:number,frame:number}){
 const local=frame-s.start, duration=s.end-s.start; const {fps}=useVideoConfig();
 const opacity=interpolate(local,[-12,0,duration,duration+12],[0,1,1,0],cl);
 const titleIn=spring({frame:Math.max(0,local),fps,config:{damping:200,durationInFrames:22}});
 const accentIn=spring({frame:Math.max(0,local-6),fps,config:{damping:200,durationInFrames:24}});
 const cardIn=spring({frame:Math.max(0,local-8),fps,config:{damping:200,durationInFrames:28}});
 const lift=interpolate(cardIn,[0,1],[65,0]); const scale=cardIn;
 const draw=interpolate(frame,[0,290,485,736,1050,1489,1547,1973,2175],[0,.05,.12,.44,.51,.75,.84,.84,1],cl);
 const markerX=interpolate(frame,[485,736,1050,1547,1973,2175],[125,371,433,680,680,760],cl);
 const markerY=interpolate(frame,[485,736,1050,1547,1973,2175],[218,122,130,266,266,206],cl);
 const cue=[...cues].reverse().find(x=>frame>=x.at)??cues[0];
 const cueIn=spring({frame:Math.max(0,frame-cue.at),fps,config:{damping:200,durationInFrames:16}});
 const recovery=i===4&&frame>=1973;
 const headingTitle=recovery?'L’economia':s.title;
 const headingAccent=recovery?'può ripartire':s.accent;
 const recoveryIn=spring({frame:Math.max(0,frame-1973),fps,config:{damping:200,durationInFrames:20}});
 const captions=s.caption[local < s.cut ? 0 : 1];
 return <AbsoluteFill style={{opacity,fontFamily:'Arial, sans-serif',color:C.ink}}>
  <div style={{position:'absolute',top:104,left:75,right:75,display:'flex',justifyContent:'space-between',fontSize:22,letterSpacing:4,fontWeight:800,color:C.muted}}><span>NOTE DI ECONOMIA</span><span style={{color:C.orange}}>● {s.n} / 05</span></div>
  <div style={{position:'absolute',left:75,right:75,top:220,transform:`translateY(${(1-titleIn)*48}px)`,opacity:titleIn}}>
   <div style={{fontSize:22,letterSpacing:4,fontWeight:800,color:C.orange,marginBottom:32}}>// {s.n} · {s.phase}</div>
   <div style={{fontWeight:800,fontSize:74,letterSpacing:-2,lineHeight:1.07,transform:recovery?`translateY(${(1-recoveryIn)*24}px)`:undefined,opacity:recovery?recoveryIn:1}}>{headingTitle}<br/><span style={{display:'inline-block',opacity:accentIn,transform:`translateX(${(1-accentIn)*34}px)`,fontFamily:'Georgia, serif',fontWeight:500,fontStyle:'italic',color:C.orange}}>{headingAccent}</span></div>
  </div>
  <div style={{position:'absolute',top:475,left:75,right:75,height:705}}>
   <div style={{position:'absolute',left:0,right:0,top:55,height:610,background:C.card,border:'2px solid '+C.line,borderRadius:30,boxShadow:'0 11px 0 #dcd6ca',padding:'32px 35px',opacity:cardIn,transform:`translateY(${(1-cardIn)*50}px) scale(${.94+.06*scale})`}}>
    <div style={{display:'flex',justifyContent:'space-between',borderBottom:'2px solid #eeeae1',paddingBottom:22,fontWeight:800,fontSize:20,color:C.muted,letterSpacing:2}}><span><span style={{color:C.orange}}>●</span> ● ● &nbsp; ATTIVITÀ ECONOMICA</span><span>SCHEMA</span></div>
    <svg viewBox="0 0 780 310" width="100%" height="305" style={{marginTop:28}}>
     {[75,155,235].map(y=><line key={y} x1="20" x2="760" y1={y} y2={y} stroke="#eeeae1" strokeWidth="2" strokeDasharray="4 12"/>)}
     <path d={curve} fill="none" stroke="#e0ddd5" strokeWidth="11" strokeLinecap="round"/>
     <path d={curve} fill="none" stroke={C.orange} strokeWidth="11" strokeLinecap="round" pathLength="1" strokeDasharray={`${draw} 1`}/>
     {frame>=485&&<><circle cx={markerX} cy={markerY} r="24" fill={C.orange} opacity="0.15"/><circle cx={markerX} cy={markerY} r="14" fill={C.orange} stroke={C.card} strokeWidth="7"/></>}
    </svg>
    <div style={{position:'absolute',left:35,right:35,top:430,display:'flex',justifyContent:'space-between',color:C.muted,fontSize:19,fontWeight:800,letterSpacing:1}}><span>GRAFICO ILLUSTRATIVO</span><span>TEMPO →</span></div>
    <div style={{position:'absolute',left:35,right:35,bottom:36,display:'flex',gap:12}}>{['ESPANSIONE','PICCO','CONTRAZIONE','RIPRESA'].map((x,j)=><div key={x} style={{flex:1,textAlign:'center',fontSize:15,color:(i===j+1&&!recovery)||(recovery&&j===3)?C.orange:'#aaa499',fontWeight:800}}><div style={{height:7,borderRadius:10,background:'#e3dfd6',marginBottom:13,overflow:'hidden'}}><div style={{height:'100%',background:C.orange,transformOrigin:'left',transform:`scaleX(${interpolate(draw,[j*.25,(j+1)*.25],[0,1],cl)})`}}/></div>{x}</div>)}</div>
   </div>
   <Mascot frame={frame} phase={i}/>
  </div>
  <div style={{position:'absolute',top:1192,left:75,right:75,height:205,background:C.card,border:'2px solid '+C.line,borderRadius:26,boxShadow:'0 8px 0 #ddd7ca',display:'flex',alignItems:'center',overflow:'hidden',transform:`translateY(${lift+(1-cueIn)*12}px) scale(${.985+.015*cueIn})`}}>
   <div style={{paddingLeft:25,width:225,boxSizing:'border-box',flexShrink:0,transform:'scale(.78)',transformOrigin:'left center'}}><Mini type={i} frame={local}/></div>
   <div style={{padding:'12px 24px 12px 12px',opacity:cueIn,transform:`translateY(${(1-cueIn)*20}px)`}}><div style={{fontSize:18,color:C.orange,letterSpacing:2,fontWeight:800,marginBottom:12}}>● {cue.label}</div><div style={{fontSize:31,lineHeight:1.18,fontWeight:750}}>{cue.text}</div></div>
  </div>
  <div style={{display:'none'}}>
   <div style={{background:'#171717ef',color:'white',borderRadius:14,padding:'16px 22px',fontSize:34,lineHeight:1.2,fontWeight:700,textAlign:'center',maxWidth:860}}>{captions}</div>
  </div>
  <div style={{position:'absolute',bottom:115,left:75,right:75,display:'flex',justifyContent:'space-between',borderTop:'2px solid #ddd8ce',paddingTop:23,fontSize:19,letterSpacing:2,color:C.muted,fontWeight:700}}><span>IL CICLO ECONOMICO</span><span>{s.phase}</span></div>
 </AbsoluteFill>
}
function Reel(){const f=useCurrentFrame();const caption=captions.find(c=>f*1000/30>=c.startMs&&f*1000/30<c.endMs);return <AbsoluteFill style={{backgroundColor:C.bg}}>
 <div style={{position:'absolute',inset:0,background:'radial-gradient(circle at 85% 12%, #fff8ec 0%, transparent 40%)'}}/>
 
 <Sequence from={30}><Audio src={staticFile('registrazione-william-ciclo-90.wav')} volume={1}/></Sequence>{scenes.map((s,i)=><Scene key={i} s={s} i={i} frame={f}/>)}
 {caption&&<div style={{position:'absolute',top:1485,left:110,right:110,display:'flex',justifyContent:'center'}}><div style={{background:'#171717ef',color:'white',borderRadius:14,padding:'16px 22px',fontSize:38,lineHeight:1.2,fontWeight:700,textAlign:'center',fontFamily:'Arial, sans-serif',maxWidth:860}}>{caption.text}</div></div>}
 </AbsoluteFill>}
registerRoot(()=> <Composition id="Ciclo90Motion" component={Reel} durationInFrames={2700} fps={30} width={1080} height={1920}/>);




