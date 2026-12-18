"""Bake a periodic surface normal + drainage texture for both terrain shaders.
Run offline with NumPy, SciPy and Pillow. No effect on world height or collision.
"""
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image
N=1024
r=np.random.default_rng(15102)
def blur(x,d):
    return gaussian_filter(x,d,mode="wrap")
def noise(d):
    t=blur(r.standard_normal((N,N),dtype=np.float32),d)
    return (t-t.mean())/t.std()
# Raised substrate. D8 stream power transports sediment through the
# underlying fracture pattern. This map only describes unresolved slopes.
src=noise(54)*.72+noise(23)*.46+noise(9)*.17+noise(4)*.08
z=src+noise(1.6)*.036
nodes=np.arange(N*N,dtype='int32').reshape((N,N))
edges=[(np.roll(nodes,(u,v),(0,1)),1./np.hypot(u,v)) for u in range(-1,2) for v in range(-1,2) if u or v]
for step in range(25):
    receivers=nodes.copy()
    steep=np.zeros_like(z)
    for index,w in edges:
        slope=(z-z.ravel()[index])*w
        mask=slope>steep
        receivers[mask]=index[mask]
        steep[mask]=slope[mask]
    height=receivers.ravel()
    volume=np.ones(N*N,dtype='float32')
    # Pointer doubling passes every upstream contribution to its outlet.
    for i in range(8):
        ok=height!=nodes.ravel()
        np.add.at(volume,height[ok],volume[ok])
        height=height[height]
    discharge=volume.reshape((N,N))
    incision=np.minimum(steep*.87,(discharge**.36)*steep*.25)
    z=z-incision+.006*src
    z=.92*z+.08*blur(z,1.)
# Separate local gradients from the shape that is supplied by actual DEMs.
z=z-blur(z,23)*.62+noise(.7)*.005
dy,dx=[(np.roll(z,-1,i)-np.roll(z,1,i))*.5 for i in [0,1]]
curvature=z-blur(z,2.9)
encoded=np.stack([np.tanh(dx*19),np.tanh(dy*19),np.tanh(curvature*18)],axis=2)
Image.fromarray(np.rint(127.5+127.5*encoded).astype('uint8')).save('public/slopes.webp',quality=95,method=5)

