const captionLooks = [
  {font:'"Courier New", monospace', size:25, face:'#fff2d9', focus:'#ffce78', panel:'#110e09', rule:'#ba7d37'},
  {font:'system-ui, sans-serif', size:25, face:'#f1f9f6', focus:'#a5ead6', panel:'#112420', rule:'#4a8d80'},
  {font:'system-ui, sans-serif', size:25, face:'#fff3df', focus:'#ffd78c', panel:'#2a1c15', rule:'#b58657'},
  {font:'Georgia, serif', size:27, face:'#f8f0e8', focus:'#ffcca4', panel:'#2a1916', rule:'#b96f60'},
  {font:'system-ui, sans-serif', size:25, face:'#fff7e5', focus:'#ffe89b', panel:'#2a2418', rule:'#9d844e'},
  {font:'system-ui, sans-serif', size:25, face:'#fff1ed', focus:'#ffb9aa', panel:'#281718', rule:'#b46761'},
  {font:'Georgia, serif', size:27, face:'#faf7ee', focus:'#fbe17f', panel:'#1d1c17', rule:'#9f8c5d'},
];
function captions(ms) {
  const active = words.find(w=>w.from<=ms && ms<w.to);
  if(!active)return;
  const i = sceneAt(ms), scene = scenes[i];
  const local = words.filter(w=>w.from<scene.to && w.to>scene.from);
  const cursor = local.indexOf(active);
  if(cursor<0)return;
  const start=Math.floor(cursor/5)*5, group=local.slice(start,start+5);
  const look=captionLooks[i];
  const focus=i===0 && ms>=3590 ? '#bde9ff' : look.focus;
  const maxWidth=W-100;
  ctx.save();
  const fontsize=w=>w===active ? 700 : 500;
  const setFont=(word,size)=>{ctx.font=fontsize(word)+' '+size+'px '+look.font};
  const width=(word,size)=>{setFont(word,size);return ctx.measureText(word.text).width};
  // Measure all words at their emphasis weight to prevent layout shifts on the next syllable.
  const reserve=word=>{ctx.font='700 '+look.size+'px '+look.font;return ctx.measureText(word.text).width};
  const rows=[[]];
  let total=0;
  for(const word of group) {
    const space=rows.at(-1).length?10:0;
    const next=reserve(word);
    if(total+space+next>maxWidth && rows.at(-1).length){rows.push([]);total=0;}
    const list=rows.at(-1);
    list.push(word);
    total+=next+(list.length>1?10:0);
  }
  const rowHeight=look.size+8;
  const bottom=925, top=bottom-rows.length*rowHeight-18;
  rect(37,top,W-74,bottom-top,look.panel);
  rect(37,top,3,bottom-top,i===0&&ms>=3590?'#5f99b7':look.rule);
  ctx.textBaseline='alphabetic';
  ctx.textAlign='left';
  rows.forEach((row,n)=>{
    const plannedWidths=row.map(reserve);
    const planned=plannedWidths.reduce((a,b)=>a+b,0)+10*(row.length-1);
    const factor=Math.min(1,maxWidth/planned);
    let x=(W-planned*factor)/2;
    for(let j=0;j<row.length;j++){
      const word=row[j], size=look.size*factor, widthReserved=plannedWidths[j]*factor;
      const actual=width(word,size);
      ctx.fillStyle=word===active?focus:look.face;
      ctx.fillText(word.text,x+(widthReserved-actual)/2,top+look.size+8+n*rowHeight);
      x+=widthReserved+10*factor;
    }
  });
  ctx.restore();
}
