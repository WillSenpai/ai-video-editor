import React from 'react';
import {AbsoluteFill, Audio, Composition, registerRoot, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {OpeningMotion} from './opening-motion';

function SceneOne(){
 const {fps}=useVideoConfig();
 const ms=useCurrentFrame()*1000/fps;
 return <AbsoluteFill data-s1-preview style={{overflow:'hidden',background:'#100d17'}}>
  <Audio src={staticFile('voce-sfx-cue.m4a')} endAt={923}/>
  <OpeningMotion ms={ms}/>
  {ms>=3590&&ms<5250&&<div data-element="s1-answer" style={{
   position:'absolute',left:64,right:64,top:746,textAlign:'center',color:'#f6f2e9',
   fontFamily:'Arial, sans-serif',fontSize:35,fontWeight:700,lineHeight:1.15,
   textShadow:'0 2px 12px #100d17',opacity:Math.min(1,(ms-3590)/160),
   transform:`translateY(${8*(1-Math.min(1,(ms-3590)/160))}px)`,
  }}>Dipende da cosa devi farci.</div>}
 </AbsoluteFill>;
}
registerRoot(()=> <Composition id="ClaudeCodeS1MotionV2" component={SceneOne} durationInFrames={923} fps={100} width={540} height={960}/>);
