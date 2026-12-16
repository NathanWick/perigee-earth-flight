# Generate with skyfield and skyfield-data, redirect stdout to sky-fixtures.json.
import skyfield_data
from pathlib import Path
from skyfield.api import load,load_file,wgs84
import json
E=load_file(str(Path(skyfield_data.__file__).parent/'data/de421.bsp'))
ts=load.timescale(builtin=True)
checks=[]
for year,month,day,h,lat,lon,alt in [(2000,1,1,12,48.2,12.1,0),(2026,12,16,23,-35.1,141,1250000),(2036,6,15,6,76.5,-90,310000),(2024,4,8,18,28,-102,610000)]:
 time=ts.utc(year,month,day,h)
 eye=(E['earth']+wgs84.latlon(lat,lon,elevation_m=alt)).at(time)
 vectors=[]
 for name in ['moon','mars','mercury','venus','jupiter barycenter','saturn barycenter','uranus barycenter','neptune barycenter','sun']:
  v=eye.observe(E[name]).apparent()
  a,b,r=v.altaz()
  vectors.append([float(a.degrees),float(b.degrees)])
 checks.append([year,month,day,h,lat,lon,alt,vectors])
print(json.dumps(checks))
