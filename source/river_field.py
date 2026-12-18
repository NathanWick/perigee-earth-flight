"""Shared uncut elevation for both offline river passes."""
from pathlib import Path
from subprocess import check_output
from scipy.ndimage import map_coordinates
from PIL import Image
import math
import numpy as np

pub=Path('public')
planet=Image.open(pub/'watershed.png')
weather=np.array(planet.getchannel(1),dtype='f')
coast=np.array(Image.open(pub/'earth-land.png').convert('L'),dtype='f')
t=np.frombuffer(check_output(['node','-e',"""
const m=new WebAssembly.Instance(new WebAssembly.Module(require('fs').readFileSync('public/earth3d.wasm'))).exports
m.prepare()
require('fs').writeFileSync(1,new Uint8Array(m.memory.buffer,m.reliefData(),2048*2048*4))
"""]),'<f4').reshape(2048,2048)
def uv(x,y):
 return .189593889+x/(math.tau*6371000*.835711526),.314944444-y/(math.pi*6371000)
def sample(src,x,y):
 return map_coordinates(src,[y,x],order=1,mode='grid-wrap')
def field(x,y):
 u,b=uv(x,y)
 m=sample(weather,u*2048-.5,b*1536-.5)**2/7
 a=np.clip((m-50)/1500,0,1)
 return m*.165+sample(t,x/4,y/4)*(.14+.65*a*a*(3-2*a))
def cost(z):
 return np.maximum(z,-1.25*z)
