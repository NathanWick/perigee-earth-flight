import bpy as b, math, random
from mathutils import Vector
from math import sin,cos,pi
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene; random.seed(4)
def mat(c,met=.5,r=.34,e=0):
 m=b.data.materials.new('anodized');m.use_nodes=True
 bs=m.node_tree.nodes.get("Principled BSDF")
 bs.inputs['Base Color'].default_value=(*c,1)
 bs.inputs['Metallic'].default_value=met;bs.inputs['Roughness'].default_value=r
 bs.inputs['Emission Color'].default_value=(*c,1);bs.inputs['Emission Strength'].default_value=e
 return m
W=mat((.82,.83,.86),.29);L=mat((.4,.46,.55));G=mat((.095,.12,.16),.79);D=mat((.024,.033,.055),.65);B=mat((.004,.008,.016))
O=mat((1,.105,.008),.33);C=mat((.012,.56,1),.1,.17,8);E=mat((.28,.84,1),.1,.3,21)
A=mat((1,.09,.008),.22,.2,7);F=mat((.009,.04,.069),.74,.12)
def finish(o,m,bv=0):
 o.data.materials.append(m)
 if bv:
  mod=o.modifiers.new('rim','BEVEL');mod.width=bv;mod.segments=2;mod.harden_normals=True
  mod=o.modifiers.new('weights','WEIGHTED_NORMAL')
 return o
def mesh(v,f,m,bv=0):
 me=b.data.meshes.new('skin');me.from_pydata(v,[],f);me.update()
 import bmesh
 bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(me);bm.free()
 o=b.data.objects.new('hull',me);s.collection.objects.link(o)
 return finish(o,m,bv)
def box(p,sz,m,bv=.018,rot=(0,0,0)):
 a,d,c=[k/2 for k in sz];o=mesh([(x,y,z) for x in (-a,a) for y in (-d,d) for z in (-c,c)],[(0,1,3,2),(4,6,7,5),(2,3,7,6),(0,4,5,1),(1,5,7,3),(0,2,6,4)],m,bv);o.location=p;o.rotation_euler=rot;return o
def foil(p,z,h,m,bv=.025):
 v=[(a,d,z+e) for e in (0,h) for a,d in p];n=len(p);f=[tuple(range(n)),tuple(range(n,2*n))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
 return mesh(v,f,m,bv)
def ring(x,y,z,r,h,m,r2=0,n=32):
 v=[(x+sin(2*pi*i/n)*R,y+k,z+cos(2*pi*i/n)*R) for k,R in [(0,r),(h,r2 or r)] for i in range(n)]
 return mesh(v,[tuple(range(n)),tuple(range(n,2*n))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],m,.014)
def body(x,p,m,bv=.035):
 v=[]
 for y,w,z,h in p:
  for i,j in [(-.65,1),(.65,1),(1,.32),(.9,-.55),(.56,-1),(-.56,-1),(-.9,-.55),(-1,.32)]:v.append((x+i*w,y,z+h*j))
 n=len(v)-8
 return mesh(v,[tuple(range(8)),tuple(range(n,n+8))]+[(k+i,k+(i+1)%8,k+8+(i+1)%8,k+8+i)for k in range(0,n,8)for i in range(8)],m,bv)
body(0,[(-3.15,.57,.09,.32),(-2.5,.94,.12,.52),(-1,1.12,.12,.69),(1,1.06,.1,.72),(3.6,.53,.02,.36),(5.5,.14,0,.12)],D)
body(0,[(-2.6,.59,.53,.1),(-.65,.8,.6,.31),(1.5,.85,.46,.38),(4.9,.22,.01,.18)],W)
body(0,[(-.65,.59,.83,.12),(.5,.68,.93,.39),(1.52,.52,.85,.34),(3.45,.32,.46,.05)],F,.085)
body(0,[(-1.8,.4,.73,.08),(-.48,.58,.92,.21),(-.25,.55,.94,.19)],G)
body(0,[(-2.6,.25,.64,.04),(-.5,.29,1.07,.08),(.12,.26,1.22,.052)],W)
box((0,-3.155,.12),(.93,.07,.34),B)
for i in range(-3,4):box((.115*i,-3.207,.15),(.073,.04,.115),C,.007)
for k in [-1,1]:
 def wing(p,z,h,m,bv=.025):return foil([(x*k,y) for x,y in p],z,h,m,bv)
 wing([(.48,3.6),(2.66,1.31),(7.1,-2.74),(7.16,-3.35),(5.25,-3.09),(3.4,-2.36),(.64,-2.79)],-.22,.34,D,.055)
 wing([(2.16,1.52),(6.94,-2.78),(6.96,-3.1),(4.6,-2.43),(2.12,-1.14)],.095,.102,W)
 wing([(2.53,-1.38),(4.56,-2.5),(3.52,-2.23),(2.4,-2.26)],.095,.068,L)
 wing([(3.48,.18),(3.83,-.14),(3.91,-2.04),(3.53,-1.84)],.199,.012,O,.002)
 wing([(5.89,-1.8),(6.52,-2.37),(6.54,-3.05),(5.99,-2.86)],.199,.014,O,.002)
 wing([(2.22,1.58),(6.96,-2.71),(6.9,-2.88),(2.46,1.06)],.2,.04,G)
 for i in range(4):
  wing([(4.1,-.63-i*.14),(5.01,-1.47-i*.14),(4.95,-1.5-i*.14),(4.11,-.72-i*.14)],.201,.02,D,.005)
 for i in range(8):
  box((k*(4.58+i*.24),-2.67-i*.075,.015),(.206,.22,.16),G,.01,(0,0,-.3*k))
 box((k*5.56,-2.995,.02),(1.16,.056,.054),C,.012,(0,0,-.3*k))
 body(6.94*k,[(-3.65,.108,.14,.084),(-2.65,.16,.115,.16),(-1.99,.067,.1,.05)],G)
 box((k*6.94,-3.65,.14),(.122,.039,.084),A)
 wing([(.64,3.29),(1.18,3.07),(2.73,.89),(2.79,-1.45),(1.75,-2.68),(.69,-2.92)],-.34,.74,G,.09)
 wing([(.57,3.7),(2.28,1.28),(2.2,-.53),(.89,-1.85)],.39,.28,W)
 wing([(.74,-.28),(1.08,-.91),(.84,-2.71),(.53,-2.99)],.44,.12,O)
 # nacelles
 x=k*1.77
 # The transverse axle sits aft of the wing, fins and deployed legs.
 # Leave the swept volume free all the way into reverse braking (110°).
 pivot=-4.0
 ring(x,-2.73,.11,.705,2.91,D,.71)
 for y,h,r,m in [(-2.73,.37,.78,D),(-2.38,.3,.795,G),(-2.1,1.36,.8,W),(-.76,.22,.79,O),(-.54,1.18,.78,W)]:
  ring(x,y,.11,r,h,m)
 ring(x,.61,.11,.78,1.82,W,.17,12)
 # A narrow neck opens out into the stationary nacelle. The rotating
 # sleeve starts at the tangent of the ball, clear of that neck.
 ring(x,pivot+.68,.11,.255,.34,G)
 ring(x,pivot+.96,.11,.26,.34,L,.73)
 ring(x,pivot+1.23,.11,.743,.1,O)
 b.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=.795,location=(x,pivot,.11))
 finish(b.context.object,G)
 for dx in (-1,1):
  for offset,r,material in [(.775,.241,D),(.799,.182,L),(.824,.115,O)]:
   b.ops.mesh.primitive_cylinder_add(vertices=20,radius=r,depth=.038,location=(x+dx*offset,pivot,.11),rotation=(0,pi/2,0))
   finish(b.context.object,material)
 def outlet(distance,r,h,m,r2=0):
  o=ring(x,pivot-distance,.11,r,h,m,r2)
  o['nozzle']=1
 outlet(.74,.716,.21,G,.558)
 for a,r,h,m in [(.72,.691,.058,O),(.818,.72,.112,D),(.938,.696,.13,L),(1.105,.61,.18,G),
                 (1.12,.562,.05,B),(1.16,.485,.05,C),(1.174,.425,.029,F),(1.19,.334,.022,E)]:
  outlet(a,r,h,m)
 for i in range(22):
  a=i*2*pi/22
  box((x+sin(a)*.652,pivot-1.015,.11+cos(a)*.652),(.14,.35,.072),G if i%3 else L,.009,(0,a,0))['nozzle']=1
  box((x+sin(a)*.787,-2.445,.11+cos(a)*.787),(.108,.285,.044),G,.01,(0,a,0))
 body(x,[(-2.38,.32,.875,.06),(-1.91,.51,.849,.16),(-.52,.41,.898,.125),(.86,.31,.777,.044)],W)
 for j in range(5):box((x,-2.07+j*.126,1.011),(.48,.074,.034),D,.006)
 # canted tail fins
 def fin(poly,off,m):
  v=[(k*(2.47+.475*z+d),y,z)for d in (-off,off)for y,z in poly];n=len(poly)
  mesh(v,[tuple(range(n)),tuple(range(n,n*2))]+[(i,i+n,(i+1)%n+n,(i+1)%n)for i in range(n)],m,.022)
 fin([(-2.78,.13),(-3.28,1.99),(-2.69,1.99),(-.19,.18)],.095,G)
 fin([(-2.75,.48),(-3.14,1.77),(-2.48,1.77),(-.67,.42)],.107,W)
 fin([(-3.22,1.81),(-3.29,2.03),(-2.72,2.03),(-2.42,1.81)],.109,O)
 fin([(-2.82,.36),(-2.95,.83),(-1.41,.83),(-.72,.33)],.115,D)
 box((k*3.39,-3.29,1.95),(.152,.04,.047),A)
 for j in range(7):box((k*.8,-2.9+j*.168,.57+j*.022),(.17,.098,.09),G,.009)
 for j in range(5):box((k*2.68,-2.49+j*.19,.33),(.24,.083,.08),L,.009)
 box((k*1.01,-3.07,.13),(.093,.027,.14),A)
def point(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def area(pos,color,pow,size):
 b.ops.object.light_add(type='AREA',location=pos);o=b.context.object;o.data.color=color;o.data.energy=pow;o.data.shape='DISK';o.data.size=size;point(o,(0,0,0))
area((-6,6,4),(1,.65,.36),2300,4)
area((2,3,7),(.44,.69,1),1080,5)
area((6,-3,1),(.28,.5,1),430,4)
area((-5,-6,4),(.68,.8,1),510,5)
b.ops.object.camera_add(location=(0,-19,8));cam=b.context.object;s.camera=cam;cam.data.lens=42;point(cam,(0,-.72,.1))
s.world=b.data.worlds.new('orbit');s.world.color=(.117,.159,.25)
s.render.engine='CYCLES';s.cycles.samples=24;s.cycles.use_denoising=False;s.render.film_transparent=True
s.render.resolution_x=1280;s.render.resolution_y=600;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG';s.render.filepath='/tmp/ship.png';b.ops.render.render(write_still=True)
