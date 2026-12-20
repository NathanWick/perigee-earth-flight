# Run in Blender from project root. Expanded triangles avoid splits at bevel normals.
import os,struct,math
path=os.path.join(os.getcwd(),'source/ship.py')
exec(open(path).read().split('def point(')[0])
exec(open("source/gear.py").read())
b.context.view_layer.update()
tree=b.context.evaluated_depsgraph_get()
with open("public/hull.bin","wb") as out:
 for o in s.objects:
  if o.type!="MESH":continue
  ob=o.evaluated_get(tree)
  mesh=ob.to_mesh()
  mesh.calc_loop_triangles()
  mat=mesh.materials[0].node_tree.nodes.get('Principled BSDF').inputs
  rgba=[round(math.sqrt(v)*255) for v in mat['Base Color'].default_value[:3]]+[min(255,int(31*mat['Emission Strength'].default_value))]
  for tri in mesh.loop_triangles:
   for idx in tri.loops:
    pos=ob.matrix_world @ mesh.vertices[mesh.loops[idx].vertex_index].co
    norm=ob.matrix_world.to_3x3() @ mesh.corner_normals[idx].vector
    out.write(struct.pack('<3h3b3B4B',*(round(v*4000) for v in pos),*(round(v*127) for v in norm),o.get('gear',0),o.get('nozzle',0),0,*rgba))
  ob.to_mesh_clear()
