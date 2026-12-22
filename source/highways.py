"""Bake the small route graph from the Census Bureau's public-domain 2024 TIGER/Line primary roads.
Run python3 source/highways.py tl_2024_us_primaryroads.zip with pyshp, scipy and numpy.
https://www2.census.gov/geo/tiger/TIGER2024/PRIMARYROADS/tl_2024_us_primaryroads.zip
"""
from pathlib import Path
import sys,re,struct,shapefile
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d
# Junctions shared between corridors. Interior waypoints follow TIGER.
sites="""
SD 32.78 117.13 LA 34.04 118.22 SF 37.79 122.39 SAC 38.58 121.49 RDD 40.59 122.37
PDX 45.54 122.67 SEA 47.60 122.32 BLI 48.98 122.75 BAR 34.89 117.02 LV 36.18 115.14 SLC 40.76 111.90
OGD 41.22 112.0 COV 38.63 112.59 BOI 43.59 116.28 POC 42.90 112.44 BTE 46 112.55 GTF 47.5 111.3
SPO 47.66 117.41 MSO 46.89 114.01 BIL 45.78 108.52 BUF 44.35 106.68 RAP 44.08 103.21
SFX 43.53 96.73 LAC 43.86 91.23 MSN 43.1 89.3 CHI 41.87 87.65 CLE 41.5 81.67 BUFNY 42.89 78.85
SYR 43.08 76.15 ALB 42.66 73.76 BOS 42.35 71.09 SEAFL 30.34 81.66 DAY 29.18 81.08 MIA 25.78 80.22
PHX 33.46 112.07 TUS 32.22 110.98 LAS 32.31 106.78 ELP 31.78 106.47 KNT 31.09 104.07
SAT 29.43 98.49 HOU 29.77 95.36 BTR 30.43 91.15 NOL 29.99 90.12 MOB 30.7 88.1 TAL 30.44 84.29
FTW 32.75 97.32 DAL 32.78 96.79 SHR 32.49 93.74 JAN 32.3 90.18 BHX 33.52 86.81 ATL 33.75 84.39
AUG 33.48 81.99 COL 34.03 81.1 FLO 34.2 79.8 FLAG 35.19 111.66 ABQ 35.1 106.61 AMA 35.2 101.84
OKC 35.47 97.52 LIT 34.75 92.29 MEM 35.14 90.03 NAS 36.16 86.78 KNX 35.96 83.9 AVL 35.59 82.55
GSO 36.05 79.8 RAL 35.78 78.65 BEN 35.39 78.51 WIL 34.27 77.89 GRJ 39.1 108.56 DEN 39.76 105
SAL 38.85 97.61 KC 39.11 94.58 STL 38.63 90.19 IND 39.76 86.16 CBUS 39.96 83 PITT 40.43 80
BAL 39.28 76.64 RNO 39.53 119.82 WEL 41.1 114.96 CYS 41.13 104.81 NPL 41.13 100.75 OMA 41.26 95.97
DSM 41.59 93.61 DAV 41.56 90.58 TOL 41.65 83.55 YNG 41.1 80.65 HAZ 40.98 76.04 NYC 40.77 73.96
FAR 46.88 96.84 MSP 44.96 93.24 MIL 43.04 87.92 DET 42.33 83.05 PTH 42.97 82.45 BSM 46.81 100.78
LAR 27.55 99.5 AUS 30.27 97.74 WAC 31.55 97.14 WIC 37.69 97.33 DUL 46.78 92.11
BTL 30.36 90.44 BLO 40.48 89 LOU 38.25 85.75 MON 32.38 86.30 GRC 41.59 87.34
NAP 26.17 81.75 TAM 27.96 82.45 ORL 28.53 81.38 MAC 32.84 83.63 CHA 35.05 85.3 LEX 38.04 84.5 CIN 39.1 84.51
MAN 44.25 84.22 SSM 46.47 84.36 CLT 35.22 80.84 PET 37.22 77.39 RIC 37.54 77.43 DC 38.9 77.03
PHL 39.95 75.17 NHA 41.31 72.92 PVD 41.82 71.41 POR 43.65 70.26 BAN 44.81 68.77
TUL 36.15 96 SPR 37.2 93.29 ROA 37.27 79.95 STA 38.15 79.06 HAR 40.27 76.88 SCR 41.41 75.67
WVA 38.35 81.64 NOR 36.85 76.28 FTCO 40.53 105 PUE 38.27 104.61 BIS 36.12 115.1
GAP 40.28 76.9 JAX 30.33 81.65 CLEMT 48.97 111.96 WPG 48.96 97.23 TPA 28.03 82.39
"""
routes="""
5 SD LA SAC RDD PDX SEA BLI
8 SD TUS
10 LA PHX TUS LAS ELP KNT SAT HOU BTR NOL MOB TAL SEAFL
15 SD BAR LV COV SLC OGD POC BTE GTF CLEMT
20 KNT FTW DAL SHR JAN BHX ATL AUG COL FLO
24 STL NAS CHA
25 LAS ABQ PUE DEN FTCO CYS BUF
29 KC OMA SFX FAR WPG
35 LAR SAT AUS WAC FTW OKC WIC KC DSM MSP DUL
35 WAC DAL OKC
40 BAR FLAG ABQ AMA OKC LIT MEM NAS KNX AVL GSO RAL BEN WIL
44 OKC TUL SPR STL
45 HOU DAL
55 BTL JAN MEM STL BLO CHI
64 STL LOU LEX WVA STA RIC NOR
65 MOB MON BHX NAS LOU IND GRC CHI
70 COV GRJ DEN SAL KC STL IND CBUS PITT BAL
71 LOU CIN CBUS CLE
75 MIA NAP TAM MAC ATL CHA KNX LEX CIN TOL DET MAN SSM
76 DEN NPL
76 PITT HAR PHL
77 COL CLT WVA CLE
80 SF SAC RNO WEL SLC CYS NPL OMA DSM DAV CHI TOL YNG HAZ NYC
81 KNX ROA STA HAR HAZ SCR SYR
84 PDX BOI OGD
85 MON ATL CLT GSO PET
90 SEA SPO MSO BTE BIL BUF RAP SFX LAC MSN CHI TOL CLE BUFNY SYR ALB BOS
94 BIL BSM FAR MSP MSN MIL CHI DET PTH
95 MIA DAY SEAFL FLO BEN PET RIC DC BAL PHL NYC NHA PVD BOS POR BAN
4 TAM ORL DAY
17 PHX FLAG
19 TUS NOG
26 AVL COL CHS
83 BAL HAR
87 NYC ALB
91 NHA HFD
93 BOS CON
96 DET GRR
"""
sites+='NOG 31.34 110.94 CHS 32.79 79.94 HFD 41.76 72.67 CON 43.2 71.54 GRR 42.96 85.66'
triples=iter(sites.split())
scale=6371000*np.pi/180
def chart(p):
 return (np.asarray(p)-[-111.7462,33.31])*[scale*np.cos(33.31*np.pi/180),scale]
anchors={k:chart([-float(b),float(a)]) for k,a,b in zip(triples,triples,triples)}
edges=[line.split() for line in routes.strip().splitlines()]
samples={int(line[0]):[] for line in edges}
for rec in shapefile.Reader(sys.argv[1]).iterShapeRecords():
 name=re.fullmatch(r'I- (\d+)(?:[EW])?',rec.record.FULLNAME)
 if name and int(name[1]) in samples:
  samples[int(name[1])].extend(rec.shape.points[::4])
raw=bytearray()
length=0
for key,*path in edges:
 highway=int(key)
 data=chart(samples[highway])
 tree=cKDTree(data)
 result=[anchors[path[0]]]
 for a,b in zip(path,path[1:]):
  p,q=anchors[a],anchors[b]
  delta=q-p
  dist=np.linalg.norm(delta)
  n=max(2,round(dist/6500))
  axis=np.linspace(p,q,n+1)
  side=np.array([-delta[1],delta[0]])/dist
  # Follow the surveyed corridor instead of joining cities with straight
  # chords. Filter out divided carriageways and closely spaced ramps.
  t=np.arange(n+1)/n
  lateral=np.zeros(n+1)
  for _ in range(3):
   _,index=tree.query(axis+lateral[:,None]*side,k=6)
   dev=np.mean((data[index]-axis[:,None])@side,axis=1)
   limit=min(94000,dist*.24)*np.minimum(1,np.minimum(t,1-t)*6)
   lateral=gaussian_filter1d(np.clip(dev,-limit,limit),1.1)*np.minimum(1,np.minimum(t,1-t)*9)
  result.extend((axis+lateral[:,None]*side)[1:])
 pts=np.rint(result).astype('<f4')
 length+=np.linalg.norm(np.diff(pts,axis=0),axis=1).sum()
 raw+=struct.pack('<II',highway,len(pts))+pts.tobytes()
Path('public/interstates.bin').write_bytes(raw)
print(len(edges),'corridors',round(length/1000),'km',len(raw),'bytes')
