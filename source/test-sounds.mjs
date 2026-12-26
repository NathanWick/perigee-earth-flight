// Exercise the production scheduler, flight integrator and atmosphere without
// an audio device. Track gain targets separately from generated sources.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const js=name=>read('public/'+name+'.js','utf8')
const code=js('flight'),started=[],ended=[],panners=[],shapes=[]
Function(js('field-audio'))()
function finite(...values){assert(values.every(Number.isFinite))}
function positive(value,time){finite(value,time);assert(value>0)}
const param=()=>({value:0,setValueAtTime:finite,setTargetAtTime(value,t,dt){finite(value,t,dt);this.target=value;this.ramp=dt},cancelScheduledValues:finite,
 linearRampToValueAtTime:finite,exponentialRampToValueAtTime:positive})
function node(){
 return {gain:param(),frequency:param(),Q:param(),connect(target){assert(target)},
  setPeriodicWave(wave){this.spectrum=wave},
  start(t=0,offset=0){finite(t,offset);started.push(this);this.began=t},
  stop(t){assert(t>this.began&&t-this.began<=(this.spectrum?6:2));ended.push(this)}}
}
class AudioContext{
 currentTime=10;sampleRate=48000;destination={}
 createGain=node;createBufferSource=node;createOscillator=node;createBiquadFilter=node
 createBuffer(n,size){assert(n===1||n===2);return {getChannelData:()=>new Float32Array(size)}}
 createPeriodicWave(real,imag){assert.equal(real.length,imag.length);return imag}
 createStereoPanner(){const p={...node(),pan:param()};panners.push(p);return p}
 createWaveShaper(){return {...node(),set curve(v){shapes.push(v)}}}
 createDelay(){return {...node(),delayTime:param()}}
 createDynamicsCompressor(){return {...node(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()}}
 resume(){}
}
const game=Function('AudioContext',js('physics')+'\n'+js('universe')+`
let ac,engine,wind,amp,audio=false,paused=false,festive=false
let s={...home(),time:1,v:6,skid:7,rain:.5,charge:0,h:0,thrust:0,impactTime:1,impactSpeed:8}
const local={buried:false,z:0,material:5,water:0}
const fieldcraft={fireRange:Infinity,night:false}
const alpine={region:()=>0,shore:()=>1,height:()=>local.z,belowRock:()=>local.buried,local:()=>[0,0],
 hydro:()=>({surfaceMaterial:()=>local.material,waterDepth:()=>local.water,caveDrips:()=>true})},$=()=>({setAttribute(){}})
`+code.slice(code.indexOf('let currentSound'),code.indexOf('function menu(v,help='))+`
return {setAudio,wakeAudio,device:()=>ac,get audio(){return audio},trailSound,updateAudio,local,s,fieldcraft,advance(dt){ac.currentTime+=dt},
  ship(h){s=initial();setGeo(s,0,0,0,h);s.v=0;s.vel=[0,0,0];return s},
  fly(input,dt){fly(s,dt,input);updateAudio(input)},
  levels(){return {master:soundMaster.gain.target,exterior:outsideBus.gain.target,
   grit:grit.level.target,buffet:buffet.level.target,wind:wind.level.target,drive:amp.gain.target,jet:exhaust.level.target,cabin:cabin.level.target,ramp:amp.gain.ramp,
   breeze:brise.level.target,river:currentSound.level.target,rain:shower.level.target,
   reflection:reflection.gain.target,immersion:immersion.level.target,filter:suitFilter.frequency.target}},
  pause(value){paused=value;updateAudio()}}`)(AudioContext)
game.trailSound('chop')
assert.equal(started.length,0)
game.setAudio()
assert.equal(ended.length,4) // slide gravel and a landing
game.updateAudio()
assert.equal(ended.length,4)
for(const [kind,n] of Object.entries({rifle:4,bolt:2,latch:3,swing:1,chop:3,crack:10,timber:7,pickup:3,touchdown:3})){
 const prev=ended.length
 game.trailSound(kind)
 assert.equal(ended.length-prev,n,kind)
}
for(const [kind,count] of Object.entries({meteor:9,nuclear:20,seaImpact:10,eruption:13})){
 const prev=ended.length
 game.trailSound(kind,1,4000,{power:4,pan:.5})
 assert.equal(ended.length-prev,count,kind+' distant layers')
 assert(ended.at(-1).began>10.5)
}
game.trailSound('chop',1,45)
const nearby=started.length
game.trailSound('chop',1,60)
assert.equal(started.length,nearby,'distant chopping must not allocate new sources')
const total=started.length
// Always on, silent until needed: the engine, the noise bed and the drill's two notes.
assert.equal(total,ended.length+4)
game.setAudio();game.trailSound('timber');game.trailSound('nuclear',1,2,{power:5,pan:.1})
assert.equal(game.levels().master,0)
game.setAudio();game.pause(true);game.trailSound('chop')
assert.equal(game.levels().master,0)
assert.equal(started.length,total)
game.pause(false)
game.updateAudio(null,true)
assert.equal(game.levels().master,0)
game.updateAudio()
assert(game.levels().master>0)
console.log('Timed slide, landing, forestry, shared mute and map pause passed')

// A suspended device holds one-shots instead of stacking them on its frozen
// clock. Any input revives it without touching the saved preference.
{
 const device=game.device(),queued=started.length
 let resumed=0
 device.resume=()=>{resumed++}
 device.state='suspended';device.onstatechange()
 assert.equal(game.levels().master,0)
 for(let i=0;i<20;i++){game.updateAudio();game.trailSound('timber')}
 assert.equal(started.length,queued,'nothing queues on a frozen clock')
 game.wakeAudio();assert.equal(resumed,1);assert(game.audio)
 device.state='running';device.onstatechange();game.updateAudio()
 assert(game.levels().master>0)
 game.wakeAudio();assert.equal(resumed,1,'a running device is left alone')
 game.setAudio();device.state='suspended';game.wakeAudio()
 assert.equal(resumed,1,'muted stays muted');assert(!game.audio)
 delete device.state;delete device.resume;game.setAudio()
}
// The last node before the speakers bounds every possible sum of effects.
{
 const [curve]=shapes
 assert.equal(shapes.length,1)
 assert(curve.every((v,i)=>Math.abs(v)<=.5&&(!i||v>=curve[i-1])),'ceiling at -6 dBFS, no folding')
 const at=x=>curve[Math.round((x+1)*2048)]
 assert(Math.abs(at(.1)-.1)<1e-3&&Math.abs(at(-.25)+.25)<1e-3,'quiet sound passes unchanged')
}
const {s,local}=game
assert.equal(game.levels().cabin,0)
assert(game.levels().river>0&&game.levels().rain>0)
local.buried=true
game.updateAudio()
assert.equal(game.levels().exterior,0)
assert(game.levels().reflection>0)
local.buried=false
Object.assign(s,{swim:true,dive:1,skid:0})
game.updateAudio()
assert(game.levels().immersion>0&&game.levels().filter<1000)
assert.equal(game.levels().reflection,0)
assert.equal(game.levels().exterior,0)
s.swim=false
for(const material of [4,5,6,7,8,10]){
 const prev=ended.length
 local.material=material
 s.stride+=Math.PI
 game.updateAudio()
 assert.equal(ended.length-prev,material===10?3:2)
 game.updateAudio()
 assert.equal(ended.length-prev,material===10?3:2,'no duplicate step')
}
Object.assign(s,{v:0,jv:0,wings:false})
game.updateAudio()
const ambient=game.levels().breeze
let lastWind=0
for(const v of [2,7,16,90]){
 s.v=v
 game.updateAudio()
 const {breeze,wind}=game.levels()
 assert.equal(breeze,ambient)
 assert(wind>lastWind&&wind<ambient*.1,'Running should add a light breeze')
 lastWind=wind
}
const beforeDrive=ended.length
Object.assign(s,{v:42,east:17,north:39,rover:{roadster:true,heading:0,jetX:1},stride:s.stride+Math.PI})
game.updateAudio()
assert(game.levels().drive>0&&game.levels().jet>0)
assert.equal(ended.length,beforeDrive,'no footsteps while driving')
delete s.rover
Object.assign(s,{v:24,jump:110,wings:true,thrust:1})
game.updateAudio({forward:1})
assert.equal(game.levels().drive,0)
assert.equal(game.levels().river,0)
assert(game.levels().wind>lastWind*4)
const lowRush=game.levels().wind
Object.assign(s,{v:260,jv:-260})
game.updateAudio()
assert(game.levels().wind>lowRush,'dive rush increases with speed')
for(const [body,jump] of [[0,120000],[1,30]]){
 Object.assign(s,{body,jump,v:0,jv:0})
 game.updateAudio()
 const idle=game.levels().cabin
 Object.assign(s,{v:320,jv:320})
 game.updateAudio({lift:1})
 assert(idle>0&&game.levels().cabin>idle,'suit motor remains audible under thrust')
 for(const channel of ['wind','breeze','drive','jet','rain','exterior'])assert.equal(game.levels()[channel],0,channel)
}
Object.assign(s,{body:0,v:0,jv:0,jump:0,wings:false,rain:0})
game.fieldcraft.fireRange=2.5
game.fieldcraft.night=true
const quiet=ended.length
game.updateAudio()
assert.equal(ended.length-quiet,7,'one campfire spark and a five-chirp night phrase')
console.log('Cave isolation, swimming, footstep materials and personal flight passed')

const ship=game.ship(2000)
game.fly({lift:1,boost:true},.22)
assert(game.levels().drive>0&&game.levels().jet>0)
const fullDrive=game.levels().drive
game.fly({},.025)
assert(ship.free&&ship.thrust>0,'integrator retains a visual fade')
const released=game.levels()
assert(released.drive<fullDrive&&released.drive>.8*fullDrive&&released.jet>0)
game.fly({},.5)
assert(game.levels().drive<.3*released.drive&&game.levels().drive>0)
game.fly({},1.5)
assert.equal(game.levels().drive,0)
assert.equal(game.levels().jet,0)
assert(game.levels().wind>0)
Object.assign(ship,{v:20,h:100,free:false,hold:true,thrust:.64,rain:.65})
game.updateAudio()
assert.equal(game.levels().drive,0,'hands off in altitude hold')
const slow=game.levels().wind
ship.v=140
game.updateAudio()
const fast=game.levels().wind
assert(fast>slow&&slow>0&&fast<.09)
local.z=3800
game.updateAudio()
assert(game.levels().wind<fast,'same clearance over high mountains')
local.z=0
ship.h=27000
game.updateAudio()
assert(game.levels().wind<fast&&game.levels().wind>0)
ship.body=2;ship.h=100
game.updateAudio()
assert(game.levels().wind<fast&&game.levels().wind>0)
assert.equal(game.levels().rain,0)
for(const [body,h] of [[0,100000],[0,180000],[1,100],[3,100]]){
 Object.assign(ship,{body,h,coast:false,free:false,auto:false,landed:false,thrust:1})
 game.updateAudio({forward:1})
 const burn=game.levels()
 assert(burn.drive>0&&burn.cabin>0&&burn.ramp>=.12)
 ship.coast=true
 game.updateAudio({forward:1})
 assert.equal(game.levels().cabin,burn.cabin)
 assert(game.levels().ramp>burn.ramp*2)
 for(const channel of ['drive','jet','wind','breeze','rain','exterior'])assert.equal(game.levels()[channel],0,channel)
}
const fall=game.ship(100)
game.fly({},.45)
assert(fall.free&&!fall.flare&&game.levels().wind>0)
assert.equal(game.levels().drive,0)
let braking=false
for(let n=0;n<150&&!fall.landed;n++){
 game.fly({},.08)
 if(fall.flare){
  assert(game.levels().drive>0)
  braking=true
 }else assert.equal(game.levels().drive,0)
}
assert(braking&&fall.landed)
assert.equal(started.length,ended.length+2,'only two continuous sources')
console.log('Manual burn, passive descent, hold, coast, atmosphere, vacuum and flare passed')

// Hydrophones hear the animal across the hull. Absolute distance and
// the listener's facing determine audibility and stereo direction.
globalThis.shipCabin={active:true}
game.ship(125000)
game.updateAudio()
for(const channel of ['drive','jet','cabin'])assert.equal(game.levels()[channel],0)
const quietCabin=started.length
game.advance(3.1);game.updateAudio()
assert(started.length===quietCabin+1||started.length===quietCabin+2)
const chirp=started.length
game.advance(8);game.updateAudio()
assert.equal(started.length,chirp)
delete globalThis.shipCabin
const ocean=game.ship(0)
Object.assign(ocean,{walk:true,body:0,v:8,yaw:0,east:8,north:0,rain:1,charge:1,rover:{sub:true,depth:35,heading:0}})
const whale={x:75,y:0,d:2500}
globalThis.marineLife={nearbyWhale:whale}
const songs=()=>started.filter(n=>n.spectrum)
game.updateAudio()
assert.equal(songs().length,0)
for(const channel of ['wind','buffet','breeze','grit','exterior','rain'])assert.equal(game.levels()[channel],0,channel)
for(const channel of ['cabin','immersion','drive'])assert(game.levels()[channel]>0,channel)
whale.d=75
game.updateAudio()
assert.equal(songs().length,2,'One two-part phrase at first contact')
assert(songs()[0].spectrum[3]>songs()[0].spectrum[1],'Overtones carry the low call')
assert(panners[0].pan.target>0)
ocean.yaw=Math.PI
game.advance(1);game.updateAudio()
assert(panners[0].pan.target<0)
assert.equal(songs().length,2,'A single call cannot retrigger on each tick')
game.advance(24)
delete ocean.rover
Object.assign(ocean,{swim:true,dive:0,v:0})
game.updateAudio()
assert.equal(songs().length,2,'No call in air')
ocean.dive=1
game.updateAudio()
assert.equal(songs().length,4,'A submerged swimmer hears the next call')
game.pause(true)
game.advance(30);game.updateAudio()
assert.equal(songs().length,4,'No call while paused')
assert.equal(started.length,ended.length+2)
console.log('Submarine, swimming, whale range, stereo bearing and release passed')

// Every effect resolves to a take inside the shipped recording. A decoder
// delay shifts all of them together and must not cut an attack.
{
 Function(js('audio/foley'))()
 const {takes,version,loops}=foleyBank,html=read('source/shell.html','utf8')
 assert(html.includes('audio/foley.js?v='+version+'"'),'index and recording are cached as a pair')
 let end=0
 for(const [name,list] of Object.entries(takes))for(const [start,length,gain] of list){
  assert(start>=end&&length>.1&&gain>0&&gain<=1,name);end=start+length
 }
 for(const kind of new Set([...code.matchAll(/case '(\w+)'/g)].map(m=>m[1])))assert(takes[kind],kind+' has a recording')
 const delay=.025,rate=44100,tape=new Float32Array(Math.ceil((end+.3)*rate));tape[Math.round((.05+delay)*rate)]=.9
 const buffer={sampleRate:rate,numberOfChannels:1,length:tape.length,getChannelData:()=>tape}
 const played=[],make=()=>({gain:param(),playbackRate:param(),connect(){},start(...a){played.push(a)}})
 const ac={currentTime:1,createGain:make,createBufferSource:make,decodeAudioData:async()=>buffer,createBuffer:(n,size,r)=>({getChannelData:()=>new Float32Array(size)})}
 const {fetch}=globalThis
 globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)})
 const beds=fieldAudio.beds(ac,Object.fromEntries(loops.map(k=>[k,{}])))
 assert(!beds.ready&&!beds.level('rain',1,0,1)&&!fieldAudio.play(ac,'chop',1,1,{}),'synthesis covers the download')
 await fieldAudio.load(ac)
 assert(beds.ready&&beds.level('rain',1,0,1)&&played.length===loops.length)
 played.length=0
 for(let i=0;i<30;i++)fieldAudio.play(ac,'dig',1,1,{})
 assert.equal(played.length,1,'simultaneous repeats merge')
 for(let i=0;i<30;i++){ac.currentTime+=.1;fieldAudio.play(ac,'dig',1,1,{})}
 assert(played.every(([,offset],i)=>!i||offset!==played[i-1][1]),'no take twice in a row')
 assert(played.every(([,offset])=>takes.dig.some(([start])=>Math.abs(offset-start-.05-delay)<.001)))
 globalThis.fetch=fetch
}
console.log('Recording index, loading, repeats and output ceiling passed')
