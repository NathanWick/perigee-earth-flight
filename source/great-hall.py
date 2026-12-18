"""Blender 4.3. Render the static architecture once per keep. The game projects
the 3D actors, fire and floor controls through the very same perspective."""
import bpy as b, math,random,sys
from math import sin,cos,pi,sqrt
from mathutils import Vector
from collections import defaultdict
from pathlib import Path
i=int(sys.argv[-1])
random.seed(56)
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=54
scene.cycles.max_bounces=3
scene.cycles.use_denoising=False
scene.render.resolution_x=1920
scene.render.resolution_y=1200
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.view_settings.exposure=-.84
scene.render.filepath='/tmp/hall%d.png'%i
scene.render.image_settings.file_format='PNG'
world=scene.world=b.data.worlds.new('Blue hour')
world.color=(.09,.115,.21)
def obj(n,d,p):
 o=b.data.objects.new(n,d);scene.collection.objects.link(o);o.location=p;return o
cam=scene.camera=obj('Tactical',b.data.cameras.new('Tactical'),(0,-24,20))
cam.data.lens=36*1740/1728
cam.rotation_euler=(Vector((0,.35,0))-cam.location).to_track_quat('-Z','Y').to_euler()
def light(p,c,e,r=1,target=None):
 l=b.data.lights.new('light','AREA' if target else 'POINT');l.color=c;l.energy=e
 o=obj('light',l,p)
 if target:
  l.shape='DISK';l.size=r;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
 else:l.shadow_soft_size=r
def mat(c,m=.02,r=.5,g=0,grain=0):
 a=b.data.materials.new('material');a.use_nodes=True
 N=a.node_tree.nodes;L=a.node_tree.links;bs=N.get('Principled BSDF');P=bs.inputs
 P['Base Color'].default_value=(*c,1);P['Roughness'].default_value=r;P['Metallic'].default_value=m
 if g:P['Emission Color'].default_value=(*c,1);P['Emission Strength'].default_value=g
 if grain:
  tex=N.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=grain;tex.inputs['Detail'].default_value=5
  L.new(N.new('ShaderNodeTexCoord').outputs['Object'],tex.inputs['Vector'])
  ramp=N.new('ShaderNodeValToRGB')
  for pt,k,t in zip(ramp.color_ramp.elements,[.29,1.62],[.26,.77]):
   pt.position=t;pt.color=(*[x*k for x in c],1)
  L.new(tex.outputs[0],ramp.inputs[0]);L.new(ramp.outputs[0],P['Base Color'])
  bump=N.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.44;bump.inputs['Distance'].default_value=.06
  L.new(tex.outputs[0],bump.inputs['Height']);L.new(bump.outputs[0],P['Normal'])
 return a
theme=[(.17,.6,1),(.05,1,.64),(.78,.21,1)][i]
cloth=mat([(.42,.014,.022),(.014,.127,.10),(.16,.02,.24)][i],grain=6)
glass=mat(theme,.2,.25,4)
pure=mat((1,.66,.23),.1,.2,5)
gold=mat((.73,.38,.087),.77,.30,0,4);dark=mat((.043,.039,.048),.53,.48,0,4)
bronze=mat((.29,.14,.04),.68,.35,0,5)
pale=mat((.37,.32,.25),.18,.55,0,2.9)
trim=mat((.115,.131,.15),.22,.45,0,3.4)
fire=mat((1,.115,.009),0,.3,6);hot=mat((1,.69,.16),0,.3,9)
stone=[mat((c*.79,c*.85,c),.11,.62,0,2.1) for c in [.098,.128,.116,.17,.091]]
tiles=[mat((c*.77,c*.93,c),.17,.37,0,2) for c in [.185,.21,.175,.19,.232]]
quads=defaultdict(lambda:[[],[]])
def face(m,*pts):
 v,f=quads[m];f.append(list(range(len(v),len(v)+len(pts))));v.extend(pts)
def shape(m,p,q):
 for j in range(len(p)):face(m,p[j-1],p[j],q[j],q[j-1])
 face(m,*p[::-1]);face(m,*q)
def box(m,x,y,z,w,d,h,a=0):
 v=[(w/2*u,h1*d/2) for u,h1 in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 shape(m,*[[(x+u*cos(a)-v*sin(a),y+v*cos(a)+u*sin(a),z+k*h*.5) for u,v in v] for k in (-1,1)])
def tube(m,p,q,r,s=None,n=10):
 p,q=Vector(p),Vector(q);t=(q-p).normalized()
 a=t.cross(Vector((1,0,0)) if abs(t.x)<.8 else Vector((0,1,0))).normalized();v=t.cross(a)
 circle=[a*cos(2*pi*j/n)+v*sin(2*pi*j/n) for j in range(n)]
 shape(m,*[[tuple(k+u*size) for u in circle] for k,size in [(p,r),(q,r if s is None else s)]])
def col(m,x,y,z,r,h,s=None,n=12):tube(m,(x,y,z),(x,y,z+h),r,s,n)
def ring(m,x,y,z,r,w,n=48,vertical=False):
 def point(a):return (x+r*cos(a),y if vertical else y+r*sin(a),z+r*sin(a) if vertical else z)
 for j in range(n):tube(m,point(2*pi*j/n),point(2*pi*(j+1)/n),w,n=6)
def torch(x,y,z,size):
 col(dark,x,y,z,.42*size,.78*size,.23*size)
 col(gold,x,y,z+.19*size,.4*size,.11*size)
 col(bronze,x,y,z+.69*size,.24*size,.45*size,.78*size)
 col(gold,x,y,z+1.11*size,.8*size,.085*size)
 z+=size*1.2
 for j in range(13):
  a=2*pi*j/13;u=x+.49*cos(a)*size;v=y+.49*sin(a)*size
  col(dark,x+.72*cos(a)*size,y+.72*sin(a)*size,z,.064*size,.39*size,.022)
  tube(fire,(u,v,z),(u+.29*size,v+.15*size,z+(.24+random.random()*1.03)*size),.23*size,.003,6)
 tube(hot,(x,y,z),(x-.12*size,y,z+1.39*size),.41*size,.002)
 light((x,y,z+.62*size),(1,.24,.039),1160*size*size,.62*size)
def banner(x,y,z,w,h):
 def pt(t,v):return (x+w*t,y+.065*cos(t*22)-.19*sin(pi*v),z-v*(h-abs(t)*w*.77))
 tube(gold,(x-w*.62,y,z),(x+w*.62,y,z),.048)
 for j in range(40):
  t=j/40-.5;u=t+.025
  for a,c,m in [(0,.88,cloth),(.88,.9,gold),(.9,.98,cloth),(.98,1,bronze)]:
   face(gold if j in [1,38] else m,pt(t,a),pt(t,c),pt(u,c),pt(u,a))
 yy=y-.31;cz=z-h*.41
 ring(gold,x,yy,cz,w*.215,.032,18,True)
 for j in range(6+i*2):
  a=2*pi*j/(6+i*2)
  tube(gold,(x,yy,cz),(x+w*.31*sin(a),yy,cz+w*.31*cos(a)),w*.061,.003,5)
 tube(pure,(x,yy,cz-.17*w),(x,yy,cz),.005,.069*w,5);tube(pure,(x,yy,cz),(x,yy,cz+.17*w),.069*w,.005,5)
def pillar(x,y,h=11):
 col(trim,x,y,0,.91,h,.68,10)
 for j in range(8):
  a=pi*j/4
  col(pale if j%2==0 else trim,x+.70*cos(a),y+.70*sin(a),.6,.182,h,.114,8)
 for z,r,t,a,m in [(0,1.32,.39,1.32,trim),(.39,1.32,.25,1.09,pale),(.64,1.1,.14,1.1,gold),(.78,1.10,.4,.9,trim),(1.18,.92,.12,.92,bronze),(3.1,.91,.17,.91,gold),(3.36,.88,.07,.88,gold),(7,.90,.2,.90,bronze),(7.2,.9,.71,1.21,pale),(7.91,1.22,.17,1.22,gold)]:col(m,x,y,z,r,t,a,8)
def lancet(x,y,z,w,h):
 for j in range(18):
  t=(j-9)/9;u=t+1/9
  def top(t):return z+h-w*(.6*abs(t)+.4*t*t)
  a=(x+t*w,y,top(t));c=(x+u*w,y,top(u))
  face(glass,(a[0],y,z),(c[0],y,z),c,a);tube(pale,a,c,.13)
  if j%3==0:tube(dark,(a[0],y-.05,z),a,.047)
 for side in [-1,1]:col(pale,x+side*w,y,z,.136,h-w)
 for k in [1,2,3,4]:tube(gold,(x-w,y-.064,z+k*.66),(x+w,y-.064,z+k*.66),.034)
 ring(gold,x,y-.08,z+h-w*1.28,w*.51,.054,16,True)
box(dark,0,0,-.31,37,33,.44)
for y in range(-10,12):
 for x in range(-14,14):
  box(random.choice(tiles if abs(x+.5)<7 and abs(y+.5)<6 else stone),1.2*x+.6,1.2*y+.6,-.095,1.186,1.186,.19)
for s in [-1,1]:
 for k in [0,.23,.54]:
  box(bronze if k!=.23 else dark,(8.45+k)*s,0,.008,.07 if k!=.23 else .33,15.6,.02)
  box(bronze if k!=.23 else dark,0,(7.25+k)*s,.008,17,.07 if k!=.23 else .33,.02)
 for n in range(-6,7):
  box(gold,s*8.69,1.2*n,.033,.185,.185,.032,pi/4)
  box(gold,1.2*n,s*7.49,.033,.185,.185,.032,pi/4)
for r in (1.41,1.67,3.14,3.23,3.5):ring(bronze,0,0,.023,r,.027,84)
for j in range(32):
 a=pi*j/16
 def pt(r,a):return (r*cos(a),r*sin(a),.036)
 for d in [-1,1]:
  tube(bronze,pt(3.08 if j%4==0 else 2.15,a),pt(1.35,a+d*.15),.03,n=5)
 box(gold,3.36*cos(a),3.36*sin(a),.03,.11,.11,.025,a+pi/4)
# Recessed throne, rose window, tracery and pennants.
for z in range(13):
 for j in range(-9,10):
  box(random.choice(stone),1.74*(j+.5*(z%2)),12.64,z*.76+.38,1.724,.89+random.random()*.17,.741)
for j in range(6):box(trim,0,10.75+j*.31,.135+j*.255,10-j*.57,5.8-j*.62,.27)
for a in (-1,1):
 for k in range(4):
  x=a*(2+.32*k)
  y=10.8
  z=3.1+k*.41+i*.23
  col(bronze,x,y,1.2,.06,z-1.2)
  col(gold,x,y,z-.2,.08,.18)
  col(pale,x,y,z,.21,.94,.008,5)
 if i==2:
  for k in range(17):
   v=pi*k/16
   tube(gold,(a*2*cos(v),9.44,2.28+2*sin(v)),(a*2.64*cos(v),9.44,2.28+2.64*sin(v)),.115,.002)
if i==1:
 for s in (-1,1):
  for y in (-5,1,7):
   for k in range(17):
    x=s*random.uniform(10.5,12.4)
    tube(glass,(x,y,0),(x+s*random.uniform(-.61,.61),y+random.random(),random.uniform(.37,2.84)),.21,.003,5)
for x in (-12,-9,-5.62,-3.34,3.34,5.62,9,12):
 pillar(x,11.6)
 if abs(x) in (9,3.34):banner(x,10.65,8.8,2.08,6.46)
for x in (-7.31,-1.72,1.72,7.31):lancet(x,12,1.33,1.1,7.42)
for j in range(24):
 a=j*pi/12;x=1.76*cos(a);z=6.35+1.76*sin(a)
 tube(glass,(0,11.55,6.35),(x,11.55,z),.036,.215)
 tube(bronze,(0,11.36,6.35),(x,11.36,z),.055 if j%3==0 else .029)
for r,m,w in ((.43,gold,.105),(1.47,gold,.065),(1.87,pale,.18),(2.15,gold,.064)):ring(m,0,11.31,6.35,r,w,48,True)
for s in [-1,1]:
 for j in range(7):
  x=j*.22*s
  col(gold if j%2 else dark,x,10.34,1.35,.148,3.88-j*.38,.04,6)
 for y in [-10,-4,2,8]:
  pillar(s*12.53,y)
  banner(s*12.53,y-.9,7.62,2.28,6.82)
  for j in range(12):
   a=pi*j/12;t=a+pi/12
   tube(pale,(s*12.53,y+3+3*cos(a),5+4*sin(a)),(s*12.53,y+3+3*cos(t),5+4*sin(t)),.49,.48,8)
  for k in (0,1,2,3):col(trim,s*13.98,y+k*1.5,-.4,.47,13,.46)
  light((s*14,y,4),theme,870,2.4,(s*6,y,0))
 for y in (-7.3,-1,5.82):
  torch(s*9.96,y,0,1.19)
  for j in range(13):
   x=s*(9.4+random.random()*1.89);v=y+1.7*random.random()-1.1
   h=random.uniform(.12,.57);col(pale,x,v,0,.055,h);col(hot,x,v,h,.04,.166,0)
 for y in (-7.46,-1.2,5.56):
  box(trim,s*11.91,y,.3,2.6,1.25,.62)
  col(pale,s*11.8,y,.62,.58,1.46,.36)
 for y in (-6,0,6):box(bronze,s*11.81,y,1.45,.46,4.36,.19)
 torch(s*3.66,8.85,.79,.94)
 light((s*5,10.3,5),theme,1560,2.4,(s*2,5,1))
light((0,9.98,5.7),theme,1250,2)
light((0,2,12),(.54,.68,1),1980,12,(0,0,0))
light((2,-8,10),(1,.72,.48),880,10,(0,-4,0))
for m,(verts,faces) in quads.items():
 mesh=b.data.meshes.new('Hall');mesh.from_pydata(verts,[],faces);mesh.update()
 ob=obj('Hall',mesh,(0,0,0));ob.data.materials.append(m)
 if m in stone+tiles+[trim,gold,pale,bronze]:
  mod=ob.modifiers.new('Worn edges','BEVEL');mod.width=.016 if m in tiles else .024;mod.segments=2
scene.use_nodes=True
nodes=scene.node_tree.nodes;links=scene.node_tree.links
bloom=nodes.new('CompositorNodeGlare');bloom.glare_type='FOG_GLOW';bloom.quality='HIGH';bloom.threshold=1.2;bloom.size=7
links.new(nodes['Render Layers'].outputs[0],bloom.inputs[0]);links.new(bloom.outputs[0],nodes['Composite'].inputs[0])
b.ops.render.render(write_still=True)
