// Muebles y electrodomesticos detallados hechos por codigo (sin archivos externos):
// gabinetes de cocina con puertas y tiradores, fregadero con llave, horno, lavadora, pila,
// sillones con cojines, mesa de centro, mesitas de noche con lampara.
// Todos se construyen en un marco local (frente hacia +z, centro de la huella en el origen, y=0 en el piso)
// y luego se giran con 'face' ('+z' | '+x' | '-z' | '-x'), igual que los modelos GLB.
import * as THREE from 'three';

export const PROC = { counter: 1, appliance: 1, armchair: 1, coffee: 1, nightstand: 1 };

const FACE_YAW = { '+z': 0, '+x': 90, '-z': 180, '-x': -90 };

// ---------- materiales propios (colores lisos, con un poco de brillo) ----------
const mats = {};
function mat(key, color, o = {}) {
  if (!mats[key]) mats[key] = new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...o });
  return mats[key];
}
const P = {
  door: () => mat('door', 0xd9d2c5, { roughness: 0.5 }),              // frente de gabinete (melamina crema)
  doorDark: () => mat('doorDark', 0x5a3d2b, { roughness: 0.55 }),     // madera oscura
  groove: () => mat('groove', 0x2a2623, { roughness: 0.9 }),
  steel: () => mat('steel', 0xb9bcc0, { roughness: 0.28, metalness: 0.85 }),
  steelDark: () => mat('steelDark', 0x6f7378, { roughness: 0.35, metalness: 0.8 }),
  black: () => mat('black', 0x151515, { roughness: 0.35 }),
  glassDark: () => mat('glassDark', 0x0c1218, { roughness: 0.08, metalness: 0.2 }),
  white: () => mat('white', 0xeeeeea, { roughness: 0.35 }),
  frame: () => mat('frame', 0x38383b, { roughness: 0.85 }),            // estructura de sillon
  cushion: () => mat('cushion', 0x6c5d4e, { roughness: 0.95 }),        // cojin cafe grisaceo
  legWood: () => mat('legWood', 0x3b2a1e, { roughness: 0.6 }),
  shade: () => mat('shade', 0xf1e6cc, { roughness: 0.9, emissive: 0x3a3020, emissiveIntensity: 0.6 }),
};

// ---------- helpers de geometria ----------
function scaleUV(geo, w, h, d) {
  const uv = geo.attributes.uv, n = geo.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
    const [a, b] = nx > 0.5 ? [d, h] : ny > 0.5 ? [w, d] : [w, h];
    uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b);
  }
}
// caja con centro (x,y,z) y tamano (w,h,d)
function bx(parent, w, h, d, m, x, y, z, o = {}) {
  const geo = new THREE.BoxGeometry(w, h, d);
  if (o.uv !== false) scaleUV(geo, w, h, d);
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(x, y, z);
  mesh.castShadow = o.cast !== false; mesh.receiveShadow = true;
  parent.add(mesh); return mesh;
}
// caja con esquinas redondeadas (r)
function rbox(parent, w, h, d, r, m, x, y, z) {
  const seg = 4, geo = new THREE.BoxGeometry(w, h, d, seg, seg, seg);
  const p = geo.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.set(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z)));
    v.sub(c);
    if (v.lengthSq() > 1e-12) v.normalize().multiplyScalar(r);
    p.setXYZ(i, c.x + v.x, c.y + v.y, c.z + v.z);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true;
  parent.add(mesh); return mesh;
}
function cyl(parent, r0, r1, h, m, x, y, z, o = {}) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, o.seg || 20), m);
  mesh.position.set(x, y, z);
  if (o.rx) mesh.rotation.x = o.rx; if (o.rz) mesh.rotation.z = o.rz;
  mesh.castShadow = o.cast !== false; mesh.receiveShadow = true;
  parent.add(mesh); return mesh;
}

// ---------- gabinete de cocina ----------
// W (largo, x local) x D (fondo, z local), frente hacia +z. inserts: [{kind:'oven'|'sink', u:centro(m desde el borde izquierdo), w}]
function cabinet(M, W, D, inserts = []) {
  const g = new THREE.Group();
  const top = 0.9, plinthH = 0.1, bodyTop = 0.86;
  const x0 = -W / 2, zf = D / 2;
  // insertos ordenados
  const ins = inserts.map((i) => ({ ...i, a: i.u - i.w / 2, b: i.u + i.w / 2 })).sort((p, q) => p.a - q.a);
  // zocalo
  bx(g, W - 0.02, plinthH, D - 0.08, P.groove(), 0, plinthH / 2, -0.02);
  // cuerpo, en tramos (bajo el fregadero queda hueco para la tina)
  const sink = ins.find((i) => i.kind === 'sink');
  const bodyMat = P.door();
  const seg = (a, b, yTop) => { if (b - a > 0.01) bx(g, b - a, yTop - plinthH, D - 0.04, bodyMat, x0 + (a + b) / 2, (yTop + plinthH) / 2, -0.02); };
  if (sink) { seg(0, sink.a, bodyTop); seg(sink.a, sink.b, 0.7); seg(sink.b, W, bodyTop); } else seg(0, W, bodyTop);

  // frentes: puertas con cajon superior
  const frontZ = zf - 0.01;
  const grooveV = (u) => bx(g, 0.006, 0.76, 0.004, P.groove(), x0 + u, 0.48, frontZ + 0.011, { cast: false });
  const addDoors = (a, b) => {
    const n = Math.max(1, Math.round((b - a) / 0.5)), w = (b - a) / n;
    for (let k = 0; k < n; k++) {
      const u0 = a + k * w, u1 = u0 + w, cu = (u0 + u1) / 2;
      // puerta inferior y cajon superior
      bx(g, w - 0.008, 0.56, 0.02, P.door(), x0 + cu, 0.4, frontZ, { cast: false });
      bx(g, w - 0.008, 0.13, 0.02, P.door(), x0 + cu, 0.78, frontZ, { cast: false });
      // tirador de barra (puerta: vertical; cajon: horizontal)
      const hx = n === 1 ? cu : (k % 2 === 0 ? u1 - 0.05 : u0 + 0.05);
      bx(g, 0.014, 0.2, 0.014, P.steel(), x0 + hx, 0.5, frontZ + 0.03, { uv: false });
      bx(g, Math.min(0.22, w - 0.14), 0.012, 0.012, P.steel(), x0 + cu, 0.78, frontZ + 0.028, { uv: false });
      if (k > 0) grooveV(u0);
    }
  };
  let cursor = 0;
  ins.forEach((i) => { addDoors(cursor, i.a); cursor = i.b; });
  addDoors(cursor, W);
  // linea oscura bajo la encimera
  bx(g, W, 0.012, 0.012, P.groove(), 0, 0.855, frontZ + 0.012, { cast: false });

  // horno empotrado
  ins.filter((i) => i.kind === 'oven').forEach((i) => {
    const cx = x0 + i.u, w = i.w - 0.03;
    bx(g, i.w, 0.78, 0.03, P.steelDark(), cx, 0.47, frontZ + 0.005);       // marco de acero
    bx(g, w, 0.1, 0.015, P.black(), cx, 0.78, frontZ + 0.025, { uv: false }); // panel de control
    for (let k = 0; k < 4; k++) cyl(g, 0.018, 0.018, 0.025, P.steel(), cx - 0.27 + k * 0.18, 0.78, frontZ + 0.045, { rx: Math.PI / 2, seg: 14 });
    bx(g, w - 0.06, 0.4, 0.012, P.glassDark(), cx, 0.43, frontZ + 0.024, { uv: false }); // ventana
    bx(g, w - 0.1, 0.022, 0.022, P.steel(), cx, 0.67, frontZ + 0.05, { uv: false });    // manija
    [-1, 1].forEach((s) => bx(g, 0.014, 0.03, 0.04, P.steel(), cx + s * (w / 2 - 0.05), 0.67, frontZ + 0.04, { uv: false }));
  });

  // encimera (con hueco para el fregadero)
  const topT = 0.04, ty = top - topT / 2, tz = 0.0, tD = D + 0.03, tzc = 0.015;
  if (sink) {
    const hw = sink.w - 0.06, hd = Math.min(0.38, D - 0.16), hz0 = -D / 2 + (D - hd) / 2 + 0.02;      // hueco
    const hzc = hz0 + hd / 2;
    const left = sink.a, right = W - sink.b, hzFront = hz0 + hd, hzBack = hz0;
    if (sink.a + 0.03 > 0) bx(g, sink.a + 0.03, topT, tD, M.counter, x0 + (sink.a + 0.03) / 2, ty, tzc);
    bx(g, W - sink.b + 0.03, topT, tD, M.counter, x0 + sink.b - 0.03 + (W - sink.b + 0.03) / 2, ty, tzc);
    const cu = sink.u;
    bx(g, hw, topT, hzBack - (-D / 2), M.counter, x0 + cu, ty, (-D / 2 + hzBack) / 2);
    bx(g, hw, topT, (D / 2 + 0.03) - hzFront, M.counter, x0 + cu, ty, (hzFront + D / 2 + 0.03) / 2);
    void left; void right;
    // tina de acero
    const sx = x0 + cu, bt = 0.72;
    bx(g, hw, 0.012, hd, P.steel(), sx, bt, hzc);
    bx(g, hw, top - bt, 0.012, P.steel(), sx, (top + bt) / 2, hz0 + 0.006);
    bx(g, hw, top - bt, 0.012, P.steel(), sx, (top + bt) / 2, hz0 + hd - 0.006);
    bx(g, 0.012, top - bt, hd, P.steel(), sx - hw / 2 + 0.006, (top + bt) / 2, hzc);
    bx(g, 0.012, top - bt, hd, P.steel(), sx + hw / 2 - 0.006, (top + bt) / 2, hzc);
    cyl(g, 0.03, 0.03, 0.004, P.black(), sx, bt + 0.008, hzc, { seg: 16 });     // desague
    // llave: columna + pico + palanca
    const fz = hz0 - 0.07;
    cyl(g, 0.016, 0.016, 0.26, P.steel(), sx, top + 0.13, fz);
    const spout = cyl(g, 0.011, 0.011, 0.2, P.steel(), sx, top + 0.27, fz + 0.09, { rx: Math.PI / 2 });
    void spout;
    bx(g, 0.012, 0.012, 0.07, P.steel(), sx + 0.045, top + 0.15, fz, { uv: false });
  } else {
    bx(g, W, topT, tD, M.counter, 0, ty, tzc);
  }
  void tz;
  return g;
}

// ---------- lavadora de carga frontal ----------
function washer(M) {
  const g = new THREE.Group(), W = 0.6, D = 0.62, H = 0.85;
  rbox(g, W, H, D, 0.015, P.white(), 0, H / 2, 0);
  const fz = D / 2;
  bx(g, W - 0.04, 0.1, 0.012, P.black(), 0, H - 0.09, fz + 0.004, { uv: false });    // panel
  cyl(g, 0.03, 0.03, 0.025, P.steel(), -0.17, H - 0.09, fz + 0.02, { rx: Math.PI / 2 });
  bx(g, 0.1, 0.03, 0.005, P.glassDark(), 0.1, H - 0.09, fz + 0.012, { uv: false });
  [0.17, 0.215].forEach((x) => cyl(g, 0.009, 0.009, 0.01, P.steel(), x, H - 0.09, fz + 0.015, { rx: Math.PI / 2, seg: 10 }));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 12, 40), P.steel());
  ring.position.set(0, 0.4, fz + 0.01); ring.castShadow = true; g.add(ring);
  cyl(g, 0.165, 0.165, 0.03, P.glassDark(), 0, 0.4, fz - 0.005, { rx: Math.PI / 2, seg: 40 });
  bx(g, 0.03, 0.12, 0.02, P.steelDark(), 0.2, 0.4, fz + 0.03, { uv: false });    // seguro
  [-1, 1].forEach((s) => bx(g, 0.04, 0.012, 0.04, P.black(), s * 0.24, 0.006, fz - 0.05, { uv: false }));
  return g;
}

// ---------- pila (lavadero) de concreto con tina ----------
function pila(M, W, D) {
  const g = new THREE.Group(), H = 0.9, t = 0.05;
  const m = M.counter;
  bx(g, W, 0.08, D, m, 0, 0.04, 0);
  bx(g, W, H - 0.08, t, m, 0, 0.08 + (H - 0.08) / 2, -D / 2 + t / 2);
  bx(g, W, H - 0.08, t, m, 0, 0.08 + (H - 0.08) / 2, D / 2 - t / 2);
  bx(g, t, H - 0.08, D, m, -W / 2 + t / 2, 0.08 + (H - 0.08) / 2, 0);
  bx(g, t, H - 0.08, D, m, W / 2 - t / 2, 0.08 + (H - 0.08) / 2, 0);
  bx(g, W - 2 * t, 0.04, D - 2 * t, P.steelDark(), 0, 0.3, 0);               // fondo de la tina
  cyl(g, 0.012, 0.012, 0.16, P.steel(), 0, H + 0.08, -D / 2 + t, {});
  cyl(g, 0.01, 0.01, 0.12, P.steel(), 0, H + 0.16, -D / 2 + t + 0.06, { rx: Math.PI / 2 });
  return g;
}

// ---------- sillon individual ----------
function armchair(M, W, D) {
  const g = new THREE.Group();
  const legH = 0.14, seatY = 0.30;
  // patas
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const l = cyl(g, 0.02, 0.014, legH, P.legWood(), sx * (W / 2 - 0.07), legH / 2, sz * (D / 2 - 0.07), { seg: 10 });
    l.rotation.z = -sx * 0.1; l.rotation.x = sz * 0.1;
  });
  const armW = 0.15;
  rbox(g, W, 0.16, D, 0.04, P.frame(), 0, legH + 0.08, 0);                      // base
  [-1, 1].forEach((s) => rbox(g, armW, 0.34, D - 0.06, 0.05, P.frame(), s * (W / 2 - armW / 2), legH + 0.16 + 0.1, 0.0)); // brazos
  rbox(g, W - 2 * armW + 0.02, 0.44, 0.14, 0.05, P.frame(), 0, seatY + 0.22 + 0.02, -D / 2 + 0.07).rotation.x = -0.12; // respaldo
  rbox(g, W - 2 * armW - 0.02, 0.12, D - 0.24, 0.05, P.cushion(), 0, seatY + 0.06 - 0.02, 0.06);   // cojin del asiento
  const back = rbox(g, W - 2 * armW - 0.04, 0.36, 0.1, 0.05, P.cushion(), 0, seatY + 0.28, -D / 2 + 0.2); back.rotation.x = -0.18;
  return g;
}

// ---------- mesa de centro ----------
function coffeeTable(M, W, D) {
  const g = new THREE.Group(), H = 0.42;
  rbox(g, W, 0.045, D, 0.012, M.wood, 0, H - 0.0225, 0);
  rbox(g, W - 0.2, 0.03, D - 0.2, 0.008, M.wood, 0, 0.16, 0);                      // repisa inferior
  [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => bx(g, 0.04, H - 0.045, 0.04, P.black(), sx * (W / 2 - 0.08), (H - 0.045) / 2, sz * (D / 2 - 0.08), { uv: false })));
  // detalle: libro y plato decorativo
  bx(g, 0.28, 0.035, 0.2, P.cushion(), -W / 4, H + 0.0175, 0.04, { uv: false }).rotation.y = 0.2;
  cyl(g, 0.11, 0.09, 0.03, P.white(), W / 5, H + 0.015, -0.05, { seg: 24 });
  return g;
}

// ---------- mesita de noche con lampara ----------
function nightstand(M, W, D) {
  const g = new THREE.Group(), H = 0.52;
  [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => bx(g, 0.03, 0.1, 0.03, P.legWood(), sx * (W / 2 - 0.04), 0.05, sz * (D / 2 - 0.04), { uv: false })));
  rbox(g, W, H - 0.1, D, 0.012, M.wood, 0, 0.1 + (H - 0.1) / 2, 0);
  const fz = D / 2;
  bx(g, W - 0.04, 0.012, 0.006, P.groove(), 0, 0.1 + (H - 0.1) / 2 + 0.01, fz + 0.001, { uv: false });
  [0.33, 0.2].forEach((y) => cyl(g, 0.012, 0.012, 0.02, P.steel(), 0, y, fz + 0.012, { rx: Math.PI / 2, seg: 10 }));
  // lampara
  cyl(g, 0.05, 0.06, 0.02, P.steelDark(), 0, H + 0.01, 0, { seg: 16 });
  cyl(g, 0.012, 0.012, 0.22, P.steelDark(), 0, H + 0.12, 0, { seg: 8 });
  cyl(g, 0.1, 0.15, 0.17, P.shade(), 0, H + 0.3, 0, { seg: 24, cast: false });
  return g;
}

// ---------- fabrica ----------
// f: elemento de extras.furniture ({t, x0,x1,z0,z1, face, kind, inserts, lvl}); M = materiales de la casa
export function buildProc(f, M, y0) {
  const fw = f.x1 - f.x0, fd = f.z1 - f.z0;
  const face = f.face || '+z', yaw = FACE_YAW[face] ?? 0;
  const swap = Math.abs(yaw) === 90;
  const W = swap ? fd : fw, D = swap ? fw : fd;           // tamano en el marco local
  let g;
  if (f.t === 'counter') g = cabinet(M, W, D, f.inserts || []);
  else if (f.t === 'appliance') g = f.kind === 'pila' ? pila(M, W, D) : washer(M);
  else if (f.t === 'armchair') g = armchair(M, W, D);
  else if (f.t === 'coffee') g = coffeeTable(M, W, D);
  else if (f.t === 'nightstand') g = nightstand(M, W, D);
  else return null;
  const root = new THREE.Group(); root.add(g);
  g.rotation.y = THREE.MathUtils.degToRad(yaw);
  if (f.t === 'appliance' && f.kind !== 'pila') {
    // la lavadora conserva su tamano real (0.60 x 0.62): se centra en la huella
    g.position.set(0, 0, 0);
  }
  root.position.set((f.x0 + f.x1) / 2, y0, (f.z0 + f.z1) / 2);
  root.traverse((o) => { if (o.isMesh) { o.castShadow = o.castShadow !== false; o.receiveShadow = true; } });
  return root;
}
