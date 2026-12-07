import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const local = (path) => fileURLToPath(new URL(path, import.meta.url));
const read = (path) => readFileSync(local(path), 'utf8').replace(/^\uFEFF/, '');
const json = (path) => JSON.parse(read(path));
let html = read('../claude-code-stile-video/storyboard.html');
const captions = json('./captions.json');
const timing = json('./timing.json');
const reasons = [
 ['Fa riconoscere il prodotto sul primo accento.', 'Chiude il nome sul secondo accento.', 'Lo stacco separa il titolo dalla domanda.', 'La scomposizione introduce una risposta condizionata dal compito.'],
 ['La struttura della chat introduce un punto di partenza familiare.', 'L’accento isola il momento in cui la chat risponde.', 'Il percorso mostra il passaggio da una risposta a un comando operativo.', 'Le schede rendono visibile dove arriva il comando.'],
 ['Mostra la pagina come insieme di parti modificabili.', 'Il supporto chiarisce su cosa si applica la modifica.', 'L’interazione associa il gesto al suo effetto sulla pagina.', 'L’anteprima offre un risultato da verificare.'],
 ['La pellicola introduce il passaggio dal codice al montaggio.', 'Il nastro colloca i materiali in una sequenza.', 'La prospettiva rende leggibili le parti animate.', 'La vista d’insieme mostra la sequenza che ne risulta.'],
 ['Le orbite separano ruoli diversi senza spezzare il flusso.', 'La ricerca avvia la sequenza dei compiti.', 'Il secondo accento distingue la scrittura dalla ricerca.', 'Il terzo accento rende riconoscibile il lavoro grafico.', 'L’ultima tappa separa la revisione dalla creazione.'],
 ['La distorsione rende percepibile che il risultato è errato.', 'Il rallentamento lascia tempo per leggere il limite.', 'Il cambio di tracciato visualizza l’effetto della correzione.', 'La deviazione mostra che esiste un altro percorso.'],
 ['Il campo di particelle apre il confronto finale.', 'La ricomposizione accompagna la risposta alla domanda.', 'Il primo accento evidenzia il tempo.', 'Il secondo accento evidenzia il costo.', 'Il terzo accento evidenzia la qualità.', 'La chiusura riporta la scelta al progetto dello spettatore.']
];
if(timing.bounds.length!==8||timing.scenes.length!==7||timing.bounds[0]!==0||timing.bounds[7]!==86710) throw new Error('Durata o numero scene non validi');
for(const [i,scene] of timing.scenes.entries()){
 const a=timing.bounds[i],b=timing.bounds[i+1];
 if(a>=b||!scene.cues.length||scene.cues.some((c,j)=>!Number.isInteger(c.at)||c.at<a||c.at>=b||Boolean(j&&c.at<scene.cues[j-1].at))) throw new Error('Cue fuori scena o fuori ordine: '+i);
}
for(const c of captions){
 if(!Number.isInteger(c.scene)||!Number.isInteger(c.startMs)||!Number.isInteger(c.endMs)||c.startMs<0||c.startMs>=c.endMs||c.startMs<timing.bounds[c.scene]||c.endMs>timing.bounds[c.scene+1]||!c.text?.trim()) throw new Error('Sottotitolo fuori scena: '+c.text);
}
const literal = (value) => JSON.stringify(value).replace(/</g, '\\u003c');
html = html
 .replaceAll('Claude Code · Materia','Claude Code · Materia SVG')
 .replace('http://localhost:3081/ClaudeCodeMateria','http://localhost:3082/ClaudeCodeMateriaSvg')
 .replace('http://localhost:3080/ClaudeCodeBroll','http://localhost:3081/ClaudeCodeMateria')
 .replace('Confronta con il montaggio precedente','Confronta con Materia')
 .replace(/Regia ispirata[^<]+/, 'Versione per rivedere accenti, SVG, sottotitoli e color grading. I tempi della voce provengono dalla trascrizione della registrazione montata; le stime ASR vanno riascoltate.')
 .replace('</style>', '.caption-list{display:grid;gap:8px}.caption-list button{text-align:left}.caption-sample{border:1px solid #718078;border-radius:6px;min-height:4rem;padding:12px;margin:10px 0;background:#101820}.caption-sample strong{display:block;line-height:1.12}.caption-map{position:relative;width:108px;height:192px;background:var(--grade,#111b29);border:1px solid #718078;border-radius:6px}.caption-map .region{position:absolute;inset:30% 7%;border:1px dashed #aeb5bf;border-radius:4px}.caption-map strong{position:absolute;max-width:85%;line-height:1.05}.caption-map [data-lane^="upper"]{top:9%}.caption-map [data-lane^="lower"]{bottom:12%}.caption-map [data-lane$="left"]{left:9%}.caption-map [data-lane$="right"]{right:9%;text-align:right}</style>')
 .replace('<h2>Trascrizione parola per parola</h2>',
   '<h2>Sottotitoli della scena</h2><p>Seleziona un sottotitolo per vedere testo, posizione, grandezza e colore, e ascoltare il tratto corrispondente. Per giudicare il rapporto con l’inquadratura, apri il timecode nell’anteprima.</p><div id="captionList" class="caption-list"></div><div id="captionSample" class="caption-sample" aria-live="polite"></div><h2>Trascrizione parola per parola</h2>')
 .replace('const words=segments', 'const captions='+literal(captions)+';\nconst timing='+literal(timing)+';\nconst reasons='+literal(reasons)+';\nconst words=segments')
 .replace('const $=id=>document.getElementById(id);', `const $=id=>document.getElementById(id);
 for(const [s,scene] of source.entries()){
  scene.from=timing.bounds[s];scene.to=timing.bounds[s+1];
  const patched=timing.scenes[s].cues;
  motives[s]=patched.map((cue,i)=>cue.why??reasons[s][i]??'Accento della composizione legato al passaggio indicato sulla timeline.');
  names[s]=patched.map(cue=>cue.label);
  scene.elements=patched.map(cue=>[cue.at]);
 }`)
 .replace('<p>Seleziona un sottotitolo', '<p>Estratti editoriali: la trascrizione completa resta nella tabella sotto. Seleziona un sottotitolo')
 .replace('<p id="why"></p>', '<p id="why"></p><p id="grade" class="muted"></p>')
 .replace(" $('words').replaceChildren();", " const g=timing.scenes[s].grade;$('grade').textContent='Grade: fondo '+g.background+' · accento '+g.accent+' · luce '+g.key+' · esposizione '+g.exposure;\n $('words').replaceChildren();")
 .replace(" $('words').replaceChildren();", " updateCaptions(s);\n $('words').replaceChildren();")
 .replace('function updateScene(){', `function updateCaptions(scene){
 const list=$('captionList'),sample=$('captionSample');list.replaceChildren();sample.replaceChildren();
 const relevant=captions.filter(c=>c.scene===scene);
 if(!relevant.length){add(sample,'p','Nessun sottotitolo editoriale in questa scena.');return;}
 const display=(c)=>{
  sample.replaceChildren();
  const text=add(sample,'strong',c.text);text.style.fontFamily=c.fontFamily??'Segoe UI, sans-serif';
  text.style.color=c.color;text.style.fontSize='clamp(1rem, 5vw, '+Math.max(24, Number(c.size))+'px)';
  add(sample,'p',fmt(c.startMs)+'–'+fmt(c.endMs)+' · posizione '+c.lane+' · '+c.size+' px · '+c.color);
  const map=add(sample,'div','');map.className='caption-map';map.style.setProperty('--grade',timing.scenes[scene].grade.background);
  add(map,'span','').className='region';
  const pin=add(map,'strong',c.text);pin.dataset.lane=c.lane;pin.style.color=c.color;pin.style.fontFamily=text.style.fontFamily;pin.style.fontSize=Math.round(c.size/5)+'px';
  map.setAttribute('aria-label','Schema della posizione del sottotitolo');
  const button=add(sample,'button','Ascolta il passaggio');button.onclick=()=>play(c.startMs,c.endMs);
 };
 relevant.forEach(c=>{const button=add(list,'button',fmt(c.startMs)+' · '+c.text);button.onclick=()=>display(c);});
 display(relevant[0]);
}
function updateScene(){`);
writeFileSync(local('./storyboard.html'),html);
