let terminalCrt;
let terminalSignal;
let terminalPixels;
function drawTerminalSignal(ms,s) {
  if (!terminalPixels) {
    terminalPixels = document.createElement('canvas');
    terminalPixels.width = W;
    terminalPixels.height = H;
    terminalSignal = terminalPixels.getContext('2d');
    const screen = document.createElement('canvas');
    screen.width = terminalPixels.width;
    screen.height = terminalPixels.height;
    try {
      terminalCrt = { screen, ...makeCRT(screen) };
      canvas.dataset.crt='lemo-webgl2';
    } catch {
      canvas.dataset.crt='canvas-fallback';
    }
  }
  const g = terminalSignal, w = terminalPixels.width, h = terminalPixels.height;
  const camera = freefieldOpening.sampleMotion('cinema-video/moves/06', clamp((ms-650)/790));
  const rawScale = Number(camera.transform.match(/scale\(([^)]+)\)/)[1]);
  const scale = 1 + (rawScale-1)*.27;
  g.setTransform(1,0,0,1,0,0);
  g.fillStyle = '#000';
  g.fillRect(0,0,w,h);
  g.translate(w*.5,h*.5);
  g.scale(scale,scale);
  g.translate(-w*.5,-h*.5);
  g.textAlign='left';
  g.textBaseline='alphabetic';
  const writing=(value,x,y,size,alpha,secondary=false)=>{
    g.globalAlpha=alpha;
    g.fillStyle=terminalCrt?(secondary?'#00ac00':'#ea0000'):(secondary?'#a4d4ea':'#e9bc79');
    g.font='700 '+size+'px "Courier New",monospace';
    g.fillText(value,x,y);
  };
  const a = beat(ms,s,1,150), b = beat(ms,s,2,150), q = beat(ms,s,3,440), r = beat(ms,s,4,230);
  writing('> INTERROGAZIONE',66,188,21, .55+.30*q);
  writing('CLAUDE',64,304,81,a);
  writing('CODE',64,394,81,b);
  if (ms < s.elements[4][0]) {
    writing('È DAVVERO IL',66,494,34,q);
    writing('MIGLIORE?',66,553,55,q);
  } else {
    writing('DIPENDE.',66,540,66,r,true);
    writing('> DAL COMPITO',67,599,30,r,true);
  }
  // One terminal prompt branches into three project files on the answer.
  const reveal = clamp((ms - 460) / 580);
  const branch = clamp((ms - s.elements[4][0]) / 780);
  const phosphor = terminalCrt ? '#00ac00' : '#a4d4ea';
  const amber = terminalCrt ? '#ea0000' : '#e9bc79';
  g.save();
  g.translate(69, 706);
  g.globalAlpha = reveal;
  g.strokeStyle = amber;
  g.lineWidth = 3;
  g.strokeRect(0, -16, 53, 34);
  g.beginPath(); g.moveTo(13,-6); g.lineTo(21,1); g.lineTo(13,8);
  g.moveTo(26,8); g.lineTo(39,8); g.stroke();
  g.strokeStyle = phosphor;
  for (const [index, targetY] of [-30, 1, 32].entries()) {
    const progress = clamp((branch - index * .12) / .76);
    if (progress === 0) continue;
    g.globalAlpha = progress;
    const x = 53 + 269 * progress;
    const y = targetY * progress;
    g.beginPath();
    g.moveTo(53,1); g.lineTo(Math.min(163,x),1); g.lineTo(x,y);
    g.stroke();
    g.fillStyle = phosphor;
    g.fillRect(x - 3,y - 3,6,6);
    if (progress === 1) {
      g.strokeRect(322,targetY - 12,31,24);
      g.fillRect(330,targetY - 2,14,2);
    }
  }
  g.restore();
  g.globalAlpha=1;
  g.setTransform(1,0,0,1,0,0);
  if (terminalCrt) {
    terminalCrt.render(terminalPixels, Math.floor(ms/33.333), {
      power: clamp(ms/175), scan:.21, glow:.43, noiseA:.01, flick:.0, zoom:1.04
    });
    ctx.drawImage(terminalCrt.screen,0,0,W,H);
  } else {
    ctx.save();
    const power=clamp(ms/175);
    const visibleHeight=Math.max(1,h*power);
    ctx.beginPath();
    ctx.rect(0,(h-visibleHeight)/2,w,visibleHeight);
    ctx.clip();
    ctx.drawImage(terminalPixels,0,0,W,H);
    for(let y=0;y<h;y+=3)rect(0,y,w,1,'rgba(0,0,0,.18)');
    ctx.restore();
  }
}
function shot0(ms,s){
  rect(0,0,W,H,'#0b0906');
  drawTerminalSignal(ms,s);
}
