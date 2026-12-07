// Configure only the Animazione role. No video rendering or recurring runs.
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const home = 'C:/Users/William Casotto';
const id = '2714c771-6d25-4db5-8fe6-d022dbff1196';
const base = `http://127.0.0.1:3101/api/agents/${id}`;
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
async function api(route, method='GET', data) {
 const response=await fetch(base+route,{method,headers:{'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined});
 if(!response.ok)throw new Error(`${method} ${route}: ${response.status} ${await response.text()}`);
 return response.json();
}
async function main(){
 const agent=await api('');
 if(agent.name!=='Animazione'||agent.adapterType!=='codex_local')throw Error('Unexpected agent');
 const entry=await api('/instructions-bundle/file?path=AGENTS.md');
 const stamp=new Date().toISOString().replace(/[:.]/g,'-');
 const backup=path.join(root,'produzione',`animazione-skills-backup-${stamp}`);
 fs.mkdirSync(backup,{recursive:true});
 fs.writeFileSync(path.join(backup,'paperclip-AGENTS.md'),entry.content);
 fs.writeFileSync(path.join(backup,'paperclip-agent.json'),JSON.stringify(agent,null,2));
 const toml=path.join(root,'.codex/agents/animazione_video.toml');
 fs.copyFileSync(toml,path.join(backup,'animazione_video.toml'));
 const sources={
  'motion-design':path.join(root,'.agents/skills/motion-design'),
  'remotion-best-practices':path.join(home,'.agents/skills/remotion-best-practices'),
  'gsap-timeline':path.join(home,'.agents/skills/gsap-timeline'),
  'kinetic-typography':path.join(root,'.agents/skills/kinetic-typography'),
 };
 const hashes={};
 for(const [name,source] of Object.entries(sources)){
  const skill=path.join(source,'SKILL.md');if(!fs.existsSync(skill))throw Error(`Missing ${skill}`);
  hashes[name]=sha(fs.readFileSync(skill));
  const target=path.join(root,'.agents/skills',name);
  if(path.resolve(source)!==path.resolve(target)){
   if(fs.existsSync(target))fs.cpSync(target,path.join(backup,name),{recursive:true});
   fs.cpSync(source,target,{recursive:true});
  }
 }
 const linuxRoot='/mnt/c/Users/William Casotto/AI Video Editor';
 const python=`import pathlib, shutil, json, hashlib\nroot=pathlib.Path(${JSON.stringify(linuxRoot)})\nbase=pathlib.Path.home()/'.agents/skills'\nbase.mkdir(parents=True,exist_ok=True)\nresults=[]\nfor name in ${JSON.stringify(Object.keys(sources))}:\n src=root/'.agents/skills'/name\n dst=base/name\n if dst.is_symlink() and dst.resolve()==src.resolve():\n  pass\n else:\n  if dst.exists() or dst.is_symlink():\n   previous=dst.with_name(name+'-before-${stamp}')\n   dst.rename(previous)\n  dst.symlink_to(src, target_is_directory=True)\n data=(dst/'SKILL.md').read_bytes()\n results.append({'name':name,'path':str(dst/'SKILL.md'),'readable':True,'sha256':hashlib.sha256(data).hexdigest()})\nprint(json.dumps(results))\n`;
 const wsl=spawnSync('wsl.exe',['-d','Ubuntu','-u','william','--','python3','-'],{input:python,encoding:'utf8',timeout:60000});
 if(wsl.status!==0)throw Error(wsl.stderr||wsl.stdout);
 const access=JSON.parse(wsl.stdout.trim());
 for(const skill of access)if(skill.sha256!==hashes[skill.name])throw Error('WSL hash mismatch');
 const tomlText=fs.readFileSync(toml,'utf8');
 const found=tomlText.match(/<!-- MOTION_SKILLS_START -->[\s\S]*?<!-- MOTION_SKILLS_END -->/);
 if(!found)throw Error('Blocco MOTION_SKILLS assente nel TOML: unica fonte di verita');
 const block='\n'+found[0]+'\n';
 const removeBlock=text=>text.replace(/\n?<!-- MOTION_SKILLS_START -->[\s\S]*?<!-- MOTION_SKILLS_END -->\n?/g,'');
 let content=removeBlock(entry.content);
 const fileNames=['stile.md','guida-stile-video.md','revisione-prima-export.md','pipeline-video-v2.md','repertorio-motion.md'];
 /* Idempotente: 'produzione/x.md' e' sottostringa di 'flusso-produzione/x.md', quindi senza lookbehind ogni esecuzione raddoppiava il percorso. */
 for(const name of fileNames)content=content.replace(new RegExp('(?<!flusso-)produzione/'+name.replace(/[.]/g,'\\.'),'g'),'produzione/flusso-produzione/'+name);
 content=content.replace(/(flusso-produzione\/)+/g,'flusso-produzione/');
 content=content.replace('C:/Users/William Casotto/.agents/skills/remotion-best-practices/SKILL.md','.agents/skills/remotion-best-practices/SKILL.md');
 content=content.replace(/Produzione corrente Claude Code:[^\n]*\n/,'Produzione corrente: usare il brief e gli artefatti della versione assegnata; nessuna versione è approvata implicitamente.\n');
 content=content.replace('scegli prima Lemo-Opuscar, adatta poi Freefield','valuta Lemo-Opuscar e Freefield come riferimenti facoltativi');
 content=content.trimEnd()+ '\n'+block;
 await api('/instructions-bundle/file','PUT',{path:'AGENTS.md',content,baseRevisionId:entry.revision.id});
 const after=await api('/instructions-bundle/file?path=AGENTS.md');
 if(after.content!==content)throw Error('Saved content mismatch');
 let local=removeBlock(fs.readFileSync(toml,'utf8'));
 const close=local.lastIndexOf('"""');if(close<0)throw Error('Invalid TOML');
 local=local.slice(0,close)+block+local.slice(close);
 fs.writeFileSync(toml,local);
 const report={agentId:id,backup:path.relative(root,backup),skillAccess:access,skillHashes:hashes,paperclipHash:after.contentHash,configurationVerified:true,runsDispatched:0};
 fs.writeFileSync(path.join(root,'produzione/animazione-skills-verifica.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify(report,null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
