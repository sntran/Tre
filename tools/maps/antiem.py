#!/usr/bin/env python3
# Make the map of the island of Mai An Tiêm (issue 243, docs/MAIANTIEM.md, "The land"): a beach, a mountain of rock with a
# cave, a small stream, and the sea all around, near the real Nga Sơn in Thanh Hóa. The plain of today was under the sea in
# the story, so the land file says that all low land is sea ("sea"), and the real hills of Tam Điệp stand in the north.
# On every map, north is map -y, and east is map +x. The eye looks from the south-east, so the mountain is behind the beach.
import math, os, random, sys
sys.path.insert(0, os.path.dirname(__file__))
from maplib import M, dump, place_def

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "..", "data", "maps")
AT = [105.985, 20.014]
W = 112  # cells of each side of the stamp
MID = 54
RADIUS = 28

def digit(n):
    return '0123456789abcdefghijklmnopqrstuvwxyz'[n]

A = M('nga-son', 'place.ngason', W // 2, W // 2, '_')
A.geo = {'at': AT, 'north': [0, -1]}

# The edge of the island: a circle with soft bays.
def edge(x, y):
    a = math.atan2(y + 0.5 - MID, x + 0.5 - MID)
    r = RADIUS + 2.4 * math.sin(a * 3 + 0.7) + 1.6 * math.sin(a * 5 + 2.1) + 1.0 * math.sin(a * 9)
    return r - math.hypot(x + 0.5 - MID, y + 0.5 - MID)

# The mountain in big steps (cells: x0, y0, x1, y1, height). Its south face is one wall, and the mouth of the cave is there.
ROCK = [(35, 29, 57, 48, 9), (38, 28, 54, 44, 14), (40, 29, 51, 41, 19), (42, 30, 49, 37, 24), (44, 32, 47, 35, 28)]
LEDGE = [(35, 40, 38, 45), (54, 32, 57, 37), (51, 29, 54, 32), (41, 41, 47, 44), (48, 30, 51, 34), (43, 37, 48, 39), (44, 32, 47, 33)]
# The stream: from a small fall at the east side of the mountain to the sea in the north-east.
STREAM = [(57, 37), (60, 38), (64, 35), (69, 36), (74, 32), (82, 29)]
# Where nothing grows, because the works and the fire are there: (x, y, r).
OPEN = [(47, 57, 10), (69, 52, 9), (62, 67, 10), (71, 69, 8), (62, 42, 4)]

def seg(p, a, b):
    (px, py), (ax, ay), (bx, by) = p, a, b
    k = max(0, min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
    return math.hypot(px - ax - k * (bx - ax), py - ay - k * (by - ay))

rnd = random.Random(243)
top = {}
for y in range(W):
    for x in range(W):
        d = edge(x, y)
        rock = max([h for x0, y0, x1, y1, h in ROCK if x0 <= x < x1 and y0 <= y < y1] or [0])
        water = min(seg((x + 0.5, y + 0.5), a, b) for a, b in zip(STREAM, STREAM[1:]))
        if rock:
            green = any(x0 <= x < x1 and y0 <= y < y1 for x0, y0, x1, y1 in LEDGE)
            # A rough edge: some blocks are broken off, but never at the wall with the cave.
            if y < 45 and rnd.random() < 0.08: rock -= 1
            ch, z = ('.' if green else 'r'), rock
        elif d < -3: ch, z = '^', 0
        elif d < 0: ch, z = ':', 1
        elif water < 1.7: ch, z = 's', 1
        elif water < 2.6: ch, z = '_', 2
        elif d > 5 and math.hypot(x - 46, y - 38) < 21 and y < 50 and not any(math.hypot(x - a, y - b) < r for a, b, r in OPEN): ch, z = '.', 2
        else: ch, z = '_', 2
        top[(x, y)] = ch
        A.cells.append((x, y, ch, digit(z)))

def free(x, y, r):
    return all(math.hypot(x - a, y - b) >= q + r for a, b, q in OPEN) and top[(x, y)] in '._' and edge(x, y) > 3

A.obj('cave', 'cave', 21, 24, 4, 1)
# Fan palms (cọ) around the beach, and some bushes at the foot of the mountain.
PALMS = [(17, 27), (15, 23), (18, 32), (29, 15), (32, 17), (33, 15), (35, 19), (38, 22), (39, 28), (38, 31), (22, 36), (25, 38), (16, 17), (20, 14)]
for i, (x, y) in enumerate(PALMS):
    if free(x * 2, y * 2, 2): A.obj(f'palm{i}', 'fan-palm', x, y)
A.many('bush', 'shrub', [(17, 21), (29, 23), (30, 20), (26, 14)])
A.many('rock', 'rock', [(18, 34), (37, 24), (31, 15)])
A.spawn = {'x': 35.0, 'y': 35.0}
A.places = {'island': {'x': 27.0, 'y': 27.0}, 'landing': {'x': 36.0, 'y': 36.5}, 'cave': {'x': 23.0, 'y': 25.5}, 'fall': {'x': 29.5, 'y': 19.0}}
A.life = [
    {'kind': 'fish', 'n': 4, 'x': 43.0, 'y': 37.0, 'r': 2},
    {'kind': 'bird', 'n': 5, 'x': 29.0, 'y': 25.0, 'r': 3},
]
A.triggers = [
    {'id': 'cave', **A.rect('cave'), 'on': 'tap', 'action': {'textKey': 'map.cave'}},
]

PLANE = {
    '_about': ('The land of Mai An Tiêm on the plane (src/core/gen/tiles.js; the fields are in land-giong.json). sea: '
               'all land this low (meters) is sea, as it was when the sea came to the foot of the mountain. edge: the '
               'land is a circle around a real place (at), r cells wide on each side; past it lies the mist. Made by '
               'tools/maps/antiem.py; do not change it by hand.'),
    'id': 'nga-son',
    'plane': {'origin': [102.0, 23.5], 'trueLat': 16, 'scale': 45},
    'tiles': ['N20E105'],
    'startTiles': ['N20E105'],
    'edge': {'at': AT, 'r': 190},
    'sea': {'low': 12},
    'frames': [
        {'id': 'nga-son', 'cell': [MID, MID], 'at': AT, 'quiet': 0, 'note': 'the middle of the island'},
    ],
    'pins': [],
    'base': 2,
    'relief': {'low': 16, 'k': 0.8},
    'rivers': [],
    'roads': [],
    'road': {'steep': 0.7, 'climb': 40, 'keep': 0.06},
    'wet': {'scale': 22, 'near': 0, 'over': 0, 'terrace': 99},
    'blend': 6,
    'dike': 5,
    'mist': {'fade': 12, 'walk': 4},
}

d = place_def(A, 'nga-son', (W, W), (0, 0), [(0, 0, W // 2, W // 2)])
d['_about'] = d['_about'].replace('tools/maps/era1.py', 'tools/maps/antiem.py')
d['legend'] = {**d['legend'], ':': 'surf', '^': 'sea'}
with open(os.path.join(OUT, f'{A.id}.json'), 'w') as f:
    f.write(dump(d) + '\n')
print(A.id, W)
with open(os.path.join(OUT, '..', 'world', 'land-nga-son.json'), 'w') as f:
    f.write(dump(PLANE) + '\n')
