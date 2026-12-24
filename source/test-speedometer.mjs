// The speed beside the frame rate: every way of moving is compared with its own
// real counterpart, and standing still shows nothing.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
let text='',writes=0
const element=()=>({setAttribute(){},append(){},set textContent(v){text=v;writes++},get textContent(){return text}})
const box={}
Function('globalThis','document','$','rate',readFileSync(new URL('../public/speedometer.js',import.meta.url),'utf8'))(
 box,{createElement:element},()=>({append(){}}),q=>q.fast?10:1)
const {words,update}=box.speedometer
const foot={walk:true,v:0,jv:0,jump:0,h:0},ship={walk:false,v:0,h:0}
for(const [state,want] of [
 [foot,''],[{...foot,v:.1},''],[{...foot,v:NaN},''],
 [{...foot,v:3.2},'7.2 mph · 2.3× real walking'],
 [{...foot,v:11},'25 mph · 3.1× real running'],
 [{...foot,v:620},'1,387 mph · 172× real running'],
 // An ordinary jump changes nothing. A long fall counts the drop.
 [{...foot,v:11,jv:-6},'25 mph · 3.1× real running'],
 [{...foot,v:0,jv:-54},'121 mph · 1× a real skydive'],
 [{...foot,swim:true,v:3.35},'7.5 mph · 3.4× real swimming'],
 [{...foot,wings:true,jump:50,v:51},'114 mph · 1.3× the jet suit record'],
 [{...foot,wings:true,jump:9000,v:500},'1,118 mph · 2× a real airliner'],
 [{...foot,skydive:{opened:true},v:8,jv:-6},'22 mph · 1× a real parachute'],
 [{...foot,riding:{},v:14},'31 mph · 1.2× a real gallop'],
 [{...foot,riding:{},wings:true,v:38},'85 mph · 2.8× a real eagle'],
 [{...foot,rover:{roadster:true},v:58},'130 mph · 2× real highway driving'],
 [{...foot,rover:{tractor:true},v:11},'25 mph · 1× a real tractor'],
 [{...foot,rover:{sub:true},v:28},'63 mph · 2.8× a real submarine'],
 [{...ship,landed:true,v:5},''],
 [{...ship,h:200,v:65},'145 mph · 1× a real helicopter'],
 [{...ship,h:9000,v:250,fast:true},'5,592 mph · 10× a real airliner'],
 [{...ship,h:4e5,v:7660},'17,135 mph · 1× the Space Station'],
 [{...ship,h:4e5,v:20},'45 mph · under 0.1× the Space Station'],
 [{...ship,trip:{},v:1.1e8},'246.1M mph · 10,000× a real Moon rocket']
])assert.equal(words(state),want)
// The longest line fits the box in workbench.css, at 7.2 px a letter.
assert(words({...ship,h:4e5,v:29000}).length*7.2+12<=290)
// Steady movement leaves the page alone, and a changing speed writes rarely.
let now=1000
for(let i=0;i<600;i++)update({...foot,v:11},now+=16.7)
assert.equal(writes,1)
for(let i=0;i<600;i++)update({...foot,v:5+i/50},now+=16.7)
assert(writes<=36,writes+' writes in ten seconds')
update(foot,now+=400);assert.equal(text,'')
console.log('Speedometer: every way of moving has its own real pace, nothing at rest')
