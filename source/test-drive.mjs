import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const js=name=>read('public/'+name+'.js','utf8')
const f=js('flight'),e=js('expedition')
const code=js('physics')+js('universe')+f.slice(f.indexOf('function shiftPress('),f.indexOf('function flightKey('))+e.slice(e.indexOf('function walkInput()'),e.indexOf('function wings()'))
Function('assert',code+`
let keys={KeyW:true},s=home(),joyX=0,joyY=0,flightDeck={advance(){},settings:{level:true}}
function press(k,t){shiftPress(k,t);keys[k]=true}
press('ShiftRight',104)
assert(navInput().boost&&!navInput().quick)
fly(s,1,navInput());assert(Math.abs(s.v-5.62)<.01)
keys.ShiftRight=false;press('ShiftLeft',290)
assert(navInput().quick)
fly(s,1,navInput());assert(Math.abs(s.v-8.1)<.01)
keys.ShiftLeft=false;assert(!navInput().quick)
press('ShiftLeft',1500);assert(!navInput().quick)
keys.ShiftLeft=false;press('ShiftLeft',2180);assert(!navInput().quick)
board(s);keys.ShiftLeft=false;press('ShiftLeft',2350);assert(navInput().quick)
for(const planet of [0,1,2]){
 for(const quick of [false,true]){
  let prev=Infinity
  for(const h of [15000000,1000000,24000,1000,100,20]){
   const q=home();board(q);q.landed=false;q.body=planet;setGeo(q,.4,.1,0,h)
   q.vel=mul(unit(q.pos),-2*h)
   fly(q,1,{lift:-1,boost:true,quick})
   assert(!q.landed&&q.h>h*.65,'insufficient clearance '+h+' '+q.h)
   assert(q.v<prev);prev=q.v
   const v=q.v
   fly(q,.4,{lift:-1})
   assert(q.v<v,'release accelerated '+h+' '+q.v+' '+v)
  }
 }
}
console.log('Both Shift keys, double tap, hold, timeout, first-person speed and 36 approach/release cases passed')
`)(assert)
