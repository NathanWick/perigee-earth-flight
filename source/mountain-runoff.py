"""Append wet and snow-fed catchments to the v85 survey, retaining all water IDs.
Run python3 source/mountain-runoff.py <original drainage.bin> followed by
python3 source/drain-directions.py and the normal surface build.
"""
from pathlib import Path
import gzip, struct, sys, json, subprocess
from collections import defaultdict
import numpy as np
from PIL import Image

raw=gzip.decompress(Path(sys.argv[1]).read_bytes())
n,s,r,shift=struct.unpack_from('<4I',raw)
w=(len(raw)-16-20*n-12*s-4*r)//4
assert w==262067
lines=np.frombuffer(raw,'<i4',n*5,16).reshape(-1,5)
levels=np.frombuffer(raw,'<i2',2*w,len(raw)-4*w).reshape(-1,2)
nodes=lines[:w,:4].reshape(-1,2)
h=levels.flatten()
x,y=nodes.T
climate=np.array(Image.open('public/watershed.png').convert('RGB'))
def weather(x,y):
    lat=33.31+y/111195
    lon=-111.7462+x/(111195*.835711526)
    clim=climate[np.clip(((90-lat)*1536/180).astype(int),0,1535),(((lon+180)*2048/360).astype(int))%2048]
    height=clim[...,1].astype(float)**2/7
    rain=clim[...,2]/255
    # Annual equivalent. Snow accumulates above the same latitude-dependent
    # frost line as the biome. Only a fraction returns as liquid on cold ice.
    frost=np.maximum(600,4950-.87*lat*lat)
    snow=np.clip((height-frost+430)/780,0,1)
    melt=snow*np.clip(1.2-(height-frost)/3800,.24,1)
    runoff=np.maximum(0,rain-.23)*(1-snow)+(.39+.68*rain)*melt
    return height,runoff,snow

height,supply,snow=weather(x,y)
# Only use outlets with an existing downstream channel. Protect the hand
# surveyed home district, shore, dry basins, gauge sites and summit pins.
mask=(height>730)&(supply>.145)&(h>0)&(h>h.reshape(-1,2)[:,::-1].ravel())&(np.maximum(abs(x),abs(y))>125000)
mask&=(np.abs(33.31+y/111195)<69)&(np.abs(-111.7462+x/(111195*.835711526))<179.8)
peaks=[(round((lon+111.7462)*111195*.835711526),round((lat-33.31)*111195)) for _,lat,lon,_ in json.loads(Path('source/peaks.json').read_text())]
for a,b in peaks:mask&=(np.abs(x-a)>10500)|(np.abs(y-b)>10500)
rng=np.random.default_rng(86)
ids=np.flatnonzero(mask)
rng.shuffle(ids)
sites=[]
occupied=set()
for k in ids:
    i,j=x[k]//16000,y[k]//16000
    if (i,j) in occupied:continue
    for u in range(i-1,i+2):
        for v in range(j-1,j+2):occupied.add((u,v))
    sites.append(int(k))
    if len(sites)==5800:break
half,stride=8,790
N=2*half+1
query=json.dumps([half,stride,*nodes[sites].tolist()]).encode()
sample=subprocess.check_output(['node','source/runoff-samples.mjs',sys.argv[1]],input=query)
samples=np.frombuffer(sample,'<f4').reshape(-1,N*N,2)
print(len(sites),'surveyed outlets',flush=True)
# Eight neighbours. Traverse upstream from a known outlet. Charge a large
# penalty for breaching a saddle and stop at another stream or a divide.
import heapq
center=N*N//2
ii=np.arange(N*N)
offset=np.column_stack((ii%N-half,ii//N-half))*stride
neighbours=[]
for p in ii.tolist():
    neighbours.append([(p+i+j*N,1.414 if i*j else 1) for i in [-1,0,1] for j in [-1,0,1]
                       if (i or j) and 0<=p%N+i<N and 0<=p//N+j<N])
extra=[]
new_levels=[]
trees=[]
for k,sample in zip(sites,samples):
    pos=nodes[k]+offset
    z,edge=sample.T.tolist()
    datum=h[k]/16
    if abs(z[center]-datum)>.3:continue
    depth=[1e9]*(N*N)
    depth[center]=0
    queue=[(0,center)]
    parent={}
    order=[]
    while queue:
        cost,p=heapq.heappop(queue)
        if depth[p]!=cost:continue
        order.append(p)
        for q,d in neighbours[p]:
            if depth[q]<=cost or edge[q]<400 or z[q]<=datum or z[q]+22<z[p]:continue
            penalty=d*(13+.018*(z[q]-datum))+max(0,z[p]+1-z[q])*5
            nc=cost+penalty
            if nc<depth[q]:
                parent[q]=p
                depth[q]=nc
                heapq.heappush(queue,(nc,q))
    if len(order)<15:continue
    # Accumulate liquid supply over the contributing area, from ridges to
    # valley floor. A single high cell cannot start a stream by itself.
    _,water,ice=weather(*pos.T)
    flow=water*stride**2/1e6
    for p in order[:0:-1]:flow[parent[p]]+=flow[p]
    if flow[center]<3:continue
    stage={center:int(h[k])}
    branches=[]
    # Keep the largest connected branches, even in very wet basins.
    threshold=max(1.58,sorted((flow[j] for j in order[1:]),reverse=True)[13])
    for p in order[1:]:
        if flow[p]<threshold:continue
        q=parent[p]
        if q not in stage:continue
        level=max(round(z[p]*16),stage[q]+2)
        if level>32767 or level/16>z[p]+16:continue
        stage[p]=level
        radius=round(min(24,5+2.75*np.sqrt(flow[p])))
        branches.append(([*pos[p],*pos[q],radius],[level,stage[q]]))
    if len(branches)<3 or max(stage.values())-h[k]<600:continue
    if len(branches)+len(extra)>24100:continue
    trees.append([w+len(extra),len(branches),int(np.max(ice[order])>.5)])
    for line,levels2 in branches:
        extra.append(line)
        new_levels.append(levels2)

# Insert before roads. Keep every legacy water ID, profile, orientation
# and index priority. New reaches flow from their first endpoint to last.
assert 0<len(extra)<=24100
def build():
    table=np.frombuffer(raw,'<u4',s*3,16+n*20).reshape(-1,3)
    refs=np.frombuffer(raw,'<u4',r,16+n*20+s*12).copy()
    refs[refs>=w]+=len(extra)
    bins=defaultdict(list,{int(k):refs[i:i+j].tolist() for k,i,j in table if k})
    for idx,(u,v,a,b,radius) in enumerate(extra,w):
        for j in range((min(v,b)-2100)//16384,1+(max(v,b)+2100)//16384):
            for i in range((min(u,a)-2100)//16384,1+(max(u,a)+2100)//16384):
                bins[(i+2048)+4096*(j+2048)].append(idx)
    assert len(bins)<s
    new_table=np.zeros_like(table)
    index=[]
    for key,ids in bins.items():
        slot=(key*2654435761&0xffffffff)>>shift
        while new_table[slot,0]:slot=(slot+1)&(s-1)
        new_table[slot]=[key,len(index),len(ids)]
        index.extend(ids)
    parts=[struct.pack('<4I',n+len(extra),s,len(index),shift),lines[:w].tobytes(),np.array(extra,'<i4').tobytes(),
           lines[w:].tobytes(),new_table.tobytes(),np.array(index,'<u4').tobytes(),levels.tobytes(),np.array(new_levels,'<i2').tobytes()]
    data=b''.join(parts)
    assert len(data)<=3700000*4
    return data

# An old, curved channel can cross a new chord between grid samples.
# Ask the engine to trace each new stream through the combined terrain.
# Reject the entire catchment if any link is dry or climbs at a crossing.
import tempfile
with tempfile.NamedTemporaryFile(suffix='.bin') as survey:
    survey.write(gzip.compress(build(),compresslevel=1,mtime=0))
    survey.flush()
    failed=set(json.loads(subprocess.check_output(['node','source/runoff-samples.mjs',survey.name,'verify'])))
trees=[row for row in trees if failed.isdisjoint(range(row[0],row[0]+row[1]))]
ids=[i-w for start,size,_ in trees for i in range(start,start+size)]
extra=[extra[i] for i in ids]
new_levels=[new_levels[i] for i in ids]
data=build()
print(len(data),'bytes,',len(extra),'new reaches,',len(trees),'catchments,',sum(t[2] for t in trees),'snow-fed')
Path('public/drainage.bin').write_bytes(gzip.compress(data,compresslevel=9,mtime=0))
