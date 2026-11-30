#!/usr/bin/env python3
"""Genera models/barillas.extras.json (muebles, escalera, vacios y obra exterior) en coordenadas del visor.
Las posiciones de muebles se midieron sobre el plano arquitectonico del DWG (capa mobiliario), aprox."""
import json
Y1 = 4549.31; XA = 3734.46; XB = 3725.91
def rect(X0, X1, Ya, Yb, base=XA):
    """caja del DWG (X0..X1, Ya..Yb) -> visor"""
    return dict(x0=round(Y1 - max(Ya, Yb), 3), x1=round(Y1 - min(Ya, Yb), 3), z0=round(-(max(X0, X1) - base), 3), z1=round(-(min(X0, X1) - base), 3))
def pt(X, Y, base=XA): return round(Y1 - Y, 3), round(-(X - base), 3)
F = []
def f(t, X0, X1, Ya, Yb, **k): F.append(dict(t=t, lvl='pa', **rect(X0, X1, Ya, Yb), **k))
# cocina
f('counter', 3734.61, 3736.68, 4548.56, 4549.15); f('counter', 3734.61, 3735.21, 4546.82, 4548.56)
f('fridge', 3736.70, 3737.45, 4548.42, 4549.13, yaw=90)
# comedor
f('table', 3738.03, 3738.93, 4546.80, 4547.70)
f('chair', 3738.30, 3738.70, 4547.74, 4548.14, yaw=90); f('chair', 3738.26, 3738.66, 4546.36, 4546.76, yaw=-90)
f('chair', 3737.63, 3738.03, 4547.00, 4547.40, yaw=180); f('chair', 3738.93, 3739.33, 4546.98, 4547.38, yaw=0)
# sala (sofa en L y mesa de centro)
f('sofa', 3734.67, 3738.27, 4543.45, 4544.37, yaw=-90); f('sofa', 3734.67, 3735.59, 4544.37, 4545.43, yaw=180, keepBox=False)
f('coffee', 3735.96, 3737.60, 4545.27, 4545.76)
# dormitorio (dos camas) y principal
f('bed', 3743.17, 3744.08, 4547.12, 4549.15, yaw=-90); f('bed', 3745.14, 3746.05, 4547.14, 4549.15, yaw=-90)
f('wardrobe', 3744.42, 3746.04, 4545.91, 4546.28, yaw=-90)
f('wardrobe', 3746.27, 3749.25, 4548.78, 4549.15, yaw=90)
f('bed', 3747.22, 3749.26, 4545.98, 4548.00, yaw=0)
D = []
def d(m, X, Y, **k):
    x, z = pt(X, Y); D.append(dict(m=m, lvl='pa', x=x, z=z, **k))
d('stove', 3735.95, 4548.85, y=0.9, yaw=90)
d('vanity', 3741.02, 4548.90, yaw=90); d('toilet', 3741.60, 4548.80, yaw=90)
for X, Y in ((3736.5, 4546.0), (3741.0, 4545.6)):
    pass
ex = {
 '_nota': 'Muebles y obra exterior de la vivienda Barillas (DWG 2018). Aproximados, medidos sobre el plano.',
 'lot': dict(x0=0, x1=6.1, zFront=0.0, zBack=-15.0),
 'floors': dict(garaje=0.10, pa=2.60, techo=5.30, terreno=2.55),
 'garage': dict(x0=0.15, x1=5.95, z0=-5.95, z1=0.0),
 # escalera en L junto al muro norte del garage (PB x 3729.14.. -> visor)
 'stair': dict(
   a=dict(x0=0.15, x1=1.05, zStart=-3.23, treads=6, tread=0.278, risers=7, rise=0.184),   # tramo A hacia -z
   landing=dict(x0=0.15, x1=1.05, z0=-5.95, z1=-4.90, y=1.388),
   b=dict(x0=1.05, x1=2.61, z0=-5.95, z1=-5.05, treads=5, risers=6, rise=0.202)),         # tramo B hacia +x
 'voids': dict(
   pa=[dict(name='escalera A', x0=0.15, x1=1.05, z0=-5.95, z1=-3.23), dict(name='escalera B', x0=1.05, x1=2.61, z0=-5.95, z1=-5.05)],
   roof=[dict(name='jardin', x0=1.65, x1=3.40, z0=-8.60, z1=-7.25), dict(name='patio', x0=4.60, x1=5.95, z0=-14.85, z1=-11.10)]),
 'frontPB': dict(wallNorth=dict(x0=0.0, x1=1.6, z0=-0.55, z1=-0.40), door=dict(x0=1.6, x1=2.85, z=-0.40), gate=dict(x0=2.94, x1=5.95, z=-0.05, h=2.2)),
 'garden': dict(jardin=dict(x=2.52, z=-7.9, w=1.5, d=1.2), ),
 'shower': dict(x0=0.15, x1=1.10, z0=-8.55, z1=-7.56),
 'furniture': F, 'decor': D,
}
json.dump(ex, open('models/barillas.extras.json', 'w'), indent=1)
print(len(F), len(D))
