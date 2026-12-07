"""Update the existing WSL team through its local API; never dispatch a run."""
import json, urllib.request, pathlib, datetime, re

base='http://127.0.0.1:3101/api'
root=pathlib.Path('/mnt/c/Users/William Casotto/AI Video Editor')
company_id='25ba55d9-1e63-4b9e-a0c2-586f16581337'
project_id='8cafb010-4567-4b8b-8f72-76d7e3e47897'
def api(method,path,data=None):
    req=urllib.request.Request(base+path,method=method,data=None if data is None else json.dumps(data,ensure_ascii=False).encode(),headers={'Content-Type':'application/json'})
    with urllib.request.urlopen(req,timeout=30) as result:return json.load(result)

agents=api('GET',f'/companies/{company_id}/agents')
assert len(agents)==6,'Unexpected team size; inspect before changing.'
project=api('GET',f'/projects/{project_id}')
assert project['name']=='AI Video Editor'
assert project['primaryWorkspace']['cwd']==str(root)
backup=root/'produzione'/('paperclip-backup-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S'))
backup.mkdir()
(backup/'project.json').write_text(json.dumps(project,ensure_ascii=False,indent=2))
block='''
<!-- WILLIAM_REVIEW_PIPELINE_START -->
## Pipeline aggiornata: revisione e consenso di William
Regola vincolante richiesta da William. Prima di qualunque render/esportazione video (anche bozze MP4) e prima di esportare o confezionare il progetto, leggere AGENTS.md del progetto e produzione/flusso-produzione/revisione-prima-export.md.
Preparare storyboard visuale completo e versionato: tutte le scene, componenti separati con ID, immagini iniziali/sviluppo/finali, animazioni e transizioni, audio, titoli, sottotitoli e trascrizione parola per parola con inizio/fine mm:ss.mmm. Tempi ASR stimati, non precisione al millisecondo verificata. Distinguere testo pronunciato, testo proposto e testo visibile.
William deve poter indicare modifiche a ogni componente e testo. Correggere, ripresentare la versione corrente e attendere il suo consenso finale esplicito per gli output richiesti. Registrare il consenso fedele e i file approvati; ogni modifica successiva invalida quel consenso. Nessun agente può approvare al suo posto. Non interpretare il completamento di un task come approvazione finale.
Prima del consenso si possono modificare sorgenti e creare storyboard HTML/immagini statiche; nessun nuovo file video o pacchetto progetto. Questa è una regola operativa, non un interblocco tecnico. Non avviare attività ricorrenti o consumare token senza compito assegnato.
La voce predefinita è la registrazione umana di William. Non generare voce sintetica né inviare registrazioni a terzi senza autorizzazione specifica. Seguire produzione/flusso-produzione/guida-stile-video.md e repertorio-motion.md: motion su misura, nessun obbligo di grafici, avatar o dissolvenze.
Produzione corrente Claude Code: produzione/claude-code-revisione-v1/index.html, LEGGIMI.md e approvazione.json. Stato DA REVISIONARE, non approvato. Consultare artefatti correnti e non l'intera cronologia; non duplicare risultati già verificati. L'utente può avviare il lavoro manualmente da Paperclip.
Regola motion obbligatoria per tutti i video: sincronizzare ingressi, enfasi e transizioni sulla trascrizione della registrazione effettiva. Ogni movimento ha un cue parola/concetto, ID e tempi inizio/fine; distinguere tempi ASR stimati da tempi verificati ascoltando. Claude e Code sono due blocchi tipografici distinti, animati in modo coordinato sulle rispettive parole. Per tutti gli elementi preservare gerarchia e leggibilità; niente movimenti arbitrari indipendenti dal parlato. Consultare produzione/flusso-produzione/guida-stile-video.md e produzione/flusso-produzione/revisione-prima-export.md aggiornati.
<!-- WILLIAM_REVIEW_PIPELINE_END -->
'''
results=[]
for agent in agents:
    aid=agent['id']
    entry=api('GET',f'/agents/{aid}/instructions-bundle/file?path=AGENTS.md')
    (backup/(aid+'-AGENTS.md')).write_text(entry['content'],encoding='utf-8')
    old=entry['content']
    cleaned=re.sub(r'\n?<!-- WILLIAM_REVIEW_PIPELINE_START -->.*?<!-- WILLIAM_REVIEW_PIPELINE_END -->\n?', '',old,flags=re.S)
    content=cleaned.rstrip()+'\n'+block
    if content!=old:
        api('PUT',f'/agents/{aid}/instructions-bundle/file',{'path':'AGENTS.md','content':content,'baseRevisionId':entry['revision']['id']})
    assert 'WILLIAM_REVIEW_PIPELINE_START' in api('GET',f'/agents/{aid}/instructions-bundle/file?path=AGENTS.md')['content']
    assert agent['runtimeConfig']['heartbeat']['enabled'] is False
    assert agent['adapterConfig']['dangerouslyBypassApprovalsAndSandbox'] is False
    results.append({'name':agent['name'],'instructions_updated':True,'automatic_runs':False})
description='''Produzione video con regista e cinque reparti specializzati. Voce umana registrata da William. Avvio del lavoro manuale, senza attività ricorrenti.
Pipeline: copione → registrazione → storyboard visuale completo con componenti separati e trascrizione parola per parola mm:ss.mmm → modifiche William → approvazione finale della versione corrente → esportazione video e progetto autorizzati.
Guida: produzione/flusso-produzione/revisione-prima-export.md. Produzione Claude Code: produzione/claude-code-revisione-v1/index.html, stato DA REVISIONARE. Nessuna autorizzazione all'esportazione già ricevuta.
Cartella Windows: C:/Users/William Casotto/AI Video Editor. Cartella Ubuntu: /mnt/c/Users/William Casotto/AI Video Editor.'''
api('PATCH',f'/projects/{project_id}',{'description':description})
assert 'DA REVISIONARE' in api('GET',f'/projects/{project_id}')['description']
report={'company_id':company_id,'project_id':project_id,'agents':results,'backup':str(backup),'runs_dispatched':0}
(root/'produzione/paperclip-configurazione.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(report,ensure_ascii=False))
