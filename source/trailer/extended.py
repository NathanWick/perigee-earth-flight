"""Build the extended edition after rendering the original and cut2 shots."""
from pathlib import Path
import subprocess,sys
root=Path(sys.argv[1]).resolve()
cut=root/'extended-frames'
cut.mkdir(exist_ok=True)
n=0
for name,start,end in [
 ('intro',0,144),('reaction',0,24),('intro',144,168),('reel',302,350),
 ('moon',0,144),('reel',0,48),('eva',0,96),('map',0,144),('walk',0,96),
 ('town',0,72),('fight',0,96),('cut2/effects',0,120),('finalcave',44,92),
 ('ore',0,72),('map',143,0),('god',0,96),('city',0,132),('effects',132,216),
 ('city',216,240),('reel',144,288),('terrain',0,48),('finalwater',0,48),
 ('distance',0,120),('finalwater',121,193),('wheel',0,72),('canal',0,96),
 ('farm',0,72),('canal',96,168),('tree',0,120),('cabin',0,144),
 ('craft',0,120),('duck',14,62),('buggy',0,48),('fly',0,48),
 ('storm',0,48),('titan',0,72),('look',4,100),('end',0,96)]:
 frames=range(start,end,1 if end>start else -3)
 if name=='cabin':frames=[round(i*143/119) for i in range(120)]
 folder=root/name if name in ['intro','reel','god','city','effects','finalcave','finalwater','farm','tree','cabin','end','cut2/effects'] else root/'cut2'/name
 for i in frames:
  path=folder/f'{i:04d}.jpg'
  assert path.is_file(),path
  dest=cut/f'{n:04d}.jpg'
  if not dest.is_symlink():dest.symlink_to(path)
  assert dest.resolve()==path
  n+=1
assert n==130*24,n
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
titles+=r'Dialogue: 1,0:00:06.00,0:00:07.00,Title,,0,0,0,,{\an2\pos(768,590)\frz-4\fs79\bord5\3c&H201207&\fscx50\fscy50\t(0,120,\fscx120\fscy120)\t(120,250,\fscx100\fscy100)}WHAT THE?!'+'\n'
for a,b,top,line in [
 (10.3,13.8,'LUNAR FLIGHT','LEAVE THE MOON'),
 (22.2,27.2,'EARTH MAP','DROP INTO FIRST PERSON'),
 (39.2,43,'LASER DIG','TUNNEL THROUGH ROCK'),
 (46,48.9,'MINING','STRIKE ORE'),
 (49.8,54.5,'GOD MODE','CALL DOWN ASTEROIDS'),
 (55,57,'EARTH','JUNIPER CITY'),
 (57.2,60.4,'GOD MODE','NUCLEAR BURST'),
 (73,76,'EARTHWORKS','DAM THE RIVER'),
 (76.3,79.9,'300 M DOWNSTREAM','WATCH THE RIVERBED DRY'),
 (80,82.9,'EARTHWORKS','BREAK IT OPEN'),
 (86,89.8,'IRRIGATION','DIVERT THE CURRENT'),
 (93,95.95,'TIME LAPSE','GROW A HARVEST'),
 (96,99.6,'TIMBER','FELL A TREE'),
 (101,103,'CONSTRUCTION','SET THE POSTS'),
 (103,105.9,'CONSTRUCTION','STACK THE LOGS'),
 (106,109.6,'CRAFTING','PUT IT TO WORK')]:
 for text,y,style in [(top,552,r'\fs27\fsp5\c&H90EDFF&'),(line,613,'')]:
  titles+=f'Dialogue: 0,{stamp(a)},{stamp(b)},Title,,0,0,0,,{{\\move(76,{y+14},76,{y},0,300)\\fad(200,240)\\blur0.48{style}}}{text}\n'
(root/'feature.ass').write_text(titles)
master='--master' in sys.argv
filters='scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,eq=contrast=1.055:saturation=1.06:brightness=-0.012,vignette=PI/5.7:eval=init,ass=feature.ass,fade=t=in:d=0.25,fade=t=out:st=129.15:d=0.85'
if not master:filters+=',scale=1152:504'
quality=['-crf','17'] if master else ['-b:v','1350k','-maxrate','1630k','-bufsize','2400k']
subprocess.run(['ffmpeg','-y','-loglevel','error','-framerate','24','-i','extended-frames/%04d.jpg','-i','feature.wav','-vf',filters,'-c:v','libx264','-threads','4','-preset','veryfast',*quality,'-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-af','volume=-3.8dB','-c:a','aac','-b:a','112k','-movflags','+faststart','-metadata','title=No Man’s Craft | Extended Trailer','master.mp4' if master else 'feature.mp4'],cwd=root,check=True)
