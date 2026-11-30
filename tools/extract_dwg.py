#!/usr/bin/env python3
"""Lee las entidades de un DWG (ver dwg_dump.mjs + dwg_entities.mjs -> ents.json) y escribe el modelo
de Virtual ARQ (muros por nivel, vidrios, niveles) en coordenadas del visor.
Uso: python3 extract_dwg.py ents.json models/barillas.json
Origen del visor: x a la derecha, z hacia la calle (frente z=0, la casa crece hacia -z), y arriba."""
import json, sys, math
E = json.load(open(sys.argv[1]))
OUT = sys.argv[2]
# --- cajas de cada planta en el DWG (m) y su origen ---
PLAN = {'pb': dict(box=(3724, 3733.8, 4538, 4552), X0=3725.91), 'pa': dict(box=(3734, 3752, 4538, 4552), X0=3734.46)}
Y1 = 4549.31          # muro norte exterior -> x = 0
r2 = lambda v: round(v, 3)

def lines(layer, box):
    x0, x1, y0, y1 = box; out = []
    for e in E:
        if e['l'] == layer and e['t'] == 'LINE':
            a, b = e['a'], e['b']
            if x0 <= a[0] <= x1 and x0 <= b[0] <= x1 and y0 <= a[1] <= y1 and y0 <= b[1] <= y1: out.append((a, b))
    return out

def pair(S, hor, tmin=0.08, tmax=0.36):
    S = sorted(S); R = []
    for i, (c1, a1, b1) in enumerate(S):
        for (c2, a2, b2) in S[i + 1:]:
            d = c2 - c1
            if d > tmax: break
            if d < tmin: continue
            lo, hi = max(a1, a2), min(b1, b2)
            if hi - lo > 0.03: R.append((c1, c2, lo, hi))
    return R

def to_view(plan, hor, c0, c1, a, b):
    """pared del DWG (rectangulo) -> rectangulo del visor"""
    X0 = PLAN[plan]['X0']
    if hor:   # paralela a X del DWG: ocupa X a..b, Y c0..c1  -> z = -(X-X0), x = Y1-Y
        return dict(x0=r2(Y1 - c1), x1=r2(Y1 - c0), z0=r2(-(b - X0)), z1=r2(-(a - X0)))
    return dict(x0=r2(Y1 - b), x1=r2(Y1 - a), z0=r2(-(c1 - X0)), z1=r2(-(c0 - X0)))

walls, glass = {}, {}
for plan, cfg in PLAN.items():
    H = []; V = []
    for a, b in lines('muro', cfg['box']):
        if abs(a[1] - b[1]) < 1e-3: H.append((a[1], min(a[0], b[0]), max(a[0], b[0])))
        elif abs(a[0] - b[0]) < 1e-3: V.append((a[0], min(a[1], b[1]), max(a[1], b[1])))
    walls[plan] = [to_view(plan, True, *r) for r in pair(H, True)] + [to_view(plan, False, *r) for r in pair(V, False)]
    # vidrios: lineas azules (capa viga-ventana) agrupadas
    G = []
    for a, b in lines('viga-ventana', cfg['box']):
        if abs(a[1] - b[1]) < 1e-3 and abs(a[0] - b[0]) > 0.3: G.append(('h', a[1], min(a[0], b[0]), max(a[0], b[0])))
        elif abs(a[0] - b[0]) < 1e-3 and abs(a[1] - b[1]) > 0.3: G.append(('v', a[0], min(a[1], b[1]), max(a[1], b[1])))
    groups = []
    for o, c, lo, hi in sorted(G):
        for g in groups:
            if g['o'] == o and abs(g['c'] - c) < 0.2 and lo < g['b'] and hi > g['a']:
                g['a'] = min(g['a'], lo); g['b'] = max(g['b'], hi); break
        else: groups.append(dict(o=o, c=c, a=lo, b=hi))
    X0 = cfg['X0']; out = []
    for g in groups:
        if g['o'] == 'h':   # X del DWG = z del visor, la linea esta en Y fijo -> x fijo
            out.append(dict(o='h', c=r2(Y1 - g['c']), a=r2(-(g['b'] - X0)), b=r2(-(g['a'] - X0))))  # recorre z; 'h' del visor = paralela a z? -> se marca aparte
        else:
            out.append(dict(o='v', c=r2(-(g['c'] - X0)), a=r2(Y1 - g['b']), b=r2(Y1 - g['a'])))
    glass[plan] = out
# en el visor: 'h' = muro paralelo a x (z fijo); 'v' = paralelo a z (x fijo). Convertimos los vidrios a esa convencion:
for plan in glass:
    for g in glass[plan]:
        g['o'] = 'v' if g['o'] == 'h' else 'h'
model = {
    'meta': {'fuente': 'PROYECTO_BARILLAS_2018.dwg (Vivienda unifamiliar, Residenciales Miralago, Villa Canales)', 'escala': 1, 'unidad': 'm',
             'nota': 'x a la derecha (norte en x=0), z hacia la calle; origen en la esquina frontal norte de la planta alta. Extraido con tools/extract_dwg.py'},
    'levels': {'calle': 0.0, 'garaje': 0.10, 'pb': 0.10, 'pa': 2.60, 'techo': 5.30, 'pisoAPiso': 2.5, 'alturaLibre': 2.5, 'losa': 0.2},
    'walls': walls, 'glass': glass,
}
json.dump(model, open(OUT, 'w'), indent=1)
print({k: len(v) for k, v in walls.items()}, {k: len(v) for k, v in glass.items()})
