# Procedural plant clusters. A two-metre span in world space.
from PIL import Image,ImageDraw
import math,random
import cv2,numpy as np
rng=np.random.default_rng(2881)
n=1024
a=np.zeros((n,n))
for i in range(1,11):
 f=2**i
 dat=rng.standard_normal((f,f))
 b=cv2.resize(np.pad(dat,2,mode='wrap'),((f+4)*n//f,)*2,interpolation=cv2.INTER_CUBIC)
 a+=b[2*n//f:2*n//f+n,2*n//f:2*n//f+n]*[0,.28,.26,.25,.15,.12,.13,.13,.16,.23,.48][i]
a=np.clip(.5+.31*a,0,1)
m=np.stack([49+132*a,75+99*a,32+41*a],axis=2)
im=Image.fromarray(np.uint8(m))
p=ImageDraw.Draw(im)
random.seed(567);r=random.uniform
for _ in range(165000):
 x,y=random.randrange(n),random.randrange(n)
 c=tuple(int(q*r(.65,1.28)) for q in m[y,x])
 p.line((x,y,x+r(-3,4),y+r(-4,1)),fill=c)
im.save('public/sward.webp',quality=95)
atlas=Image.new('RGBA',(2048,1024))
for index in range(32):
 im=Image.new('RGBA',(512,512));d=ImageDraw.Draw(im)
 def poly(points,c):d.polygon([(2*x,2*y) for x,y in points],fill=c)
 def line(points,c,width=1):d.line([(2*x,2*y)for x,y in points],fill=c,width=round(width*2))
 def ellipse(x,y,w,h,c):d.ellipse(((x-w)*2,(y-h)*2,(x+w)*2,(y+h)*2),fill=c)
 for j in range(315):
  t=r(-1,1);x=128+t*98;y=206+j/9+r(-5,5)
  size=r(15,110)*(1-.57*abs(t))*(.66+.33*math.sin(index*56))
  if index>=16:size*=1.22
  dx=r(-.55,.78)*size
  k=r(.2,1)*(1-j*.0012)
  if index%5==0:k*=.7
  c=tuple(int(v)for v in (32+156*k,61+135*k,24+42*k))
  tip=(x+dx,y-size)
  poly([(x-1.8,y),(x+dx*.25-1,y-size*.63),tip,(x+dx*.28+1,y-size*.61),(x+1.8,y)],c)
  if k>.4:line([tip,(x+dx*.26,y-size*.61)],(int(k*225),int(k*238),int(k*119)),.55)
  if j%17==0 and index%4==0:line([tip,(x+dx*.76,y-size*.92)],'#efcb7a',1.3)
 if index>=16:
  for j in range(random.randrange(4,13)):
   x=r(48,204);y=222;h=r(57,164);b=r(-22,22)
   line([(x,y),(x+b*.32,y-h*.63),(x+b,y-h)],'#627333',1.3)
   for k in [-1,1]:poly([(x,y-21),(x+26*k,y-56),(x+11*k,y-53),(x+2,y-46)],'#8eaf42')
   x+=b;y-=h;sz=r(2.4,6)
   color=['#ffac18','#fff9dd','#ff722e','#a58aff'][index%4]
   if index%4==3:
    for i in range(12):
     ellipse(x+3*math.sin(i),y-i*3,4-.17*i,3,['#6d51c5','#cdb4ff','#988afa'][i%3])
   else:
    for i in range(6):ellipse(x+sz*math.sin(i*1.047),y+sz*.7*math.cos(i*1.047),sz*.66,sz*.61,color)
    ellipse(x,y,sz*.59,sz*.55,'#feaf0a' if index%4==1 else '#a34515')
 atlas.paste(im.resize((256,256),Image.Resampling.LANCZOS),(index%8*256,index//8*256))
atlas.save('public/blooms.webp',quality=94)
