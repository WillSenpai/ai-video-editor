import React from 'react';
import {AbsoluteFill, Audio, Composition, Sequence, interpolate, registerRoot, staticFile, useCurrentFrame} from 'remotion';

const scenes = [
 {start:0, end:246, tag:'ECONOMIA IN BREVE', title:'Perché l’economia non cresce sempre?', body:'L’attività economica attraversa fasi diverse nel tempo.', color:'#a99cff'},
 {start:246, end:421, tag:'01 / ESPANSIONE', title:'L’economia cresce', body:'Produzione e occupazione tendono ad aumentare.', color:'#56e0b1'},
 {start:421, end:635, tag:'02 / PICCO', title:'La crescita rallenta', body:'L’attività raggiunge un massimo. I prezzi possono essere sotto pressione.', color:'#ffce70'},
 {start:635, end:844, tag:'03 / CONTRAZIONE', title:'L’attività diminuisce', body:'Produzione in calo. La disoccupazione può aumentare.', color:'#ff7d8e'},
 {start:844, end:1005, tag:'04 / MINIMO E RIPRESA', title:'Il ciclo riparte', body:'Dopo il minimo, l’attività può tornare a crescere.', color:'#78b6ff'},
 {start:1005, end:1213, tag:'DA RICORDARE', title:'Ogni ciclo è diverso', body:'Durata e intensità variano. Il grafico è illustrativo.', color:'#a99cff'},
];
const line='M 42 330 C 140 315 215 180 310 110 C 360 72 397 90 432 115 C 500 160 535 310 625 335 C 700 355 755 255 810 180';
function Reel(){
 const f=useCurrentFrame(); const s=scenes.find(x=>f>=x.start && f<x.end) || scenes[5]; const local=f-s.start;
 const fade=interpolate(local,[0,15],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'});
 const progress=interpolate(f,[0,1005],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'});
 return <AbsoluteFill style={{backgroundColor:'#090e1b',color:'#f6f7fb',fontFamily:'Arial, sans-serif',overflow:'hidden'}}>
 <Audio src={staticFile('music-will.wav')} volume={0.19}/>{scenes.map((scene,i)=><Sequence key={i} from={scene.start+8}><Audio src={staticFile(`will-${i}.wav`)} volume={1}/></Sequence>)}
 <div style={{position:'absolute',inset:0,background:'radial-gradient(circle at 90% 20%, #192548 0%, transparent 43%), radial-gradient(circle at 5% 85%, #123b40 0%, transparent 38%)'}}/>
 <div style={{position:'absolute',top:90,left:72,right:72,display:'flex',justifyContent:'space-between',fontSize:24,letterSpacing:3,color:'#aab6cc',fontWeight:700}}><span>ECONOMIA / BASI</span><span>01 — 04</span></div>
 {scenes.map((scene,i)=>{const alpha=interpolate(f,[scene.start-15,scene.start,scene.end-15,scene.end],[0,1,1,0],{extrapolateLeft:'clamp',extrapolateRight:'clamp'}); return <div key={i} style={{position:'absolute',top:230,left:72,right:72,opacity:alpha}}><div style={{fontSize:25,fontWeight:800,letterSpacing:4,color:scene.color,marginBottom:35}}>{scene.tag}</div><div style={{fontSize:76,lineHeight:1.08,fontWeight:800,letterSpacing:-2,maxWidth:900}}>{scene.title}</div></div>})}
 <div style={{position:'absolute',left:65,right:65,top:650,height:510,border:'1px solid #33415a',borderRadius:30,background:'#111b2bdd',padding:'40px 35px'}}>
 <div style={{fontSize:22,letterSpacing:3,color:'#91a1b9',fontWeight:700}}>ATTIVITÀ ECONOMICA <span style={{float:'right'}}>TEMPO →</span></div>
 <svg viewBox="0 0 850 400" width="100%" height="390" style={{marginTop:15,overflow:'visible'}}>
 {[100,200,300].map(y=><line key={y} x1="40" x2="810" y1={y} y2={y} stroke="#27354a" strokeWidth="2" strokeDasharray="6 10"/>)}
 <path d={line} fill="none" stroke="#354158" strokeWidth="10" strokeLinecap="round"/>
 <path d={line} fill="none" stroke={s.color} strokeWidth="12" strokeLinecap="round" pathLength="1" strokeDasharray={`${progress} 1`}/>
 </svg><div style={{fontSize:21,color:'#8190a6',marginTop:-10}}>SCHEMA ILLUSTRATIVO · NON DATI REALI</div>
 </div>
 {scenes.map((scene,i)=>{const alpha=interpolate(f,[scene.start-15,scene.start,scene.end-15,scene.end],[0,1,1,0],{extrapolateLeft:'clamp',extrapolateRight:'clamp'}); return <div key={i} style={{position:'absolute',top:1250,left:72,right:72,opacity:alpha,background:'#1b283a',borderLeft:`6px solid ${scene.color}`,borderRadius:18,padding:'35px 38px',fontSize:43,lineHeight:1.28,fontWeight:600}}>{scene.body}</div>})}
 <div style={{position:'absolute',left:72,right:72,bottom:160,display:'flex',gap:12}}>{['ESPANSIONE','PICCO','CONTRAZIONE','RIPRESA'].map((x,i)=><div key={x} style={{flex:1,height:8,borderRadius:8,background:f>=([246,421,635,844][i])?['#56e0b1','#ffce70','#ff7d8e','#78b6ff'][i]:'#344056'}}/>)}</div>
 <div style={{position:'absolute',bottom:95,left:72,right:72,fontSize:21,color:'#8c9bb2',letterSpacing:1,display:'flex',justifyContent:'space-between'}}><span>IL CICLO ECONOMICO</span><span>{String(Math.floor(f/30)).padStart(2,'0')} / 41</span></div>
 </AbsoluteFill>
}
registerRoot(()=> <Composition id="CicloEconomico" component={Reel} durationInFrames={1213} fps={30} width={1080} height={1920}/>);
