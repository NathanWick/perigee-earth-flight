import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const stub=()=>({children:[],dataset:{},classList:{add(){},remove(){}},append(b){this.children.push(b)},firstChild:{},setAttribute(){},addEventListener(){}})
const el={},$=id=>el[id]??=stub()
$('toolTabs').children=[stub(),stub(),stub()]
const data=new Map()
const code=['physics','universe','alpine','forge','ship'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const lib=Function('wasm','$','document','window','canvas','localStorage','handlers',code.replace('let m,config,nHull','let m=wasm,config,nHull')+
`;let s=home(),panel='',paused=false,audio=false;forge.attach(wasm);function notify(text){s.notice=text}
return {takeoff,s,home,forge,board,fly,local:alpine.local,displace,height:alpine.height,liftOff,flightDeck,setGeo,HOME_LAT,HOME_LON,START}`)(
 m,$,{...stub(),body:stub(),createElement:stub},stub(),stub(),{setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)}, {})
const {s,home,board,fly,local,displace,height,liftOff,flightDeck:d,setGeo,HOME_LAT,HOME_LON,START,forge}=lib
let v=home();board(v)
assert(forge.padClear(v),'Initial pad obstructed')
const pos=local(v)

const reset=()=>{m.resetWorld();m.seedVillage();Object.assign(s,home(),{departure:null,landingPlan:null});board(s);d.repair()}
const pristine=()=>{assert.equal(d.condition.hp,100);assert.equal(d.condition.plate,100);assert.equal(data.get('pg10:solo'),undefined);assert.equal(m.solidAt(0,25,6),10)}
for(let fps of [12,30,60,144]){
 reset();lib.takeoff(s);for(let f=0;f<fps*28;f++)fly(s,1/fps,{})
 assert(s.h>300000);pristine()
 reset();liftOff(s);fly(s,3,{lift:1,level:true});assert(s.h>20);pristine()
}
reset();m.edit(14,5,12,2)
liftOff(s);fly(s,2,{lift:1,level:true})
assert(!s.landed&&s.h>12&&!m.solidAt(14,5,12))
assert(JSON.parse(data.get('pg10:solo')).some(e=>e[4]===40))
reset();m.edit(14,5,38,3);lib.takeoff(s);fly(s,3.5,{})
assert(s.h>40&&!m.solidAt(14,5,38)&&s.launch)
reset();liftOff(s);fly(s,.5,{level:true});m.edit(14,5,19,2);fly(s,.8,{level:true});fly(s,1.3,{level:true});assert(s.h>19&&!m.solidAt(14,5,19))
data.delete('pg10:solo')
function from(x,y,h){
 reset();setGeo(s,HOME_LAT,HOME_LON,0,h);displace(s,x,y);s.landed=false;s.auto=s.precision=true
}
from(0,27,42);fly(s,30,{});assert(s.landed&&forge.padClear(s));assert(Math.hypot(local(s)[0],local(s)[1]-27)>5);pristine()
from(0,-75,29);fly(s,.4,{});m.edit(0,-75,7,3);fly(s,1,{});assert(!s.auto&&!s.landed&&s.notice.includes('stopped'));pristine()
from(0,-75,29);fly(s,16,{});assert(s.landed&&Math.abs(local(s)[1]+75)<.001);pristine()
from(0,-100,40);for(let i=-74;i<=74;i+=2)for(let j=-74;j<=74;j+=2)m.edit(i,j-100,8,3)
fly(s,.25,{});assert(!s.landed&&!s.auto&&s.h===40&&s.notice.includes('Cannot land'));pristine()
console.log('Clear climbs, destructive takeoff, orbit, edited paths, clear and obstructed landings and no valid site passed.')

// Revisit the four locations where v20 aborted at 140 m, independently
// of any change to the ascent or braking trajectory.
const coast=execFileSync('python3',['-c',`from PIL import Image
import sys
for n in ['earth-land','basin-land']:sys.stdout.buffer.write(Image.open('public/'+n+'.png').convert('RGB').getchannel('R').tobytes())`],{maxBuffer:5e6})
new Uint8Array(m.memory.buffer,m.coast(),coast.length).set(coast)
for(let [x,y] of [[1015241.2976651463, 838076.2535523566], [1258795.2621632991, 261348.1128942468], [1250303.5417802474, -49271.634366492384], [-1199154.849211695, 525256.2336178361]]){
 for(const precision of [false,true]){
 reset();setGeo(s,HOME_LAT+y/6371000,HOME_LON+x/(6371000*Math.cos(HOME_LAT)),0,139.99)
 s.landed=false;s.auto=true;s.fast=!precision;s.precision=precision
 fly(s,1/30,{})
 assert.match(s.notice,/Steep terrain.*Clear pad/)
 assert(s.landingPlan.distance>0&&s.landingPlan.distance<=1600)
 fly(s,60,{});assert(s.landed&&forge.landingClear(s));pristine()
 }
}
console.log('All four v20 steep terrain aborts diverted and landed safely')
m.enableCoast() // Only the island cases use absolute geographic data. The old local steep slopes predate relocation.
const chart=execFileSync('python3',['-c',`from PIL import Image
import sys
sys.stdout.buffer.write(Image.open('public/islands.png').convert('L').tobytes())`])
new Uint8Array(m.memory.buffer,m.islands(),chart.length).set(chart)
const start=[44.39502*Math.PI/180,14.794434*Math.PI/180]
for(const cap of [1,2,4,8,0]){
 reset();setGeo(s,...start,.15,9100)
 s.landed=false;s.auto=true;s.precision=false;s.fast=cap!==1;s.fastCap=cap
 s.columnStart=s.time;s.columnTarget=s.pos.map(v=>v/(6371000+9100))
 s.vel=s.nose.map(v=>v*300);s.v=300
 const [x,y]=local(s)
 assert(m.soilAt(x,y)>.99&&m.terrainLevel(x,y)>.2)
 for(let n=0;n<6000&&!s.landed&&s.auto;n++)fly(s,1/30,{})
 const [u,v]=local(s)
 assert(s.landed&&forge.landingClear(s)&&m.soilAt(u,v)>.3,JSON.stringify([s.notice,s.h,u-x,v-y]))
 assert(Math.hypot(u-x,v-y)<500)
 console.log('Island from 9100 m, cap',cap||'Max','safe touchdown offset',Math.hypot(u-x,v-y).toFixed(2),'m')
}
