// Run every lesson against a stand-in game. A lesson may watch and draw its
// card. It must never move the player, edit the world or touch a save.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const source=read('public/lessons.js','utf8'),shell=read('source/shell.html','utf8')
const {lessonText,lessonSite}=Function(source.split('globalThis.lessons=')[0]+'\nreturn {lessonText,lessonSite}')()
const words=(device,text)=>lessonText(text,device,t=>t.replace('A','×')).map(p=>p[0]).join('')
assert.equal(words('pad','Press {A|Space|Jump} now'),'Press × now')
assert.equal(words('keys','Press {A|Space|Jump} now'),'Press Space now')
assert.equal(words('touch','Press {A|Space|Jump} now'),'Press Jump now')
// The house site is level, dry and clear of anything built.
const site=lessonSite(m,-36,-72)
assert(site)
let low=Infinity,high=-Infinity
for(const dx of [-3,0,3])for(const dy of [-3,0,3]){
 const z=m.terrainLevel(site.x+dx,site.y+dy)
 low=Math.min(low,z);high=Math.max(high,z)
}
assert(high-low<=.4)
assert(m.waterDepth(site.x,site.y)<=.02)
assert.equal(lessonSite({terrainLevel:x=>x,modified:()=>false,waterDepth:()=>0},0,0,30),null)

class Node{
 constructor(){this.style={};this.dataset={};this.children=[];this.attributes={};this.hidden=false;this.text=''}
 set textContent(t){this.text=t;this.children=[]}
 get textContent(){return this.children.length?this.children.map(c=>c.textContent).join(''):this.text}
 replaceChildren(...list){this.text='';this.children=list}
 setAttribute(k,v){this.attributes[k]=v}
 toggleAttribute(k,on){this.attributes[k]=on}
 querySelector(q){return (this.found??={})[q]??=Object.assign(new Node(),{parentElement:new Node(),nextElementSibling:new Node()})}
}
function game({solo=true,saved=null}={}){
 const nodes={},store=saved?{'perigee.lessons':saved}:{},notes=[]
 const env={
  now:0,dial:null,
  performance:{now:()=>env.now},
  localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v},
  document:{hidden:false,createElement:()=>new Node(),createTextNode:t=>({textContent:t}),
   getElementById:id=>nodes[id]??=Object.assign(new Node(),{close(){}}),body:{classList:{contains:()=>false}}},
  $:id=>env.document.getElementById(id),
  getComputedStyle:()=>({visibility:'visible'}),
  setInterval:()=>1,clearInterval(){},setTimeout(){},
  s:{walk:true,body:0,yaw:0,tilt:0,jump:0,wings:false,rover:null,riding:null},
  pad:{using:true,running:false,legend:t=>t},mobileDisplay:false,
  room:solo?null:'camp',paused:false,panel:'',started:true,
  fieldcraft:{logs:0,unlimited:true,building:null},
  trail:{axe:false,removing:false,beamMode:'Clear',pickaxe:false,pocket:false},
  garden:{walking:false,sowing:false,choosing:false},godMode:{active:false,armed:false},worldEvents:{planning:0,locked:false},
  companions:{inspectAim:()=>env.animal},
  alpine:{local:()=>[env.x||0,env.y||0],height:()=>env.z||0,hydro:()=>({terrainLevel:()=>0,modified:()=>false,waterDepth:()=>0})},
  itemDial:{show:o=>env.dial=o},menu(){},notify:t=>notes.push(t),sound(){},console
 }
 env.globalThis=env
 const names=Object.keys(env).filter(k=>k!=='now')
 // Read live values, as the game's shared scripts do.
 Function('env','with(env){'+source.replaceAll('const lessonText','var lessonText')+'}')(env)
 nodes.padWheel??=new Node();nodes.padWheel.hidden=true
 const beat=()=>{env.now+=1000;env.lessons.step()}
 return {env,nodes,store,notes,beat,names}
}
const act={
 move:g=>[()=>g.env.x=5,()=>g.env.s.yaw=2,()=>g.env.s.jump=.5,()=>g.env.s.ducking=true,()=>{g.env.x+=9;g.env.pad.running=true},()=>g.env.s.wings=true,()=>{g.env.s.jump=0;g.env.z=20},()=>g.env.s.wings=false,()=>g.nodes.padWheel.hidden=false],
 house:g=>[()=>{},()=>g.env.trail.axe=true,
  ()=>g.env.fieldcraft.building={kit:'wallKit'},()=>{g.env.fieldcraft.building=null;g.env.lessons.mark('place',{kit:'wallKit'})},
  ()=>g.env.fieldcraft.building={copy:true,walls:true},()=>g.env.fieldcraft.building={copy:true,walls:true,room:true},
  ()=>{g.env.fieldcraft.building=null;g.env.lessons.mark('square')},()=>g.env.lessons.mark('door'),()=>g.env.lessons.mark('roof'),
  ()=>g.env.fieldcraft.building={kit:'door'},()=>{g.env.fieldcraft.building=null;g.env.lessons.mark('place',{kit:'door',door:true})},()=>g.env.lessons.mark('open')],
 logs:g=>[()=>g.env.trail.axe=true,()=>g.env.fieldcraft.building={kit:''},()=>g.env.fieldcraft.building={kit:'',post:true},
  ()=>g.env.lessons.mark('place',{post:true}),()=>g.env.lessons.mark('place',{post:true}),()=>g.env.lessons.mark('fit'),()=>g.env.lessons.mark('fit')],
 wood:g=>[()=>g.env.trail.axe=true,()=>g.env.lessons.mark('fell',0),()=>g.env.lessons.mark('trim',3),()=>g.env.lessons.mark('trim',4),()=>g.env.fieldcraft.logs=2],
 dig:g=>[()=>g.env.trail.removing=true,()=>g.env.trail.beamMode='Dig',()=>g.env.lessons.mark('shape'),()=>g.env.trail.beamMode='Fill',()=>g.env.lessons.mark('shape'),()=>g.env.lessons.mark('undo')],
 mine:g=>[()=>g.env.trail.pickaxe=true,()=>g.env.lessons.mark('mine'),()=>g.env.lessons.mark('mine')],
 garden:g=>[()=>g.env.garden.walking=true,()=>g.env.lessons.mark('till'),()=>g.env.garden.sowing=true,()=>g.env.lessons.mark('plant'),()=>g.env.garden.walking=false],
 fish:g=>[()=>g.env.trail.rod=true,()=>g.env.lessons.mark('cast'),()=>g.env.lessons.mark('hooked'),()=>g.env.lessons.mark('landed')],
 animals:g=>[()=>g.env.animal={select:'Adopt'},()=>g.env.lessons.mark('adopt'),()=>g.env.s.riding={}],
 drive:g=>[()=>g.env.s.rover={},()=>g.env.x=60,()=>g.env.s.rover=null],
 beam:g=>[()=>g.env.trail.beaming=true,()=>g.env.lessons.mark('beamhold'),()=>g.env.s.yaw+=2,()=>g.env.lessons.mark('hurl')],
 photo:g=>[()=>g.env.trail.pocket=true,()=>g.env.lessons.mark('photo'),()=>g.env.trail.pocket=false],
 god:g=>[()=>g.env.godMode.active=true,()=>g.env.godMode.armed=true,()=>g.env.lessons.mark('god'),()=>g.env.godMode.active=false],
 disasters:g=>[()=>g.env.godMode.active=true,()=>Object.assign(g.env.godMode,{armed:true,disaster:true}),()=>g.env.worldEvents.planning=1,()=>g.env.worldEvents.planning=2,()=>g.env.worldEvents.locked=true,()=>g.env.godMode.active=false]
}
const all=game().env.lessons.list.map(l=>l.id)
assert.deepEqual(all,Object.keys(act))
for(const id of all){
 const g=game(),before=JSON.stringify(g.env.s)
 g.env.lessons.start(id)
 assert.equal(JSON.stringify(g.env.s),before,'A lesson only watches')
 for(const [i,go] of act[id](g).entries()){
  if(id!=='house'||i){
   const at=g.env.lessons.active.step
   g.beat();g.beat()
   assert.equal(g.env.lessons.active?.step,at,id+' waits for step '+i)
  }
  assert(g.nodes.lessonCard.querySelector('p').textContent.length>5)
  go();g.beat()
  assert(g.env.lessons.active?.ticked,id+' ticks step '+i)
  g.beat()
 }
 assert.equal(g.env.lessons.active,null,id+' ends')
 assert.deepEqual(JSON.parse(g.store['perigee.lessons']).done,[id])
 assert.deepEqual(Object.keys(g.store),['perigee.lessons'])
}
{ // Without free materials the house asks for wood, and only when short.
 const g=game();g.env.fieldcraft.unlimited=false
 g.env.lessons.start('house');g.beat();g.beat();g.env.trail.axe=true;g.beat();g.beat()
 assert.match(g.nodes.lessonCard.querySelector('p').textContent,/28 logs.*You have 0/)
 g.env.fieldcraft.logs=30;g.beat();g.beat()
 assert.match(g.nodes.lessonCard.querySelector('p').textContent,/Log wall/)
}
{ // A quick player can be ahead of the card.
 const g=game(),l=g.env.lessons
 l.start('house');g.beat();g.beat();g.env.trail.axe=true;g.beat();g.beat()
 l.mark('place',{kit:'wallKit'});l.mark('square');l.mark('door')
 g.env.fieldcraft.building={kit:'wallKit'};g.beat();g.env.fieldcraft.building=null
 for(let i=0;i<12;i++)g.beat()
 assert.match(g.nodes.lessonCard.querySelector('p').textContent,/roof/)
}
{ // Skip and stop, by dial and by card. Co-op keeps solo tools closed.
 const g=game({solo:false}),l=g.env.lessons
 l.start('garden');assert.equal(l.active,null);assert.equal(g.notes.at(-1),'Solo play only')
 l.start('move');l.open()
 assert.deepEqual(g.env.dial.items.slice(0,2).map(i=>i.name),['Skip this step','Stop lesson'])
 g.env.dial.items[0].choose();assert.equal(l.active.step,1)
 g.nodes.lessonSkip.onclick();assert.equal(l.active.step,2)
 g.env.dial.items[1].choose();assert.equal(l.active,null);assert(g.nodes.lessonCard.hidden)
 assert(g.env.dial.items.find(i=>i.name==='Use God mode').disabled)
}
assert.deepEqual(game({saved:'{"done":["house",4]}'}).env.lessons.done,['house'])
assert.deepEqual(game({saved:'nonsense'}).env.lessons.done,[])
for(const id of ['lessonCard','lessonSkip','lessonStop','openLessons'])assert.equal(shell.split('id="'+id+'"').length,2,id)
assert.equal(shell.split('lessons.js').length,2)
console.log('Lessons follow the player through '+all.length+' mechanics')
