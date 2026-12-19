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
`;let s=home(),panel='',paused=false,audio=false;forge.attach(wasm);function notify(){}
return {s,home,forge,board,fly,local:alpine.local,displace,height:alpine.height,liftOff,flightDeck,setGeo,HOME_LAT,HOME_LON,START}`)(
 m,$,{...stub(),body:stub(),createElement:stub},stub(),stub(),{setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)}, {})
const {s,home,board,fly,local,displace,height,liftOff,flightDeck:d,setGeo,HOME_LAT,HOME_LON,START,forge}=lib
let v=home();board(v)
assert(forge.padClear(v),'Initial pad obstructed')
const pos=local(v)
function impact(god){
 d.repair();d.configure('invulnerable',god)
 setGeo(s,HOME_LAT,HOME_LON,0,0);s.walk=false;s.landed=true
 displace(s,0,15);setGeo(s,s.lat,s.lon,0,4.5);s.landed=false // intentional manual impact from flight
 fly(s,1.25,{forward:1,level:true})
 const log=JSON.parse(data.get('pg10:solo')||'[]')
 console.log('Collision at',local(s),'swept hits',log.length,d.condition)
 assert(log.length>0&&log.every(op=>op[4]>=40&&op[4]<=42))
 assert.equal(m.solidAt(0,25,6),0)
 assert.equal(m.solidAt(0,25,0),9)
 if(god)assert.equal(d.condition.hp,100)
 else assert(d.condition.hp<100&&d.condition.plate<100)
 for(const _ of log)forge.undo(true)
 assert.equal(m.solidAt(0,25,6),10)
}
impact(false);impact(true)
d.configure('invulnerable',false)
for(const heavy of [true,false]){
 d.configure('heavy',heavy)
 let prev=100
 for(const mode of [0,1,2]){
  d.repair();d.configure('mode',mode);d.hit(s,40,'PULSE')
  assert(d.condition.hp<prev);prev=d.condition.hp
  assert(heavy?prev>85:prev<90)
 }
}
function verifyDock(){
 fly(s,40,{})
 const [x,y]=local(s)
 assert(s.landed&&!s.homing&&s.body===0&&s.h===0)
 assert(Math.hypot(x-pos[0],y-pos[1])<.02)
 assert(d.condition.hp===100&&d.condition.plate===100)
}
d.hit(s,500,'PULSE');assert(s.homing&&d.condition.recover);verifyDock()
for(const [body,h] of [[0,17],[0,START],[2,3000]]){
 s.body=body;s.landed=false
 setGeo(s,.31,.42,-.9,h);d.returnHome(s);verifyDock()
}
d.repair();liftOff(s);fly(s,5,{level:true});d.configure('training',true)
fly(s,25,{level:true});assert.equal(d.condition.hp,100);assert.equal(d.condition.plate,100)
d.configure('training',false)
console.log('Impact, armor, retired drone, difficulty, emergency recovery, home approach and other-planet return passed')
