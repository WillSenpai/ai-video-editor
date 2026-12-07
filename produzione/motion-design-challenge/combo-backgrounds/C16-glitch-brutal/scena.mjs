// C16 · Glitch Art × Digital Brutalism (canvas 2D). Una pagina web grezza (serif di sistema, tabella HTML, pulsanti e
// campi predefiniti, link blu sottolineati, barra di avanzamento, riquadro ASCII, barra di scorrimento, cursore) che si
// guasta: strisce trascinate (datamosh), colonne che colano, separazione RGB per differenza.
// Hero: la pagina «crolla» colando verso il basso e si riavvia in negativo (differenza), poi torna stabile.
import { fase, mix, casuale } from './lib/monta2d.mjs';

const P = { carta: '#ffffff', nero: '#000000', link: '#0000ee', visitato: '#551a8b', rosso: '#ff0000', verde: '#00ff00', blu: '#0000ff', grigio: '#c0c0c0', giallo: '#ffff00' };
const SERIF = '"Times New Roman", "EB Garamond", serif', MONO = '"Courier New", "JetBrains Mono", monospace', SANS = 'Arial, "Inter", sans-serif';

export default async function costruisci({ D, w, h, root }) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; root.appendChild(cv);
  const ctx = cv.getContext('2d');
  const pg = document.createElement('canvas'); pg.width = w; pg.height = h; const g = pg.getContext('2d');
  const rnd = casuale(16);
  const h1 = (x) => { const s = Math.sin(x * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const righe = Array.from({ length: 9 }, (_, i) => [`0x${(4096 + i * 977).toString(16).toUpperCase()}`, (rnd() * 999).toFixed(2), ['OK', 'ERR', 'NULL', 'OK', '???'][i % 5], `${Math.floor(rnd() * 100)}%`]);
  function pagina(t) {
    g.fillStyle = P.carta; g.fillRect(0, 0, w, h);
    g.fillStyle = P.nero; g.textBaseline = 'alphabetic';
    // testata grezza
    g.font = `16px ${SERIF}`; g.fillText('file:///C:/sito/index.html', 24, 28);
    g.fillRect(0, 40, w, 2);
    // titolo enorme
    g.font = `bold 250px ${SERIF}`; g.fillText('RAW//DATA', 24, 270);
    // link blu sottolineati
    g.font = `26px ${SERIF}`;
    ['Home', 'Archivio', 'Contatti', 'Esci', 'Ricarica la pagina'].forEach((s, i) => { g.fillStyle = i === 3 ? P.visitato : P.link; const x = 30 + i * 190, y = 330; g.fillText(s, x, y); g.fillRect(x, y + 4, g.measureText(s).width, 2); });
    // tabella HTML
    g.fillStyle = P.nero; g.font = `20px ${MONO}`;
    const tx = 30, ty = 380, cw = [200, 160, 120, 110];
    for (let r = 0; r <= righe.length; r++) { let x = tx; for (let c = 0; c < 4; c++) { g.strokeRect(x, ty + r * 40, cw[c], 40);
      const testo = r === 0 ? ['INDIRIZZO', 'VALORE', 'STATO', 'CARICO'][c] : righe[r - 1][c]; g.fillStyle = r > 0 && c === 2 && testo === 'ERR' ? P.rosso : P.nero; g.fillText(testo, x + 10, ty + r * 40 + 27); x += cw[c]; } }
    // pulsanti e campi di sistema
    const btn = (x, y, s, prem) => { g.fillStyle = P.grigio; g.fillRect(x, y, 180, 46); g.fillStyle = prem ? '#808080' : P.carta; g.fillRect(x, y, 180, 3); g.fillRect(x, y, 3, 46);
      g.fillStyle = prem ? P.carta : '#808080'; g.fillRect(x, y + 43, 180, 3); g.fillRect(x + 177, y, 3, 46); g.fillStyle = P.nero; g.font = `20px ${SANS}`; g.fillText(s, x + 30, y + 30); };
    btn(720, 390, 'INVIA', Math.sin(t * 3) > 0.6); btn(920, 390, 'ANNULLA', false);
    g.strokeStyle = P.nero; g.lineWidth = 2; g.strokeRect(720, 460, 380, 40); g.font = `20px ${MONO}`; g.fillStyle = P.nero;
    const scritto = 'utente@locale'.slice(0, Math.floor(fase(t, 0.8, 2.4) * 13)); g.fillText(scritto + (Math.floor(t * 2) % 2 ? '|' : ''), 730, 487);
    // barra di avanzamento
    g.strokeRect(720, 530, 380, 30); const pr = Math.min(1, fase(t, 0.5, 3.3, 'power1.inOut')); g.fillStyle = P.blu;
    for (let k = 0; k < Math.floor(pr * 18); k++) g.fillRect(724 + k * 21, 534, 17, 22);
    // riquadro ASCII
    g.fillStyle = P.nero; g.font = `18px ${MONO}`;
    ['+--------------------------+', '|  SISTEMA  ::  v0.0.7     |', '|  memoria  [#######.....] |', '|  rete     [##..........] |', '+--------------------------+'].forEach((s, i) => g.fillText(s, 1200, 400 + i * 26));
    // testo lungo in mono che scorre
    g.font = `16px ${MONO}`; const off = Math.floor(t * 24);
    for (let i = 0; i < 12; i++) g.fillText(`${String(off + i).padStart(5, '0')}  ${h1(off + i).toString(16).slice(2, 34)}`, 1200, 580 + i * 22);
    // immagine rotta con testo alternativo
    g.strokeStyle = '#808080'; g.lineWidth = 2; g.setLineDash([6, 4]); g.strokeRect(30, 800, 640, 190); g.setLineDash([]);
    g.strokeStyle = P.rosso; g.lineWidth = 3; g.beginPath(); g.moveTo(48, 818); g.lineTo(78, 848); g.moveTo(78, 818); g.lineTo(48, 848); g.stroke();
    g.fillStyle = P.nero; g.font = `italic 22px ${SERIF}`; g.fillText('[immagine non trovata: copertina_finale_v7_DEF.jpg]', 96, 842);
    // scritta che scorre (marquee) e regola orizzontale
    g.fillRect(0, 1010, w, 3); g.fillStyle = P.rosso; g.font = `bold 34px ${SERIF}`;
    const mq = '*** ATTENZIONE: CONTENUTO NON OTTIMIZZATO PER NESSUN DISPOSITIVO *** ';
    const mw = g.measureText(mq).width, mo = (t * 180) % mw; for (let k = -1; k * mw < w + mw; k++) g.fillText(mq, -mo + k * mw, 1056);
    g.fillStyle = P.nero; g.font = `18px ${SERIF}`; g.fillText('© 1999–2026 · ultimo aggiornamento: mai · visitatori: 000.007', 720, 980);
    // barra di scorrimento
    g.fillStyle = '#f0f0f0'; g.fillRect(w - 22, 44, 22, h - 44); g.fillStyle = P.grigio; g.fillRect(w - 20, 60 + (h - 200) * ((t / D) % 1), 18, 120);
    // cursore
    const cx = mix(1500, 820, fase(t, 1.0, 2.5, 'power2.inOut')), cy = mix(900, 410, fase(t, 1.0, 2.5, 'power2.inOut'));
    g.fillStyle = P.carta; g.strokeStyle = P.nero; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy + 34); g.lineTo(cx + 9, cy + 26); g.lineTo(cx + 16, cy + 40); g.lineTo(cx + 22, cy + 37); g.lineTo(cx + 15, cy + 23); g.lineTo(cx + 26, cy + 23); g.closePath(); g.fill(); g.stroke();
  }
  const BATTITI = [0.7, 1.5, 2.1, 2.6, 3.05];
  function aggiorna(t) {
    pagina(t);
    let gl = 0; for (const b of BATTITI) gl = Math.max(gl, Math.exp(-Math.pow((t - b) / 0.07, 2)));
    const crollo = fase(t, 3.4, 4.3, 'power2.in') * (1 - fase(t, 4.25, 4.55, 'power2.inOut'));   // la pagina cola, poi si rilascia mentre riparte
    const riavvio = fase(t, 4.25, 4.6, 'power2.out') * (1 - fase(t, 5.6, 6.4, 'sine.inOut'));
    const q = Math.floor(t * 60);
    // colonne che colano (crollo) + strisce trascinate (datamosh) disegnate dalla pagina pulita
    ctx.fillStyle = P.carta; ctx.fillRect(0, 0, w, h);
    const NC = 48, cwid = w / NC;
    for (let c = 0; c < NC; c++) {
      const cola = crollo * (200 + 700 * h1(c * 3.3)) * (0.6 + 0.4 * Math.sin(c * 0.7));
      ctx.drawImage(pg, c * cwid, 0, cwid + 1, h, c * cwid, cola, cwid + 1, h);
      if (cola > 1) ctx.drawImage(pg, c * cwid, 0, cwid + 1, 2, c * cwid, 0, cwid + 1, cola);   // la prima riga si stira a riempire (smear)
    }
    const nStr = Math.floor(gl * 14 + crollo * 6);
    for (let k = 0; k < nStr; k++) { const y = Math.floor(h1(k * 7.1 + q * 0.3) * h), hh = 8 + Math.floor(h1(k + q) * 60), dx = (h1(k * 2.3 + q) - 0.5) * 300 * (gl + crollo);
      ctx.drawImage(cv, 0, y, w, hh, dx, y, w, hh); }
    // separazione RGB per differenza sui battiti
    if (gl > 0.05 || crollo > 0) { ctx.globalCompositeOperation = 'difference'; ctx.globalAlpha = Math.min(1, gl + crollo * 0.6);
      ctx.fillStyle = P.rosso; ctx.fillRect(0, Math.floor(h1(q) * h), w, 18 + 40 * gl); ctx.fillStyle = P.verde; ctx.fillRect(Math.floor(h1(q + 9) * w), 0, 12 + 30 * gl, h);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    // riavvio in negativo
    if (riavvio > 0) { ctx.globalCompositeOperation = 'difference'; ctx.globalAlpha = riavvio; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = P.giallo; ctx.font = `bold 34px ${MONO}`; ctx.globalAlpha = riavvio; ctx.fillText('> RIAVVIO DEL SISTEMA... OK', 30, h - 40); ctx.globalAlpha = 1; }
  }
  return { aggiorna };
}
