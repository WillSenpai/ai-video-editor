import React,{useLayoutEffect,useRef} from 'react';
import {AbsoluteFill,Audio,Composition,registerRoot,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import {SceneTransition} from './scene-transitions';
import * as T from 'three';
import {SVGLoader} from 'three/addons/loaders/SVGLoader.js';
import ClaudeCode from '@thesvg/react/claude-code';
import timelines from './timing.json';
import captions from './captions.json';

const {bounds,scenes}=timelines;
const cues=scenes.map(({cues})=>cues.map(c=>c.at));
const lanes=['lower-left','upper-left','lower-right','upper-right','lower-left','upper-left','lower-right'];
const topics=[[],['SCRIPT','STILI','PAGINA'],['Pagina web','Contenuto','Interazione','Anteprima'],['01   /   CODICE','02   /   MOTION','03   /   VIDEO','04   /   CONTROLLO'],['RICERCA','SCRITTURA','GRAFICA','REVISIONE'],[],['TEMPO','COSTI','QUALITÀ']];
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
   uniforms:{uTime:{value:0},uSweep:{value:0}},
   vertexShader:`
     uniform float uTime;
     uniform float uSweep;
     attribute float aSeed;
     varying float vAlpha;
     varying vec3 vColor;
     void main(){
       vec4 world=modelMatrix*vec4(position,1.);
       float threshold=clamp((2.4-world.y)/4.36,0.,1.);
       float release=smoothstep(-.025,.09,uSweep-threshold);
       float life=max(0.,uTime-(.12+threshold*.90));
       float dir=aSeed*6.283185;
       // Initially inherit the silhouette; later stream out in a damped lateral curl.
       float curl=(1.-exp(-1.25*life))*release;
       world.x+=curl*(cos(dir)*(1.22+.92*aSeed)+.64*life);
       world.y+=curl*(sin(dir)*.76+.38*life);
       world.z+=curl*(sin(dir*1.3)*.8+(aSeed-.5)*life*.54);
       vec4 vp=viewMatrix*world;
       vAlpha=release*(1.-smoothstep(1.03+aSeed*1.36,2.64+aSeed*1.04,life));
       vAlpha*=.56+.44*aSeed;
       vColor=mix(vec3(.97,.52,.32),vec3(.66,.79,1.),smoothstep(.26,1.40,life)*.72);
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
 const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(540,960,false);renderer.localClippingEnabled=true;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
 const world=new T.Scene(),cam=new T.PerspectiveCamera(37,540/960,.1,100);
 const sky=new T.HemisphereLight('#dedcff','#a45470',2.2);world.add(sky);
 const key=new T.DirectionalLight('#fff3e4',3.4),rim=new T.DirectionalLight('#a8aeff',2.5);
 key.position.set(-4,6,7);rim.position.set(5,4,-4);world.add(key,rim);
 const groups=scenes.map(()=>{const g=new T.Group();world.add(g);return g;});
 function mesh(g:T.BufferGeometry,col:string){
   return new T.Mesh(g,new T.MeshStandardMaterial({color:col,roughness:.29,metalness:.29}));
 }
 function box(w:number,h:number,d:number,col:string){return mesh(new T.BoxGeometry(w,h,d),col);}
 function card(g:T.Group,label:string,w:number,light:boolean,i=0){
   const p=new T.Group();g.add(p);
   const bg=light?'#fff0d9':'#23294d',fg=light?'#442c3d':'#efecff';
   p.add(box(w,.72,.10,bg));
   const c=document.createElement('canvas');c.width=512;c.height=170;
   const ctx=c.getContext('2d')!;
   ctx.fillStyle=bg;ctx.fillRect(0,0,512,170);ctx.fillStyle=fg;ctx.font='700 61px Arial';ctx.textBaseline='middle';
   ctx.fillText(label,25,60,458);ctx.globalAlpha=.3;ctx.fillRect(25,116,318+i*29,7);ctx.fillRect(25,138,222,6);
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
   const face=new T.Mesh(new T.PlaneGeometry(w*.94,.66),new T.MeshBasicMaterial({map:tex}));face.position.z=.052;p.add(face);return p;
 }
 function mark(g:T.Group){
   const p=new T.Group(),q=new T.Group();const plane=new T.Plane(v(0,-1,0),4);g.add(p);p.add(q);q.position.set(-12,-12.5,-.66);
   for(const path of new SVGLoader().parse(new XMLSerializer().serializeToString(brandSvg)).paths){
     for(const poly of SVGLoader.createShapes(path)){
       const body=mesh(new T.ExtrudeGeometry(poly,{depth:1.32,bevelEnabled:true,bevelThickness:.15,bevelSize:.14,bevelSegments:3}),'#'+path.color.getHexString());
       body.material.clippingPlanes=[plane];q.add(body);
     }
   }
   return {body:p,plane};
 }
 function tube(g:T.Group,path:T.CatmullRomCurve3,col:string,th=.035){
   const l=mesh(new T.TubeGeometry(path,48,th,8,false),col);g.add(l);return l;
 }
 const logo0=mark(groups[0]),dust=particleLogo(brandSvg);groups[0].add(dust);
 // Secondary strokes share their anchors with the authored camera shot but never enter caption lanes.
 const terminal=card(groups[1],'>  COMANDO',1.85,true);terminal.position.y=-2;
 const files=topics[1].map((label,i)=>{
   const u=i-1,path=new T.CatmullRomCurve3([v(0,-1.7,0),v(u*.8,-.86,.22),v(u*1.35,.22,-.12),v(u*1.43,1.37,0)]);
   const line=tube(groups[1],path,'#ec573f');const bead=mesh(new T.IcosahedronGeometry(.14,1),'#cc3c56');groups[1].add(bead);
   return {path,line,bead,tile:card(groups[1],label,1.16,true,i)};
 });
 const page=box(3.1,4.45,.14,'#414ba5');groups[2].add(page);
 const modules=topics[2].map((label,i)=>card(groups[2],label,2.7,true,i));
 const strip=Array.from({length:9},(_,i)=>{
   const tile=card(groups[3],topics[3][i%4],1.58,false,i%4);
   for(const y of [-.40,.4])for(let x=0;x<6;x++){const dot=box(.115,.05,.08,'#9996dc');dot.position.set((x-2.5)*.23,y,.05);tile.add(dot);}
   return tile;
 });
 const core=mesh(new T.IcosahedronGeometry(.67,1),'#fa7759');groups[4].add(core);
 const orbits=topics[4].map((label,i)=>{
   const ring=mesh(new T.TorusGeometry(1.55+i*.17,.026,10,72),'#e76d58');groups[4].add(ring);
   return {ring,tile:card(groups[4],label,1.52,true,i)};
 });
 const signal=(amp:number,z:number)=>new T.CatmullRomCurve3(Array.from({length:45},(_,i)=>v(Math.sin(i*.72)*(.14+amp*Math.exp(-((i-22)**2)/48)),i/44*5-2.5,z)));
 const bad=signal(1.35,0),good=signal(.27,.15);
 const noisy=tube(groups[5],bad,'#ff6987',.046),clean=tube(groups[5],good,'#b1aaff',.049);
 const pulse=mesh(new T.SphereGeometry(.16,16,12),'#fff0db');groups[5].add(pulse);
 const ratings=topics[6].map((label,i)=>card(groups[6],label,1.65,false,i));
 return {renderer,world,cam,key,rim,sky,groups,logo0,dust,terminal,files,page,modules,strip,core,orbits,bad,good,noisy,clean,pulse,ratings};
}
type Rig=ReturnType<typeof setup>;
function show(r:Rig,s:number,ms:number){
 const t=(ms-bounds[s])/1000,b=cues[s],q=(i:number,len=700)=>e((ms-b[i])/len);
 const {background:bg,accent,key,exposure,shadow}=scenes[s].grade;
 r.world.background=new T.Color(bg);r.world.fog=new T.FogExp2(bg,.038);
 r.renderer.toneMappingExposure=exposure;
 r.sky.groundColor.set(shadow);r.rim.color.set(accent);r.key.color.set(key);
 r.key.position.z=6+2*Math.sin(t*.52);
 r.groups.forEach((g,i)=>g.visible=s===i);
 const cameraBeat=s===0?b[2]:s===6?b[2]:b[1];
 const push=sm((ms-cameraBeat)/300)*(1-sm((ms-cameraBeat-940)/620));
 const d=12.65-1.63*push;
 const az=[-.38,.26,-.34,.06,-.24,.36,-.31][s]+.20*Math.sin(t*.96)+push*.19;
 const top=lanes[s].startsWith('upper');
 r.cam.position.set(d*Math.sin(az),.27+.38*Math.sin(t*.70),d*Math.cos(az));
 r.cam.lookAt(0,0,0);r.cam.setViewOffset(540,960,0,top?-83:72,540,960);r.cam.fov=40;r.cam.updateProjectionMatrix();
 if(s===0){
   const m=r.logo0,l=m.body,build=e((ms-b[0])/680),disperse=sm((ms-b[3])/1120);
   const sz=.166*Math.max(.001,build);
   l.scale.set(sz,-sz,sz);l.position.set(0,.52,0);
   l.visible=build>0&&disperse<1;
   l.rotation.set(-.17+.08*Math.sin(t*.75),-.47+build*.69+.21*Math.sin(t*.83),.04*Math.sin(t*.65));
   m.plane.constant=mix(2.4,-1.96,disperse);
   const dustTime=(ms-b[3])/1000;
   r.dust.visible=dustTime>=0&&dustTime<4.7;
   r.dust.position.copy(l.position);r.dust.scale.copy(l.scale);r.dust.rotation.copy(l.rotation);
   r.dust.material.uniforms.uTime.value=dustTime;
   r.dust.material.uniforms.uSweep.value=disperse;
 }
 if(s===6)r.ratings.forEach((p,i)=>{
   const enter=q(2+i,380),leave=q(5,310);
   p.position.set(0,-.63-i*.70+(1-enter)*-.52,.55);
   p.rotation.y=(1-enter)*-.8+.12*Math.sin(t*.7+i);
   p.scale.setScalar(Math.max(.001,enter*(1-leave)));p.visible=enter>0&&leave<.99;
 });
 if(s===1){
   r.terminal.rotation.set(-.13,.21*Math.sin(t*.58),.055*Math.cos(t));
   r.terminal.scale.setScalar(.73+.27*q(0)+.12*Math.sin(Math.PI*q(1)));
   r.files.forEach(({path,line,bead,tile},i)=>{
     const arrive=b[3]+i*105;
     const p=sm((ms-b[2])/(arrive-b[2])),f=e((ms-arrive)/400),finish=q(3,780);
     line.geometry.setDrawRange(0,Math.floor(p*48)*48);line.visible=p>0;
     bead.position.copy(path.getPoint(p));bead.visible=p>0&&p<1;bead.scale.setScalar(.8+.25*Math.sin(t*7));
     tile.position.copy(path.getPoint(1));tile.position.y+=.35-(1-f)*.46;
     tile.rotation.set(0,(i-1)*-.38+finish*.23,.06*(i-1));tile.scale.setScalar(Math.max(.001,f));tile.visible=f>0;
   });
 }
 if(s===2){
   const back=q(1,1000),result=q(3,950);
   r.page.position.set(0,-.63*(1-back),-.2);
   r.page.scale.set(1,Math.max(.016,back),1);r.page.visible=back>0;
   r.groups[2].rotation.set(-.15*(1-result),.32*(1-result)+.10*Math.sin(t*.67),-.09*(1-back));
   r.modules.forEach((o,i)=>{
     const p=q(i,i===0?560:780);
     o.position.set((1-p)*(i%2===0?-2.6:2.6),1.61-i*1.07,.08+.9*(1-p));o.rotation.y=(1-p)*-.91;
     o.scale.setScalar(Math.max(.001,p));o.visible=p>0;
   });
 }
 if(s===3){
   const bend=q(2,670),speed=t*.20+q(1,1100)*1.25+bend*.87+q(3,680)*.65;r.groups[3].rotation.set(.17,-.50+.61*bend,.56-.31*bend);
   r.strip.forEach((o,i)=>{
      const x=((i*1.08-speed+15)%9.72)-4.86;
      o.position.set(x,Math.sin(x*.73)*1.17,Math.cos(x*.68)*.97);
      o.rotation.set(0,Math.sin(x*.68)*.55,Math.cos(x*.73)*.48);
      const p=sm((4.86-Math.abs(x))/.46)*e((ms-b[0]-i*46)/500);
      o.scale.setScalar(Math.max(.001,p));o.visible=p>.003;
   });
 }
 if(s===4){
   r.core.rotation.set(t*.62,t*.95,t*.45);r.core.scale.setScalar(.79+.23*q(0,710));
   r.orbits.forEach(({ring,tile},i)=>{
      const a=t*.68+i*Math.PI/2+q(4)*.8,p=q(i+1,460);
      ring.rotation.set(.32+i*.24+Math.sin(t*.55)*.19,t*.24+i*.54,i*.71);ring.scale.setScalar(Math.max(.001,q(0,840)*(.63+.37*p)));ring.visible=ms>=b[0];
      tile.position.set(Math.cos(a)*1.47,Math.sin(a)*1.68,Math.sin(a+i)*.79);
      tile.rotation.set(.11*Math.sin(a),-.39*Math.cos(a),.19*Math.cos(a));
      tile.scale.setScalar(Math.max(.001,p*(.86+.14*Math.sin(a+i))));tile.visible=p>.006;
   });
 }
 if(s===5){
   const fix=q(2,900),end=q(3,830);
   r.noisy.visible=ms>=b[0]&&fix<.995;r.noisy.scale.x=Math.max(.001,1-fix);
   r.clean.visible=fix>.005;r.clean.geometry.setDrawRange(0,Math.floor(fix*48)*48);
   const speed=ms<b[2]?.10+.35*q(1,1300):mix(.43,.98,Math.max(fix*.62,end));
   r.pulse.visible=ms>=b[0];r.pulse.position.copy((fix>.18?r.good:r.bad).getPoint(speed));r.pulse.scale.setScalar(1+.18*Math.sin(t*4.8));
   r.groups[5].rotation.z=.47-.33*fix+.05*Math.sin(t);
 }
 r.renderer.render(r.world,r.cam);
}
type Stroke={d:string;progress:number;weight?:number;alpha?:number};
const curl=(x:number,y:number,d:number,lift:number)=>
  `M${(x-d*.26).toFixed(1)} ${(y+lift*.21).toFixed(1)} C${(x-d*.43).toFixed(1)} ${(y-lift).toFixed(1)} ${(x+d*.35).toFixed(1)} ${(y+lift).toFixed(1)} ${(x+d*.54).toFixed(1)} ${(y-lift*.13).toFixed(1)}`;
function vectorTraces(s:number,ms:number):Stroke[]{
 const a=cues[s],top=lanes[s].startsWith('upper'),y=top?571:410;
 const soft=(start:number,end:number,tail=520)=>e((ms-start)/210)*(1-sm((ms-end)/tail));
 const draw=(at:number,len=430)=>e((ms-at)/len);
 if(s===0)return [];
 if(s===6)return [0,1,2].map(i=>{
   const inMs=a[0]+i*140, shift=sm((ms-a[1])/890),end=a[2+i];
   const cx=146+122*i,x=270+(cx-270)*(1-shift),yy=y-26+i*12+shift*(i*44-49);
   return {d:`M${x-36-shift*45} ${yy}H${x+36+shift*45}`,progress:draw(inMs,880),weight:2.4+i*.4,alpha:soft(inMs,end-300,410)*.69};
 });
 if(s===1){
   const p=draw(a[2],1050),life=soft(a[2],a[3]+380);
   return [0,1,2].map(i=>({d:`M270 ${y+159} C270 ${y+92} ${120+i*150} ${y+52} ${103+i*166} ${y-64}`,progress:p,weight:i===1?2.3:1.7,alpha:life*.74}));
 }
 if(s===2)return [{d:`M161 ${y+162} H143 Q133 ${y+162} 133 ${y+150} V${y-120} Q133 ${y-134} 147 ${y-134} H385 Q400 ${y-134} 400 ${y-119} V${y+151} Q400 ${y+161} 389 ${y+161} H175`,progress:draw(a[3],560),weight:2.2,alpha:soft(a[3],a[3]+790)}];
 if(s===3)return [-1,1].map(i=>({d:curl(248,y+i*16,361,58+i*10),progress:draw(a[2],460),weight:2.2,alpha:soft(a[2],a[3]+480)}));
 if(s===4)return [1,2,3,4].map((j)=>({d:`M${332+j*10} ${y-22} C436 ${y-127} 344 ${y-187} 230 ${y-111} S105 ${y+101} 204 ${y+124} S415 ${y-21} ${332+j*10} ${y-22}`,progress:draw(a[j],360),weight:1.35+j*.20,alpha:soft(a[j],a[j]+360)*.73}));
 return [{d:`M270 ${y-167} C289 ${y-118} 242 ${y-68} 267 ${y-19} S287 ${y+67} 257 ${y+110} Q244 ${y+137} 268 ${y+154}`,progress:draw(a[2],900),weight:3,alpha:soft(a[2],a[3]+380)}];
}
function Materia(){
 const {fps}=useVideoConfig();
 const ms=useCurrentFrame()*1000/fps,s=Math.max(0,bounds.findIndex(n=>ms<n)-1);
 const ref=useRef<HTMLCanvasElement>(null),logo=useRef<SVGSVGElement>(null),rig=useRef<Rig|null>(null);
 useLayoutEffect(()=>{
   const r=setup(ref.current!,logo.current!);rig.current=r;
   return ()=>{const gs=new Set<T.BufferGeometry>();r.world.traverse(obj=>{if(obj instanceof T.Mesh||obj instanceof T.Points){gs.add(obj.geometry);for(const m of (Array.isArray(obj.material)?obj.material:[obj.material])){m.map?.dispose();m.dispose()}}});gs.forEach(g=>g.dispose());r.renderer.dispose();rig.current=null;};
 },[]);
 useLayoutEffect(()=>{if(rig.current)show(rig.current,s,ms)},[s,ms]);
 const lane=lanes[s],top=lane.startsWith('upper'),left=lane.endsWith('left');
 const caption=captions.find(c=>c.scene===s&&ms>=c.startMs&&ms<c.endMs);
 const {background,shadow,highlight}=scenes[s].grade;
 const title=(ms<650&&s===0)||(s===6&&ms>=cues[6][5]&&!caption);
 const word=(at:number)=>s===0?e((ms-at)/170):e((ms-cues[6][5])/180);
 const stroke=caption?e((ms-caption.startMs)/290):0;
 const traces=vectorTraces(s,ms);
 return <AbsoluteFill style={{background,overflow:'hidden',fontFamily:'"Segoe UI",Arial,sans-serif'}}>
   <Audio src={staticFile('voce-sfx-cue.m4a')}/>
   <ClaudeCode ref={logo} style={{display:'none'}} aria-hidden/>
   <canvas ref={ref} aria-label="Trasformazioni e oggetti in tre dimensioni" style={{width:'100%',height:'100%',maskImage:top?'linear-gradient(transparent 0 26%, #000 31%)':'linear-gradient(#000 0 69%, transparent 74%)'}}/>
   <AbsoluteFill aria-hidden style={{pointerEvents:'none',background:`radial-gradient(ellipse at 68% 27%, ${highlight}38, transparent 56%),radial-gradient(ellipse at 24% 74%,${shadow}4d,transparent 61%),radial-gradient(ellipse at 48% 48%,transparent 43%,#090c1c66 100%)`,mixBlendMode:'soft-light'}}/>
   <svg aria-hidden style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none',maskImage:top?'linear-gradient(transparent 0 26%, #000 31%)':'linear-gradient(#000 0 69%, transparent 74%)'}} viewBox="0 0 540 960" data-vector-traces>
      <defs><linearGradient id="ribbon" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor={highlight} stopOpacity={.24}/><stop offset=".39" stopColor={highlight}/><stop offset=".72" stopColor={scenes[s].grade.accent}/><stop offset="1" stopColor={scenes[s].grade.accent} stopOpacity={.25}/></linearGradient></defs>
      {traces.map((t,i)=><g key={i} opacity={t.alpha??1}>
        <path d={t.d} pathLength={1} strokeDasharray={1} strokeDashoffset={1-t.progress} stroke="url(#ribbon)" strokeWidth={(t.weight??2)*2.8} opacity={.18} fill="none" strokeLinecap="round"/>
        <path d={t.d} pathLength={1} strokeDasharray={1} strokeDashoffset={1-t.progress} stroke="url(#ribbon)" strokeWidth={t.weight??2} fill="none" strokeLinecap="round"/>
      </g>)}
   </svg>
   <SceneTransition ms={ms} fps={fps} bounds={bounds}/>
   {caption&&<div aria-label="Sottotitolo" data-caption={caption.text} data-lane={lane} style={{position:'absolute',width:414,...(left?{left:46}:{right:64}),...(top?{top:105}:{bottom:142}),textAlign:left?'left':'right',color:caption.color,fontSize:caption.size,fontWeight:720,lineHeight:1.12,letterSpacing:-.45,textShadow:'0 2px 12px #09090d',textWrap:'balance'}}>
     <span>{caption.text}</span>
     <svg aria-hidden width="54" height="11" viewBox="0 0 54 11" style={{display:'block',margin:left?'4px auto 0 0':'4px 0 0 auto'}}>
       <path d="M2 6H52" pathLength={1} strokeDasharray={1} strokeDashoffset={1-stroke} fill="none" stroke={caption.color} strokeWidth={2.5} strokeLinecap="round"/>
     </svg>
   </div>}
   {title&&<div aria-label="Claude Code" style={{position:'absolute',bottom:152,left:46,right:65,textAlign:'left',color:'#fff0e3',fontSize:53,fontWeight:850,letterSpacing:-2.2}}>
    {['Claude','Code'].map((w,i)=>{const a=word(cues[0][i]);return <span key={w} style={{display:'inline-block',opacity:a,margin:i?'0 0 0 11px':0,transform:'translateY('+(1-a)*18+'px)'}}>{w}</span>})}
   </div>}
 </AbsoluteFill>;
}
const Root=()=> <Composition id="ClaudeCodeMateriaTransizioni" component={Materia} durationInFrames={8671} fps={100} width={540} height={960}/>;
registerRoot(Root);
