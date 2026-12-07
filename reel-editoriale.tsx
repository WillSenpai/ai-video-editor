import React from 'react';
import {AbsoluteFill, Audio, Composition, Sequence, interpolate, registerRoot, staticFile, useCurrentFrame} from 'remotion';

const scenes = [
 {start:0,end:246,n:'00',label:'LA DOMANDA',title:'Perché l’economia\nnon cresce sempre?',accent:'CICLI, NON LINEE RETTE',detail:'L’attività economica attraversa fasi diverse nel tempo.',section:'INTRODUZIONE'},
 {start:246,end:421,n:'01',label:'ESPANSIONE',title:'Quando l’economia\naccelera',accent:'PRODUZIONE  ↗',detail:'Produzione e occupazione tendono ad aumentare.',section:'ESPANSIONE'},
 {start:421,end:635,n:'02',label:'PICCO',title:'La crescita incontra\nun limite',accent:'IL PUNTO PIÙ ALTO',detail:'L’attività raggiunge un massimo. I prezzi possono essere sotto pressione.',section:'PICCO'},
 {start:635,end:844,n:'03',label:'CONTRAZIONE',title:'L’attività\nrallenta',accent:'PRODUZIONE  ↘',detail:'L’attività diminuisce. La disoccupazione può aumentare.',section:'CONTRAZIONE'},
 {start:844,end:1005,n:'04',label:'MINIMO E RIPRESA',title:'Dopo il minimo,\nla ripresa',accent:'UNA NUOVA FASE',detail:'L’economia può tornare gradualmente a crescere.',section:'RIPRESA'},
 {start:1005,end:1213,n:'05',label:'DA RICORDARE',title:'Ogni ciclo\nè diverso',accent:'NESSUN COPIONE FISSO',detail:'Durata e intensità variano. Il grafico è illustrativo.',section:'CONCLUSIONE'},
];
const line='M20 260 C70 255 80 222 116 230 S170 190 207 195 S251 150 280 145 S314 110 343 128 S380 105 404 125 S437 174 466 165 S490 216 523 212 S556 260 591 252 S627 289 651 273 S681 260 705 240 S750 224 782 194';
const clamp={extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
function Scene({s,i,frame}:{s:typeof scenes[number],i:number,frame:number}){
 const local=frame-s.start; const op=interpolate(local,[-12,10,s.end-s.start-12,s.end-s.start+12],[0,1,1,0],clamp);
 const rise=interpolate(local,[0,18],[25,0],clamp);
 const words=s.title.split(/(\s+)/); let wordIndex=0;
 return <AbsoluteFill style={{opacity:op,padding:'112px 76px 118px',fontFamily:'Arial, sans-serif',color:'#171917'}}>
   <div style={{display:'flex',justifyContent:'space-between',fontSize:23,letterSpacing:5,fontWeight:700,color:'#817d72'}}><span>NOTE DI ECONOMIA</span><span style={{color:'#e9602c'}}>● {s.n} / 05</span></div>
   <div style={{marginTop:88,fontSize:22,letterSpacing:4,fontWeight:700,color:'#e9602c'}}>// {s.n} · {s.label}</div>
   <div style={{marginTop:32,fontSize:77,lineHeight:1.08,fontWeight:800,letterSpacing:-2,whiteSpace:'pre-line',transform:`translateY(${rise}px)`,height:206}}>{words.map((w,j)=>{if(/^\s+$/.test(w))return <React.Fragment key={j}>{w}</React.Fragment>; const k=wordIndex++;return <span key={j} style={{opacity:interpolate(local,[4+k*4,11+k*4],[0,1],clamp)}}>{w}</span>})}</div>
   <div style={{display:'inline-block',padding:'12px 20px',borderRadius:40,color:'#e9602c',background:'#ffe5d6',fontSize:21,letterSpacing:2,fontWeight:800,marginTop:22}}>{s.accent}</div>
   <div style={{position:'absolute',left:76,right:76,top:565,height:530,background:'#fffefa',border:'2px solid #e4e0d7',borderRadius:28,boxShadow:'0 12px 0 #d8d4ca',padding:'35px 35px'}}>
    <div style={{display:'flex',justifyContent:'space-between',borderBottom:'1px solid #e8e5dc',paddingBottom:22,fontSize:20,letterSpacing:2,color:'#7f7c72',fontWeight:700}}><span>● ● ● &nbsp; ATTIVITÀ ECONOMICA</span><span style={{color:'#e9602c'}}>SCHEMA</span></div>
    <svg viewBox="0 0 800 340" width="100%" height="330" style={{marginTop:16,overflow:'visible'}}>
     {[80,160,240].map(y=><line key={y} x1="20" x2="782" y1={y} y2={y} stroke="#eeeae1" strokeWidth="2" strokeDasharray="5 12"/>)}
     <path d={line} fill="none" stroke="#ddd9d1" strokeWidth="9" strokeLinecap="round"/>
     <path d={line} fill="none" stroke="#e9602c" strokeWidth="10" strokeLinecap="round" pathLength="1" strokeDasharray={`${interpolate(frame,[0,1000],[0,1],clamp)} 1`}/>
     {i>0&&i<5&&<circle cx={[0,210,344,529,652][i]} cy={[0,194,128,212,273][i]} r="13" fill="#e9602c" stroke="#fffefa" strokeWidth="6"/>}
    </svg>
    <div style={{display:'flex',justifyContent:'space-between',fontSize:18,color:'#aaa69c',letterSpacing:1,fontWeight:700}}><span>GRAFICO ILLUSTRATIVO</span><span>TEMPO →</span></div>
   </div>
   <div style={{position:'absolute',left:76,right:76,top:1180,minHeight:160,background:'#fffefa',border:'2px solid #e4e0d7',borderRadius:24,boxShadow:'0 8px 0 #d8d4ca',padding:'30px 34px',transform:`translateY(${rise}px)`}}>
    <div style={{fontSize:18,letterSpacing:3,color:'#e9602c',fontWeight:800,marginBottom:18}}>● IN BREVE</div><div style={{fontSize:39,lineHeight:1.24,fontWeight:700}}>{s.detail}</div>
   </div>
   <div style={{position:'absolute',left:76,right:76,top:1470,display:'flex',gap:12,alignItems:'center'}}>{['ESPANSIONE','PICCO','CONTRAZIONE','RIPRESA'].map((x,j)=><div key={x} style={{flex:1,textAlign:'center',fontSize:15,letterSpacing:.8,fontWeight:800,color:i===j+1?'#e9602c':'#aaa69c'}}><div style={{height:7,borderRadius:4,background:i>=j+1?'#e9602c':'#dedad1',marginBottom:13}}/>{x}</div>)}</div>
   <div style={{position:'absolute',bottom:120,left:76,right:76,display:'flex',justifyContent:'space-between',borderTop:'2px solid #dedad1',paddingTop:26,fontSize:19,letterSpacing:2,color:'#8a867c',fontWeight:700}}><span>IL CICLO ECONOMICO</span><span>{s.section}</span></div>
 </AbsoluteFill>
}
function Reel(){const f=useCurrentFrame();return <AbsoluteFill style={{background:'#f0eee5'}}>
 <div style={{position:'absolute',inset:0,background:'radial-gradient(circle at 86% 12%, #f9f2e8 0%, transparent 45%)'}}/>
 <Audio src={staticFile('music-will.wav')} volume={0.16}/>{scenes.map((s,i)=><Sequence key={i} from={s.start+8}><Audio src={staticFile(i === 0 ? "nuovo-will-0-alternativa.wav" : i === 5 ? "nuovo-will-5-rifilata.wav" : `nuovo-will-${i}.wav`)} volume={1}/></Sequence>)}
 {scenes.map((s,i)=><Scene key={i} s={s} i={i} frame={f}/>)}
 </AbsoluteFill>}
registerRoot(()=> <Composition id="CicloEditoriale" component={Reel} durationInFrames={1213} fps={30} width={1080} height={1920}/>);


