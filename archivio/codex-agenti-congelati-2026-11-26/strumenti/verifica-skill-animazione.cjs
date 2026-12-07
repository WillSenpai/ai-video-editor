const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const code=`import pathlib,tomllib,json,hashlib\nroot=pathlib.Path('/mnt/c/Users/William Casotto/AI Video Editor')\nrole=tomllib.loads((root/'.codex/agents/animazione_video.toml').read_text())\nassert role['name']=='animazione_video'\ntext=role['developer_instructions']\nchecks=[]\nfor name in ['motion-design','remotion-best-practices','gsap-timeline','kinetic-typography']:\n p=root/'.agents/skills'/name/'SKILL.md'\n q=pathlib.Path.home()/'.agents/skills'/name/'SKILL.md'\n assert p.read_bytes()==q.read_bytes()\n assert '.agents/skills/'+name+'/SKILL.md' in text\n checks.append({'skill':name,'project_and_global_match':True})\nfor p in ['stile.md','guida-stile-video.md','pipeline-video-v2.md','revisione-prima-export.md']:\n assert (root/'produzione/flusso-produzione'/p).is_file()\nprint(json.dumps({'toml_valid':True,'skills':checks,'pipeline_paths_valid':True}))\n`;
const r=spawnSync('wsl.exe',['-d','Ubuntu','-u','william','--','python3','-'],{input:code,encoding:'utf8',timeout:15000});
if(r.status!==0){console.error(r.stderr||r.stdout);process.exitCode=1;}else{
 const result=JSON.parse(r.stdout.trim());
 const p=path.join(root,'produzione/animazione-skills-verifica.json');
 const report=JSON.parse(fs.readFileSync(p));report.finalChecks=result;
 fs.writeFileSync(p,JSON.stringify(report,null,2));console.log(JSON.stringify(result,null,2));
}
