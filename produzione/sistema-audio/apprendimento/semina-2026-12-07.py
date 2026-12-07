"""Errori audio già documentati prima del registro (memorie e report fino al 07/12/2026). Si esegue una volta sola."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from audiosys import apprendimento as A  # noqa: E402

if (A.cartella() / "errori.jsonl").exists():
    sys.exit("registro già popolato: niente da fare")

E = [
    # --- voce registrata da William
    dict(data="2026-11-24", progetto="ore-libere", categoria="voce", sotto="sincronia", trovato_da="claude",
         descrizione="i tempi parola di whisper sbagliano di circa 0,3-0,5 s: caption e animazioni fuori tempo",
         correzione="verifica a orecchio dei punti di sincronia"),
    dict(data="2026-11-25", progetto="ore-libere", categoria="voce", sotto="sincronia", trovato_da="claude",
         descrizione="whisper sposta di circa 1 s le prime parole se la registrazione inizia con silenzio",
         correzione="tempi presi dalla trascrizione della voce montata, non della registrazione intera"),
    dict(data="2026-11-26", progetto="ore-libere", categoria="voce", sotto="volume-loudness", trovato_da="controllo",
         descrizione="la voce mono messa in stereo misura +3 dB: il volume stimato a occhio era sbagliato",
         correzione="volumi calcolati in build.mjs dalle misure (audio-livelli.mjs)"),
    dict(data="2026-12-01", progetto="elmer", categoria="voce", sotto="ripetizioni", trovato_da="claude",
         descrizione="voce_montaggio tagliava anche le ripetizioni volute del testo («fermi fermi», «tranne Elmer»)",
         correzione="voce_montaggio.py --copione: le ripetizioni scritte nel copione restano"),
    dict(data="2026-12-02", progetto="elmer", categoria="voce", sotto="pause", trovato_da="william",
         descrizione="le pause volute dopo le domande ai bambini venivano accorciate come le altre",
         correzione="[PAUSA x] nel copione: lì il silenzio resta della durata scritta"),
    dict(data="2026-12-02", progetto="amazon-ergo", categoria="voce", sotto="testo-letto", trovato_da="claude",
         descrizione="la voce di Voice Studio ha letto il tag «[precise]» («Et precise», 8,06-9,07 s)",
         correzione="tagliato; controllare sempre la trascrizione completa contro il copione"),
    dict(data="2026-12-02", progetto="iphone-rate", categoria="voce", sotto="ripetizioni", trovato_da="william",
         descrizione="due ripetizioni fuse da whisper in una sola («sono cento… sono 150 euro», «il sito mi propone» ×2): "
                     "voce_montaggio non le ha viste",
         correzione="dividere la voce nei blocchi di parlato (pause ≥60 ms), trascriverli uno per uno (-mc 0) e confrontarli con il copione"),
    dict(data="2026-12-02", progetto="iphone-rate", categoria="voce", sotto="parole-tagliate", trovato_da="william",
         descrizione="il taglio del secondo «SmartLine» lasciava un «…ne» monco a 1:13",
         correzione="taglio spostato a 83,285 s, dopo la parola legata"),
    dict(data="2026-12-02", progetto="iphone-rate", categoria="voce", sotto="respiri-rumore", trovato_da="claude",
         descrizione="respiri a -35/-40 dB sfuggivano a voce_montaggio con la soglia standard di 28 dB",
         correzione="--soglia-db 25 per questa voce (con 24 restava una pausa di 0,20 s)"),
    # --- effetti sonori
    dict(data="2026-11-23", progetto="sistema-audio-prova", categoria="suoni", sotto="intensita-durata", trovato_da="controllo",
         descrizione="E09: whoosh cinematografico da 5,5 s su un ingresso di testo morbido",
         correzione="il planner scarta candidati con intensità lontana due livelli o durata oltre 3× la prevista"),
    dict(data="2026-11-23", progetto="sistema-audio-prova", categoria="suoni", sotto="fonte-non-ammessa", trovato_da="william",
         descrizione="libreria di effetti generata con AI (wyzowl/sfx-kit) proposta come fonte",
         correzione="esclusa: solo suoni fatti da persone; dal 07/12 solo il pacchetto di William"),
    dict(data="2026-12-07", progetto="amazon-ergo", categoria="suoni", sotto="fonte-non-ammessa", trovato_da="claude",
         descrizione="10 effetti di interfaccia Kenney e media-use (Pixabay) nel progetto, fuori dal pacchetto di William",
         correzione="sostituiti con suoni del pacchetto UR.FASTEDITOR; i 48 effetti estranei eliminati dall'archivio"),
]
for e in E:
    r = A.registra_errore(progetto=e["progetto"], categoria=e["categoria"], sotto=e["sotto"], descrizione=e["descrizione"],
                          trovato_da=e["trovato_da"], correzione=e.get("correzione"), data=e["data"])
    print(r["errore"]["id"], e["progetto"], e["sotto"], "→ alt " + r["alt"]["id"] if r["alt"] else "")
