"""Build the 30 arc-minute bathymetry atlas. Pass the downloaded grid as argv[1].
GMT earth_relief_30m_p, SRTM15+ v2.7, Tozer et al. (2019)
https://doi.org/10.1029/2019EA000658
https://oceania.generic-mapping-tools.org/server/earth/earth_relief/earth_relief_30m_p.grd
The input's pixel centres are south to north. Depth is square-root encoded
for extra precision on the continental shelves. Coastlines remain separate.
"""
from pathlib import Path
import sys
import h5py
import numpy as np

with h5py.File(sys.argv[1]) as src:
    assert src['z'].shape == (360, 720)
    assert src['lon'][0] == -179.75 and src['lat'][0] == -89.75
    depth = np.maximum(0, -src['z'][:].astype(float))
    encoded = np.rint(np.sqrt(depth * 6)).clip(0, 255).astype('uint8')
with Path(__file__).with_name('ocean-grid.inc').open('w') as out:
    out.write('// GMT Earth Relief 30m, SRTM15+ v2.7, Tozer et al. (2019). See ocean-grid.py.\n')
    for row in encoded.reshape(-1, 60):
        out.write(','.join(map(str, row)) + ',\n')
