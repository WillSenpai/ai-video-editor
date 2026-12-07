# Ricetta: setup a 3 punti con la formula «75 e 50» (3DXMentor, lezioni 56 e 58).
# Quattro fotogrammi che mostrano la costruzione: 1 solo controluce (contorno), 2 + chiave, 3 + riempimento,
# 4 il risultato su un pavimento. Salva luci_tre_punti.blend e le anteprime in ricette/anteprime/.
# Uso: blender.exe -b -P strumenti/blender/ricette/luci_tre_punti.py
import sys, os
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(QUI))
import kit_blender as kb

uscita, fot = kb.argomenti(os.path.join(QUI, 'anteprime'))
sc = kb.nuova_scena(uscita, 1080, 1080, fine=4)
kb.mondo_colore((0.004, 0.004, 0.005))
argilla, _ = kb.principled('argilla', (0.62, 0.55, 0.5), 0.45)
kb.sfera('testa', 1.0, (0, 0, 1.0), mat=argilla)
kb.sfera('naso', 0.22, (0.0, -0.95, 1.05), mat=argilla)
kb.unisci('base', [kb.scatola(-0.9, 0.9, -0.9, 0.9, -0.4, 0.0)], argilla, smusso=0.05)
pav, _ = kb.principled('pavimento', (0.05, 0.05, 0.055), 0.6)
pavimento = kb.piano('pavimento', 30, -0.4, pav)
L = kb.luci_tre_punti(bersaglio=(0, 0, 0.9), distanza=4.0, altezza=2.6, potenza=350, dimensione=2.2)
# accensione progressiva: hide_render animato (fotogramma 1 solo controluce … 4 tutto + pavimento)
for nome, da in (('controluce', 1), ('chiave', 2), ('riempimento', 3)):
    kb.anima(L[nome], 'hide_render', [(f, f < da) for f in range(1, 5)], interpolazione='CONSTANT')
kb.anima(pavimento, 'hide_render', [(f, f < 4) for f in range(1, 5)], interpolazione='CONSTANT')
kb.camera((0, -6.5, 1.6), (0, 0, 0.9), lente=50)
kb.salva_e_renderizza(uscita, 'luci_tre_punti', fot or [1, 2, 3, 4])
