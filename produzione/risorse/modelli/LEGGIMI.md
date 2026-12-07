# Modelli 3D

## bmw-m3-g80/bmw_m3_competition_g80.glb
- «BMW M3 Competition G80» di Sloftm_Carz (https://sketchfab.com/SLBofficial), da https://sketchfab.com/3d-models/bmw-m3-competition-g80-0550ac4d2a3846b3bb75370eb8ef84c1
- Licenza: CC BY 4.0 (uso commerciale consentito, credito obbligatorio). Scaricato da William il 29/11/2026.
- Credito da mettere nel video o nella descrizione: «BMW M3 Competition G80» by Sloftm_Carz (sketchfab.com/SLBofficial), licensed under CC BY 4.0
- Marchio BMW: la licenza copre il modello 3D, non il marchio; non far sembrare BMW coinvolta o sponsor.
- Note tecniche: 1,63 milioni di facce, 93 parti, scala 0,06387 per la lunghezza reale (4,79 m). Materiali sistemati in strumenti/blender/auto_studio.py: vernice Material.001 in BMW Individual «Dravit Grey» metallizzato (base ≈ #5c5a52, metallo 0,8, scagliette Voronoi in bump, trasparente lucido), cerchi e montanti Material.004 (neri lucidi), tetto Material.021 (carbonio nero lucido).
- Pacchetto CFRP (29/11, richiesta di William): deflettori del paraurti anteriore (alette agli angoli e labbro basso), calotte degli specchietti, inserto del diffusore con le pinne e spoiler posteriore in fibra di carbonio procedurale (kb.materiale_carbonio, scala 2 perché le coordinate locali delle parti sono in cm). Le parti sono scelte per zona e materiale in auto_studio.py; VERIFICA_CFRP=1 le colora di rosso per controllarne la copertura.

## BMW Serie 3 (G20, 2023) · `bmw-serie3/bmw_serie3.glb`

- Fonte: «2023 bmw 3 series» di solid3DDD, https://sketchfab.com/3d-models/2023-bmw-3-series-82534fdddd7e46e4bdb202d6c1d3c0e7 (scaricato da William il 30/11/2026).
- Licenza: **CC BY 4.0** (dai metadati del GLB). Credito da mettere in descrizione: «"2023 bmw 3 series" by solid3DDD (sketchfab.com/solid3ddd), CC BY 4.0, modificato (vernice, studio)».
- 2,69 milioni di facce, muso verso -X (ruotato di +90° nella scena). Vernice: materiali `body_color` ed `exterior_body`, portati al Dravit Grey della M3 per il gancio del reel.
- Scena: `strumenti/blender/serie3_studio.py` → `bmw-serie3/bmw-serie3-studio.blend` (stesse luci e camere «anteriore» e «posteriore» della M3).
