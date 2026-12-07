import React from 'react';
import {AbsoluteFill, Audio, Composition, registerRoot, useCurrentFrame, useVideoConfig} from 'remotion';
import {OpeningMotion} from './opening-motion';
// Traccia già presente nella cartella V2: importata, non copiata. Si sente solo in Remotion Studio.
// @ts-ignore
import voice from '../claude-code-s1-motion-v2/voce-sfx-cue.m4a';

function SceneOne() {
  const {fps} = useVideoConfig();
  const ms = useCurrentFrame() * 1000 / fps;
  return (
    <AbsoluteFill data-s1-preview style={{overflow: 'hidden', background: '#100d17'}}>
      <Audio src={voice} endAt={923}/>
      <OpeningMotion ms={ms}/>
    </AbsoluteFill>
  );
}
registerRoot(() => <Composition id="ClaudeCodeS1MotionV3" component={SceneOne} durationInFrames={923} fps={100} width={540} height={960}/>);
