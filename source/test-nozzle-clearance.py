"""Run with blender -b --python-exit-code 1 --python source/test-nozzle-clearance.py."""
import math
from pathlib import Path
import struct
from mathutils.bvhtree import BVHTree


def tree(points):
    faces = [(i, i+1, i+2) for i in range(0, len(points), 3)]
    return BVHTree.FromPolygons(points, faces, all_triangles=True)


# Use the actual exported triangles. Exclude only the spherical bearings
# that the moving sleeves are meant to seat on.
raw = list(struct.iter_unpack('<3h3b3B4B', Path('public/hull.bin').read_bytes()))
fixed, moving = [], []
for i in range(0, len(raw), 3):
    points = [(x/4000, y/4000, z/4000) for x, y, z, *_ in raw[i:i+3]]
    if raw[i][7]:
        moving.extend(points)
    elif not all(abs(math.hypot(abs(x)-1.77, y+4, z-.11)-.795) < .0004 for x, y, z in points):
        fixed.extend(points)

body = tree(fixed)
assert moving and fixed
for angle in range(111):
    c = math.cos(math.radians(angle))
    s = math.sin(math.radians(angle))
    jets = tree([(x, -4+(y+4)*c-(z-.11)*s, .11+(y+4)*s+(z-.11)*c) for x, y, z in moving])
    hits = body.overlap(jets)
    assert not hits, (angle, len(hits), fixed[3*hits[0][0]])
print('Both articulated outlets clear the airframe at 0–110 degrees')
