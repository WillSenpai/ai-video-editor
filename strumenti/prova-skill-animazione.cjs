const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const reportFile=path.join(root,'produzione/animazione-skills-verifica.json');
const id='2714c771-6d25-4db5-8fe6-d022dbff1196';
const base='http://127.0.0.1:3101/api';
async function api(route,method='GET',data){
 const r=await fetch(base+route,{method,headers:{'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined});
 if(!r.ok)throw Error(`${r.status}: ${await r.text()}`);return r.json();
}
async function main(){
 const report=JSON.parse(fs.readFileSync(reportFile));
 if(process.argv.includes('--create')){
  if(report.smokeIssueId)throw Error('Smoke task already exists; inspect it, do not duplicate');
  const issue=await api('/companies/25ba55d9-1e63-4b9e-a0c2-586f16581337/issues','POST',{
   title:'Collaudo tre skill motion — sola lettura, nessun render',
   description:'Compito manuale autorizzato da William: collaudo del collegamento delle skill. Leggi AGENTS.md del tuo instructions bundle e le tre skill .agents/skills/motion-design/SKILL.md, .agents/skills/remotion-best-practices/SKILL.md, .agents/skills/gsap-timeline/SKILL.md. Non modificare sorgenti, video, audio, configurazioni o altri task; non delegare. Se serve graphify, prova una sola query e dichiara un eventuale blocco. Rispondi nel commento di questo task con i percorsi risolti e un principio concreto da ciascuna skill. Proponi poi soltanto una coreografia per due blocchi distinti CLAUDE e CODE, cue C1 00:00.120 e C2 00:00.310, più domanda da 00:00.650: tempi di ingresso, enfasi e permanenza, gerarchia, e pseudocodice Remotion useCurrentFrame/fps con GSAP paused e seek sul tempo locale. Non usare lettere animate singolarmente, preset, ScrollTrigger o clock autonomi. Descrivi le prove di seek avanti/indietro e di leggibilità su telefono. Non dichiarare ascolto o verifica visiva. Nessun render/export e nessuna registrazione vocale da leggere o inviare. Massimo 350 parole. Alla fine segna questo solo task completato.',
   assigneeAgentId:id,status:'todo',priority:'low',projectId:'8cafb010-4567-4b8b-8f72-76d7e3e47897'
  });
  report.smokeIssueId=issue.id;report.smokeIdentifier=issue.identifier;report.smokeStatus=issue.status;
  fs.writeFileSync(reportFile,JSON.stringify(report,null,2));
  console.log(JSON.stringify({id:issue.id,identifier:issue.identifier,status:issue.status}));return;
 }
 if(!report.smokeIssueId)throw Error('No smoke task');
 const issue=await api('/issues/'+report.smokeIssueId);
 const comments=await api('/issues/'+report.smokeIssueId+'/comments');
 const agent=await api('/agents/'+id);
 console.log(JSON.stringify({issueId:issue.id,status:issue.status,executionRunId:issue.executionRunId,agentStatus:agent.status,comments},null,2));
 if(issue.status==='done'){
  report.smokeStatus='done';report.smokeComments=comments;report.runsDispatched=1;
  fs.writeFileSync(reportFile,JSON.stringify(report,null,2));
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
