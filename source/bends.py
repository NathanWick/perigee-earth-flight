"""Turn the incident directions at a degree-two knot into bounded cubic
cross-stream offsets. Zero offsets at the ends keep all survey pins exact.
The upper bits of the radius hold two unsigned bytes. Roads keep their sign.
"""
from math import hypot

def fit(lines,field):
 import numpy as np
 from scipy.spatial import cKDTree
 adjacent={}
 for x,y,a,b,r in lines:
  adjacent.setdefault((x,y),[]).append((a,b,r))
  adjacent.setdefault((a,b),[]).append((x,y,r))
 # Protect close parallel branches and braided outlets. Never move a
 # channel across a third survey pin that already shares its water.
 pins=cKDTree(list(adjacent))
 def end(x,y,a,b,r,length):
  edges=adjacent[x,y]
  if len(edges)!=2:return 127
  u,v,s=edges[0] if edges[0][:2]!=(a,b) else edges[1]
  if s>=160:return 127
  dx,dy=a-x,b-y
  tx,ty=x-u,y-v
  norm=length*hypot(tx,ty)
  dot=dx*tx+dy*ty
  if dot<-.15*norm:return 127
  slope=(dx*ty-dy*tx)/(norm+dot)
  return 127+max(-126,min(126,round(slope*length/(.016*r))))
 for line in lines:
  x,y,a,b,r=line
  L=hypot(a-x,b-y)
  if not 22<=r<160 or L<max(450,8*r) or min(max(abs(x),abs(y)),max(abs(a),abs(b)))<175000:continue
  safe=True
  for j in pins.query_ball_point(((x+a)/2,(y+b)/2),L/2+2*r):
   u,v=pins.data[j]
   if (u,v)==(x,y) or (u,v)==(a,b):continue
   t=max(0,min(1,((u-x)*(a-x)+(v-y)*(b-y))/(L*L)))
   if hypot(u-x-t*(a-x),v-y-t*(b-y))<1.9*r:
    safe=False
    break
  if not safe:continue
  start=end(x,y,a,b,r,L)
  finish=254-end(a,b,x,y,r,L)
  line[4]|=(start<<11)|(finish<<19)

 # A rounder corner is never worth a new ridge crossing.
 data=np.array(lines)
 ids=np.flatnonzero(data[:,4]>2047)
 for i in range(0,len(ids),4000):
  block=ids[i:i+4000]
  x,y,a,b,C=data[block].T[:,:,None]
  u=a-x;v=b-y;L=np.hypot(u,v)
  t=np.linspace(0,1,33)[None,:]
  m=t*(1-t)
  k=.016*(((C>>11)&255)*(1-t)+(C>>19)*t-127)
  off=(C&2047)*m*(k+4.25*m*np.sin(.0033*t*L+(x&255)*.061))
  X=x+t*u;Y=y+t*v
  old=field(X,Y);new=field(X-off*v/L,Y+off*u/L)
  for j in block[(new.mean(1)>old.mean(1)+2)|(new.max(1)>old.max(1)+14)]:
   lines[j][4]&=2047
