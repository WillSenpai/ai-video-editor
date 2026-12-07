// Montaggio 3D con camera virtuale: traduzione in Three.js del metodo di «The ONLY Video You NEED About (3D CAMERA) In After Effects».
//   preset della camera        → lunghezza focale → angolo di vista (film da 36 mm, come After Effects)
//   un null per ogni movimento → una catena di Object3D; la camera è figlia del primo null
//   keyframe sovrapposti       → i movimenti partono prima che il precedente finisca (start < end del precedente)
//   «stessa velocità»          → un'unica curva easy ease (influenza) per tutti i movimenti
//   taglio nel punto di picco  → peakTime(): istante di massima velocità di un movimento
//   orientamento automatico    → faceCamera(): i livelli guardano sempre la camera
//   sfocatura di movimento     → renderMotionBlur(): media di più campioni dentro l'angolo dell'otturatore
// Tutto è funzione del solo tempo `t` (secondi): ricerca avanti e indietro identica.
// Sistema di coordinate: Three.js (x destra, y su, z verso chi guarda). In After Effects y e z hanno segno opposto: (x, -y, -z).
import * as T from 'three';

export const FILM = 36;                                   // larghezza del film in mm (After Effects)
export const PRESETS_MM = [15, 20, 24, 28, 35, 50, 80, 135, 200];
const deg = r => r * 180 / Math.PI, rad = d => d * Math.PI / 180;
const clamp01 = n => Math.min(1, Math.max(0, n));

/** Angolo di vista orizzontale in gradi per una lunghezza focale. */
export const angoloDiVista = f => deg(2 * Math.atan(FILM / (2 * f)));
/** Zoom di After Effects in pixel per una composizione larga `larghezza` px. */
export const zoomPx = (f, larghezza) => f * larghezza / FILM;

/** Camera con il preset scelto. L'angolo orizzontale resta quello del preset anche in verticale (la composizione è il film). */
export function cameraDaPreset(focale, larghezza, altezza) {
  const aspect = larghezza / altezza;
  const h = rad(angoloDiVista(focale));
  const v = 2 * Math.atan(Math.tan(h / 2) / aspect);
  const cam = new T.PerspectiveCamera(deg(v), aspect, 0.1, 1000);
  cam.userData.focale = focale;
  return cam;
}

/** Distanza a cui un piano largo `larghezzaPiano` riempie esattamente il quadro con la camera data. */
export function distanzaPerRiempire(camera, larghezzaPiano) {
  const hfov = 2 * Math.atan(Math.tan(rad(camera.fov) / 2) * camera.aspect);
  return larghezzaPiano / (2 * Math.tan(hfov / 2));
}

/**
 * Easy ease con influenza, come il grafico della velocità di After Effects:
 * curva di Bézier con maniglie (influenzaUscita, 0) e (1 - influenzaIngresso, 1).
 * Il video 3D chiede solo «stessa curva per tutti i movimenti» (31:26). La percentuale (almeno 70%, uguale in ingresso e in uscita) viene dal tutorial
 * «4 After Effects Transitions You NEED» di 7 Minute AE Tutorials, non dal video 3D; 33% è l'F9 predefinito.
 */
export function easyEase(influenzaUscita = 0.8, influenzaIngresso = influenzaUscita) {
  const a = influenzaUscita, c = 1 - influenzaIngresso;
  const X = u => 3 * (1 - u) * (1 - u) * u * a + 3 * (1 - u) * u * u * c + u * u * u;
  const Y = u => 3 * (1 - u) * u * u + u * u * u;                  // y1 = 0, y2 = 1
  const f = x => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let lo = 0, hi = 1, u = x;
    for (let i = 0; i < 40; i++) { const v = X(u); if (Math.abs(v - x) < 1e-7) break; v < x ? lo = u : hi = u; u = (lo + hi) / 2; }
    return Y(u);
  };
  f.influenza = [influenzaUscita, influenzaIngresso];
  return f;
}

/**
 * Catena di null con la camera in fondo. Ogni movimento è un null:
 *   {nome, inizio, fine, posizione:[x,y,z], rotazione:[gradi x,y,z], scala:numero|[x,y,z]}
 * I valori sono relativi al padre (in After Effects si lavora con valori assoluti: la composizione è equivalente).
 * L'ordine di aggiunta è l'ordine della catena: ogni nuovo null diventa il **padre** del precedente, come nel video
 * («parent the first null with the second one»), quindi l'ultimo aggiunto è la radice.
 */
export class CameraRig {
  constructor(scene, camera, {influenza = 0.8} = {}) {
    this.scene = scene; this.camera = camera; this.influenza = influenza;
    this.items = []; this.top = null;
  }
  aggiungi(m) {
    const n = new T.Group(); n.name = m.nome || `null-${this.items.length + 1}`;
    if (!this.top) { n.add(this.camera); this.scene.add(n); }
    else { this.scene.remove(this.top); n.add(this.top); this.scene.add(n); }
    this.top = n;
    const scala = Array.isArray(m.scala) ? m.scala : [m.scala ?? 1, m.scala ?? 1, m.scala ?? 1];
    const ease = m.curva || easyEase(m.influenza ?? this.influenza);
    this.items.push({n, m: {posizione: [0, 0, 0], rotazione: [0, 0, 0], ...m, scala}, ease});
    return n;
  }
  /** Aggiorna tutti i null al tempo t (secondi). Prima dell'inizio un movimento vale 0, dopo la fine il suo valore finale. */
  valuta(t) {
    for (const {n, m, ease} of this.items) {
      const e = ease(clamp01((t - m.inizio) / (m.fine - m.inizio)));
      n.position.set(m.posizione[0] * e, m.posizione[1] * e, m.posizione[2] * e);
      n.rotation.set(rad(m.rotazione[0]) * e, rad(m.rotazione[1]) * e, rad(m.rotazione[2]) * e);
      n.scale.set(1 + (m.scala[0] - 1) * e, 1 + (m.scala[1] - 1) * e, 1 + (m.scala[2] - 1) * e);
    }
    this.scene.updateMatrixWorld(true);
  }
  /** Istante di massima velocità di un movimento: dove tagliare un livello perché il cambio non si noti. */
  picco(indice) {
    const {m, ease} = this.items[indice];
    let best = 0, at = .5; const N = 400;
    for (let i = 0; i < N; i++) { const s = (ease((i + 1) / N) - ease(i / N)) * N; if (s > best) { best = s; at = (i + .5) / N; } }
    return m.inizio + at * (m.fine - m.inizio);
  }
  /** Velocità normalizzata (1 = media del movimento) a un istante: serve a controllare che il taglio cada nel picco. */
  velocita(indice, t) {
    const {m, ease} = this.items[indice]; const h = (m.fine - m.inizio) / 400;
    const u0 = clamp01((t - h - m.inizio) / (m.fine - m.inizio)), u1 = clamp01((t + h - m.inizio) / (m.fine - m.inizio));
    return (ease(u1) - ease(u0)) / (u1 - u0 || 1);
  }
}

/** Orientamento automatico verso la camera (Layer → Transform → Auto-Orient → Orient Towards Camera). */
export function faceCamera(livelli, camera) {
  const p = new T.Vector3(); camera.getWorldPosition(p);
  for (const l of livelli) l.lookAt(p);
}

/**
 * Sfocatura di movimento a otturatore: media di `campioni` rendering dentro `otturatore` gradi di un fotogramma.
 * Come l'angolo dell'otturatore di After Effects (180° predefinito). Richiede sfondo opaco (scene.background).
 * `aggiorna(t)` deve portare la scena allo stato del tempo t (rig.valuta, orientamento, ecc.).
 */
export function creaMotionBlur(renderer, scene, camera, {fps = 30, otturatore = 180, campioni = 12} = {}) {
  const size = renderer.getSize(new T.Vector2());
  const rt = new T.WebGLRenderTarget(size.x, size.y, {depthBuffer: true});
  const quadScene = new T.Scene(), quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mat = new T.ShaderMaterial({
    uniforms: {uMap: {value: rt.texture}, uW: {value: 1 / campioni}},
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'uniform sampler2D uMap; uniform float uW; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(uMap, vUv).rgb, uW); }',
    blending: T.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true,
  });
  quadScene.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat));
  return {
    render(t, aggiorna) {
      const durata = (otturatore / 360) / fps;                        // secondi di esposizione
      renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 1); renderer.clear();
      renderer.autoClear = false;
      for (let i = 0; i < campioni; i++) {
        const ti = t - durata / 2 + durata * (i + .5) / campioni;     // otturatore centrato sul fotogramma
        aggiorna(ti);
        renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera);
        renderer.setRenderTarget(null); renderer.render(quadScene, quadCam);
      }
      renderer.autoClear = true;
      aggiorna(t);
    },
  };
}
