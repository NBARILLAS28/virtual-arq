// Planificador de caminos para el recorrido automatico: busca una ruta sin choques sobre las
// mismas cajas solidas y superficies que usa el modo "Recorrer a pie" (incluye escaleras y rampas).
const STEP_UP = 0.46, STEP_DOWN = 0.62;

export class PathPlanner {
  constructor(house, { cell = 0.2, radius = 0.24, wide = 0.55 } = {}) {
    this.house = house; this.cell = cell; this.r = radius; this.wide = wide;
  }
  ground(x, z, feet) {
    let best = null;
    for (const s of this.house.surfaces) {
      if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue;
      let y = s.y;
      if (s.ramp) { const t = (z - s.z0) / (s.z1 - s.z0); y = s.y0 + (s.y1 - s.y0) * t; }
      if (y > feet + STEP_UP || y < feet - STEP_DOWN) continue;
      if (best === null || y > best) best = y;
    }
    return best;
  }
  blocked(x, z, feet, r = this.r) {
    for (const s of this.house.solids) {
      if (x + r > s.x0 && x - r < s.x1 && z + r > s.z0 && z - r < s.z1 && s.y1 > feet + 0.4 && s.y0 < feet + 1.75) return true;
    }
    return false;
  }
  // ruta de (x,z,y) a (x,z): devuelve [{x,z,y}] densa o null
  find(a, b, maxNodes = 400000) {
    const c = this.cell, key = (ix, iz, iy) => ix + ',' + iz + ',' + iy;
    const ix0 = Math.round(a.x / c), iz0 = Math.round(a.z / c), gx = Math.round(b.x / c), gz = Math.round(b.z / c);
    const open = [{ ix: ix0, iz: iz0, y: a.y, g: 0, f: 0, p: null }];
    const best = new Map([[key(ix0, iz0, Math.round(a.y / 0.1)), 0]]);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    let n = 0;
    while (open.length && n++ < maxNodes) {
      let bi = 0; for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
      const cur = open.splice(bi, 1)[0];
      if (Math.abs(cur.ix - gx) <= 1 && Math.abs(cur.iz - gz) <= 1 && (b.y === undefined || Math.abs(cur.y - b.y) < 0.3)) {
        const out = []; for (let q = cur; q; q = q.p) out.push({ x: q.ix * c, z: q.iz * c, y: q.y });
        return out.reverse();
      }
      for (const [dx, dz] of dirs) {
        const nx = cur.ix + dx, nz = cur.iz + dz, x = nx * c, z = nz * c;
        if (this.blocked(x, z, cur.y)) continue;
        const gy = this.ground(x, z, cur.y); if (gy === null) continue;
        // no cruzar esquinas diagonales entre dos solidos
        if (dx && dz && (this.blocked(cur.ix * c + dx * c, cur.iz * c, cur.y) || this.blocked(cur.ix * c, cur.iz * c + dz * c, cur.y))) continue;
        let cost = Math.hypot(dx, dz) * c;
        if (this.blocked(x, z, gy, this.wide)) cost *= 4;            // preferir pasar lejos de muros
        if (Math.abs(gy - cur.y) > 0.01) cost += 0.02;
        const g = cur.g + cost, k = key(nx, nz, Math.round(gy / 0.1));
        if (best.has(k) && best.get(k) <= g) continue;
        best.set(k, g);
        open.push({ ix: nx, iz: nz, y: gy, g, f: g + Math.hypot(nx - gx, nz - gz) * c, p: cur });
      }
    }
    return null;
  }
  // quita puntos intermedios mientras la linea recta siga libre (misma altura de piso)
  simplify(path) {
    const out = [path[0]]; let i = 0;
    while (i < path.length - 1) {
      let j = path.length - 1;
      for (; j > i + 1; j--) if (this.clear(path[i], path[j])) break;
      out.push(path[j]); i = j;
    }
    return out;
  }
  clear(p, q) {
    const d = Math.hypot(q.x - p.x, q.z - p.z), n = Math.ceil(d / 0.1);
    if (Math.abs(q.y - p.y) > 0.05) return false;
    for (let k = 0; k <= n; k++) {
      const x = p.x + (q.x - p.x) * k / n, z = p.z + (q.z - p.z) * k / n;
      if (this.blocked(x, z, p.y, this.r + 0.12)) return false;
      const g = this.ground(x, z, p.y); if (g === null || Math.abs(g - p.y) > 0.02) return false;
    }
    return true;
  }
}
