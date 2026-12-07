let editorialVisible=true;
const editorialLooks=[
  ['"Courier New", monospace','#fce7bb','#ffd795','#160e07',28,829,'left'],
  ['system-ui, sans-serif','#e8f7ff','#90d6fa','#0c1a21',28,850,'left'],
  ['"Courier New", monospace','#f1f8f8','#a9e2ff','#101d21',27,94,'left'],
  ['system-ui, sans-serif','#f4f3ef','#f7bd88','#251911',28,801,'center'],
  ['"Courier New", monospace','#fdeacc','#efcc8b','#181307',27,77,'left'],
  ['system-ui, sans-serif','#fff2e4','#ffc591','#26180f',28,818,'left'],
  ['Georgia, serif','#e9f7ff','#a9dfff','#0d1921',30,76,'center'],
];
function captions(ms){
  if(!editorialVisible)return;
  const cue=editorial.find(([from,to])=>ms>=from && ms<to);
  if(!cue)return;
  const [font,ink,accent,panel,size,top,alignment]=editorialLooks[sceneAt(ms)];
  const width=W-120;
  ctx.save();
  ctx.font='600 '+size+'px '+font;
  const lines=[];
  let value='';
  for(const word of cue[2].split(' ')){
    const next=value?value+' '+word:word;
    if(value && ctx.measureText(next).width>width){lines.push(value);value=word;}
    else value=next;
  }
  if(value)lines.push(value);
  const h=lines.length*(size+6)+24;
  const y=Math.min(top,H-29-h);
  rect(41,y,W-82,h,panel);
  if(alignment==='left')rect(41,y,3,h,accent);
  else rect(W/2-22,y,44,2,accent);
  ctx.textBaseline='alphabetic';
  ctx.textAlign=alignment;
  lines.forEach((line,index)=>{
    ctx.fillStyle=ink;
    ctx.fillText(line,alignment==='left'?60:W/2,y+size+9+index*(size+6));
  });
  ctx.restore();
}
