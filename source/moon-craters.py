"""Write source/moon-craters.h from the lunar crater database of S. J. Robbins.

python3 -I source/moon-craters.py lunar_crater_database_robbins_2018.csv
The file is at https://astrogeology.usgs.gov/search/map/moon_crater_database_v1_robbins
"""
import csv, os, sys
MOON, GAME = 3474.8, 12742.0  # width of the real Moon and of the game's, km
TOP = 2*65.536*.245/GAME      # the widest crater of the lattices, as a share

rows = []
for line in csv.DictReader(open(sys.argv[1])):
    share = float(line['DIAM_CIRC_IMG'])/MOON
    if share < TOP:
        continue
    east = (float(line['LON_CIRC_IMG'])+180) % 360/360
    north = (float(line['LAT_CIRC_IMG'])+90)/180
    radius = share*GAME*500
    rows.append((radius, int(east*65536) % 65536, min(65535, int(north*65536)), round((radius/4.6e6)**.5*65535)))
rows.sort(reverse=True)
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'moon-craters.h'), 'w') as out:
    out.write(f'''// Written by source/moon-craters.py. The {len(rows)} real lunar craters wider than
// {TOP*MOON:.2f} km, largest first: longitude, latitude and the root of the radius,
// as shares of 65536. Counted by S. J. Robbins (2019), doi 10.1029/2018JE005592,
// from the US Geological Survey.
constexpr int MOON_CRATER_COUNT={len(rows)};
const unsigned short MOON_CRATERS[]={{
''')
    for i in range(0, len(rows), 10):
        out.write(','.join('%d,%d,%d' % row[1:] for row in rows[i:i+10])+',\n')
    out.write('};\n')
print(len(rows), 'craters')
