import React,{useLayoutEffect,useRef} from 'react';
import {AbsoluteFill,Audio,Composition,registerRoot,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import * as T from 'three';
import {SVGLoader} from 'three/addons/loaders/SVGLoader.js';
const terminalSvg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 108" role="img" aria-label="Claude Code, interpretazione editoriale tridimensionale della mascotte del terminale"><path fill="#8f5644" fill-rule="evenodd" d="M14 0H156L170 14V94L156 108H14L0 94V14ZM18 17L17 18V90L18 91H152L153 90V18L152 17Z"/><path fill="#fa9965" fill-rule="evenodd" d="M50 30H120V38H135V59H127V68H114V79H103V68H96V78H85V68H79V78H68V68H61V79H50V68H42V59H35V38H50ZM59 43V52H67V43ZM103 43V52H111V43Z"/></svg>';
import captions from '../claude-code-crt-integrale/caption.json';

const bounds=[0,9230,21850,35120,48335,60665,73925,86710];
const cues=[[120,310,650,3590],[10690,14110,14850,20210],[24050,26430,28230,30650],[35120,37420,41700,47055],[48335,57355,58215,59715],[62065,64245,66545,68685],[73925,76800,82500,85160]];
const headings=[['Claude','Code','È davvero il migliore?','Dipende dal compito'],['Una risposta','Il resto del lavoro','Apri il progetto','Modifica i file'],['Una pagina web','Modifica i file','Esegui i comandi','Controlla il risultato'],['Oltre il codice','Collega gli strumenti','Animazioni e video','Definisci i permessi'],['Dividi il lavoro','Ricerca','Scrittura e grafica','Revisione'],['Può sbagliare','Ci sono dei limiti','Correggi il risultato','Valuta le alternative'],['Il migliore in assoluto?','Dipende dal progetto','Tempo · Costo · Qualità','Funziona per te?']];
const labels=[['UI','LOGICA','STILE'],['PAGINA','SCRIPT','STILI'],['TESTATA','CONTENUTO','AZIONE'],['01','02','03','04'],['RICERCA','TESTO','GRAFICA','REVISIONE'],['INPUT','ERRORE','OUTPUT'],['TEMPO','COSTO','QUALITÀ']];
const hues=['#ffbb78','#8ee9d3','#f1cb80','#f7a17f','#96e2c4','#ffb584','#efcb8c'];
const cams=[[3,6,8],[-5,5,8],[3,4,9],[-5,5,7],[0,10,4],[5,4,7],[1,8,6]];
const ease=(x:number)=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
type Rig=ReturnType<typeof make>;
function plaque(text:string){
 const c=document.createElement('canvas');c.width=384;c.height=128; const a=c.getContext('2d')!;
 a.fillStyle='#141e23';a.fillRect(0,0,384,128);a.fillStyle='#efe3ce';a.textAlign='center';a.textBaseline='middle';a.font='bold 50px Arial';a.fillText(text,192,62,352);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
}
function make(el:HTMLCanvasElement,w:number,h:number){
 const renderer=new T.WebGLRenderer({canvas:el,antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(w,h,false);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;
 const world=new T.Scene();world.background=new T.Color('#10171f');world.fog=new T.FogExp2('#10171f',.023);
 const cam=new T.PerspectiveCamera(34,w/h,.1,100);
 world.add(new T.HemisphereLight('#bddefe','#743e28',2.1));
 const key=new T.DirectionalLight('#ffdfaf',4);key.position.set(-5,9,6);key.castShadow=true;key.shadow.mapSize.set(1024,1024);world.add(key);
 const rim=new T.DirectionalLight('#6bcfff',2.3);rim.position.set(4,5,-6);world.add(rim);
 const cube=(x:number,y:number,z:number,c:string)=>{const obj=new T.Mesh(new T.BoxGeometry(x,y,z),new T.MeshStandardMaterial({color:c,roughness:.36,metalness:.32}));obj.castShadow=true;obj.receiveShadow=true;return obj;};
 const floor=cube(45,.25,45,'#1b2931');floor.position.y=-.66;world.add(floor);
 const base=cube(6.2,.45,5.45,'#32414b');base.position.y=-.21;world.add(base);
 const grid=new T.GridHelper(5.7,16,'#526570','#3d5059');grid.position.y=.023;world.add(grid);
 const switchBase=cube(1.25,.29,.91,'#533b32');switchBase.position.set(0,.17,1.72);world.add(switchBase);
 const lever=cube(.89,.36,.58,'#dd8953');lever.position.set(0,.44,1.72);world.add(lever);
 const chipArray=labels.map((row,ix)=>row.map((str,j)=>{
   const g=new T.Group();const body=cube(1.46,.23,.94,'#405d66');g.add(body);
   if(ix===3){for(let d=-1;d<=1;d+=2)for(let f=0;f<6;f++){const hole=cube(.08,.018,.09,'#10171f');hole.position.set((f-2.5)*.2,.126,d*.405);g.add(hole);}}
   if(ix===4){const tower=cube(.36,.55,.31,'#26363d');tower.position.set(.47,.34,-.23);g.add(tower);}
   if(ix===6){const dial=new T.Mesh(new T.CylinderGeometry(.21,.21,.12,24),new T.MeshStandardMaterial({color:hues[ix],metalness:.65,roughness:.35}));dial.position.set(0,.16,.12);dial.castShadow=true;g.add(dial);}
   const top=new T.Mesh(new T.PlaneGeometry(1.26,.43), new T.MeshBasicMaterial({map:plaque(str)}));top.rotation.x=-Math.PI/2;top.position.set(0,.118,-.09);g.add(top);
   const led=cube(.72,.035,.077,hues[ix]);led.position.set(0,.127,.33);g.add(led);world.add(g);
   const rail=cube(.044,.035,4,'#879597');rail.position.y=.07;world.add(rail);
   const pulse=new T.Mesh(new T.SphereGeometry(.105,16,10),new T.MeshBasicMaterial({color:hues[ix]}));world.add(pulse);
   return {g,body,led,rail,pulse};
 }));
 const mark=new T.Group();
 new SVGLoader().parse(terminalSvg).paths.forEach((path)=>{
   for(const shape of SVGLoader.createShapes(path)){
     const obj=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:8,bevelEnabled:true,bevelThickness:1.5,bevelSize:1.5,bevelSegments:3}),new T.MeshStandardMaterial({color:path.color,metalness:.66,roughness:.28,emissive:'#6e2b11',emissiveIntensity:.43}));
     obj.castShadow=true;obj.receiveShadow=true;mark.add(obj);
   }
 });
 const inner=new T.Group();
 while(mark.children.length){const child=mark.children[0];mark.remove(child);inner.add(child);}
 inner.position.set(-85,-54,-4);mark.add(inner);mark.scale.set(.022,-.022,.022);world.add(mark);
 const accents=Array.from({length:30},(_,i)=>{const obj=cube(.05,.026,.14,'#9faea9');obj.position.set(-2.85+(i%15)*.405,.03,i<15?-2.49:2.49);world.add(obj);return obj;});
 return {renderer,world,cam,lever,chipArray,accents,mark,key,rim};
}
function draw(r:Rig,s:number,m:number){
 const {cam,world,lever}=r;
 const cut=ease((m-bounds[s])/1200);
 const t=(m-bounds[s])/1000, dur=(bounds[s+1]-bounds[s])/1000;
 const travel=ease(t/dur), [x,y,z]=cams[s];
 const trigger=[650,14850,26430,41700,54035,62065,82500][s];
 const [inMs,outMs]=[[650,1820],[14850,16300],[26430,28000],[41700,43200],[57355,58800],[66545,68100],[82500,84200]][s];
 const insert=m>=inMs&&m<outMs, a=ease((m-inMs)/(outMs-inMs));
 const entry=s!==0&&t<.75, e=ease(t/.75);
 const views=[
   [[-.98,1.95,4.9],[1.82,2.45,5.7],[0,1.5,-.15],[0,1.62,-.25],31],
   [[1.25,1.25,3.25],[-1.42,2.28,2.4],[0,.28,1.32],[-1.2,.29,-1.14],48],
   [[-.8,7.65,1.7],[.9,6.2,2.45],[0,.27,-.92],[0,.68,-1.09],35],
   [[-3.7,2.28,1.9],[3.1,3.15,2.1],[-.64,.27,-.88],[.7,.35,-1.02],42],
   [[-2.27,2.13,2.11],[2.38,2.8,1.3],[-1,.35,-.71],[1,.38,-1],46],
   [[-2.1,1.15,2.8],[1.2,2.35,3.2],[0,.51,-1.2],[0,.35,-1.2],38],
   [[1.55,2.1,3.2],[-3.4,7.45,7.8],[0,.28,-.1],[0,.24,-.32],40],
 ] as const;
 const at=(v:readonly number[])=>new T.Vector3(v[0],v[1],v[2]);
 const [p0,p1,l0,l1,fov]=views[s];
 const target=new T.Vector3(0,.2,-.35);
 if(insert){cam.position.copy(at(p0).lerp(at(p1),a));target.copy(at(l0).lerp(at(l1),a));cam.fov=fov;}
 else if(entry){cam.position.set(-1.75+e*1.8,1.15+e*.82,3.85-e*.75);target.set(0,.3,1.21-e*.65);cam.fov=42;}
 else {const angle=Math.atan2(x,z)+(travel-.5)*.88;const radius=Math.hypot(x,z)*(1.07-.22*travel);cam.position.set(radius*Math.sin(angle),y+Math.sin((travel+.1)*Math.PI)*.68-.72*travel,radius*Math.cos(angle));cam.fov=s===0?38:34;}
 cam.lookAt(target);cam.updateProjectionMatrix();
 r.mark.visible=s===0 && m<3590;
 const appear=ease((m-120)/410);
 r.mark.position.set((1-appear)*-.54,1.42+(1-appear)*-.45,-.33);
 r.mark.rotation.set(-.12+.09*Math.sin(t),-.49+ease(t/3.6)*.92,.045*Math.sin(t*2.4));
 r.mark.scale.set(.023*appear,-.023*appear,.023*appear);
 r.key.position.set(-5+Math.sin(t*.44)*1.8,9,6);
 r.rim.position.set(4,5,-6+Math.cos(t*.45)*2);
 const press=ease((m-trigger)/140)*(1-ease((m-trigger-330)/460));
 lever.position.y=.44-.21*press;
 r.chipArray.forEach((row,n)=>row.forEach(({g,body,led,rail,pulse},j)=>{
   g.visible=rail.visible=s===n;pulse.visible=false;if(s!==n)return;
   const delay=s===4?[0,3320,4180,5680][j]:j*280;
   const q=ease((m-trigger-delay)/760);
   let xx=(j-(row.length-1)/2)*(row.length===4?1.35:1.63),zz=-1.24,yy=.28;
   g.rotation.set(0,0,0);
   if(s===1&&m<14850){g.visible=j===0;rail.visible=false;xx=0;zz=-.87;yy=.26+ease((m-10690)/580)*.72;g.rotation.x=ease((m-10690)/520)*.81;}
   if(s===2){xx*=1-q;zz=-.92;yy=.25+j*.29*q;zz-=j*.22*q;const lift=ease((m-30650)/790);g.rotation.x=.83*lift;yy+=lift*(.46+j*.27);}
   if(s===3){xx=(j%2?1:-1)*.84;zz=-1.55+Math.floor(j/2)*1.1;yy+=.28*q;g.rotation.y=(j%2?-.14:.14)*(1-q);if(m>=47055){zz-=.28*ease((m-47055)/550);}}
   if(s===4){xx=(j%2?1:-1)*1.07;zz=-1.73+Math.floor(j/2)*1.15;}
   if(s===5&&j===1){const fix=ease((m-66545)/560);g.rotation.z=.22*q*(1-fix);yy+= .7*q*(1-fix);body.material.color.set(fix>.8?'#447268':q>.3?'#a44841':'#405d66');}else body.material.color.set(q>.9?'#44666a':'#405d66');
   if(s===6){zz=-.83+(j===1?-1.2:0);xx*=1.16;}
   const settle=ease((m-trigger-delay)/1120);
   const overshoot=Math.sin(Math.PI*2*settle)*Math.pow(1-settle,2);
   const signed=j%2?1:-1;
   const prep=ease((m-trigger-delay+180)/180)*(1-q);
   g.position.set(xx+signed*(overshoot*.44-prep*.12),yy+(1-ease(cut*1.4+j*.02))*.6+.46*Math.sin(Math.PI*q),zz+overshoot*.68);
   g.rotation.y+=signed*(.37*overshoot-.15*prep);
   led.material.emissive.set(hues[s]);led.material.emissiveIntensity=.12+q*.85;
   const from=new T.Vector3(0,.072,1.4),to=new T.Vector3(xx,.072,zz);
   const dir=to.clone().sub(from);rail.position.copy(from.clone().lerp(to,.5));rail.scale.z=dir.length()/4;
   rail.rotation.y=Math.atan2(dir.x,dir.z);
   pulse.visible=q>0&&q<1;pulse.position.copy(from.lerp(to,q));pulse.position.y=.2;
 }));
 r.renderer.render(world,cam);
}
function Bench(){
 const frame=useCurrentFrame();const {width,height}=useVideoConfig();const ms=frame*10;
 const s=Math.max(0,bounds.findIndex((t)=>ms<t)-1);
 const stage=cues[s].reduce((a,t,i)=>ms>=t?i:a,-1);
 const canvas=useRef<HTMLCanvasElement>(null);const rig=useRef<Rig|null>(null);
 useLayoutEffect(()=>{
   const r=make(canvas.current!,width,height);
   rig.current=r;
   return ()=>{r.world.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of (Array.isArray(o.material)?o.material:[o.material])){m.map?.dispose();m.dispose();}}});r.renderer.dispose();rig.current=null;};
 },[width,height]);
 useLayoutEffect(()=>{if(rig.current)draw(rig.current,s,ms);},[s,ms,stage]);
 const cap=captions.find(([a,b])=>ms>=Number(a)&&ms<Number(b));
 const title=s===0&&stage>=0&&stage<=2?'':headings[s][Math.max(0,stage)];
 const beatAt=stage>=0?cues[s][stage]:bounds[s];
 const titleIn=ease((ms-beatAt)/220);
 return <AbsoluteFill style={{background:'#10171f',color:'#fff0da',fontFamily:'Arial, sans-serif',overflow:'hidden'}}>
  <Audio src={staticFile('voce-sfx-musica.m4a')}/>
  <canvas ref={canvas} aria-label="Banco da lavoro 3D" style={{width:'100%',height:'100%'}}/>
  <AbsoluteFill style={{background:'linear-gradient(180deg,#070b14e8 0%,#070b1400 39%,#070b1400 68%,#070b14ec 100%)',pointerEvents:'none'}}/>
  <div style={{position:'absolute',left:46,right:46,top:72}}>
  <div style={{fontSize:17,letterSpacing:5,color:hues[s],fontWeight:700,marginBottom:22}}>CLAUDE CODE / {String(s+1).padStart(2,'0')}</div>
  {s===0&&stage<=2?<><div style={{fontSize:72,fontWeight:900,letterSpacing:-5}}><span style={{opacity:ease((ms-120)/190)}}>Claude</span>{' '}<span style={{opacity:ease((ms-310)/190)}}>Code</span></div>{stage===2&&<div style={{fontSize:38,fontWeight:700,marginTop:14}}>È davvero il migliore?</div>}</>:<div style={{transform:'translateX(0)',opacity:.35+.65*titleIn,fontSize:57,fontWeight:900,letterSpacing:-2.5,lineHeight:.99}}>{title}</div>}
  </div>
  {cap&&<div style={{position:'absolute',bottom:76,left:44,right:44,fontSize:22,lineHeight:1.28,textAlign:'center',fontWeight:600,textShadow:'0 2px 8px black'}}>{cap[2]}</div>}
 </AbsoluteFill>;
}
const Root=()=> <Composition id="ClaudeCodeBroll" component={Bench} durationInFrames={8671} fps={100} width={540} height={960}/>;
registerRoot(Root);
