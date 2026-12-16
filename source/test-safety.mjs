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
assert.equal(liftOff(s),false);assert.equal(lib.takeoff(s),false);assert(s.landed&&s.notice.includes('blocked'));pristine()
reset();liftOff(s);fly(s,.5,{level:true});m.edit(14,5,19,2);fly(s,.8,{level:true});assert(!s.v&&s.notice.includes('blocked'));pristine()
function from(x,y,h){
 reset();setGeo(s,HOME_LAT,HOME_LON,0,h);displace(s,x,y);s.landed=false;s.auto=s.precision=true
}
from(0,27,42);fly(s,30,{});assert(s.landed&&forge.padClear(s));assert(Math.hypot(local(s)[0],local(s)[1]-27)>5);pristine()
from(0,-75,29);fly(s,.4,{});m.edit(0,-75,7,3);fly(s,1,{});assert(!s.auto&&!s.landed&&s.notice.includes('stopped'));pristine()
from(0,-75,29);fly(s,16,{});assert(s.landed&&Math.abs(local(s)[1]+75)<.001);pristine()
from(0,-100,40);for(let i=-74;i<=74;i+=2)for(let j=-74;j<=74;j+=2)m.edit(i,j-100,8,3)
fly(s,.25,{});assert(!s.landed&&!s.auto&&s.h===40&&s.notice.includes('Cannot land'));pristine()
console.log('Protected climbs, orbit, edited paths, clear and obstructed landings and no valid site passed.')
