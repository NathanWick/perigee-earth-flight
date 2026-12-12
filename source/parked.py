# Regenerate the software renderer's low altitude aircraft sprite with Blender.
import os
exec(open('source/ship.py').read().split("s.render.image_settings")[0])
exec(open('source/gear.py').read())
for m in (C,E):
 bs=m.node_tree.nodes['Principled BSDF']
 bs.inputs['Emission Strength'].default_value=0
 bs.inputs['Base Color'].default_value=(.012,.042,.065,1)
cam.location=(0,-19.6,4.2)
point(cam,(0,0,0))
area((0,-7,6),(1,.86,.72),1120,6)
s.render.image_settings.file_format='PNG'
s.render.filepath=os.path.abspath('public/parked.png')
b.ops.render.render(write_still=True)
