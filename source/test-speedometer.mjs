// The flight display: every way of moving is compared with its own
// real counterpart, and standing still shows nothing.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
let writes=0
const element=()=>{let text='';return {set textContent(v){text=v;writes++},get textContent(){return text}}}
const parts={hudHeight:[element(),element(),element()],hudSpeed:[element(),element(),element()]},pace=element(),box={}
let aloft=false
const page={hudPace:pace,pilotHud:{classList:{toggle:(_,on)=>aloft=on}},hudHeight:{children:parts.hudHeight},hudSpeed:{children:parts.hudSpeed}}
Function('globalThis','$','rate','alpine',readFileSync(new URL('../public/speedometer.js',import.meta.url),'utf8'))(
 box,id=>page[id],q=>q.fast?10:1,{height:q=>q.land||0})
const {speed,height,update}=box.speedometer
const words=q=>{const v=speed(q);return v.pace?v.value+' '+v.unit+' · '+v.pace:''}
const foot={walk:true,v:0,jv:0,jump:0,h:0},ship={walk:false,v:0,h:0}
for(const [state,want] of [
 [foot,''],[{...foot,v:.1},''],[{...foot,v:NaN},''],
 [{...foot,v:3.2},'7 mph · 2.3× real walking'],
 [{...foot,v:11},'25 mph · 3.1× real running'],
 [{...foot,v:620},'1387 mph · 172× real running'],
 // An ordinary jump changes nothing. A long fall counts the drop.
 [{...foot,v:11,jv:-6},'25 mph · 3.1× real running'],
 [{...foot,v:0,jv:-54},'121 mph · 1× real skydive'],
 [{...foot,swim:true,v:3.35},'7 mph · 3.4× real swimming'],
 [{...foot,wings:true,jump:50,v:51},'114 mph · 1.3× jet suit record'],
 [{...foot,wings:true,jump:9000,v:500},'1118 mph · 2× real airliner'],
 [{...foot,skydive:{opened:true},v:8,jv:-6},'22 mph · 1× real parachute'],
 [{...foot,riding:{},v:14},'31 mph · 1.2× real gallop'],
 [{...foot,riding:{},wings:true,v:38},'85 mph · 2.8× real eagle'],
 [{...foot,rover:{roadster:true},v:58},'130 mph · 2× real highway driving'],
 [{...foot,rover:{tractor:true},v:11},'25 mph · 1× real tractor'],
 [{...foot,rover:{sub:true},v:28},'63 mph · 2.8× real submarine'],
 [{...ship,landed:true,v:5},''],
 [{...ship,h:200,v:65},'145 mph · 1× real helicopter'],
 [{...ship,h:9000,v:250,fast:true},'5592 mph · 10× real airliner'],
 [{...ship,h:4e5,v:7660},'17135 mph · 1× Space Station'],
 [{...ship,h:4e5,v:20},'45 mph · under 0.1× Space Station'],
 [{...ship,trip:{},v:1.1e8},'246.1 M mph · 10,000× real Moon rocket']
])assert.equal(words(state),want)
// The digits hold six places, so nothing is ever cut off.
for(const v of [0,3,447,4470,29000,447000,1.1e8,3e11])assert(speed({...ship,h:4e5,v}).value.replace('.','').length<=6,v+' m/s')
assert.equal(speed(foot).value,'0')
// How high or deep, and what it is measured from.
for(const [state,want] of [
 [{...foot,land:1204.4},'Elev 1204 m'],
 [{...foot,wings:true,jump:139.6,land:900},'Alt 140 m'],
 [{...foot,wings:true,jump:250000},'Alt 250 km'],
 [{...foot,jump:1,land:12},'Elev 12 m'],
 [{...foot,jump:80,jv:-20},'Alt 80 m'],
 [{...foot,skydive:{},jump:3000},'Alt 3000 m'],
 [{...foot,swim:true,dive:4.26},'Depth 4.3 m'],
 [{...foot,swim:true,dive:-.3},'Depth 0.0 m'],
 [{...foot,rover:{sub:true,depth:812}},'Depth 812.0 m'],
 [{...foot,rover:{roadster:true},land:31},'Elev 31 m'],
 [{...foot,land:-.2},'Elev 0 m'],
 [{...ship,h:842},'Alt 842 m'],[{...ship,h:4e5},'Alt 400 km'],[{...ship,h:3.8e8},'Alt 380000 km'],
 [{...ship,trip:{}},'Alt ---- km']
]){const h=height(state,q=>q.land||0);assert.equal(h.label+' '+h.value+' '+h.unit,want);assert(h.value.replace('.','').length<=6)}
// Steady movement leaves the page alone, and a changing speed writes rarely.
let now=1000
update({...foot,v:11},now);writes=0
for(let i=0;i<600;i++)update({...foot,v:11},now+=16.7)
assert.equal(writes,0)
for(let i=0;i<600;i++)update({...foot,v:5+i/50},now+=16.7)
assert(writes<=70,writes+' writes in ten seconds')
update({...foot,wings:true,jump:50},now+=400)
assert.equal(aloft,true);assert.equal(parts.hudHeight[1].textContent,'50');assert.equal(pace.textContent,'')
update(foot,now+=400);assert.equal(aloft,false);assert.equal(parts.hudSpeed[1].textContent,'0')
console.log('Flight display: height, depth and speed read right for every way of moving')
