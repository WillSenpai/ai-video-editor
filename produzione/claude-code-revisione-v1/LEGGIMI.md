# Claude Code — revisione v1

Stato: **DA REVISIONARE**. William non ha ancora approvato questa versione per esportare video o progetto.

Apri `index.html` in un browser locale. Contiene le sette scene con immagini di inizio, sviluppo e finale, 87 componenti visivi separati, 67 sottotitoli, 235 parole della trascrizione originale, 328 parole a schermo, la traccia vocale e sei transizioni. I pulsanti «Isola» ricostruiscono un componente dal sorgente locale; il supporto dipende dal visualizzatore. Il player consulta soltanto il video già esistente, senza nuovi render.

Ogni elemento ha un codice e campi per proporre testo, intervallo temporale e modifica. «Salva le note di revisione» salva soltanto le richieste in JSON, da consegnare in chat; non applica modifiche alla composizione e non approva alcuna esportazione. Conserva quel file prima di chiudere se il browser non può mantenere la bozza.

I CSV sono disponibili anche senza interfaccia: `trascrizione-parole.csv`, `sottotitoli.csv`, `parole-a-schermo.csv`. `storyboard.json` contiene l'inventario completo e le impronte dei sorgenti. `approvazione.json` registra lo stato in attesa, non un consenso.

## Verifiche e limiti

- Verificati conteggi, ID univoci, intervalli entro la durata, disponibilità delle immagini e impronte dei sorgenti. Verificata la sintassi JavaScript.
- Verifica indipendente: le 235 parole e i loro tempi coincidono con il JSON ASR; intercettate tutte le 34 chiamate di animazione del sorgente corrente. Corretti riconoscimento errato del movimento verticale e selettori non univoci.
- Sono segnalati 46 possibili problemi automatici fra sovrapposizioni e durata dei sottotitoli. Sono punti da revisionare, non correzioni già applicate.
- Nessun ascolto umano o verifica percettiva di sincronizzazione svolto in questa revisione. Tempi della voce automatici, non precisione garantita al millisecondo. A 30 fps un fotogramma dura circa 33,333 ms.
- L'apertura automatica del file locale nel browser è stata bloccata dalla policy del browser. Interfaccia, riproduzione, isolamento dei componenti e download delle note non sono stati collaudati nel browser. Non è stato tentato un aggiramento del blocco.
- Non sono stati esportati nuovi video o pacchetti progetto. La registrazione non è stata inviata a servizi esterni.

Prima dell'esportazione: risolvere le osservazioni, ripresentare la versione corrente e ricevere l'approvazione finale esplicita di William. Ogni modifica successiva invalida il consenso; la procedura completa è in `../flusso-produzione/revisione-prima-export.md`.
