# Side-lit evergreen impostors. Branches spiral around each trunk, with
# overhanging needle clusters and brighter fresh growth towards their tips.
import random,math
from PIL import Image,ImageDraw
rnd=random.Random(991)
r=rnd.uniform
W,H=384,768
atlas=Image.new('RGBA',(W*4,H))
for variant in range(4):
 im=Image.new('RGBA',(W*2,H*2));d=ImageDraw.Draw(im)
 def paint(pts,c,w=0):
  coords=[(int(x*2),int(y*2))for x,y in pts]
  if w:d.line(coords,c,max(1,int(2*w)))
  else:d.polygon(coords,c)
 mid=W/2
 paint([(mid-9,H),(mid,10),(mid+8,H)],'#352820')
 paint([(mid-7,H),(mid,75),(mid-2,H)],'#866344')
 def leaves(x,y,dx,dy,light,L):
  col=[(19,43,36),(24,54,44),(26,49,38),(25,48,45)][variant]
  for j in range(7):
   q=r(0,1);u=x+dx*q;v=y+dy*q
   scale=r(.35,1)
   value=(light+.31*q+r(-.27,.32))*scale
   c=tuple(int(max(4,b+value*a)) for b,a in zip(col,(57,68,25)))
   s=r(-.37,.37)
   for k in range(5):
    X=u+r(-6,6);Y=v+r(-4,4)
    paint([(X-4,Y+2),(X+r(-10,10)+s*L,Y-r(3,L)),(X+4,Y+2)],c)
 for index in range(330):
  ratio=(330-index)/330
  y=32+ratio*(577-variant%2*38)+r(-12,12)
  angle=index*2.4
  span=(ratio**.78*138+12)*r(.51,1.14)
  dx=span*math.cos(angle);dy=span*(r(.04,.45)+.21*math.sin(angle))
  paint([(mid,y),(mid+dx*.69,y+dy*.83),(mid+dx,y+dy)],'#382f24',1.75)
  for j in range(11):
   t=j/11
   x=mid+dx*t;v=y+dy*t**.72
   light=.45-t*dx/208+.31*math.sin(angle)-ratio*.28+r(-.13,.12)
   leaves(x,v,dx*.14+r(-9,9),dy*.13+r(-10,10),light,min(25,span*.53))
 for i in range(60):
  a=r(0,30)
  leaves(mid,15+a,r(-.45,.45)*a,r(-10,7),.8,12)
 atlas.paste(im.resize((W,H),Image.Resampling.LANCZOS),(variant*W,0))
atlas.save('public/pines.webp',quality=94,method=5)
