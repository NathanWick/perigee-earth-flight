"""Assemble the native and cinema passes on a 24 fps timeline."""
from pathlib import Path
import subprocess,sys
root=Path(sys.argv[1]).resolve()
cut=root/'cut'
cut.mkdir(exist_ok=True)
n=0
for name,start,end in [
 ('intro',0,168),('reel',301,373),('god',0,96),('reel',0,288),
 ('finalwater',0,216),('effects',0,72),('finalcave',0,96),('farm',0,192),
 ('tree',0,144),('cabin',0,144),('city',0,132),('effects',132,216),
 ('city',216,240),('end',0,96)]:
 for i in range(start,end):
  path=root/name/f'{i:04d}.jpg'
  assert path.is_file(),path
  dest=cut/f'{n:04d}.jpg'
  if not dest.is_symlink():dest.symlink_to(path)
  assert dest.resolve()==path
  n+=1
assert n==76*24
titles="""[Script Info]
ScriptType: v4.00+
PlayResX: 1536
PlayResY: 672
ScaledBorderAndShadow: yes
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Title,Open Sans ExtraBold,58,&H00F4FAFF,&H00000000,&HB0201306,&H401A0C02,1,0,0,0,100,100,1,0,1,2,3,1,0,0,0,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
"""
def stamp(t):return f'0:{int(t//60):02d}:{t%60:05.2f}'
for a,b,top,line in [
 (10,13.65,'GOD MODE','METEOR SHOWER'),
 (15.3,18.2,'ORBITAL FLIGHT','FROM SPACE'),
 (22,25.6,'LOW ALTITUDE','TO THE RIVER'),
 (26.3,30.45,'EARTHWORKS','DAM THE RIVER'),
 (31.1,34.65,'EARTHWORKS','BREAK IT OPEN'),
 (35.1,37.9,'LASER DIG','CUT THROUGH ROCK'),
 (42.1,44.87,'FARMING','TILL THE SOIL'),
 (45.25,47.91,'TIME LAPSE','GROW A HARVEST'),
 (50.1,52.56,'TIMBER','FELL A TREE'),
 (56.04,58.12,'CONSTRUCTION','SET THE POSTS'),
 (58.21,61.62,'CONSTRUCTION','STACK THE LOGS'),
 (62.08,63.98,'EARTH','JUNIPER CITY'),
 (64.2,67.33,'GOD MODE','NUCLEAR BURST')]:
 for text,y,style in [(top,552,r'\fs27\fsp5\c&H90EDFF&'),(line,613,'')]:
  titles+=f'Dialogue: 0,{stamp(a)},{stamp(b)},Title,,0,0,0,,{{\\move(76,{y+14},76,{y},0,300)\\fad(200,240)\\blur0.48{style}}}{text}\n'
(root/'trailer.ass').write_text(titles)
subprocess.run(['ffmpeg','-y','-hide_banner','-loglevel','error','-framerate','24','-i','cut/%04d.jpg','-i','sound.wav',
 '-vf',"scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,eq=contrast=1.055:saturation=1.06:brightness=-0.012,vignette=PI/5.7:eval=init,ass=trailer.ass,fade=t=in:d=0.25,fade=t=out:st=75.15:d=0.85",
 '-c:v','libx264','-threads','4','-preset','veryfast','-crf','17','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-af','volume=-3.8dB','-c:a','aac','-b:a','224k','-movflags','+faststart','-metadata','title=No Man’s Craft | Gameplay Trailer','No-Mans-Craft-Trailer.mp4'],cwd=root,check=True)
