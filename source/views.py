import os
exec(open('source/parked.py').read().split('s.render.image_settings.file_format')[0])
s.render.resolution_x=960;s.render.resolution_y=504;s.cycles.samples=5
cam.data.type='ORTHO';cam.data.ortho_scale=16.8
s.render.image_settings.file_format='WEBP'
s.render.image_settings.quality=94
for i in range(24):
 a=i*2*pi/24
 cam.location=(20*sin(a),-20*cos(a),.55)
 point(cam,(0,0,0))
 s.render.filepath=os.path.abspath('public/gear%02d.webp'%i)
 b.ops.render.render(write_still=True)
