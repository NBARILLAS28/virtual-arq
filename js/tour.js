// Recorrido automatico en 4 tomas (coordenadas del modelo, sin espejo):
//  1) Dron alrededor de la casa que desciende hasta la calle.
//  2) Primera persona: entra por la puerta y recorre la planta baja (sin techo ni planta alta).
//  3) Primera persona: sube la escalera y recorre la planta alta (sin techo).
//  4) Toma final exterior hacia el garage y el jardin.
// Las rutas dentro de la casa las calcula PathPlanner sobre las mismas colisiones del modo "Recorrer".
import * as THREE from 'three';
import { PathPlanner } from './pathplan.js';

const EYE = 1.62;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const lerpAng = (a, b, t) => a + angDiff(a, b) * t;

// ---- paradas en primera persona ----
// x,z,y(piso) | poi: puntos que mira [x,y,z] (varios = panoramica) | hold: segundos detenido | level: cambia la vista al pasar
const STOPS = [
  { x: 4.8, z: 6.0, y: 0 },
  { x: 4.8, z: -2.2, y: 0.9, poi: [[4.8, 1.7, -5.0]] },
  { x: 4.8, z: -3.5, y: 0.9, level: 'pb' },                                   // puerta de entrada
  { x: 2.4, z: -5.6, y: 0.9, hold: 2.8, poi: [[1.45, 1.3, -8.25], [0.2, 1.0, -4.5], [3.8, 1.2, -6.8]] },  // sala: TV, ventanal, sillon
  { x: 3.4, z: -8.6, y: 0.9, poi: [[1.8, 1.4, -10.0]] },                        // pasillo con la jardinera
  { x: 5.4, z: -5.8, y: 0.9, hold: 2.2, poi: [[6.8, 0.7, -7.0], [4.6, 1.2, -6.6]] },                // dormitorio
  { x: 6.4, z: -9.0, y: 0.9, hold: 1.6, poi: [[6.45, 0.5, -9.6], [7.55, 1.0, -9.5]] },              // servicio sanitario
  { x: 3.6, z: -12.2, y: 0.9, poi: [[3.6, 1.4, -15.0]] },
  { x: 3.8, z: -14.0, y: 0.9, hold: 3.2, poi: [[1.75, 1.0, -16.9], [2.8, 0.9, -15.2], [5.9, 0.8, -15.2]] },  // cocina y comedor
  { x: 7.5, z: -14.2, y: 0.9, hold: 1.8, poi: [[5.9, 0.8, -15.2], [5.0, 1.4, -17.2]] },
  { x: 4.2, z: -16.4, y: 0.9, hold: 1.4, poi: [[4.2, 1.5, -19.5]] },           // puerta trasera hacia el patio
  { x: 3.4, z: -10.6, y: 0.9 },
  // escalera y planta alta
  { x: 2.8, z: -10.6, y: 3.62, level: 'sin-techo' },
  { x: 3.6, z: -12.4, y: 3.62 },
  { x: 3.4, z: -15.2, y: 3.62, hold: 2.2, poi: [[1.95, 3.9, -16.2], [0.2, 4.6, -17.3]] },          // dormitorio posterior izquierdo
  { x: 5.0, z: -15.2, y: 3.62, hold: 2.2, poi: [[6.7, 3.9, -16.2], [8.1, 4.6, -16.0]] },            // dormitorio posterior derecho
  { x: 5.4, z: -9.2, y: 3.62, hold: 1.4, poi: [[6.6, 3.9, -9.5], [4.65, 3.8, -9.15]] },             // bano principal
  { x: 3.1, z: -5.0, y: 3.62, hold: 2.6, poi: [[1.6, 4.0, -5.0], [1.5, 4.8, -1.9]] },               // dormitorio principal hacia el balcon
];

export function buildTour(house) {
  const pl = new PathPlanner(house);
  const D1 = 18;                        // duracion toma de dron
  // ---------- 1) dron ----------
  const dronePos = new THREE.CatmullRomCurve3([
    V(-11, 8.5, 13), V(-15, 8, -3), V(-7, 8.5, -25), V(13, 8.5, -26), V(19, 8, -7), V(15, 6, 7), V(9.5, 3.4, 10), V(6.2, 2.2, 8.2), V(4.8, EYE, 6.0),
  ], false, 'centripetal');
  const droneLook = new THREE.CatmullRomCurve3([
    V(3, 2.5, -4), V(4, 2.5, -9), V(4, 2.5, -9), V(4, 2.5, -9), V(4, 2.5, -9), V(4.5, 2.2, -5), V(4.6, 2.0, -3), V(4.8, 1.8, -3.5), V(4.8, 1.7, -4.5),
  ], false, 'centripetal');

  // ---------- 2/3) primera persona ----------
  const pts = [];                       // puntos densos {x,z,y,s}
  const marks = [];                     // arclength de cada parada
  let cur = { x: STOPS[0].x, z: STOPS[0].z, y: STOPS[0].y };
  pts.push({ ...cur });
  marks.push(0);
  for (let i = 1; i < STOPS.length; i++) {
    const st = STOPS[i];
    const path = pl.find(cur, { x: st.x, z: st.z, y: st.y });
    if (!path) { console.warn('recorrido: sin ruta hacia la parada', i, st); marks.push(null); continue; }
    for (let k = 1; k < path.length; k++) pts.push(path[k]);
    cur = path[path.length - 1];
    marks.push(pts.length - 1);
  }
  // remuestrear a 0.1 m por longitud de arco y suavizar sin chocar
  const dense = resample(pts, 0.1);
  const sm = smoothPath(dense, pl);
  let s = 0; sm[0].s = 0;
  for (let i = 1; i < sm.length; i++) { s += Math.hypot(sm[i].x - sm[i - 1].x, sm[i].z - sm[i - 1].z); sm[i].s = s; }
  const total = s;
  // arclength de cada parada: la longitud acumulada original y la remuestreada (paso 0.1 m) llevan el mismo orden
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  const sOf = marks.map((m) => (m === null ? null : sm[Math.max(0, Math.min(sm.length - 1, Math.round(cum[m] / 0.1)))].s));
  const stops = STOPS.map((st, i) => ({ ...st, s: sOf[i] })).filter((st) => st.s !== null);
  // monotonia
  for (let i = 1; i < stops.length; i++) if (stops[i].s < stops[i - 1].s) stops[i].s = stops[i - 1].s;

  // tiempo: tramos de marcha entre paradas con pausa (hold); cada tramo con arranque y llegada suaves
  const V0 = 1.5;                       // m/s
  const runs = [];                      // {s0,s1,t0,t1}
  const holds = [];                     // {t0,t1,s,stop}
  let t = D1, sCur = 0;
  const bounds = [0, ...stops.filter((st, i) => i > 0 && st.hold).map((st) => st.s), total];
  const holdStops = stops.filter((st, i) => i > 0 && st.hold);
  for (let i = 0; i < bounds.length - 1; i++) {
    const L = bounds[i + 1] - bounds[i];
    if (L > 0.01) { const T = L / V0 * (i === 0 ? 1.0 : 1.12); runs.push({ s0: bounds[i], s1: bounds[i + 1], t0: t, t1: t + T }); t += T; }
    const hs = holdStops[i];
    if (hs && i < bounds.length - 2) { holds.push({ t0: t, t1: t + hs.hold, s: hs.s, stop: hs }); t += hs.hold; }
  }
  const D2end = t;                       // fin de primera persona
  // fundido final PA -> exterior
  const FADE = 0.6;
  const D4 = 10;
  const exterior = {
    pos: new THREE.CatmullRomCurve3([V(-5.5, 2.0, 9.5), V(-1.5, 1.9, 9.0), V(3.5, 2.0, 9.5), V(8.0, 2.6, 10.5), V(10.5, 4.2, 13), V(8.5, 7.0, 16)], false, 'centripetal'),
    look: new THREE.CatmullRomCurve3([V(1.5, 0.9, -1.5), V(2.0, 0.9, -1.8), V(5.8, 0.9, -2.4), V(6.7, 0.9, -2.4), V(5.5, 1.5, -4.0), V(4.5, 2.6, -5.5)], false, 'centripetal'),
  };
  const tExt0 = D2end + FADE;            // inicio del exterior
  const duration = tExt0 + D4;

  // tiempo -> arclength
  function sAt(tt) {
    for (const r of runs) {
      if (tt >= r.t0 && tt <= r.t1) { const u = (tt - r.t0) / (r.t1 - r.t0); return r.s0 + (r.s1 - r.s0) * (0.7 * u + 0.3 * smooth(u)); }
      if (tt < r.t0) break;
    }
    // detenido
    let last = 0;
    for (const r of runs) { if (tt >= r.t1) last = r.s1; }
    return last;
  }
  const tmp = { p: new THREE.Vector3(), look: new THREE.Vector3() };
  function pointAt(sv) {
    // busqueda binaria
    let lo = 0, hi = sm.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (sm[mid].s <= sv) lo = mid; else hi = mid; }
    const a = sm[lo], b = sm[hi], u = b.s > a.s ? (sv - a.s) / (b.s - a.s) : 0;
    return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, y: a.y + (b.y - a.y) * u };
  }
  function headingAt(sv) {
    const a = pointAt(Math.max(0, sv - 0.2)), b = pointAt(Math.min(total, sv + 1.0));
    return Math.atan2(-(b.x - a.x), -(b.z - a.z));            // yaw de three (mira a -z con yaw 0)
  }
  const poiYawPitch = (p, poi) => {
    const dx = poi[0] - p.x, dz = poi[2] - p.z, dy = poi[1] - (p.y + EYE);
    return { yaw: Math.atan2(-dx, -dz), pitch: Math.max(-0.3, Math.min(0.28, Math.atan2(dy, Math.hypot(dx, dz)))) };
  };
  // peso de cada parada con poi sobre el recorrido
  function poiWeight(sv, st) {
    const a = st.s - 2.4, b = st.s - 0.5, c = st.s + 0.2, d = st.s + 1.8;
    return smooth((sv - a) / (b - a)) * (1 - smooth((sv - c) / (d - c)));
  }
  let yawPrev = null, lastT = 0;
  function fpSample(tt, out) {
    // pausa?
    const hold = holds.find((h) => tt >= h.t0 && tt <= h.t1);
    const sv = hold ? hold.s : sAt(tt);
    const p = pointAt(sv);
    let yaw = headingAt(sv), pitch = -0.03;
    if (hold) {
      const pois = hold.stop.poi, u = (tt - hold.t0) / (hold.t1 - hold.t0);
      // entra mirando el primer poi, panoramica entre ellos y vuelve al rumbo de salida
      const seq = pois.map((q) => poiYawPitch(p, q));
      const f = Math.min(seq.length - 1, u * seq.length * 0.9 * (seq.length > 1 ? (seq.length - 1) / seq.length : 1));
      const i0 = Math.floor(f), i1 = Math.min(seq.length - 1, i0 + 1), k = smooth(f - i0);
      let y2 = lerpAng(seq[i0].yaw, seq[i1].yaw, k), p2 = seq[i0].pitch + (seq[i1].pitch - seq[i0].pitch) * k;
      const back = smooth((u - 0.82) / 0.18);
      yaw = lerpAng(y2, headingAt(Math.min(total, sv + 0.6)), back); pitch = p2 * (1 - back) - 0.03 * back;
    } else {
      for (const st of stops) {
        if (!st.poi || st.hold) continue;
        const w = poiWeight(sv, st);
        if (w > 0.001) { const q = poiYawPitch(p, st.poi[0]); yaw = lerpAng(yaw, q.yaw, w); pitch = pitch * (1 - w) + q.pitch * w; }
      }
      // al acercarse a una pausa, mira ya hacia su primer poi
      for (const st of holdStops) {
        const w = smooth((sv - (st.s - 2.2)) / 1.8);
        if (w > 0.001 && sv <= st.s) { const q = poiYawPitch(p, st.poi[0]); yaw = lerpAng(yaw, q.yaw, w); pitch = pitch * (1 - w) + q.pitch * w; }
      }
    }
    // suavizado temporal del giro (evita saltos)
    if (yawPrev !== null) { const d = angDiff(yawPrev, yaw), mx = 2.2 * Math.max(0, Math.min(0.1, tt - lastT)); yaw = yawPrev + Math.max(-mx, Math.min(mx, d)); }
    yawPrev = yaw; lastT = tt;
    const bob = hold ? 0 : Math.sin(sv * 5.2) * 0.012;
    out.x = p.x; out.y = p.y + EYE + bob; out.z = p.z; out.yaw = yaw; out.pitch = pitch;
    // nivel visible por arclength
    let level = 'todo';
    for (const st of stops) if (st.level && sv >= st.s - 1e-6) level = st.level;
    out.level = level;
    // fundido en cada cambio de nivel
    let fade = 0;
    for (const st of stops) if (st.level) fade = Math.max(fade, clamp01(1 - Math.abs(sv - st.s) / 0.55));
    out.fade = fade;
  }

  const fpOut = {};
  return {
    duration,
    total,
    stops,
    reset() { yawPrev = null; },
    // devuelve la pose de la camara en coordenadas del modelo
    sample(tt, out) {
      out.fade = 0;
      if (tt < D1) {                                             // dron
        const u = tt / D1, e = 0.45 * smooth(u) + 0.55 * u;
        out.mode = 'look'; out.pos = dronePos.getPoint(e); out.target = droneLook.getPoint(e); out.level = 'todo';
        if (tt > D1 - 0.05) yawPrev = null;
        return out;
      }
      if (tt < D2end) {                                          // primera persona
        fpSample(tt, fpOut);
        out.mode = 'fp'; out.x = fpOut.x; out.y = fpOut.y; out.z = fpOut.z; out.yaw = fpOut.yaw; out.pitch = fpOut.pitch;
        out.level = fpOut.level; out.fade = fpOut.fade;
        // fundido de salida al terminar
        out.fade = Math.max(out.fade, clamp01((tt - (D2end - FADE)) / FADE));
        return out;
      }
      const u = clamp01((tt - tExt0) / D4), e = 0.35 * smooth(u) + 0.65 * u;
      out.mode = 'look'; out.pos = exterior.pos.getPoint(e); out.target = exterior.look.getPoint(e); out.level = 'todo';
      out.fade = 1 - clamp01((tt - tExt0) / FADE);            // aparece desde negro
      return out;
    },
  };
}

// remuestrea una polilinea {x,z,y} a paso fijo
function resample(pts, step) {
  const out = [{ ...pts[0] }]; let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], d = Math.hypot(b.x - a.x, b.z - a.z);
    let pos = step - carry;
    while (pos <= d) { const u = pos / d; out.push({ x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, y: a.y + (b.y - a.y) * u }); pos += step; }
    carry = d - (pos - step);
  }
  out.push({ ...pts[pts.length - 1] });
  return out;
}
// promedio movil que no deja entrar en muros (si choca, vuelve parcialmente al punto original)
function smoothPath(dense, pl) {
  const W = 9, WY = 6, out = dense.map((p) => ({ ...p }));
  for (let i = 0; i < dense.length; i++) {
    let sx = 0, sz = 0, n = 0, sy = 0, ny = 0;
    for (let k = -W; k <= W; k++) { const j = Math.max(0, Math.min(dense.length - 1, i + k)); sx += dense[j].x; sz += dense[j].z; n++; }
    for (let k = -WY; k <= WY; k++) { const j = Math.max(0, Math.min(dense.length - 1, i + k)); sy += dense[j].y; ny++; }
    const mx = sx / n, mz = sz / n, o = dense[i];
    for (const w of [1, 0.6, 0.3, 0]) {
      const x = o.x + (mx - o.x) * w, z = o.z + (mz - o.z) * w;
      if (w === 0 || !pl.blocked(x, z, o.y, 0.2)) { out[i].x = x; out[i].z = z; break; }
    }
    out[i].y = sy / ny;
  }
  out[0] = { ...dense[0] }; out[out.length - 1] = { ...dense[dense.length - 1] };
  return out;
}
