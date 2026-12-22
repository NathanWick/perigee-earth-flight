"""Build the offline side-by-side viewer for the standard flight benchmark.

Use an empty output directory for each of these bench-continuity.py captures.
  OLD_URL results/before-cpu --cpu-surface --frames 1
  NEW_URL results/after-cpu --cpu-surface --frames 1
  NEW_URL results/seasons --seasons --xy 1800000 1180000 --heights 15000000 1000000 --frames 1
Then run python3 source/compare-continuity.py results
"""
import argparse
import base64
import json
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('results', type=Path)
path = parser.parse_args().results

def capture(name, xy):
    directory = path / name
    data = json.loads((directory / 'data.json').read_text())
    if data['xy'] != xy or data['setup']['date'] != 1792087200000:
        raise ValueError(f'Unexpected location or time in {name}')
    result = {}
    for row, image in zip(data['rows'], sorted(directory.glob('*.png')), strict=True):
        key = (row['h'], row['date'])
        result[key] = 'data:image/png;base64,' + base64.b64encode(image.read_bytes()).decode()
    return result

before = capture('before-cpu', [3600, -140])
after = capture('after-cpu', [3600, -140])
if before.keys() != after.keys() or not before:
    raise ValueError('The two captures must cover the same heights')
rows = [[key[0], before[key], after[key]] for key in before]
orbit = capture('seasons', [1800000, 1180000])
seasons = [orbit[h, date] for h in (15000000, 1000000) for date in ('07-15', '11-01', '01-15', '05-15')]

(path/'continuity.html').write_text('''<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Earth flight comparison</title>
<style>
body{margin:0 auto;padding:2rem 4vw;max-width:1120px;background:#101c21;color:#f3fcf7;font:16px/1.5 system-ui}
h1{margin:0;font-size:clamp(22px,4vw,38px);letter-spacing:-.035em}
p{color:#b1c5c6}fieldset{border:0;padding:0;display:flex;gap:1rem;flex-wrap:wrap}label{cursor:pointer}input{accent-color:#a1edc9}h2{margin-top:2rem}section{display:flex;align-items:center;gap:.7rem;margin:1rem 0}
input{flex:1;min-width:0;accent-color:#a1edc9}button{border:1px solid #4d6066;border-radius:7px;padding:.45rem .9rem;background:#1a303a;color:inherit;font-size:inherit;cursor:pointer}
output{font-size:20px;color:#a1edc9;min-width:6em;text-align:center}
figure{position:relative;margin:0;aspect-ratio:16/9;overflow:hidden;border-radius:8px;background:#233b45}
img{width:100%;position:absolute;inset:0}b{position:absolute;top:.7rem;padding:.35rem .6rem;background:#06141dbf;border-radius:5px;font-weight:500;font-size:14px}
#old{left:.7rem}#new{right:.7rem}#line{position:absolute;top:0;bottom:0;width:2px;background:white;box-shadow:0 0 4px #102829}
</style><h1>From the riverbank to orbit</h1>
<p>Move through matched camera heights. Slide the divider to inspect the same part of each frame.</p>
<section><button id="prev" aria-label="Lower">&minus;</button><input type="range" id="height" min="0" value="0" aria-label="Camera height"><button id="next" aria-label="Higher">+</button><output id="alt"></output></section>
<figure><img id="a" alt="Build 174"><img id="b" alt="Revised renderer"><div id="line"></div><b id="old">Build 174</b><b id="new">Revised</b></figure>
<section>Revised only<input aria-label="Divider position" type="range" min="0" max="100" value="50" id="divider">Build 174 only</section>
<p>October 15, 2026 at 18:00 UTC · clear sky · 960 × 540 · software surface and WebGL orbital passes. The local chart position stays fixed at (3600, −140) metres. The pitch angles down as altitude increases.</p>
<h2>Seasons over North America</h2>
<p>Use the same sunlight and camera pose to isolate changes in canopy colour and snow. The seasonal view uses the revised WebGL orbital renderer.</p>
<fieldset aria-label="Season"><label><input type="radio" name="season" value="0" checked> July 15</label><label><input type="radio" name="season" value="1"> November 1</label><label><input type="radio" name="season" value="2"> January 15</label><label><input type="radio" name="season" value="3"> May 15</label></fieldset>
<section><label><input type="radio" name="scale" value="0" checked> 15,000 km</label><label><input type="radio" name="scale" value="4"> 1,000 km</label></section>
<figure><img id="season" alt="Seasonal Earth"></figure>
<script>
const seasons='''+json.dumps(seasons)+'''
function changeSeason(){
 const selected=n=>+document.querySelector('input[name='+n+']:checked').value
 document.getElementById('season').src=seasons[selected('scale')+selected('season')]
}
document.querySelectorAll('input[type=radio]').forEach(r=>r.onchange=changeSeason)
changeSeason()
const rows='''+json.dumps(rows)+'''
const el=id=>document.getElementById(id), slider=el('height')
function move(delta){
 slider.value=+slider.value+delta
 const [h,a,b]=rows[slider.value]
 el('alt').textContent=h>=1000?(h/1000).toLocaleString('en-US')+' km':h+' m'
 el('a').src=a;el('b').src=b
}
function split(){
 const x=el('divider').value
 el('line').style.left=x+'%'
 el('old').hidden=x<18;el('new').hidden=x>82
 el('b').style.clipPath='inset(0 0 0 '+x+'%)'
}
slider.max=rows.length-1;slider.oninput=()=>move(0)
el('prev').onclick=()=>move(-1);el('next').onclick=()=>move(1);el('divider').oninput=split
slider.value=Math.min(4,rows.length-1);move(0);split()
</script>''')
print(len(rows))

# Include the optional edit round-trip when it was captured alongside the route.
extra = path / 'landscapes'
if (extra / 'data.json').exists():
    data = json.loads((extra / 'data.json').read_text())
    labels = {
        'city':'Juniper City · 240 m', 'mountains':'Rocky Mountains · 2 km',
        'desert':'Desert · 2 km', 'coast':'Coast · 180 km',
        'forest':'Before burn · 120 km', 'burn':'After burn · 120 km',
        'burn-orbit':'Burn from orbit · 1,500 km', 'return':'Return · 120 km',
    }
    views = {r['scene']:'data:image/png;base64,' + base64.b64encode(img.read_bytes()).decode()
             for r,img in zip(data['rows'], sorted(extra.glob('*.png')), strict=True)}
    options = ''.join(f'<option value="{k}">{labels[k]}</option>' for k in views)
    with (path / 'continuity.html').open('a') as target:
        target.write('''<h2>Other terrain and a persistent edit</h2>
<p>Compare the same forest before and after a 42 km radius burn in a disposable world. Check the scar from orbit and again on return.</p>
<section><label for="place">Camera</label><select style="font:inherit;padding:.4rem;max-width:75%" id="place">'''+options+'''</select></section>
<figure><img id="view" alt="Landscape in build 175"></figure>
<script>
const views='''+json.dumps(views)+'''
const place=document.getElementById('place')
place.value='forest'
place.onchange=()=>document.getElementById('view').src=views[place.value]
place.onchange()
</script>''')
