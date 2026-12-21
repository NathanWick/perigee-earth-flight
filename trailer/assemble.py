from pathlib import Path
import subprocess
import sys
root=Path(sys.argv[1]).resolve()/'public'
export=Path('exports')
export.mkdir(exist_ok=True)
# 24 fps, twelve frames per beat.
shots=[('delta',6,72),('ice',6,36),('gorge',1,36),('gold',11,24),('herd',0,72),('flock',0,36),('hero',18,48),('run',5,60),('lodge',0,120),('sunflower',0,72),('mill',0,96),('jet',9,60),('jump',7,108),('hit',0,96),('ascend',10,72),('orbit',5,120)]
out=Path('cut')
out.mkdir(exist_ok=True)
n=0
for name,i,N in shots:
 print(name,n/24)
 for f in range(i,i+N):
  p=Path('%s%03d.jpg'%(name,f)).absolute()
  assert p.exists(),p
  q=out/('%04d.jpg'%n)
  if not q.is_symlink() or q.resolve()!=p:
   if q.is_symlink():q.unlink()
   q.symlink_to(p)
  n+=1
assert n==47*24
def timestamp(t):
 return '0:00:%05.2f'%t
lines=['''[Script Info]
ScriptType: v4.00+
PlayResX: 1280
PlayResY: 720
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: H,Space Grotesk,62,&H00FCFFFF,&H00FFFFFF,&H630F0702,&H98100803,-1,0,0,0,100,100,-1,0,1,0.65,1.5,7,0,0,0,1
Style: L,DM Mono,21,&H00DFFF81,&H00FFFFFF,&HB8100803,&H660E0603,0,0,0,0,100,100,3,0,1,0.75,1,7,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text''']
def text(s,e,style,cmd,string):
 lines.append(f'Dialogue: 2,{timestamp(s)},{timestamp(e)},{style},,0,0,0,,{{{cmd}}}{string}')
def chapter(s,e,top,main):
 # Each caption lands a little after the picture cut.
 text(s,e,'L',r'\move(67,533,79,533,0,325)\fad(190,215)',top.upper())
 text(s+.09,e,'H',r'\move(73,568,73,556,0,278)\fad(170,195)',main)
 text(s+.12,e,'L',r'\an7\pos(78,633)\p1\fad(150,200)\fscx0\t(0,400,\fscx100)\bord0\shad0','m 0 0 l 78 0 78 3 0 3')
chapter(.46,2.94,'Rosewater Delta','A living Earth')
chapter(7.22,9.82,'Sungrass Plains','Follow the herd')
chapter(16.36,20.6,'Timber construction','Build a village')
chapter(21.12,23.90,'Ember Canyon','Grow a garden')
chapter(24.22,27.85,'Water wheel','Turn flow into light')
chapter(30.71,33.05,'Redtail Raceway','Take the jump')
chapter(35.06,37.48,'God mode','Call down a meteor')
text(47.56,51.71,'L',r'\an5\pos(640,543)\fad(460,570)\fsp5\fs23','PERIGEE    /    EARTH FLIGHT')
Path('words.ass').write_text('\n'.join(lines)+'\n')
# The last shot uses the game's actual star texture and transparent title asset.
chain="""
[0:v]scale=1280:720:in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1,fps=24,eq=contrast=1.045:brightness=-0.003:saturation=1.035,
vignette=PI/6.6,fade=in:st=0:d=0.46,fade=out:st=37.958:d=0.125:c=white:enable='between(t,37.958,38.082)',fade=in:st=38.082:d=0.21:c=white:enable='between(t,38.082,38.30)',fade=out:st=46.625:d=.375[main];
[1:v]scale=1760:782,crop=1280:720:240+1.1*n:28,setsar=1,eq=brightness=-0.027:saturation=1.15,fade=in:st=0:d=0.35[space];
[2:v]scale=862:-2:flags=lanczos,format=rgba,fade=t=in:st=0:d=.44:alpha=1[logo];
[space][logo]overlay=x=(W-w)/2:y='(H-h)/2-36+20*exp(-3*t)':shortest=1,format=yuv420p[end];
[main][end]concat=n=2:v=1:a=0,
drawbox=x=0:y=0:w=iw:h=ih:color=black@0.0:t=fill[scenes];
[scenes][3:v]overlay=0:0:enable='between(t,.33,3)+between(t,7,10)+between(t,16,28)+between(t,30.5,33.18)+between(t,35,37.6)',
ass=words.ass:fontsdir=fonts,fade=out:st=51.32:d=.63,format=yuv420p[film]
"""
# A soft, feathered luminance bed keeps type readable over snow and foliage.
chain=chain.replace('d=.','d=0.').replace('concat=n=2:v=1:a=0,\ndrawbox=x=0:y=0:w=iw:h=ih:color=black@0.0:t=fill','concat=n=2:v=1:a=0')
Path('grade.txt').write_text(chain)
if not Path('shade.png').exists():
 subprocess.run(['ffmpeg','-loglevel','error','-f','lavfi','-i',"color=black@0:s=1280x720,format=rgba,geq=r=2:g=14:b=24:a='155*clip((Y-386)/250,0,1)*clip((775-X)/530,0,1)'",'-frames:v','1','-y','shade.png'],check=True)
cmd=['ffmpeg','-hide_banner','-loglevel','warning','-nostats','-y','-filter_complex_threads','2','-framerate','24','-i','cut/%04d.jpg']
for file in [root/'galaxy.webp',root/'no-mans-craft.webp',Path('shade.png')]:
 cmd+=['-loop','1','-framerate','24','-t','52' if file.name=='shade.png' else '5','-i',str(file)]
cmd+=['-i','music.wav','-filter_complex',chain,'-map','[film]','-map','4:a','-af','volume=-1.8dB','-r','24','-c:v','libx264','-threads','3','-crf','16','-preset','fast','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','224k','-metadata','title=No Man’s Craft | Gameplay trailer','-movflags','+faststart','-t','52',str(export/'No-Mans-Craft-Trailer.mp4')]
subprocess.run(cmd,check=True)
