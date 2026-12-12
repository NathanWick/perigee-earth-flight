# A periodic 96 km cloud field. R holds water, G holds direct illumination
# after marching towards the sun, B holds small billows for erosion.
import numpy as np,cv2
from PIL import Image
rng=np.random.default_rng(74)
n=1536
y,x=np.indices((n,n),dtype='float32')
def grid(k,xx=x,yy=y):
 v=rng.standard_normal((k,k)).astype('float32')
 return cv2.remap(v,xx*(k/n),yy*(k/n),cv2.INTER_CUBIC,borderMode=cv2.BORDER_WRAP)
def cells(k,xx,yy):
 a=xx*(k/n);b=yy*(k/n);i=np.floor(a).astype('int32');j=np.floor(b).astype('int32')
 p=rng.uniform(.1,.9,(k,k,2)).astype('float32')
 d=np.ones_like(xx)*5
 for u in (-1,0,1):
  for v in (-1,0,1):
   q=p[(j+v)%k,(i+u)%k]
   d=np.minimum(d,(i+u+q[:,:,0]-a)**2+(j+v+q[:,:,1]-b)**2)
 return (1.-np.sqrt(d)*1.45).astype('float32')
def warp():
 return sum(grid(i)*a for i,a in [(19,13),(51,5),(122,2.6),(285,1.3),(545,.8)])
u=x+warp();v=y+warp()
lump=cells(21,u,v)*.5+cells(48,u,v)*.29+cells(100,u,v)*.19+cells(220,u,v)*.09
small=cells(38,u,v)*.49+cells(82,u,v)*.30+cells(165,u,v)*.14+cells(380,u,v)*.07
mass=grid(5,u,v)*.32+grid(11,u,v)*.45+grid(24,u,v)*.29+lump*1.8+.095*grid(90)+.07*grid(330)+.035*grid(800)
w=np.clip(.49+.19*(mass-mass.mean())/mass.std(),0,1)
occ=np.zeros_like(w)
for i in (2,5,10,17,28,40,59,80):
 occ+=np.clip(.55+5*(np.roll(w,(-i,i//2),(0,1))-w-.0045*i),0,1)
light=np.clip(.97-.131*occ,0,1)
Image.fromarray((np.clip(np.stack([w,light,small+.12],axis=2),0,1)*255).astype('uint8')).save('public/vapor.webp',quality=95,method=5)
# Reduced land classification for habitat selection. High resolution coast
# data remains in the base maps.
for name,size in [('earth',(2048,1024)),('basin',(1536,1024))]:
 a=Image.open('public/'+name+'.webp').getchannel('G').resize(size)
 a.point(lambda v:255 if v>=114 else 0).convert('1').save('public/'+name+'-land.png')
