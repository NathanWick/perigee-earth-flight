// A hurricane: wind, rain, cloud and sound all come from the same eye, wall
// and reach, in the engine and on the page.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256),X=900,Y=-1400
const ground=(x,y)=>m.terrainLevel(x,y)
const wind=(d,{mass=75,a=0}={})=>{const x=X+d*Math.cos(a),y=Y+d*Math.sin(a);return [...new Float32Array(m.memory.buffer,m.flowAt(x,y,ground(x,y),1.7,mass,.6,0,0,0),14)]}
const speed=f=>Math.hypot(f[0],f[1])
Object.assign(c,{134:9,135:1,136:X,137:Y,244:3})
const by=[0,60,260,600,1200,1850,2100].map(d=>speed(wind(d)))
assert(by[0]<2&&by[1]<by[2]*.5,'the eye is calm: '+by);assert(by[2]>15,'the wall is the worst of it')
for(let i=3;i<by.length;i++)assert(by[i]<by[i-1],'and it eases outward');assert.equal(by[6],0,'it has an edge')
// The same turn everywhere: round the eye, never through it.
const turn=[0,1,2,3,4,5].map(a=>{const f=wind(300,{a});return Math.sign(Math.cos(a)*f[1]-Math.sin(a)*f[0])});assert(new Set(turn).size===1&&turn[0]!==0,'it circles')
assert(Math.hypot(...wind(300,{mass:3100}).slice(7,9))<Math.hypot(...wind(300,{mass:20}).slice(7,9)),'the heavy hold')
c[135]=.3;assert(speed(wind(260))<by[2]*.6,'it grows and dies down');c[135]=1
c[244]=5;assert(speed(wind(260))>by[2]);c[244]=3

// What the cloud pass is told, and the plain picture for slow computers.
const pose=(x,y,h)=>{const keep=[...c.subarray(134,138)];c.fill(0);c[20]=c[128]=c[170]=c[174]=1;c[173]=.44;c[177]=.6;c[178]=.8
 c.set([x,y,h,3.2,0,.24,1.1,1,0,0,0,0,1,0,1,0,0],0);c[21]=ground(x,y);c.set([1,0,0,0,0,1,0,1,0],7);c.set(keep,134);c[244]=3}
const triangles=()=>{m.render(640,360,1,0);return m.triangles()},view=()=>[...new Float32Array(m.memory.buffer,m.hurricaneView(),14)]
pose(X,Y-700,20);m.hurricaneVolume(0);const sheets=triangles();assert.equal(view()[0],0)
m.hurricaneVolume(1);const none=triangles(),v=view();assert(none<sheets-300,'the volume replaces the sheets: '+[sheets,none])
assert(v[0]===1&&v.every(Number.isFinite)&&Math.abs(v[2]-700)<1&&v[7]<v[8]&&v[8]<v[9],'measured from the viewer: '+v)
c[134]=0;triangles();assert.equal(view()[0],0,'and it ends');m.hurricaneVolume(0)

// The page works with the same three lengths, and its sky follows them.
const text=read('public/physics.js','utf8'),from=text.indexOf('const cyclonePath=')
const sat=x=>Math.min(1,Math.max(0,x)),path=Function('sat','smooth',text.slice(from,text.indexOf('// Rare dust fronts',from))+'return cyclonePath')(sat,(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)})
assert.deepEqual([path.eye,path.wall,path.reach],v.slice(7,10),'one set of numbers')
assert(path.sky(0,3,1).rain===0&&path.sky(0,3,1).cover<0,'blue sky in the eye');assert(path.sky(300,3,1).rain>.7);assert(path.sky(1900,3,1).rain<.01)
assert(path.strength(0)===0&&path.strength(60)===1&&path.strength(path.life)===0)
const loud=Function('globalThis',read('public/weather-audio.js','utf8')+';return globalThis.weatherAudio')({})
const gale=d=>loud.gale(d,0,null,null,[0,0,3,1]).wind;assert(gale(260)>gale(0)&&gale(260)>gale(1500)&&gale(2000)<.01,'the ear agrees')
// A browser that cannot build the pass must fall back to the sheets.
const box={};for(const n of ['twister','hurricane'])Function('globalThis',read(`public/${n}.js`,'utf8'))(box)
const gl=new Proxy({},{get:(o,k)=>k==='stormKit'||k in o?o[k]:k==='getShaderParameter'?()=>false:k==='getShaderInfoLog'?()=>'no':/^[A-Z0-9_]+$/.test(k)?String(k):()=>({}),set:(o,k,v)=>(o[k]=v,true)})
assert.throws(()=>box.hurricanePass(gl,false),/^Error: no$/)
const shell=read('source/shell.html','utf8'),at=['twister','haboob','hurricane','alpine'].map(n=>shell.indexOf(`./${n}.js`));assert(at.every((v,i)=>v>0&&(!i||v>at[i-1])),'scripts load in order')
console.log('PASS: a hurricane has a calm eye, a wall of wind and rain, an edge and an end')
