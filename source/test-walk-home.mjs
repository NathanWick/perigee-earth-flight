// Punch a fox and every pet walks to its garden in the zoo. On the way it goes
// round rocks, planks and the furniture of the gardens, and still arrives.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const lib=['effects','physics','universe','alpine','wild','aiming','forge','reserves','lives','weighing','natures','decide','kinds','things','urges','herd','wayfinder','sanctuary','companions','characters','jobs','trail'].map(n=>read('public/'+n+'.js','utf8')).join('\n').replace('let m,config,nHull','let m=wasm,config=values,nHull')
function game(){
 const stub=()=>({children:[],querySelector:stub,after(){},style:{setProperty(){}},dataset:{},classList:{add(){},remove(){},toggle(){}},append(...e){this.children.push(...e)},replaceChildren(...e){this.children=e},setAttribute(){},addEventListener(){}}),el={},data=new Map()
 const $=id=>el[id]??=stub();$('toolTabs').children=[stub(),stub(),stub()]
 return Function('wasm','values','$','document','window','localStorage',`
 let s,handlers={},keys={},panel='',paused=false,audio=false,canvas=window,joyX=0,joyY=0,joined=false,pendingFlight,firstPerson,mobileDisplay=false,pad={using:false}
 const fieldcraft={swish(){}},displays=()=>{},notify=()=>{},openPanel=()=>{},lineElement=()=>document.createElement()
 ${lib}
 s=home();forge.attach(wasm);companions.attach(wasm);trail.attach(wasm,values)
 return {park,companions,herd,view,displace,local:alpine.local,get q(){return s}}`)(m,c,$,{...stub(),body:stub(),createElement:stub},stub(),{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)})
}
const size=(g,r)=>Math.max(.1,Math.min(.35,.29*g.park.displaySize(r)))
// Walks everyone home and reports each step to `see`. The player stays close.
function walk(g,at,see,seconds,eye){
 const q=g.q;q.walk=true
 g.displace(q,...at.map((v,i)=>v-g.local(q)[i]));q.feet=m.elevation(...at)
 const frame=dt=>{
  q.time+=dt;const [x,y]=g.local(q),p=g.view(q)
  c.set([x,y,p.h,p.time,0,0,p.fov,...p.basis.flat()]);c[21]=q.feet;g.companions.prepare(p,c,[])
 }
 for(let i=0;i<20;i++)frame(.05)
 g.companions.foxCall()
 const all=[...g.companions.pets.filter(r=>r.journey)];g.herd.parade(0,0,q.time,r=>all.push(r),1e6)
 let t=0,left=all.length
 for(;t<seconds&&left;t+=.05){
  if(eye)g.displace(q,...eye.map((v,i)=>v-g.local(q)[i]))
  q.time+=.05;g.companions.step(.05);left=0
  for(const r of all)if(r.journey){left++;see(r,t)}
 }
 return {t,left,count:all.length}
}
// Nobody's middle is ever inside a stone that is higher than a step.
{
 const g=game();g.herd.set(100,-1)
 let steps=0,inside=0
 const done=walk(g,[150,-160],r=>{
  if(r.floor>9||Math.hypot(r.x-150,r.y+160)>100)return
  steps++;if(m.rockTread(r.x,r.y,r.floor)>r.floor+.56)inside++
 },420)
 assert.equal(done.count,100);assert.equal(done.left,0,'all arrive')
 assert(steps>9000);assert(inside<steps*.0005,'walked through rocks '+[inside,steps])
 console.log('100 animals reached the zoo in',done.t.toFixed(0),'s and went round every rock')
}
// A long plank wall across the way, 1 m high. They go round its end.
{
 const g=game();g.herd.set(100,103)
 const stems=new Float32Array(m.memory.buffer,m.stemData(),4*16)
 for(let i=0;i<4;i++)stems.set([110,-140,.2+.3*i,110,-104,.2+.3*i,.14,0,4],16*i)
 for(let i=0;i<4;i++){stems[16*i+2]+=m.elevation(110,-140);stems[16*i+5]+=m.elevation(110,-104)}
 m.stemSize(4,1)
 let crossed=0,round=0;const was=new Map()
 const done=walk(g,[80,-120],r=>{
  const x=was.get(r)??r.x
  if(x<110&&r.x>=110){if(r.y>-140&&r.y<-104)crossed++;else round++}
  was.set(r,r.x)
 },420)
 m.stemSize(0,1)
 assert.equal(done.left,0);assert(round>80,'came past '+round);assert(crossed<3,'through the planks '+crossed)
 console.log(round,'went round a plank wall and',crossed,'through it')
}
// In the gardens: over the knee-high rails, round the sleeping nooks.
{
 const g=game();g.herd.set(300,-1)
 let high=0,nook=0,steps=0
 const done=walk(g,[150,-160],(r,t)=>{
  if(r.floor<14.9||r.floor>15.6||r.y<-77||r.journey.free>0)return
  steps++;if(r.floor>15.3)high++
  const w=size(g,r)*.5
  if(m.solidHit(r.x,r.y,15.02,w,2))nook++
 },420,[240,0])
 assert.equal(done.left,0,'all arrive');assert(steps>5000)
 assert(high>20,'stepped over rails '+high);assert(nook<steps*.004,'through nooks and stones '+[nook,steps])
 console.log('300 crossed the gardens,',high,'steps over rails,',nook,'of',steps,'inside something')
}
