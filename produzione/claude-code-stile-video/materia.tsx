import React,{useLayoutEffect,useRef} from 'react';
import {AbsoluteFill,Audio,Composition,registerRoot,staticFile,useCurrentFrame} from 'remotion';
import * as T from 'three';
import {SVGLoader} from 'three/addons/loaders/SVGLoader.js';

const bounds=[0,9230,21850,35120,48335,60665,73925,86710];
const cues=[[120,310,650,3590],[10690,14110,14850,20210],[24050,26430,28230,30650],[35120,37420,41700,47055],[48335,57355,58215,59715],[62065,64245,66545,68685],[73925,76800,82500,85160]];
const topics=[[],['SCRIPT','STILI','PAGINA'],['Pagina web','Contenuto','Interazione','Anteprima'],['01   /   CODICE','02   /   MOTION','03   /   VIDEO','04   /   CONTROLLO'],['RICERCA','SCRITTURA','GRAFICA','REVISIONE'],[],['TEMPO','COSTO','QUALITÀ']];
const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 108"><path fill="#a6b1fc" fill-rule="evenodd" d="M14 0H156L170 14V94L156 108H14L0 94V14ZM18 17L17 18V90L18 91H152L153 90V18L152 17Z"/><path fill="#dbd6ff" fill-rule="evenodd" d="M50 30H120V38H135V59H127V68H114V79H103V68H96V78H85V68H79V78H68V68H61V79H50V68H42V59H35V38H50ZM59 43V52H67V43ZM103 43V52H111V43Z"/></svg>';
const colors=[['#141735','#b7a9ff'],['#f2dfc4','#ee503b'],['#d8d9fa','#5776ef'],['#111528','#9292ee'],['#f3dfc6','#ec7350'],['#191731','#f26b7d'],['#181b40','#b9acfd']];
const cl=(n:number)=>Math.min(1,Math.max(0,n));
const e=(n:number)=>1-(1-cl(n))**3;
const sm=(n:number)=>{n=cl(n);return n*n*(3-2*n)};
const mix=(a:number,b:number,u:number)=>a+(b-a)*u;
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);

function setup(canvas:HTMLCanvasElement){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(540,960,false);renderer.toneMapping=T.ACESFilmicToneMapping;
 const world=new T.Scene(),cam=new T.PerspectiveCamera(37,540/960,.1,100);
 const sky=new T.HemisphereLight('#dedcff','#a45470',2.2);world.add(sky);
 const key=new T.DirectionalLight('#fff3e4',3.4),rim=new T.DirectionalLight('#a8aeff',2.5);
 key.position.set(-4,6,7);rim.position.set(5,4,-4);world.add(key,rim);
 const groups=colors.map(()=>{const g=new T.Group();world.add(g);return g;});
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
   const p=new T.Group(),q=new T.Group();g.add(p);p.add(q);q.position.set(-85,-54,-5);
   for(const path of new SVGLoader().parse(svg).paths){
     for(const poly of SVGLoader.createShapes(path)){
       q.add(mesh(new T.ExtrudeGeometry(poly,{depth:10,bevelEnabled:true,bevelThickness:1.8,bevelSize:1.7,bevelSegments:3}),'#'+path.color.getHexString()));
     }
   }
   return p;
 }
 function tube(g:T.Group,path:T.CatmullRomCurve3,col:string,th=.035){
   const l=mesh(new T.TubeGeometry(path,48,th,8,false),col);g.add(l);return l;
 }
 const logo0=mark(groups[0]),logo6=mark(groups[6]), cloud=[0,6].map(s=>Array.from({length:162},(_,i)=>{
   const p=box(.13,.13,.13,i%4===0?'#ffab92':i%3===0?'#797af5':'#c5b3ff');groups[s].add(p);return p;
 }));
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
 return {renderer,world,cam,key,rim,groups,logo0,logo6,cloud,terminal,files,page,modules,strip,core,orbits,bad,good,noisy,clean,pulse,ratings};
}
type Rig=ReturnType<typeof setup>;
function show(r:Rig,s:number,ms:number){
 const t=(ms-bounds[s])/1000,b=cues[s],q=(i:number,len=700)=>e((ms-b[i])/len);
 const [bg,accent]=colors[s];r.world.background=new T.Color(bg);r.world.fog=new T.FogExp2(bg,.044);
 r.rim.color.set(accent);r.key.position.z=6+2*Math.sin(t*.52);
 r.groups.forEach((g,i)=>g.visible=s===i);
 const close=ms>=b[2]&&ms<b[2]+1020,d=close?9.3:11.7;
 const az=[-.34,.23,-.31,.04,-.17,.29,-.25][s]+.17*Math.sin(t*.86)+(close?.27:0);
 r.cam.position.set(d*Math.sin(az),.29+.35*Math.sin(t*.73),d*Math.cos(az));
 r.cam.lookAt(0,0,0);r.cam.fov=close?39:37;r.cam.updateProjectionMatrix();
 if(s===0||s===6){
   const first=s===0,l=first?r.logo0:r.logo6;
   const build=first?e((ms-100)/940):q(2,820), scatter=first?q(3,1020):0;
   const sz=(first?.025:.023)*Math.max(.0001,build)*(1-.40*scatter);
   l.scale.set(sz,-sz,sz);l.position.set(0,.52-.21*scatter,0);l.visible=build>0&&scatter<.98;
   l.rotation.set(-.17+.10*Math.sin(t*.75),-.47+build*.78+.29*Math.sin(t*.83),.055*Math.sin(t*.65));
   r.cloud[first?0:1].forEach((p,i)=>{
     const a=i*2.3999,rr=.58+((i*43)%103)/35,grid=sm(build-scatter);
     p.position.set(mix(Math.cos(a)*rr,(i%18-8.5)*.24,grid),mix(Math.sin(a)*rr,(Math.floor(i/18)-4)*.28+.5,grid),mix(Math.sin(i)*1.8,-.81,grid));
     p.rotation.set(t+i,t*.43+i,t*.6);
     p.scale.setScalar(Math.max(.07,1-build*.89,scatter*.77));p.visible=first?ms<6990||i%4===0:build<.91||i%3===0;
   });
   if(!first)r.ratings.forEach((p,i)=>{
     const enter=e((ms-(80700+i*660))/470),leave=q(3,330);
     p.position.set(0,-.63-i*.80+(1-enter)*-.62,.55);
     p.rotation.y=(1-enter)*-.8+.12*Math.sin(t*.7+i);
     p.scale.setScalar(Math.max(.001,enter*(1-leave)));p.visible=enter>0&&leave<.99;
   });
 }
 if(s===1){
   r.terminal.rotation.set(-.13,.21*Math.sin(t*.58),.055*Math.cos(t));
   r.terminal.scale.setScalar(.73+.27*q(0)+.12*Math.sin(Math.PI*q(1)));
   r.files.forEach(({path,line,bead,tile},i)=>{
     const p=e((ms-b[2]-i*105)/1370),f=e((ms-b[2]-i*105-1030)/460),finish=q(3,780);
     line.geometry.setDrawRange(0,Math.floor(p*48)*48);line.visible=p>0;
     bead.position.copy(path.getPoint(p));bead.visible=p>0&&p<1;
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
     const p=q(i,810);
     o.position.set((1-p)*(i%2===0?-2.6:2.6),1.61-i*1.07,.08+.9*(1-p));o.rotation.y=(1-p)*-.91;
     o.scale.setScalar(Math.max(.001,p));o.visible=p>0;
   });
 }
 if(s===3){
   const bend=q(2,900),speed=t*.55+bend*.51;r.groups[3].rotation.set(.17,-.50+.61*bend,.56-.31*bend);
   r.strip.forEach((o,i)=>{
      const x=((i*1.08-speed+15)%9.72)-4.86;
      o.position.set(x,Math.sin(x*.73)*1.17,Math.cos(x*.68)*.97);
      o.rotation.set(0,Math.sin(x*.68)*.55,Math.cos(x*.73)*.48);
      const p=sm((4.86-Math.abs(x))/.46)*e((ms-b[0]-i*46)/500);
      o.scale.setScalar(Math.max(.001,p));o.visible=p>.003;
   });
 }
 if(s===4){
   r.core.rotation.set(t*.62,t*.95,t*.45);
   r.orbits.forEach(({ring,tile},i)=>{
      const a=t*.74+i*Math.PI/2+q(3)*.8,p=q(i,775);
      ring.rotation.set(.32+i*.24+Math.sin(t*.55)*.19,t*.24+i*.54,i*.71);ring.scale.setScalar(.57+.43*p);
      tile.position.set(Math.cos(a)*1.47,Math.sin(a)*1.68,Math.sin(a+i)*.79);
      tile.rotation.set(.11*Math.sin(a),-.39*Math.cos(a),.19*Math.cos(a));
      tile.scale.setScalar(Math.max(.001,p*(.86+.14*Math.sin(a+i))));tile.visible=p>.006;
   });
 }
 if(s===5){
   const fix=q(2,900),end=q(3,830);
   r.noisy.visible=fix<.995;r.noisy.scale.x=Math.max(.001,1-fix);
   r.clean.visible=fix>.005;r.clean.geometry.setDrawRange(0,Math.floor(fix*48)*48);
   const speed=ms<b[2]?.10+.35*q(1,1300):mix(.43,.98,Math.max(fix*.62,end));
   r.pulse.position.copy((fix>.18?r.good:r.bad).getPoint(speed));r.pulse.scale.setScalar(1+.18*Math.sin(t*4.8));
   r.groups[5].rotation.z=.47-.33*fix+.05*Math.sin(t);
 }
 r.renderer.render(r.world,r.cam);
}
function Materia(){
 const ms=useCurrentFrame()*10,s=bounds.findIndex(n=>ms<n)-1;
 const ref=useRef<HTMLCanvasElement>(null),rig=useRef<Rig|null>(null);
 useLayoutEffect(()=>{
   const r=setup(ref.current!);rig.current=r;
   return ()=>{const gs=new Set<T.BufferGeometry>();r.world.traverse(obj=>{if(obj instanceof T.Mesh){gs.add(obj.geometry);for(const m of (Array.isArray(obj.material)?obj.material:[obj.material])){m.map?.dispose();m.dispose()}}});gs.forEach(g=>g.dispose());r.renderer.dispose();rig.current=null;};
 },[]);
 useLayoutEffect(()=>{if(rig.current&&s>=0)show(rig.current,s,ms)},[s,ms]);
 const word=(at:number)=>s===0?e((ms-at)/260)*(1-sm((ms-1260)/410)):0;
 const end=s===6?e((ms-85160)/383):0;
 return <AbsoluteFill style={{background:'#151637',overflow:'hidden',fontFamily:'Arial,sans-serif'}}>
   <Audio src={staticFile('voce-sfx-musica.m4a')}/>
   <canvas ref={ref} aria-label="Trasformazioni e oggetti in tre dimensioni" style={{width:'100%',height:'100%'}}/>
   {s===0&&ms<1670&&<div style={{position:'absolute',top:705,left:0,right:0,textAlign:'center',color:'#f7efff',fontSize:60,fontWeight:850,letterSpacing:-3}}>
    {['Claude','Code'].map((w,i)=>{const a=word(cues[0][i]);return <span key={w} style={{display:'inline-block',opacity:a,margin:i?'0 0 0 12px':0,transform:'translateY('+(1-a)*24+'px)'}}>{w}</span>})}
   </div>}
   {end>0&&<div style={{position:'absolute',top:711,left:0,right:0,textAlign:'center',color:'#f7efff',fontSize:58,fontWeight:850,letterSpacing:-3,opacity:end,transform:'translateY('+(1-end)*24+'px)'}}>Claude Code</div>}
 </AbsoluteFill>;
}
const Root=()=> <Composition id="ClaudeCodeMateria" component={Materia} durationInFrames={8671} fps={100} width={540} height={960}/>;
registerRoot(Root);
