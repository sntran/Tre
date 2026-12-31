#!/usr/bin/env python3
# Make the maps of the land of Lang Liêu (#224, docs/BANHCHUNG.md, "Part 2"): Dữu Lâu on the north bank of the Red
# River, near the place where three rivers meet (the Thao, which is the Red River here, the Lô, and the Đà), and
# Nghĩa Lĩnh, the hill of the Hùng Kings, with a road that turns up to the hall. The land is small: past its edge lies
# the mist. On every map, north is map -y, and east is map +x.
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from maplib import M, dump, place_def

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "..", "data", "maps")
NORTH = [0, -1]

# ---------------------------------------------------------------- Dữu Lâu, on the Red River
# One small house, its yard with the mat of the works, one paddy, a patch of taro, and the landing. Nobody else lives
# here: "Ta chỉ có lúa với khoai."
A = M('du-lau', 'place.dulau', 34, 35)
A.geo = {'at': [105.388, 21.311], 'north': NORTH}
A.fill(4, 11, 11, 7, 'y')
A.fill(15, 13, 1, 2, '=')
A.fill(16, 0, 2, 23, '=')
A.fill(20, 3, 11, 15, 'f')
A.fill(18, 9, 2, 1, '=')
# The river: the sand of the north bank, the water, and the sand of the south bank. A small wooden landing.
A.fill(0, 22, 34, 1, '_')
A.fill(0, 23, 34, 10, '~')
A.fill(0, 33, 34, 1, '_')
A.fill(16, 22, 2, 1, '=')
A.fill(16, 23, 2, 2, 'B')
A.flowers(26, 41)
A.obj('lieu-house', 'hut', 4, 7, 3, 3)
A.obj('lieu-rice', 'rice-stack', 8, 8)
A.obj('lieu-hay', 'haystack', 10, 8)
A.obj('lieu-jar', 'jar', 7, 9)
A.obj('lieu-boat', 'boat', 18, 23, 2, 1, water=True)
A.many('taro', 'herbs', [(3, 19), (4, 19), (5, 19), (6, 19), (3, 20), (4, 20), (5, 20), (6, 20)])
A.many('tree', 'tree', [(1, 4), (12, 3), (32, 1), (32, 19), (12, 20), (25, 20)])
A.many('bamboo', 'bamboo', [(2, 13), (1, 10), (9, 4), (28, 20)])
A.many('banana', 'banana', [(13, 9), (2, 6), (14, 6)])
A.spawn = {'x': 17.0, 'y': 21.2}
A.places = {
    'landing': {'x': 17.0, 'y': 21.2},
    'lieu-yard': {'x': 9.5, 'y': 14.5},
}
A.life = [
    {'kind': 'chicken', 'n': 2, 'x': 12.5, 'y': 11.5, 'r': 1.0},
    {'kind': 'duck', 'n': 3, 'x': 26.0, 'y': 10.0, 'r': 2},
    {'kind': 'fish', 'n': 4, 'x': 12.0, 'y': 25.0, 'r': 2},
    {'kind': 'kingfisher', 'n': 1, 'x': 14.3, 'y': 22.65, 'r': 0},
    {'kind': 'bird', 'n': 4, 'x': 25.0, 'y': 5.0, 'r': 3},
]
A.triggers = [
    {'id': 'field', 'x': 20, 'y': 3, 'w': 11, 'h': 15, 'on': 'tap', 'action': {'textKey': 'map.field.lieu'}},
    {'id': 'river', 'x': 0, 'y': 23, 'w': 34, 'h': 10, 'on': 'tap', 'action': {'textKey': 'map.river.three'}},
]

# ---------------------------------------------------------------- Nghĩa Lĩnh, the hill with the hall of the king
# The height tiles of the land have a value every 550 m, and this hill is smaller than that: they make a low back of it.
# So the hill is hand-made on the real land: a flat top, slopes that a child can walk (one step for each 2.2 cells), and
# a road that turns three times on the south side.
B = M('nghia-linh', 'place.nghialinh', 28, 30)
B.geo = {'at': [105.322, 21.369], 'north': NORTH}
B.flowers(20, 17)
TOP = (17, 14, 39, 37)  # the flat top (cells: x0, y0, x1, y1)
RISE = 7
WAY = [(28, 60), (28, 54), (42, 50), (14, 45), (37, 40.5), (28, 35)]
def seg_dist(p, a, b):
    (px, py), (ax, ay), (bx, by) = p, a, b
    k = max(0, min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
    return ((px - ax - k * (bx - ax)) ** 2 + (py - ay - k * (by - ay)) ** 2) ** 0.5
for y in range(60):
    for x in range(56):
        far = (max(TOP[0] - x, 0, x - TOP[2] + 1) ** 2 + max(TOP[1] - y, 0, y - TOP[3] + 1) ** 2) ** 0.5
        z = 2 + max(0, RISE - int(far / 2.2))
        way = min(seg_dist((x + 0.5, y + 0.5), a, b) for a, b in zip(WAY, WAY[1:])) < 1.6
        yard = 19 <= x < 37 and 26 <= y < 36
        B.cells.append((x, y, '=' if way and y >= 35 else 'y' if yard else B.g[y // 2][x // 2], z))
B.obj('king-hall', 'dinh', 11, 8, 6, 4)
B.obj('king-drum', 'drum', 17, 14)
B.many('tree', 'tree', [(1, 3), (25, 4), (2, 27), (24, 27), (9, 8), (18, 8)])
B.many('bamboo', 'bamboo', [(4, 9), (23, 12), (3, 17)])
B.many('areca', 'areca', [(9, 12), (18, 12)])
B.spawn = {'x': 14.0, 'y': 27.0}
B.places = {'king-yard': {'x': 14.0, 'y': 15.0}, 'king-foot': {'x': 14.0, 'y': 28.0}}
B.life = [{'kind': 'bird', 'n': 5, 'x': 14.0, 'y': 6.0, 'r': 3}]
B.triggers = [{'id': 'king-hall', **B.rect('king-hall'), 'on': 'tap', 'action': {'textKey': 'map.kinghall'}}]

PLACES = [
    (A, (68, 70), (0, 0), [(0, 0, 34, 35)]),
    (B, (56, 60), (0, 0), [(0, 0, 28, 30)]),
]

PLANE = {
    '_about': ('The land of Lang Liêu on the plane (src/core/gen/tiles.js; the fields are in land-giong.json). edge: the '
               'land is a circle around a real place (at), r cells wide on each side; past it lies the mist. Made by '
               'tools/maps/langlieu.py; do not change it by hand.'),
    'id': 'van-lang',
    'plane': {'origin': [102.0, 23.5], 'trueLat': 16, 'scale': 45},
    'tiles': ['N21E105'],
    'startTiles': ['N21E105'],
    'edge': {'at': [105.356, 21.338], 'r': 190},
    'frames': [
        {'id': 'du-lau', 'cell': [34, 50], 'at': [105.388, 21.3065], 'quiet': 24, 'note': 'the middle of the river at the landing'},
        {'id': 'nghia-linh', 'cell': [28, 56], 'at': [105.322, 21.3606], 'lift': True, 'quiet': 24, 'note': 'the foot of the hill, south of the hall: the hand-made hill stands on the land there'},
    ],
    'pins': [
        {'river': 'hong', 'frame': 'du-lau', 'cell': [0, 56]},
        {'river': 'hong', 'frame': 'du-lau', 'cell': [68, 56]},
    ],
    'base': 2,
    'relief': {'low': 16, 'k': 0.8},
    'rivers': [
        {'id': 'hong', 'water': 20, 'bank': 2, 'bend': 2},
        {'id': 'lo', 'water': 16, 'bank': 2, 'bend': 2},
        {'id': 'da', 'water': 16, 'bank': 2, 'bend': 2},
    ],
    'roads': [
        {'id': 'hill', 'width': 4, 'bend': 2, 'points': [['du-lau', 34, 0], ['nghia-linh', 28, 59]]},
    ],
    'road': {'steep': 0.7, 'climb': 40, 'keep': 0.06},
    'wet': {'scale': 22, 'near': 14, 'over': 0.15, 'terrace': 14},
    'blend': 10,
    'dike': 5,
    'mist': {'fade': 12, 'walk': 4},
}

for m, size, offset, stamps in PLACES:
    d = place_def(m, 'van-lang', size, offset, stamps)
    d['_about'] = d['_about'].replace('tools/maps/era1.py', 'tools/maps/langlieu.py')
    with open(os.path.join(OUT, f'{m.id}.json'), 'w') as f:
        f.write(dump(d) + '\n')
    print(m.id, size)
with open(os.path.join(OUT, '..', 'world', 'land-van-lang.json'), 'w') as f:
    f.write(dump(PLANE) + '\n')
