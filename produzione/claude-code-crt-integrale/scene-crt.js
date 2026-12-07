function crtPanel() {
  const signal=document.createElement('canvas');
  signal.width=W;signal.height=H;
  const view=document.createElement('canvas');
  view.width=W;view.height=H;
  let filter;
  try { filter=makeCRT(view); } catch {}
  return (t,scene,render)=>{
    const g=signal.getContext('2d');
    const a=filter?'#e70000':'#ffc16e';
    const b=filter?'#00b800':'#a9e2ff';
    g.fillStyle='#000';g.fillRect(0,0,W,H);
    const label=(value,x,y,size=24,ink=a,opacity=1)=>{
      g.globalAlpha=opacity;
      g.font='700 '+size+'px "Courier New",monospace';
      g.fillStyle=ink;
      g.fillText(value,x,y);
      g.globalAlpha=1;
    };
    const path=(points,ink=a,alpha=1)=>{
      g.globalAlpha=alpha;g.strokeStyle=ink;g.lineWidth=2;
      g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.globalAlpha=1;
    };
    const p=i=>beat(t,scene,i,500);
    render({g,label,path,p,a,b,t,s:scene});
    if(filter){
      filter.render(signal,Math.floor(t/33.333),{power:1,scan:.19,glow:.34,noiseA:.009,flick:0,zoom:1.03});
      ctx.drawImage(view,0,0,W,H);
    }else{
      ctx.drawImage(signal,0,0,W,H);
      for(let y=0;y<H;y+=3)rect(0,y,W,1,'rgba(0,0,0,.14)');
    }
  };
}
let crtScenes;
function useCrt(ms,s,draw){
  if(!crtScenes)crtScenes=crtPanel();
  crtScenes(ms,s,draw);
}
function shot1(ms,s){
  useCrt(ms,s,({label,path,p,a,b})=>{
    label('01   CHAT / PROGETTO',60,145,26);
    label('> domanda',60,255,35);
    label('< risposta',60,327,35,a,p(0));
    label('... poi continui tu',60,390,25,a,p(1));
    const enter=p(2);
    const extent=128+174*enter;
    path([[72,526],[extent,526]],b,enter);
    label('> apri progetto',58,506,29,b,enter);
    const files=['+ index.html','+ styles.css','+ script.js'];
    files.forEach((name,i)=>{
      const branch=clamp(enter*1.5-i*.2), y=590+61*i;
      path([[110,526],[110,y],[145,y]],b,branch);
      label(name,160,y+7,29,b,branch);
    });
    label('STATO: FILE CONNESSI',60,785,20,b,p(3));
  });
}
function shot2(ms,s){
  useCrt(ms,s,({label,path,p,a,b,t})=>{
    const formed=p(3);
    label('02   COSTRUISCI UNA PAGINA',60,258,24);
    const move=(p(1)-formed)*26;
    ['<main>','<article>','</main>'].forEach((name,i)=>{
      const x=69+move*i,y=364+75*i;
      label(name,x,y,38,i===1?b:a,p(0));
      path([[x,y+14],[476-move*i,y+14]],i===1?b:a,p(0)*.55);
    });
    const scan=60+420*p(2);
    path([[scan,315],[scan,580]],b,p(2)*(1-formed)*.88);
    if(formed){
      path([[62,619],[475,619],[475,795],[62,795],[62,619]],b,formed);
      label('PAGINA ATTIVA',82,669,29,b,formed);
      label('[ INDIETRO ]   [ AVANTI ]',82,744,21,b,formed);
    }
  });
}
function shot3(ms,s){
  useCrt(ms,s,({g,label,path,p,a,b,t,s})=>{
    label('03   OLTRE IL CODICE',60,152,26);
    label('> integra strumenti',60,263,30,b,p(1));
    const roll=p(2), offset=(t-s.from)*.016*roll%108;
    g.save();g.beginPath();g.rect(51,320,438,344);g.clip();
    for(let i=-1;i<6;i++){
      const x=56+108*i-offset, y=382+Math.sin(i*.9)*11;
      label('+------+',x,y,19,a,.45+roll*.55);
      label('|  /\\  |',x,y+24,19,a,.45+roll*.55);
      label('| /__\\ |',x,y+48,19,b,.35+roll*.65);
      label('+------+',x,y+72,19,a,.45+roll*.55);
      path([[x,y+84],[x+91,y+84]],a,.4);
    }
    g.restore();
    label('MATERIALI  /  VIDEO',60,557,28,b,roll);
    if(p(3)){
      path([[56,622],[485,622],[485,732],[56,732],[56,622]],b,p(3));
      label('[ PERMESSI ]',75,688,35,b,p(3));
    }
  });
}
function shot4(ms,s){
  useCrt(ms,s,({label,path,p,a,b})=>{
    label('04   DISTRIBUISCI IL LAVORO',60,235,23);
    label('> compito',60,334,38);
    const tasks=['ricerca','scrittura','grafica','revisione'];
    const states=[p(1),p(2),p(2),p(3)];
    tasks.forEach((name,i)=>{
      const y=437+88*i, active=states[i];
      path([[78,351],[78,y],[131+26*active,y]],active?b:a,.36+active*.64);
      label((active>.7?'[x] ':'[ ] ')+name,165,y+9,30,active?b:a,.56+active*.44);
    });
  });
}
function shot5(ms,s){
  useCrt(ms,s,({label,path,p,a,b,t})=>{
    label('05   CONTROLLA IL RISULTATO',60,152,26);
    const fix=p(2), glitch=p(0)*(1-fix);
    label('--- risultato',60+7*glitch*Math.sin(t*.025),341,33,a);
    label('-  risposta errata',60+14*glitch*Math.sin(t*.034),410,28,a,p(0)*(1-fix*.78));
    label('+  risposta rivista',60,486,28,b,fix);
    const meter=418-246*p(1);
    path([[60,588],[478,588]],a,.25);
    path([[60,588],[60+meter,588]],a);
    label('RISORSE DEL PIANO',60,637,24,a,p(1));
    label('> VALUTA LE ALTERNATIVE',60,747,23,b,p(3));
  });
}
function shot6(ms,s){
  useCrt(ms,s,({label,path,p,a,b,t})=>{
    const fade=clamp((86710-t)/615);
    label('06   PROVA SUL CAMPO',60,241,27,a,fade);
    label('MIGLIORE?',60,377,67,a,fade*(1-p(1)*.6));
    label('> CONFRONTA',60,452,32,b,p(1)*fade);
    ['TEMPO','COSTI','QUALITÀ'].forEach((name,i)=>{
      const progress=clamp(p(2)*1.4-i*.19);
      const y=534+i*70;
      path([[62,y],[62+414*progress,y]],b,progress*.45*fade);
      label(name,64,y+32,30,b,progress*fade);
    });
    label('FUNZIONA PER TE?',60,810,36,b,p(3)*fade);
  });
}
