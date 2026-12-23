// The picture, the sound and the shake of a nuclear burst or an asteroid
// impact all run on one clock. Check their shape without a graphics card or
// an audio device.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const js=name=>read('public/'+name+'.js','utf8')
Function(js('blast'))();Function(js('blast-audio'))()
const radii={2:[350,650,1100,1800,2750],1:[45,75,110,165,220]}
const at=(kind,power,time)=>blastModel.shape({kind,power,time,r:radii[kind][power-1]})
for(const kind of [1,2])for(let power=1;power<=5;power++){
 const end=blastModel.life({kind})
 let last=at(kind,power,0)
 for(let t=.05;t<end;t+=.25){
  const b=at(kind,power,t)
  assert(Object.values(b).every(v=>typeof v==='boolean'||Number.isFinite(v)),`${kind}/${power} at ${t}`)
  for(const k of ['rise','ball','cap','skirt'])assert(b[k]>=last[k]-1e-6,k+' never shrinks')
  assert(b.heat<last.heat&&b.fade<=last.fade,'cools and fades one way')
  last=b
 }
 assert(at(kind,power,end).fade===0,'gone when the event ends')
 if(power>1)for(const k of ['rise','cap'])assert(at(kind,power,20)[k]>at(kind,power-1,20)[k],'a larger yield is a larger cloud')
}
{
 // The light comes twice: a spike, a dip, then the long pulse. Its peak
 // follows the measured .0417 W^.44 seconds.
 const light=t=>at(2,3,t).pulse,peak=.0417*1000**.44
 assert(light(.001)>light(.08)&&light(peak)>light(.08)&&light(peak)>light(4*peak))
 assert(Math.abs(at(2,3,60).rise-6700)<900,'a megaton cloud climbs about 6.7 km in its first minute')
}
console.log('Fireball, double pulse, climb and fade passed')

// The engine leaves out its flat water sheet and ring once the picture is
// drawn as a volume, and hands over the air and soil of the place.
{
 m.resetWorld();m.blastVolume(1)
 const air=[...new Float32Array(m.memory.buffer,m.blastAir(415,0),7)]
 assert(air.every(Number.isFinite)&&air.slice(1).every(v=>v>=0&&v<=1.5))
 m.blastVolume(0)
}

const started=[],param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(v){this.target=v}})
const node=()=>({gain:param(),frequency:param(),playbackRate:param(),connect(){},disconnect(){},start(t){started.push({at:t,node:this})}})
const ac={currentTime:5,sampleRate:48000,createGain:node,createBufferSource:node,createBiquadFilter:node,
 createBuffer(n,size,rate){const ch=Array.from({length:n},()=>new Float32Array(size));return {length:size,sampleRate:rate,getChannelData:c=>ch[c]}}}
const energy=(b,from,to)=>{let e=0;for(let c=0;c<2;c++){const a=b.getChannelData(c);for(let i=from*b.sampleRate|0;i<to*b.sampleRate;i++)e+=a[i]*a[i]}return e/(to-from)}
await blastAudio.warm(ac);assert(blastAudio.ready&&!started.length,'written ahead, silent')
const play=(kind,range,o={})=>{started.length=0;ac.currentTime+=30;blastAudio.play(ac,kind,{power:3,range,level:1,...o},{});return started.map(q=>q.node.buffer)}
const [crack,roar,stones]=play('nuclear',500)
for(const b of [crack,roar,stones])for(let c=0;c<2;c++)assert(b.getChannelData(c).every(v=>Math.abs(v)<=1.0001),'inside full scale')
assert(energy(crack,0,.05)>30*energy(crack,.8,1.2),'the front is a crack')
assert(Math.max(...crack.getChannelData(0).subarray(0,240))>.5,'and arrives within 5 ms')
assert(energy(roar,.1,1)>energy(roar,5,8)&&energy(roar,5,8)>energy(roar,15,17),'the roar rolls away')
assert(energy(roar,5,8)>.0005,'and is still there after five seconds')
assert(Math.abs(roar.getChannelData(0).at(-1))<.01,'no click at the end')
assert(started[2].at>started[0].at+.8,'debris lands after the front')
assert.equal(play('nuclear',9000).length,2,'no falling stones nine kilometres away')
assert.equal(play('seaImpact',500).length,3)
play('nuclear',400,{power:5});assert(blastAudio.deafness(ac.currentTime)>.7)
assert(blastAudio.deafness(ac.currentTime+4)<.35&&!blastAudio.deafness(ac.currentTime+12),'hearing returns')
play('meteor',9000);assert.equal(blastAudio.deafness(ac.currentTime),0,'a distant one leaves the ears alone')
started.length=0;blastAudio.play(ac,'meteor',{power:3,range:900,level:1},{})
assert.equal(started.length,2,'a burst of arrivals shares one shower')
blastAudio.fade(ac)
console.log('Crack, rolling roar, debris, spray and dulled hearing passed')

// The camera shake is a view, never a movement, and it always ends.
{
 const buzzes=[],lit=[],$=()=>({classList:{toggle(){}},dataset:{}})
 const controls={},get=id=>controls[id]??=$(),s={walk:true,rain:0,jump:0}
 let here=[415,-1250]
 globalThis.atmosphere=globalThis.wildfire=undefined
 globalThis.instruments={quake:(force,ground)=>buzzes.push([force,!!ground])}
 m.resetWorld()
 const api=Function('ctx','s','$','alpine','motionFx','trail','forge','fieldcraft',`
  const W=800,H=600,pointInView=()=>[400,300,1];let firstPerson=false,room='',ac
  function trailSound(){} function notify(t){throw Error(t)}
  ${js('world-events')};return globalThis.worldEvents`)({save(){},restore(){},fillRect(){lit.push(this.globalAlpha)},createRadialGradient:()=>({addColorStop(){}})},s,get,
  {height:()=>m.terrainLevel(...here),local:()=>here,hydro:()=>m,blastVolumes:true},{epicentre(){}},{eventHit(){}},{godEdit:()=>1},{timberNear:()=>false})
 const tilt=()=>{const p={walk:true,basis:[[1,0,0],[0,0,1],[0,1,0]]};api.kick(p)
  for(const v of p.basis)assert(Math.abs(Math.hypot(...v)-1)<1e-9)
  return Math.acos(Math.min(1,p.basis[2][1]))}
 const launch=()=>{
  api.stop();api.setup(true);api.select(1);api.pick([415,0],assert.fail,()=>{});api.pick(here,assert.fail,()=>api.commit());api.arrival();buzzes.length=0
 }
 const watch=seconds=>{let most=0;for(let i=0;i<seconds*60;i++){api.step(s,1/60);most=Math.max(most,tilt())}return most}
 launch()
 let guard=0;while(!buzzes.length&&guard++<3000){api.step(s,1/60);tilt()}
 assert(buzzes[0][1],'the ground shakes first')
 const early=watch(1),late=watch(3.5)
 assert(early>.0005&&early<.02,'a shudder before the front: '+early)
 assert(late>early*2&&late<.09,'the front is the stronger, within five degrees: '+late)
 assert.equal(buzzes.filter(b=>!b[1]).length,1)
 watch(9);assert.equal(tilt(),0,'steady again')
 // An asteroid turns to light on contact too, weaker than a bomb.
 api.stop();api.setup(true);api.select(0);here=[415,-300];api.pick([415,0],assert.fail,()=>{});api.pick(here,assert.fail,()=>api.commit());api.arrival()
 for(let i=0;i<9000&&!(api.blasts()[0]?.time>=0);i++)api.step(s,1/60)
 lit.length=0;api.exposure({walk:true,h:1.72,basis:[null,null,[0,1,0]]})
 assert(lit[0]>.2&&lit[0]<.85,'impact flash '+lit[0]);here=[415,-1250]
 get('eventFlash').onclick();launch();assert.equal(watch(26),0,'Soft flash keeps the view still')
 assert.equal(buzzes.length,0,'and the controller')
 get('eventFlash').onclick();launch();assert(watch(26)>.01,'and the setting turns back')
}
console.log('Ground shudder, shock and soft setting passed')
