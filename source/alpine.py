import numpy as np,cv2
from PIL import Image
d=cv2.imread('public/relief.webp')[:,:,2].astype('float32')/255
def blur(a,s):
 p=int(s*4)+3
 return cv2.GaussianBlur(np.pad(a,p,mode='wrap'),(0,0),s)[p:-p,p:-p]
def sat(a):return np.clip(a,0,1)
d=blur(d,2.4)*.65+blur(d,1.1)*.35
d=sat((d-.18)/.86)**1.7
y,x=np.indices(d.shape,dtype='float32')
for n in range(9):
 dy,dx=np.gradient(d)
 a=cv2.remap(d,x+6*dx,y+6*dy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
 d-=.33*(a-d)
 d=.96*d+.04*blur(d,1)
d=blur(sat(d*1.2),.82)
h=d*2240
y,x=[v/40 for v in np.gradient(h)]
g=1/np.sqrt(1+x*x+y*y)
light=(x*.8+y*.45+.5)*g
shadow=0
for i in range(1,88,2):
 shadow=np.maximum(shadow,(np.roll(h,(i//2,i),(0,1))-h-17*i)/(45+3*i))
light=sat(.35+.55*light-.35*sat(shadow))*(1-.31*sat(shadow))
light=sat(light+(d-blur(d,6))*1.3)
Image.fromarray(np.uint8(np.dstack((d,light,sat((1-g)*1.7+d*.53)))*255)).save('public/range.webp',quality=99,method=5)
