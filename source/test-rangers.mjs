import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const data=new Map()
const stub=()=>({children:[],setAttribute(){},after(){},append(b){this.children.push(b);els[b.id]=b},querySelector(){return stub()},showModal(){},close(){},style:{},firstChild:{style:{}},lastChild:{}})
const els={},$=id=>els[id]??=stub()
const lib=['effects','physics','universe','wild','lives','weighing','natures','decide','kinds','things','characters','jobs','elbow-room','trail'].map(n=>read('public/'+n+'.js','utf8')).join('\n').replace('return {flush:save,attach,frame,draw,key:keyDown','return {flush:save,state,traits,regionHit,playerHit,hurt,wounds,down,aim,water,atWater,sites:()=>sites,readAnimals,attach,frame,draw,key:keyDown')
const reserveData=read('public/reserves.js','utf8').split('function reservePoint')[0]
const results=Function('m','c','$','document','localStorage','assert',reserveData+lib+`
let s=home(),panel='',joined=false,forge={enabled:false,trench:{reset(){},label:'Depth 2 m'}},audio=false,paused=false,stowed=0,log=''
const waterLab={spill:()=>true},lodestone={holding:false,hint:()=>'Lodestone'},fieldcraft={lit:false,reward(n){stowed+=n},swish(){}}
function notify(v){log=v}
function menu(v){paused=v}
const alpine={local:p=>[(p.lon-HOME_LON)*R*Math.cos(HOME_LAT),(p.lat-HOME_LAT)*R],scout(i,t){m.scout(i,t);return c.slice(150,162)}}
trail.attach(m,c)
globalThis.wildlifeClock={loss:()=>({type:0,cause:'Dehydration'})}
const carcass=trail.collapse({id:777,type:0,x:0,y:0,z:m.elevation(0,0)+1,a:0,k:1},'Dehydration')
assert.equal(carcass.vx,0)
const savedBody=trail.saveRemains()
assert.equal(savedBody.length,1)
trail.restoreRemains(savedBody)
let pose
for(let i=0;i<40;i++){
 s.time+=.1
 trail.populate(0,0,.1,b=>{pose=b})
}
assert.equal(pose.id,777)
assert.equal(pose.cause,'Dehydration')
assert(pose.roll>1.4&&Math.abs(pose.z-pose.base)<.02)
// A fallen rig uses a ground-relative torso instead of the standing ray.
alpine.height=()=>pose.z
const lens={lat:HOME_LAT,lon:HOME_LON,h:.27,shoulder:[pose.x,pose.y-2,0],basis:[[],[],[0,1,0]]}
const deathScan=trail.scanAnimal(lens)
assert.equal(deathScan?.title,'Red deer · Dead')
assert.equal(deathScan.lines[0],'Dehydration')
trail.restoreRemains([])
assert(!trail.scanAnimal(lens))
assert.equal(trail.saveRemains().length,0)
delete globalThis.wildlifeClock
assert.deepEqual($('belt').children.map(b=>b.id),["toolNone",...[0,15,5,12,13,1,17,2,19,3,4,18,8,9,16,14,20].map(i=>"tool"+i)])
fieldcraft.lit=true
globalThis.garden={walking:false,onFoot(packet){this.walking=true;this.sowing=packet},leave(){this.walking=false}}
trail.select(5);trail.cycle(1);assert(garden.walking)
trail.cycle(1);assert(garden.walking&&garden.sowing)
trail.cycle(1);assert(!garden.walking);assert.equal(trail.selected,1)
trail.cycle(-1);assert(garden.walking&&garden.sowing)
trail.cycle(-1);assert(garden.walking&&!garden.sowing)
trail.cycle(-1);assert(!garden.walking);assert.equal(trail.selected,5)
trail.select(8,'Dig');assert(trail.removing)
trail.select(12);assert(!trail.removing,'hoe must suppress the laser preview')
garden.leave();assert(trail.removing)
delete globalThis.garden
$('tool15').onclick()
assert(trail.saw&&trail.axe)
assert.equal(trail.selected,15)
assert.equal(JSON.parse(localStorage.getItem('perigee.rangers.1')).hand,0)
trail.key('Digit1')
assert(!trail.saw&&trail.axe)
trail.select(0)
for(const i of [15,5,1,17,2,19,3,4,18,8,9,16,14,20,-1,0]){trail.cycle(1);assert.equal(trail.selected,i)}
// 8 empties the hands, and so does a second click on the belt. Using empty
// hands with nothing to chop or mine leaves them empty.
trail.key('Digit1');assert.equal(trail.selected,0)
trail.select(-1)
trail.action();assert.equal(trail.selected,-1)
trail.key('Digit2');assert.equal(trail.selected,1)
trail.key('Digit8');assert.equal(trail.selected,-1);assert.equal(trail.kit()[0],0)
$('tool0').onclick();assert.equal(trail.selected,0);$('tool0').onclick();assert.equal(trail.selected,-1)
$('tool0').onclick()
// The phone and the diagnostics tool both return to the tool held before them.
trail.select(16);assert(trail.pocket&&!trail.phone);trail.select(14);trail.select(16);trail.select(20);assert(trail.viewer&&!trail.pocket);trail.select(16)
assert.equal(JSON.parse(localStorage.getItem('perigee.rangers.1')).hand,0)
trail.select(16);assert.equal(trail.selected,0)
trail.select(14)
assert(trail.phone);assert.equal(trail.kit()[0],0)
assert.equal(JSON.parse(localStorage.getItem('perigee.rangers.1')).hand,0)
assert(trail.press('pad'));assert.equal(trail.selected,0)
for(const expected of ['Clear','Dig','Drill','Trench','Fill','Level','Dev','Cavern','Clear']){
 trail.key('Digit9')
 assert.equal(trail.spadeMode||trail.beamMode,expected)
 assert.equal(trail.kit()[0],9)
}
for(const mode of ['Torch','Ignite','Place','Launch','Torch']){
 trail.key('Digit4')
 assert.equal($('useItem').textContent,mode)
 assert.equal(trail.kit()[0],4)
}
trail.key('Digit7');assert.equal(trail.beamMode,'Dig');assert.equal(trail.selected,8)
trail.select(7);assert(trail.torchTool)
trail.cycle(1);assert.equal(trail.selected,4)
// The tool wheel names the mode it wants, from any other mode.
for(const from of ['Light','Sling','Trench','Clear'])for(const [tool,set,slot] of [[8,'Clear',8],[8,'Trench',8],[6,'Level',8],[8,'Fill',8],[3,'Light',3],[3,'Ignite',3],[7,'Place',3],[7,'Sling',3]]){
 trail.select({Light:3,Sling:7}[from]??8,from);assert.equal(trail.setting,from)
 trail.select(tool,set);assert.equal(trail.setting,set,from+' to '+set);assert.equal(trail.equipped,slot)
}
trail.select(0);fieldcraft.lit=false
function frame(x,y,dt=.3){
 s.time+=dt;s.lat=HOME_LAT+y/R;s.lon=HOME_LON+x/(R*Math.cos(HOME_LAT))
 const p=view(s)
 c.set([x,y,1.72,s.time,0,0,p.fov,...p.basis.flat()])
 c[20]=1;c[21]=m.terrainLevel(x,y);c[128]=1
 trail.frame(p,x,y)
 m.render(480,272,1,0)
 assert(m.triangles()<366666)
}
// Rangers stroll a few steps from their post. Walk up to the one there.
function approach(x,y){
 frame(x,y)
 const near=(a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y)
 const post=trail.sites().filter(o=>o.kind>=4).sort(near)[0],them=trail.people().find(o=>o.kind===post?.kind)
 if(them)frame(them.x+Math.sign(x-them.x)*.7,them.y+Math.sign(y-them.y)*.7)
}
function talk(x,y){
 approach(x,y)
 assert(trail.key('KeyF'),'no giver '+x+','+y);$('takeJob').onclick()
}
frame(0,0)
{
 const mined=[],cut=[]
 fieldcraft.useCraft=hand=>mined.push(hand)
 fieldcraft.holdAxe=source=>{cut.push(source);return true}
 fieldcraft.harvestTarget=()=>({hand:5})
 trail.select(4)
 assert(trail.press('pad')&&trail.pickaxe)
 trail.stopBeam('pad')
 assert.deepEqual(mined,[5])
 fieldcraft.harvestTarget=()=>({hand:0})
 trail.select(8,'Dig')
 assert(trail.press('pad')&&trail.axe&&!trail.firing)
 assert.deepEqual(cut,['pad'])
 delete fieldcraft.harvestTarget;delete fieldcraft.holdAxe;delete fieldcraft.useCraft
}
const before=m.worldRevision()
talk(2,4)
let q=trail.state.quest
assert.equal(q.job,0)
const bank=trail.aim(q,2,4)
assert(bank&&m.freshWater(bank.x,bank.y)&&m.shoreDistance(bank.x,bank.y)<0)
assert(trail.sites().every(o=>o.kind>=3)&&trail.sites().filter(o=>o.kind>=4).length===3)
assert.equal(m.worldRevision(),before)
console.log('Freshwater target',bank)
trail.key('Digit3')
for(const [x,y] of [[82,-3],[70,47],[7200,65],[0,0]]){
 frame(x,y);trail.key('KeyX')
 assert(!q.ready&&!trail.state.full,'should not fill here '+x+','+y)
}
frame(bank.x,bank.y)
s.jump=7;trail.key('KeyX');assert(!q.ready);s.jump=0
trail.key('KeyX')
assert(q.ready&&trail.state.full)
talk(2,4);assert.equal(stowed,3)
$('armor1').onclick()
assert.equal(trail.state.armor,2)
talk(6,0);q=trail.state.quest;assert.equal(q.job,2)
const peak=trail.aim(q,6,0)
assert.equal(peak,northSummit)
frame(peak.x,peak.y)
assert(!q.ready)
s.jump=5;assert(!trail.key('KeyF'));s.jump=0
assert(trail.key('KeyF'))
assert(q.ready&&q.note.includes('652 m'))
{const home=trail.aim(q,0,1550);assert(Math.hypot(home.x-6.8,home.y+1)<3.5,'the ranger strolled too far from the post')}
talk(6,0);assert.equal(stowed,6)
talk(-4,5);q=trail.state.quest
assert.equal(q.job,1)
let deer=trail.aim(q,-4,5)
for(let i=0;i<5;i++){
 frame(deer.x,deer.y-2)
 deer=trail.aim(q,deer.x,deer.y-2)
 if(deer.type===0)break
}
assert.equal(deer.type,0)
const id=deer.id
trail.key('Digit2')
for(let j=0;j<6&&!q.ready;j++){
 const animal=trail.readAnimals().find(o=>o.id===id)
 if(!animal)break
 s.yaw=0
 frame(animal.x,animal.y-1.6)
 trail.key('KeyX')
 frame(animal.x,animal.y-1.6,.22)
}
assert(q.ready,log)
assert(!trail.readAnimals().some(o=>o.id===id))
talk(-4,5)
assert.equal(stowed,9)
trail.key('Digit2');frame(2.65,4.1)
// Rangers take short walks, a dog may be in the way, and a fight sends them
// off to safety. Go after Mira and try each side.
for(let i=0;i<12;i++){const a=i/2
 const mira=trail.people().find(o=>o.name==='Mira'),x=mira.x-1.2*Math.sin(a*Math.PI),y=mira.y-1.2*Math.cos(a*Math.PI)
 s.yaw=a*Math.PI;frame(x,y,.6);trail.action();frame(x,y,.22)
 if(log.includes('Mira'))break
}
s.yaw=0
assert(log.includes('Mira')&&log.includes('HP'),log)
// A beam lifts whoever stands there (things.loose). They hang, land, get up
// where they came down, and only a fall that hurts anyone leaves them hurt.
function lifted(up){
 const o=trail.people().find(o=>o.name==='Rowan'),x=o.x,y=o.y-6,line={x,y,z:o.z+1,u:0,v:1,w:0};frame(x,y,.1)
 const row=trail.loose(line,26).find(r=>r.name==='Rowan');assert(row&&row.kg>50,'Rowan is in reach')
 const b=row.hold(),step=(v,n)=>{for(let i=0;i<n;i++){s.time+=.05;b.push(v.map((n,i)=>n-b.velocity()[i]+(i===2?.49:0)));trail.populate(x,y,.05,()=>{});trail.frame?.(0)}}
 assert(b.alive()&&!trail.loose(line,26).some(r=>r.name==='Rowan'&&r.key!==row.key))
 step([0,0,4],up/.2);const top=b.at()[2];assert(top>o.z+up*.8,'lifted to '+top)
 step([0,-1,0],20);assert(Math.abs(b.at()[2]-top)<.5,'and held there')
 return {b,x,y}
}
{
 const {b,x,y}=lifted(2)
 for(let i=0;i<80&&b.alive();i++)frame(x,y,.1)
 assert(!b.alive(),'back on their feet');assert(trail.people().some(o=>o.name==='Rowan'&&Math.hypot(o.x-x,o.y-y)<9));assert(!log.includes('injured'))
}
console.log('Wild deer defeated, ranger hit, armor equipped, three quests returned, rewards '+stowed)
assert.equal(m.worldRevision(),before)
assert.deepEqual(trail.state.done,[1,1,1])
// The same reserve exists with or without a job. Reuse an existing herd.
function alternate(x,y){
 approach(x,y);assert(trail.key('KeyF'));assert(!$('otherJob').hidden)
 $('otherJob').onclick();$('takeJob').onclick()
 return trail.state.quest
}
q=alternate(2,4)
assert.equal(q.goal,8)
frame(bank.x,bank.y);trail.key('Digit3');trail.key('KeyX');assert(!q.ready)
const oasis=trail.aim(q,bank.x,bank.y)
assert.equal(m.freshWater(oasis.x,oasis.y),7)
frame(oasis.x,oasis.y);if(trail.state.full)trail.key('KeyX');trail.key('KeyX')
assert(q.ready&&trail.state.source===7)
talk(2,4)
for(const area of [1,4]){
 talk(6,0)
 q=trail.state.quest
 const point=trail.aim(q,6,0)
 assert.equal(point.name,reserves[area][0])
 frame(point.x,point.y);assert(trail.key('KeyF'));assert(q.ready)
 talk(6,0)
}
for(const type of [2,1,17]){
 q=alternate(-4,5)
 const ref=trail.aim(q,-4,5)
 assert(ref)
 frame(ref.x,ref.y-7)
 frame(ref.x,ref.y-7)
 let animal=trail.aim(q,ref.x,ref.y-7)
 assert.equal(animal?.type,type,'expected a real animal for '+type)
 const origin=[animal.x,animal.y-6]
 // Another one of the kind may stand on any side: look away from the nearest.
 for(let i=0;i<11;i++){const near=trail.aim(q,...origin);s.yaw=Math.atan2(origin[0]-near.x,origin[1]-near.y);frame(...origin)}
 assert(!q.ready)
 for(let i=0;i<36&&!q.ready;i++){
  animal=trail.aim(q,...origin)
  s.yaw=Math.atan2(animal.x-origin[0],animal.y-origin[1])
  s.tilt=Math.atan2(m.terrainLevel(...origin)+1.72-animal.z,Math.hypot(animal.x-origin[0],animal.y-origin[1]))
  frame(...origin,.2)
 }
 assert(q.ready,'failed observation '+type+' '+$('questArrow').lastChild.textContent)
 assert(trail.readAnimals().some(o=>o.id===animal.id))
 talk(-4,5)
}
assert.equal(stowed,27)
assert.equal(m.worldRevision(),before)
console.log('All nine assignments, voluntary observation, direction, sample origin and no terrain writes passed')
const dry=trail.water(0,0)
m.edit(Math.floor(dry.x),Math.floor(dry.y),Math.round(dry.z),2)
const next=trail.water(0,0)
assert(next.x!==dry.x||next.y!==dry.y)
assert(m.freshWater(next.x,next.y))
console.log('Blocked bank redirects to another wet point')
const bear={id:9876,x:0,y:0,z:.69,type:trail.traits.findIndex(t=>t.bear),k:1,a:0}
assert(bear.type>=0)
for(const [x,z,part] of [[.684,1.08,1],[0,.79,0],[.403,.24,3],[-.411,.24,5]]){
 assert.equal(trail.regionHit(bear,x,-5,z,[0,1,0]).part,part)
}
assert.equal(trail.regionHit(bear,2,-5,1,[0,1,0]),null)
// The heart lies low behind the front legs. Any round that crosses it ends the animal.
assert.equal(trail.regionHit(bear,.27,-5,.7,[0,1,0]).part,6);assert.equal(trail.regionHit(bear,.1,-5,.9,[0,1,0]).part,0)
trail.hurt({...bear,id:9880},true,0,true,6);assert(trail.down.has(9880))
const ranger={kind:4,x:0,y:0,z:0,renderYaw:Math.PI/2}
assert.equal(trail.regionHit(ranger,-.04,-4,1.36,[0,1,0]).part,6)
assert.equal(trail.regionHit(ranger,.32,-4,1.2,[0,1,0]).part,3)
assert.equal(trail.regionHit(ranger,-.32,-4,1.2,[0,1,0]).part,2)
trail.hurt(bear,true,0,true,4)
const hit=trail.wounds.get(bear.id)
assert.equal(hit.hp,119)
assert(hit.condition[4]<1&&hit.condition[5]===1&&hit.angry>0)
trail.hurt(bear,true,0,true,0)
assert.equal(hit.hp,51)
trail.hurt({...bear,id:9877},true,0,true,1)
assert(trail.down.has(9877))
trail.hurt({...bear,id:9878,type:17},true,0,true,0)
assert(trail.down.has(9878))
const deaths=trail.state.deaths
trail.playerHit(35,4,'Bear')
assert(trail.gait<1&&trail.state.hp>0)
assert(trail.playerHit(1000,1,'Bear'))
assert.equal(trail.gait,1)
assert.equal(trail.state.deaths,deaths+1)
assert.equal(trail.state.hp,100)
trail.playerHit(1000,1,'Bear')
assert.equal(trail.state.deaths,deaths+1)
assert.equal(stowed,27)
console.log('Hit zones, bear survival, bird damage, player limp, death, retention and grace passed')

`)(m,c,$,{createElement:stub,body:stub()},{setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)},assert)
assert.deepEqual(JSON.parse(data.get('perigee.rangers.1')).done,[2,4,3])
for(const ready of [false,true]){
 const saved={hand:2,armor:5,full:true,done:[3,2,4],hp:82,crowns:[{id:'x',name:'Cairn'}],quest:{job:2,x:220,y:-400,id:'6:220:-400',ready}}
 const copy=Function('m','c','$','document','localStorage','assert',reserveData+lib+`
 let s=home(),panel='',joined=false,forge={enabled:false,trench:{reset(){},label:'Depth 2 m'}},audio=false,paused=false
 function notify(){};const fieldcraft={lit:false}
 trail.attach(m,c);return trail.state`)(m,c,$,{createElement:stub,body:stub()},{getItem:()=>JSON.stringify(saved)},assert)
 assert.equal(copy.quest.goal,2);assert.equal(copy.quest.ready,ready);assert.equal(copy.quest.x,6.8)
 for(const k of ['armor','full','hp','done','crowns'])assert.deepEqual(copy[k],saved[k])
 assert.equal(copy.hand,-1,'every start is with empty hands')
}
console.log('Active and completed older arch quests migrate to Pinecrest with gear and rewards intact')
