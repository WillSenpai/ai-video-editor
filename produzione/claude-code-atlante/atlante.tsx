import React from 'react';
import {AbsoluteFill, Audio, Composition, registerRoot, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import captions from './captions.json';
import timing from './timing.json';
import {Backdrop} from './backdrops';
import {ParticleOpening} from './particle-opening';
import {ObjectsA} from './objects-a';
import {ObjectsB} from './objects-b';
import {SceneTransition} from './scene-transitions';

const {bounds}=timing;
const cueTimes=timing.scenes.map(({cues})=>cues.map(({at})=>at));
const rise=(t:number)=>1-(1-Math.max(0,Math.min(1,t)))**3;

function Atlante(){
 const {fps}=useVideoConfig();
 const ms=useCurrentFrame()*1000/fps;
 const scene=Math.max(0,bounds.findIndex(n=>ms<n)-1);
 const cues=cueTimes[scene];
 const caption=captions.find(c=>c.scene===scene&&ms>=c.startMs&&ms<c.endMs);
 const top=caption?.lane.startsWith('upper');
 const left=caption?.lane.endsWith('left');
 const local=(ms-bounds[scene])/1000;
 return <AbsoluteFill data-atlas-scene={scene+1} style={{background:'#10131d',overflow:'hidden',fontFamily:'Segoe UI, Arial, sans-serif'}}>
   <Audio src={staticFile('voce-sfx-cue.m4a')}/>
   <Backdrop scene={scene} t={local}/>
   {scene===0&&<ParticleOpening ms={ms} cues={cues}/>}
   {scene>0&&<svg aria-hidden data-atlas-objects={scene+1} viewBox="0 0 540 960" style={{position:'absolute',inset:0,width:'100%',height:'100%',fontFamily:'Segoe UI, Arial, sans-serif'}}>
     {scene<4?<ObjectsA scene={scene} ms={ms} cues={cues}/>:<ObjectsB scene={scene} ms={ms} cues={cues}/>}
   </svg>}
   <SceneTransition ms={ms} fps={fps} bounds={bounds}/>
   {scene===0&&ms>=cues[0]&&ms<650&&<div aria-label="Claude Code" style={{position:'absolute',bottom:155,left:46,color:'#fff0e3',fontSize:53,fontWeight:850,letterSpacing:-2.2}}>
     {['Claude','Code'].map((word,i)=>{const a=rise((ms-cues[i])/165);return <span key={word} style={{display:'inline-block',marginRight:10,opacity:a,transform:`translateY(${18*(1-a)}px)`}}>{word}</span>})}
   </div>}
   {caption&&<div aria-label="Sottotitolo" data-caption={caption.text} data-lane={caption.lane} style={{
     position:'absolute',width:414,...(left?{left:46}:{right:64}),...(top?{top:105}:{bottom:142}),
     textAlign:left?'left':'right',color:caption.color,fontSize:caption.size,fontWeight:720,
     lineHeight:1.12,letterSpacing:-.45,textShadow:'0 2px 12px #09090d,0 2px 3px #09090d',textWrap:'balance',
   }}>
     {caption.text}
     <svg aria-hidden width="54" height="11" viewBox="0 0 54 11" style={{display:'block',margin:left?'4px auto 0 0':'4px 0 0 auto'}}>
       <path d="M2 6H52" pathLength={1} strokeDasharray={1} strokeDashoffset={1-rise((ms-caption.startMs)/290)} stroke={caption.color} strokeWidth={2.5} strokeLinecap="round"/>
     </svg>
   </div>}
 </AbsoluteFill>;
}

registerRoot(()=> <Composition id="ClaudeCodeAtlante" component={Atlante} durationInFrames={8671} fps={100} width={540} height={960}/>);
