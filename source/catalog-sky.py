# Run with the data directory of npm d3-celestial 0.7.35 as the first argument.
import json,sys
from pathlib import Path
def load(file):return json.loads((Path(sys.argv[1])/(file+'.json')).read_text())['features']
stars=[]
for f in load('stars.6'):
 p=f['properties']
 stars.append([*f['geometry']['coordinates'],p['mag'],float(p['bv'] or 0)])
labels={f['id']:f['properties']['name'] for f in load('constellations')}
lines=[[labels[f['id']],f['geometry']['coordinates']] for f in load('constellations.lines')]
print(len(stars),len(lines),len(set(row[0] for row in lines)))
Path('public/sky-map.js').write_text('// Hipparcos J2000 & constellation figures from d3-celestial 0.7.35. See celestial-license.txt.\nconst skyMap='+json.dumps([stars,lines],separators=(',',':'))+';\n')
