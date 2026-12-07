import React,{useLayoutEffect,useRef} from 'react';
import * as T from 'three';
import {SVGLoader} from 'three/addons/loaders/SVGLoader.js';
import ClaudeCode from '@thesvg/react/claude-code';
import cueMap from './cue-map.json';
const {cues}=cueMap;

const cl=(n:number)=>Math.min(1,Math.max(0,n));
const e=(n:number)=>1-(1-cl(n))**3;
const sm=(n:number)=>{n=cl(n);return n*n*(3-2*n)};
const mix=(a:number,b:number,u:number)=>a+(b-a)*u;
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);

function particleLogo(svg:SVGSVGElement){
 // A flat triangulation includes the cut-out eyes. Sample triangles by area
 // so the density describes the actual SVG silhouette, not its viewBox.
 const triangles:{points:number[];limit:number}[]=[];
 let total=0;
 for(const path of new SVGLoader().parse(new XMLSerializer().serializeToString(svg)).paths){
   for(const shape of SVGLoader.createShapes(path)){
    const geometry=new T.ShapeGeometry(shape);
    const pos=geometry.getAttribute('position'),index=geometry.getIndex();
    const length=index?.count??pos.count;
    for(let i=0;i<length;i+=3){
      const ids=[i,i+1,i+2].map(j=>index?.getX(j)??j);
      const p=ids.flatMap(j=>[pos.getX(j),pos.getY(j)]);
      total+=Math.abs((p[2]-p[0])*(p[5]-p[1])-(p[4]-p[0])*(p[3]-p[1]))*.5;
      triangles.push({points:p,limit:total});
    }
    geometry.dispose();
   }
 }
 const count=880,positions=new Float32Array(count*3),seed=new Float32Array(count);
 let state=987654321;
 const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 for(let i=0;i<count;i++){
   const target=random()*total,{points:p}=triangles.find(t=>t.limit>=target)!;
   const dr=Math.sqrt(random()),v=random(),a=1-dr,b=dr*(1-v),c=dr*v;
   positions.set([a*p[0]+b*p[2]+c*p[4]-12,a*p[1]+b*p[3]+c*p[5]-12.5,(random()-.5)*1.32],i*3);
   seed[i]=random();
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(positions,3));
 geometry.setAttribute('aSeed',new T.BufferAttribute(seed,1));
 const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,depthTest:true,blending:T.NormalBlending,
   uniforms:{uTime:{value:0},uSweep:{value:0},uTop:{value:0},uHeight:{value:1}},
   vertexShader:`
     uniform float uTime;
     uniform float uSweep;
     uniform float uTop;
     uniform float uHeight;
     attribute float aSeed;
     varying float vAlpha;
     varying vec3 vColor;
     void main(){
       vec4 world=modelMatrix*vec4(position,1.);
       float threshold=clamp((uTop-world.y)/uHeight,0.,1.);
       float release=smoothstep(.0,.09,uSweep-threshold);
       float life=max(0.,uTime-(.12+threshold*.90));
       float dir=aSeed*6.283185;
       // Initially inherit the silhouette; later stream out in a damped lateral curl.
       float curl=(1.-exp(-1.25*life))*release;
       world.x+=curl*(cos(dir)*(1.22+.92*aSeed)+.64*life);
       world.y+=curl*(sin(dir)*.76+.38*life);
       world.z+=curl*(sin(dir*1.3)*.8+(aSeed-.5)*life*.54);
       vec4 vp=viewMatrix*world;
       vAlpha=release*((1.-smoothstep(1.03+aSeed*1.36,2.64+aSeed*1.04,life))*(1.-smoothstep(3.7,4.7,uTime)));
       vAlpha*=.56+.44*aSeed;
       vColor=mix(vec3(.97,.52,.32),vec3(1.,.84,.69),smoothstep(.26,1.40,life)*.72);
       gl_Position=projectionMatrix*vp;
       gl_PointSize=clamp((31.+28.*aSeed)/max(3.,-vp.z),1.6,6.5)*(1.-.28*smoothstep(.6,2.6,life));
     }`,
   fragmentShader:`
     varying float vAlpha;
     varying vec3 vColor;
     void main(){
       float d=length(gl_PointCoord-.5);
       float soft=(1.-smoothstep(.125,.49,d))*.82+(1.-smoothstep(.0,.20,d))*.18;
       gl_FragColor=vec4(vColor,soft*vAlpha);
     }`,
 });
 const points=new T.Points(geometry,material);
 points.frustumCulled=false;
 return points;
}
function setup(canvas:HTMLCanvasElement, brandSvg:SVGSVGElement){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
 renderer.setSize(540,960,false);renderer.localClippingEnabled=true;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
 const world=new T.Scene(),cam=new T.PerspectiveCamera(37,540/960,.1,100);
 const sky=new T.HemisphereLight('#fff0dc','#955739',2.2);world.add(sky);
 const key=new T.DirectionalLight('#fff3e4',3.4),rim=new T.DirectionalLight('#ffc798',2.5);
 key.position.set(-4,6,7);rim.position.set(5,4,-4);world.add(key,rim);
 const group=new T.Group();world.add(group);
 function mesh(g:T.BufferGeometry,col:string){
   return new T.Mesh(g,new T.MeshStandardMaterial({color:col,roughness:.29,metalness:.29}));
 }
 function mark(){
   const p=new T.Group(),q=new T.Group();const plane=new T.Plane(v(0,-1,0),4);group.add(p);p.add(q);q.position.set(-12,-12.5,-.66);
   for(const path of new SVGLoader().parse(new XMLSerializer().serializeToString(brandSvg)).paths){
     for(const poly of SVGLoader.createShapes(path)){
       const body=mesh(new T.ExtrudeGeometry(poly,{depth:1.32,bevelEnabled:true,bevelThickness:.15,bevelSize:.14,bevelSegments:3}),'#'+path.color.getHexString());
       body.material.clippingPlanes=[plane];q.add(body);
     }
   }
   return {body:p,plane};
 }
 const logo0=mark(),dust=particleLogo(brandSvg);group.add(dust);
 const bounds = new T.Box3();
 let measured = false;
 renderer.setClearColor(0x000000,0);
 renderer.toneMappingExposure=1.09;
 return {draw(ms: number){
  const entrance = e((ms - cues.claude.startMs) / (cues.question.startMs - cues.claude.startMs));
  const push = sm((ms - cues.question.startMs) / (cues.answer.startMs - cues.question.startMs));
  const distance = 13.9 - 1.1 * entrance - .95 * push;
  const azimuth = mix(-.27, -.08, entrance) + .12 * push;
  cam.position.set(distance * Math.sin(azimuth), mix(.83, .46, entrance), distance * Math.cos(azimuth));
  cam.lookAt(0, 0, 0);
  cam.setViewOffset(540, 960, 0, 86, 540, 960);
  cam.updateProjectionMatrix();

  const {body, plane} = logo0;
  const disperse = sm((ms - cues.answer.startMs) / 1120);
  const size = mix(.123, .158, entrance);
  body.scale.set(size, -size, size);
  body.position.set(0, .40 - .12 * entrance, 0);
  body.rotation.set(-.22 + .13 * entrance, -.39 + .51 * entrance, -.06 + .06 * entrance);
  body.visible = ms >= cues.claude.startMs && disperse < 1;
  if (!measured && ms >= cues.answer.startMs) {
    body.updateWorldMatrix(true, true);
    bounds.setFromObject(body, true);
    dust.material.uniforms.uTop.value = bounds.max.y;
    dust.material.uniforms.uHeight.value = bounds.max.y - bounds.min.y;
    measured = true;
  }
  plane.constant = ms < cues.answer.startMs ? 4 : mix(bounds.max.y, bounds.min.y, disperse);

  const dustTime = (ms - cues.answer.startMs) / 1000;
  dust.visible = dustTime >= 0 && dustTime < 4.7;
  dust.position.copy(body.position);
  dust.scale.copy(body.scale);
  dust.rotation.copy(body.rotation);
  dust.material.uniforms.uTime.value = dustTime;
  dust.material.uniforms.uSweep.value = disperse;
  renderer.render(world,cam);
 },dispose(){
  group.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.Points){o.geometry.dispose();o.material.dispose();}});
  renderer.dispose();
 }};
}
export function ParticleOpening({ms}: {ms: number}){
 const canvas=useRef<HTMLCanvasElement>(null),logo=useRef<SVGSVGElement>(null);
 const rig=useRef<ReturnType<typeof setup>|null>(null);
 useLayoutEffect(()=>{
  const instance=setup(canvas.current!,logo.current!);rig.current=instance;
  return ()=>{instance.dispose();rig.current=null;};
 },[]);
 useLayoutEffect(() => {rig.current?.draw(ms);}, [ms]);
 const meshVisible = ms >= cues.claude.startMs && ms < cues.answer.startMs + 1120;
 const particlesVisible = ms >= cues.answer.startMs && ms < cues.answer.startMs + 4700;
 return (
   <div data-element="s1-logo-canvas" style={{
     position: 'absolute', inset: '0 0 auto', height: 674,
     overflow: 'hidden', maskImage: 'linear-gradient(#000 91%, transparent)',
   }}>
     <span data-element="s1-logo" data-visible={meshVisible} hidden/>
     <span data-element="s1-particles" data-visible={particlesVisible} hidden/>
     <ClaudeCode ref={logo} style={{display: 'none'}} aria-hidden/>
     <canvas ref={canvas} aria-label="Logo Claude Code tridimensionale in dissoluzione"
       style={{display: 'block', width: '100%', height: 960,
         opacity: e((ms - cues.claude.startMs) / 220)}}/>
   </div>
 );
}
