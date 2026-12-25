// The view from space down to the ground: no seam in the clouds, one rule for
// clear air in both renderers, and the globe behind the ground only where paid for.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync as read} from 'node:fs'
const ratios=JSON.parse(execFileSync('python3',['-c',`import json,sys
import numpy as np
from PIL import Image
out=[]
for f in sys.argv[1:]:
    r=np.asarray(Image.open(f).convert('RGB'))[...,0].astype('f4')
    side=(abs(r[:,1]-r[:,0]).mean()+abs(r[:,-1]-r[:,-2]).mean())/2
    out.append(float(abs(r[:,0]-r[:,-1]).mean()/side))
print(json.dumps(out))`,'public/earth.webp','public/compact/earth.webp']))
console.log('Clouds across the date line, times the usual difference:',ratios.map(r=>r.toFixed(2)).join(', '))
for(const r of ratios)assert(r<3,'The clouds stop along the date line')
const field=read('public/weather-field.bin'),mean=(a,b)=>{let t=0;for(let y=0;y<256;y++)t+=Math.abs(field[y*512+a]-field[y*512+b]);return t/256}
assert(mean(0,511)<2*(mean(0,1)+mean(510,511)),'The weather on the ground jumps at the date line')

const alpine=read('public/alpine.js','utf8'),engine=read('source/earth.cpp','utf8')
const rule=engine.match(/float flightClarity\(\).*?sm\((\d+),(\d+),h\):0,.*?sm\((\d+),(\d+),h\)/).slice(1)
const same=alpine.match(/const clearAir=.*?smooth\((\d+),(\d+),p\.h\):0,.*?smooth\((\d+),(\d+),p\.h\)/).slice(1)
assert.deepEqual(rule,same,'Clear air differs between the engine and the shaders')

const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const line=alpine.match(/const beyond=.*/)[0]
const make=look=>Function('renderer','m','enhanced','earthBoot','gpuRender','smooth','const globalThis={enhanced};'+line+';return beyond')(1,{},{look},{state:{mobile:false}},()=>{},smooth)
const beyond=make(true)
assert.equal(beyond({h:1500}),0);assert.equal(beyond({h:3000}),1);assert.equal(beyond({h:9000}),1)
let last=0
for(let h=1500;h<3200;h+=20){const v=beyond({h});assert(v>=last&&v-last<.04,'The far land appears in a jump');last=v}
for(const p of [{mapPose:1},{godSurvey:1},{diveView:1},{mirror:1},{body:1},{tune:[1]},{depthLens:1}])assert.equal(beyond({h:6000,...p}),0)
assert.equal(make(false)({h:6000}),0,'A slow computer would draw the globe as well')
const scene=read('public/scene.js','utf8'),top=+scene.match(/float valleyMix=1\.-smoothstep\(\d+\.,(\d+)\.,state\.x\)/)[1]
assert(beyond({h:top})<.3,'Valley haze would show behind the ground')
console.log('One rule for clear air, and the globe behind the ground from 1,700 to 3,000 m passed')
