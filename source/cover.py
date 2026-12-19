"""Run after runoff/headwaters. Input is the unmodified watershed PNG.
Keep elevation and river data byte exact. Only rebake the moisture band.
"""
from pathlib import Path
import sys
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image
pub=Path('public')
data=np.array(Image.open(sys.argv[1]).convert('RGB'))
rows,cols=data.shape[:2]
lat=np.abs(90-(np.arange(rows)[:,None]+.5)*180/rows)
land=np.asarray(Image.open(pub/'earth-land.png').resize((cols,rows)),dtype=np.float32)>0
z=data[:,:,1].astype('f')**2/7
prior=data[:,:,2].astype('f')/255
def smooth(a,b,x):
 u=np.clip((x-a)/(b-a),0,1)
 return u*u*(3-2*u)
def blur(a,r):
 return gaussian_filter(a.astype('f'),r,mode=('nearest','wrap'))
# Approximate moisture advected from water and lost to uplift. Choose
# prevailing wind by latitude, smoothly blending the trade/westerly belts.
def transport(sign):
 air=(~land).astype('f')
 rain=air.copy()
 up=lambda a:np.roll(a,sign,axis=1)
 drop=np.exp(-np.maximum(0,z-up(z))*.0006-.014)
 for i in range(86):
  air=np.where(land,up(air)*drop,1)
  if i%8==0:air=blur(air,(1.,0.))
 return np.clip(air+np.clip((z-up(z))*.00036,0,.31),0,1)
w=smooth(24,38,lat)*(1-smooth(57,73,lat))
supply=transport(-1)*(1-w)+transport(1)*w
wet=prior+.26*(supply-.46)+.065*blur(~land,5)+.08*blur(data[:,:,0]/255,1)
# Calibrate the lowland water balance against the existing regional
# colour mosaic. Reject snow, open sea, and grey/bare mountain rock.
rgb=np.asarray(Image.open(pub/'earth-color.webp').resize((cols,rows),Image.Resampling.BOX),dtype='f')
r,g,b=rgb.transpose(2,0,1)
desert=smooth(1,24,r-g)*smooth(55,135,r)
green=smooth(1,11,g-r)*smooth(0,18,g-b)
warm=1-smooth(51,67,lat)
wet=wet*(1-.8*desert*warm)+.21*green*(1-wet)
wet=np.clip(wet,0,1)
data[:,:,2]=np.rint(255*np.where(land,.72*wet+.28*blur(wet,1.3),prior))
Image.fromarray(data).save(pub/'watershed.png')
