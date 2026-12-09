"""Fase 2: le immagini di ogni inquadratura in stile Documentary (palette del reel: nero, avorio, arancio, un tocco di blu).

Scrive f3.json per dino.py. Ogni inquadratura: mondo o luogo -> materiale (video Blender, immagini) -> preset di parole
nei colori della palette -> effetto leggero -> shot_move (per ultimo, costruisce la camera da quello che c'è) -> transizione.
"""
import json, pathlib
QUI = pathlib.Path(__file__).parent
A = (QUI.parent / "hf/assets").resolve()
NERO, AVORIO, ARANCIO, BLU = "#0B0B0E", "#F5EFE6", "#FF7A1A", "#2F6BFF"
C = []


def chiama(nome, k=None, as_=None, **arg):
    if k is not None:
        arg = {"scene": 0, "shot": k, **arg}
    c = {"name": nome, "arguments": arg, "tag": f"s{k + 1}" if k is not None else ""}
    if as_:
        c["as"] = as_
    C.append(c)


def preset(k, pid, parole, x=50, y=40, colore=AVORIO, accento=ARANCIO, at=None, **opz):
    nome = f"p{k}_{len(C)}"
    chiama("add_preset", k, as_=nome, id=pid, words=parole, x=x, y=y, **opz)
    extra = {"at": at} if at is not None else {}
    chiama("set_text", k, op="change", id="{{" + nome + ".text}}", color=colore, accent=accento, **extra)


def mondo(k, wid):
    chiama("set_world", k, id=wid)


def luogo(k, pid):
    chiama("set_place", k, preset=pid)


def effetto(k, kind, **a):
    chiama("set_element", k, kind=kind, **a)


def mossa(k, m, **a):
    chiama("shot_move", k, move=m, **a)


def trans(k, tid, **a):
    chiama("set_transition", k, id=tid, **a)


chiama("upload", path=str(A / "prezzi/cubo-ergo.png"), **{"as": "media"}, name="cubo-ergo")
# 1. gancio: il cubo di Ergo (render Blender con alfa) su nero, «te la REGALA»
luogo(0, "dc-black")
chiama("upload", 0, path=str(A / "intro/cubo.webm"), **{"as": "video-front"}, name="cubo")
preset(0, "dc-hook-words", "e te la *REGALA", y=24)
effetto(0, "sparks", amount=20, where="bottom", color=ARANCIO)
mossa(0, "reveal")
trans(0, "flash-white")
# 2. «la puoi scaricare gratis, adesso, da internet»: il browser che cerca Ergo
mondo(1, "dw-slate")
preset(1, "dc-ex-browser", "Amazon Ergo download", y=42)
preset(1, "dc-pill", "GRATIS", y=70, colore=NERO, accento=ARANCIO, at=45)
mossa(1, "reveal")
# 3. «si chiama Ergo… 1.100 miliardi di numeri»: il cubo come eroe, il numero gigante
luogo(2, "dc-black")
chiama("set_cast", 2, op="add", picture="cubo-ergo", **{"as": "object"}, name="Ergo", size=1.6)
preset(2, "dc-heronum", "1.100 MILIARDI", y=22)
mossa(2, "spotlight", hero="Ergo")
trans(2, "fade-black-blur")
# 4. «Ma allora perché Amazon regala… invece di fartela pagare?»: capitolo
mondo(3, "dw-dark-room")
preset(3, "dc-ch-huge", "MA ALLORA\nPERCHÉ?", y=45)
effetto(3, "dust", amount=15)
mossa(3, "reveal")
# 5. «open weight»
mondo(4, "dw-one-accent")
preset(4, "dc-giant-word", "open\nWEIGHT", y=45)
mossa(4, "orbit")
trans(4, "ink-ring")
# 6. «una AI è fatta solo di numeri… si chiamano pesi»: la rete Blender come sfondo
chiama("upload", 5, path=str(A / "grafiche3d/rete.mp4"), **{"as": "video-background"}, name="rete")
preset(5, "dc-impact", "PESI", y=30, at=70)
mossa(5, "reveal")
# 7. «se li tiene chiusi nei suoi server… come a uno sportello»
luogo(6, "dc-hallway")
preset(6, "dc-ex-chat", "Mi scrivi una funzione?\nEcco qui ✓", y=40)
preset(6, "dc-pill", "SPORTELLO", y=68, colore=NERO, at=70)
mossa(6, "spotlight")
trans(6, "light-dissolve")
# 8. «qui invece te li danno: li scarichi, li modifichi, ci costruisci un prodotto, lo vendi»
mondo(7, "dw-slate")
preset(7, "dc-ex-list", "Li scarichi\nLi modifichi\nCi costruisci un prodotto\nLo puoi vendere", y=42)
mossa(7, "reveal")
# 9. «ti prestano la macchina, qui ti regalano il motore»
mondo(8, "dw-orange")
preset(8, "dc-strike", "MACCHINA\nMOTORE", y=42, colore=NERO, accento=AVORIO)
mossa(8, "orbit")
trans(8, "whip-blur")
# 10. «perché proprio d'America? la gara vera è con la Cina»
preset(9, "dc-ex-realmap", "United States, China", options={"size": "full", "look": "night", "zoom": "wide"}, y=50)
mossa(9, "reveal")
# 11. «nei grafici di Amazon stessa una AI cinese, Kimi, su alcuni test batte ancora Ergo» (DeepSWE: 77,9 contro 74,2)
mondo(10, "dw-slate")
preset(10, "dc-ex-bars", "Kimi K3.1 Pro 77.9\nAmazon Ergo 74.2", y=42)
preset(10, "dc-pill", "DeepSWE · dati Amazon", y=72, colore=NERO, at=40)
mossa(10, "compare")
trans(10, "fade-black-blur")
# 12. «la parte più furba»: capitolo
preset(11, "dc-ch-spot", "LA PARTE\nPIÙ FURBA", y=45)
mossa(11, "reveal")
# 13. «quel motore pesa 626 gigabyte… servono server enormi»
luogo(12, "dc-office")
preset(12, "dc-heronum", "626 GB", y=30)
preset(12, "dc-pill", "SERVER ENORMI", y=66, colore=NERO, at=75)
mossa(12, "reveal")
# 14. «e chi affitta server di mestiere? Amazon.»
mondo(13, "dw-dark-room")
preset(13, "dc-slam", "AMAZON", y=45, colore=ARANCIO)
mossa(13, "orbit")
trans(13, "punch-in")
# 15. «te la vende già accesa sul suo cloud»
luogo(14, "dc-black")
chiama("set_cast", 14, op="add", picture="cubo-ergo", **{"as": "object"}, name="Ergo", size=1.3)
preset(14, "dc-tape", "AMAZON BEDROCK", y=24, colore=NERO)
effetto(14, "motes", amount=20)
mossa(14, "spotlight", hero="Ergo")
# 16. «un dollaro ogni milione che le mandi, tre per ogni milione che ti risponde»
mondo(15, "dw-slate")
preset(15, "dc-ex-balance", "Mandi 1 $\nTi risponde 3 $", y=42)
effetto(15, "moneyfall", amount=15)
mossa(15, "compare")
trans(15, "light-dissolve")
# 17. «un chip nuovo, il Trainium 3SR, per far rispondere le AI più in fretta»
luogo(16, "dc-black")
chiama("upload", 16, path=str(A / "grafiche3d/chip.webm"), **{"as": "video-front"}, name="chip")
preset(16, "dc-lower", "TRAINIUM 3SR\nAWS · nuovo chip", y=80, accento=BLU)
mossa(16, "reveal")
trans(16, "fade-black-blur")
# 18. «se la rivendi come servizio e fatturi più di 20 milioni, devi firmare un accordo con Amazon»
mondo(17, "dw-newsprint")
preset(17, "dc-heronum", "20 MILIONI $", y=32, colore=NERO)
preset(17, "dc-stamp", "ACCORDO CON AMAZON", y=62, colore=ARANCIO, at=60)
mossa(17, "reveal")
# 19. «il motore è gratis, la benzina la vendono loro»
mondo(18, "dw-orange")
preset(18, "dc-twotone", "MOTORE: GRATIS\nBENZINA: LORO", y=45, colore=NERO, accento=AVORIO)
mossa(18, "orbit")
trans(18, "fade-black-blur")
# 20. finale: «chiediti chi ti vende la benzina»
mondo(19, "dw-dark-room")
preset(19, "dc-giant-word", "chi ti vende la\nBENZINA?", y=45)
effetto(19, "embers", amount=15, where="bottom")
mossa(19, "reveal")

(QUI / "f3.json").write_text(json.dumps(C, ensure_ascii=False, indent=0), encoding="utf-8")
print(len(C), "chiamate")
