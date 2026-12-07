# Reel «Amazon regala la sua AI» — script v2 (02/12/2026): nuovo gancio «la più forte d'America, scaricabile gratis» (v1 in script-v1.md)

Angoli 1+2 scelti da William: cos'è un modello open-weight + perché Amazon lo regala.
Struttura del manuale Ariele (gancio-confronto, «Il motivo», «Facci caso», «Cioè», parte peggiore per ultima, commento con parola chiave).
Riferimento di partenza: clip CNBC (TikTok @cnbc, 02/12/2026) — solo come fonte, le sue immagini NON si usano.

## Testo da registrare

Amazon ha appena creato la AI aperta più forte d'America.
E invece di vendertela, te la regala: la puoi scaricare gratis, adesso, da internet.
Si chiama Ergo, scrive codice da sola, e dentro ha 1.100 miliardi di numeri.
Ma allora perché Amazon regala la sua AI più nuova, invece di fartela pagare?
Il motivo sta in due parole che quasi nessuno ha capito: open weight.

Facci caso: un'AI, dentro, è fatta solo di numeri, imparati durante l'addestramento, e questi numeri si chiamano pesi.
Di solito un'azienda se li tiene chiusi nei suoi server, e tu ci parli da fuori, come a uno sportello.
Qui invece te li danno: li scarichi, li modifichi, ci costruisci un prodotto e lo puoi pure vendere.
Cioè, con le altre AI ti prestano la macchina. Qui ti regalano il motore.

E perché proprio «d'America»? Perché la gara vera è con la Cina: le AI aperte più forti oggi sono cinesi.
Tanto che nei grafici di Amazon stessa un'AI cinese, Kimi, su alcuni test batte ancora Ergo.

E ora arriviamo alla parte più furba.
Quel motore pesa 626 gigabyte. Solo i file.
Il tuo computer non riesce neanche ad accenderlo: servono server enormi.
E chi affitta server di mestiere? Amazon.
Infatti la stessa AI te la vende già accesa sul suo cloud: un dollaro ogni milione di token che le mandi, tre per ogni milione che ti risponde.
Lo stesso giorno ha presentato anche un chip nuovo, il Trainium3SR, fatto apposta per far rispondere le AI più in fretta.
E se la rivendi come servizio e fatturi più di 20 milioni di dollari, devi firmare un accordo con Amazon.
Cioè: il motore è gratis, la benzina la vendono loro.

Quindi la prossima volta che una big tech ti regala qualcosa, chiediti chi ti vende la benzina.
Scrivi ERGO nei commenti e ti mando tutte le fonti.

## Fonti (verificate il 02/12/2026)

| Affermazione | Fonte |
|---|---|
| Ergo, presentato il 1/12/2026, open-weight, per «agentic coding» | Model card Hugging Face `Amazon-FMR/Ergo` (release date December 1, 2026); blog Amazon aboutamazon.com/amazon-ergo |
| 1,1 trilioni di parametri (55 miliardi attivi), contesto 1M token | Model card HF: «a 1.1 trillion parameter mixture-of-experts model with 55 billion active parameters» |
| Scaricabile, modificabile, uso commerciale gratuito | Model card HF: «free of charge. You can run, fine-tune, modify, and redistribute Ergo, and build it into commercial products» |
| Perché open-weight secondo Amazon | Blog Amazon: «open-weights put them in control of their AI, whether they want to run a model on their own hardware or customize it» |
| 626 GB (versione più leggera, MXFP4); 1,17 TB MXFP8; 2,22 TB BF16 | Model card HF |
| Bedrock: 1 $/milione token in ingresso, 3 $/milione in uscita, oltre 400 token/s | Model card HF |
| Soglia 20 milioni $ per chi lo rivende come servizio (Model as a Service) | LICENSE.md su HF, sezione 3 |
| «Prima tra i modelli open-weight USA in tutti e 7 i benchmark di coding» | Blog Amazon (dichiarazione di Amazon, benchmark auto-riportati) |
| Kimi K3.1 Pro batte Ergo su DeepSWE (77,9 vs 74,2) e Terminal-Bench | Tabelle di Amazon stesso (blog e model card) |
| Trainium3SR: nuovo chip per l'inferenza, presentato a re:Invent, in anteprima limitata | Data Center Knowledge, 01/12/2026, «AWS Fills AI Chip Gap with Trainium3SR» |

## Da sapere / da verificare
- «Le AI aperte più forti sono cinesi»: lo dice CNBC (Kate Rooney, «largely coming out of China»); Kimi (Moonshot AI) e GLM (Zhipu) sono cinesi. Amazon nelle sue pagine non lo dice esplicitamente.
- Il legame «Trainium3SR fa andare Ergo a 2.200 token/s» è comparso solo in un riassunto di ricerca, non nelle pagine lette: nello script il chip è citato senza quel numero. La model card dice solo che la modalità Turbo arriva a 2.200 token/s (anteprima limitata).
- «AWS Continuum» (visto nella clip CNBC): nessuna fonte trovata, escluso dallo script.
- «Il tuo computer non riesce ad accenderlo»: deduzione dalle dimensioni (626 GB contro 16-32 GB di memoria di un PC normale); Amazon non pubblica requisiti hardware.
