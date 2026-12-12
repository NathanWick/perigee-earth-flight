import numpy as np, cv2, math,sys
from PIL import Image
np.random.seed(42)
def noise(h,w,s,t=None):
 return cv2.resize(np.random.standard_normal((max(2,int(h/(t or s))),max(2,int(w/s)))).astype('float32'),(w,h),interpolation=cv2.INTER_CUBIC)
def sat(x):return np.clip(x,0.,1.)
def byte(x):return np.clip(x,0,255).astype('uint8')
def save(name,img,q=94):Image.fromarray(byte(img)).save('public/'+name+'.webp',quality=q,method=4)
def field():
 w,h=4608,2048
 # Cartesian tangent panorama, the bright core arches across the ecliptic
 y,x=np.indices((h,w),dtype=np.float32)
 f=lambda s:noise(h,w,s)
 dust=f(310)*.4+f(158)*.33+f(64)*.25+f(30)*.16+f(14)*.14+f(6)*.1+f(3)*.08+f(1)*.053
 l=y-(950-(x-2300)*.46)+dust*42
 halo=np.exp(-np.abs(l)/290)
 lane=np.exp(-np.abs(l)/88)
 dens=halo*(.51+.45*dust)+lane*sat(-dust*2+.5)*.44
 dens=np.maximum(0,dens*(.62+.3*f(440)))
 rgb=np.array([2,4,11],np.float32)+halo[:,:,None]*np.array([3,6,13],np.float32)+dens[:,:,None]*np.array([46,61,96],np.float32)
 rgb+=np.maximum(0,.3+f(300))[:,:,None]*lane[:,:,None]*np.array([22,9,8],np.float32)
 rgb+=np.maximum(0,f(700)*.8+dust)[:,:,None]*np.array([2,3,6],np.float32)
 rgb+=f(1)[:,:,None]*1.35
 for n,r,hi in [(560000,.23,50),(80000,.43,117),(4400,.58,202),(510,.94,235),(50,1.35,252)]:
  u=np.random.randint(0,w,n);v=np.random.randint(0,h,n)
  b=(.3+np.random.rand(n)*.7)*hi
  if n>150000:b*=sat(dens[v,u]*2+.05)
  c=np.random.randn(n)*.17
  a=np.stack([.84+c,.94+c*.5,1.07-c],axis=-1)*b[:,None]
  stars=np.zeros_like(rgb);stars[v,u]=a
  rgb+=cv2.GaussianBlur(stars,(0,0),r)*(1+r*r*5.7)
  if n<=4400:
   rgb+=cv2.GaussianBlur(stars,(0,0),r*3.3)*r*r*5
   if n<=510:rgb+=cv2.GaussianBlur(stars,(0,0),r*8)*r*r*8
   if n==50:
    for sx,sy in [(6,.38),(.38,5)]:rgb+=cv2.GaussianBlur(stars,(0,0),sx,sigmaY=sy)*3
 save('galaxy',rgb,95)
def geo(reg):
 w=6144;h=4096 if reg else 3072
 if reg: west,north,s=-32,72,w/90
 else: west,north,s=-180,90,w/360
 m=cv2.imread('/tmp/map.tif',0)
 y,x=np.indices((h,w),dtype=np.float32)
 f=lambda a,b=None:noise(h,w,max(1,a*s),max(1,(b or a)*s))
 land=cv2.remap(m,(x/s+west+180)*(8192/360),(90-north+y/s)*(8192/360),cv2.INTER_LINEAR).astype('float32')/255
 land=cv2.remap(land,x+f(.1)*.022*s,y+f(.1)*.022*s,cv2.INTER_LINEAR,borderMode=1)
 inland=cv2.distanceTransform(byte(land*255),cv2.DIST_L2,3)/s
 print('base',flush=True)
 def warp(a,xx,yy):
  return cv2.remap(a,xx,yy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
 # Domain-warped stratus fronts
 dx=x+s*(f(4)*1.25+f(1.65)*.39+f(.45)*.098+f(.12)*.022)
 dy=y+s*(f(5,3)*1.02+f(1.4)*.32+f(.45)*.093+f(.12)*.021)
 for cx,cy,k in [(-6,46,3.5),(20,51,2.7),(-18,58,3),(32,34,1.5),(-75,27,5)]:
  if not reg:continue
  i=(x/s+west-cx)*.78;j=y/s-north+cy
  a=k*np.exp(-(i*i+j*j)/(k*13))
  dx+=(i*(np.cos(a)-1)-j*np.sin(a))*(s/.78)
  dy+=(i*np.sin(a)+j*(np.cos(a)-1))*s
 clouds=warp(f(9,3)*.62+f(3,1)*.43+f(1,.33)*.25+f(.47,.15)*.2+f(.16,.09)*.15,dx,dy)
 del dx,dy
 clouds+=f(.28)*.14+f(.1)*.105+f(.048)*.09+f(.021)*.078+f(.008)*.066
 lat=north-y/s
 clouds+=.23*np.sin(lat*.182)-.19
 if reg: clouds-=.27*np.exp(-((lat-42)/6)**2)
 c=sat(clouds*.86+.28)
 sun=cv2.GaussianBlur(c,(0,0),2.2)
 cloudSh=sat(.54*c+.46*c**.55+(c-sun)*.65+(sun-np.roll(sun,(3,3),(0,1)))*.6)
 del clouds,sun,c
 print('cloud',flush=True)
 hill=f(4)*.4+f(1)*.27+f(.4)*.18+f(.15)*.13+f(.05)*.085+f(.021)*.052
 alb=land*(.56+sat(hill*.52+.5)*.31+.12*sat((np.abs(lat)-55)/12+hill))
 alb+=(1-land)*(.04+.12*sat(.55+hill*.44)+.19*sat(1-cv2.distanceTransform(byte((1-land)*255),cv2.DIST_L2,3)/(s*.3)))
 lights=np.zeros((h,w),np.float32)
 # Metropolitan cores, chains of towns and arterial routes
 from scipy.spatial import Delaunay
 n=70000 if reg else 135000
 u=np.random.randint(1,w-1,n);v=np.random.randint(1,h-1,n)
 pop=sat(.56+f(3)*.22+f(.7)*.19+f(.25)*.15-hill*.35+.35*np.exp(-inland*2))
 pop*=sat((64-np.abs(lat))/14)
 pop*=.075+.925*sat((np.abs(lat-25)-5)/7)
 ok=(land[v,u]>.85)&(pop[v,u]**1.6>np.random.rand(n))
 pts=np.stack([u[ok],v[ok]],axis=-1)
 if reg:
  capitals=[(2.3,48.9),(-.1,51.5),(12.5,41.9),(9.2,45.5),(14.3,40.85),(4.35,50.85),(4.9,52.4),(-3.7,40.4),(2.1,41.4),(7.6,51.4),(16.4,48.2),(13.4,52.5),(19,47.5),(23.7,38),(29,41),(8.7,50),(11.6,48.2),(14.4,50),(5.4,43.3),(4.8,45.7),(30.5,50.5),(21,52.2),(26,44.4),(37.6,55.8)]
  pts=np.vstack([np.array([[(a-west)*s,(north-b)*s] for a,b in capitals],np.int32),pts])
 t=Delaunay(pts)
 for a,b,cid in t.simplices:
  if np.random.rand()<.64 and np.linalg.norm(pts[a]-pts[b])<s*1.5:
   p,q=pts[a],pts[b];r=(p+q)//2+np.random.randint(-4,5,2)
   col=np.random.uniform(.06,.39)
   cv2.line(lights,p,r,col);cv2.line(lights,r,q,col)
 for k,(a,b) in enumerate(pts):
  rad=np.random.pareto(2)*1.45+.52
  if reg and k<len(capitals):rad=np.random.uniform(10,19)
  rad=min(rad,s*.28)
  cv2.circle(lights,(a,b),int(rad*.46),np.random.uniform(.45,1),-1)
  for _ in range(int(4*rad)):
   p,q=np.random.randn(2)*rad
   cv2.circle(lights,(int(a+p),int(b+q)),int(rad*.16*np.random.rand()),np.random.uniform(.3,1.),-1)
 lights*=sat(land*1.15-.15)*sat(f(.008)*.65+.78)
 lights=sat(lights*.96+cv2.GaussianBlur(lights,(0,0),1.05)*.66+cv2.GaussianBlur(lights,(0,0),4)*.68+cv2.GaussianBlur(lights,(0,0),13)*.54)
 save('basin' if reg else 'earth',np.stack([byte(cloudSh*255),byte(alb*255),byte(lights*255)],axis=2),96 if reg else 88)
def relief():
 w=h=2048
 def f(n):
  a=np.random.randn(n,n).astype('float32')
  t=np.arange(w,dtype='float32')*(n/w)
  return cv2.remap(a,*np.meshgrid(t,t),cv2.INTER_CUBIC,borderMode=cv2.BORDER_WRAP)
 y,x=np.indices((w,w),dtype='float32');v=np.zeros_like(x)
 for i in range(2,11):
  a=f(2**i);v+=(1-np.abs(a*.68))*.65**(i-2)*(.55+v*.32)
 v=sat((v-.5)/1.33)
 save('relief',np.dstack([v,f(360)*.16+.5,f(1060)*.21+.5])*255,97)
if sys.argv[1]=='sky':field();relief()
else:geo(sys.argv[1]=='zone')
