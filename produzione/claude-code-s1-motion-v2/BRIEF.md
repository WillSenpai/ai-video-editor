# Prima scena · motion V2

Durata 00:00.000–00:09.230, 540×960, 100 fps. Prova isolata, nessun render o export. Voce, mix e tempi invariati. S2–S7 restano nella produzione precedente.

Usare Motion Design di LottieFiles, Remotion Best Practices e GSAP Timeline di GreenSock. Remotion è l'unico orologio; GSAP in pausa e campionata sul frame. Niente preset o clock CSS.

Idea visiva: un'identità solida che perde consistenza alla risposta «dipende», poi energia dispersa che guida lo sguardo verso la domanda successiva. Sfondo a tutto fotogramma, profondità e movimento motivati, nessun pannello contenitore. Palette carbone, rame e avorio. Logo ufficiale Claude Code estruso da @thesvg/react; vera smaterializzazione in particelle dalla sagoma, nessun alone che ricostruisce il logo. Mantenerlo riconoscibile prima della dissoluzione. Camera coordinata: ingresso breve, assestamento, lento avvicinamento prima della dispersione; niente oscillazione arbitraria continua.

Cue originali: «Claude» 00:00.120 e «Code» 00:00.310, blocchi interi distinti. Domanda editoriale «È davvero la migliore IA?» 00:00.650–00:03.315. Risposta «Dipende da cosa devi farci.» 00:03.590–00:05.250: avvio dissoluzione 00:03.590, mesh assente entro 00:04.710, particelle completamente svanite entro 00:08.290. «Perché interessa a tante persone?» 00:05.550–00:08.195. I cue provengono dal montaggio esistente; sono stimati, non appena verificati all'ascolto.

Riservare zona inferiore alle caption, senza ripetere contemporaneamente domanda a titolo e sottotitolo. Posizione e dimensioni vanno verificate su telefono. La nuova versione deve mostrare coreografia più ricca della sola entrata del testo, con sfondo animato indipendente dalla leggibilità e logo legato ai cue.

Animazione possiede solo opening-motion.tsx, particle-opening.tsx, cue-map.json e nota-animazione.md in questa cartella. Non è sola nel progetto: non modificare file di altri reparti. Esportare OpeningMotion({ms:number}) senza Audio né registerRoot; il regista gestisce composition e audio. Gli elementi rilevanti devono avere data-element per poterli selezionare nello storyboard e controllare i fotogrammi. Prima del codice provare una query graphify secondo AGENTS; se bloccata documentare e proseguire. Nessuna nuova installazione o invio di file vocali.
