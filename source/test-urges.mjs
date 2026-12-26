// Anybody can put a priority into a character's list. It is weighed against the
// character's own: danger still comes first, a lower rank waits for a meal, and
// "go home" is all it takes to send a pet or a wild animal home.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m as wild} from './earth-fixture.mjs'
// Wild animals: the engine weighs what it is told.
{
 const m=wild,c=new Float32Array(m.memory.buffer,m.config(),256)
 const s={time:0},urges=Function('s',read('public/urges.js','utf8')+';return globalThis.urges')(s)
 const at=[0,-3600];let t=0
 m.worldStreams(1);m.liveFlow(1);m.resetWorld();m.clearErased();m.charisma(1)
 const step=(n=1)=>{for(let i=0;i<n;i++){
  t+=.1;s.time=t;c.set([...at,1.72,t,0,0,1.235,1,0,0,0,0,1,0,1,0,0]);c[20]=c[128]=c[131]=c[134]=1;c[144]=2;c[21]=m.elevation(...at)
  c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170);urges.tick(m);m.prepareFrame(192,108,1,0);m.visualPass(1)
 }}
 const where=id=>{const p=m.wildSpot(id);return p&&[...new Float64Array(m.memory.buffer,p,3)]}
 const needs=id=>[...new Float32Array(m.memory.buffer,m.wildCondition(id),3)]
 const agenda=id=>{const p=m.wildMotives(id);return p&&[...new Float64Array(m.memory.buffer,p,61)]}
 step(200)
 const ids=[];{const n=m.trailCount(),g=new Uint32Array(m.memory.buffer,m.trailTargets(),n*5);for(let k=0;k<n*5;k+=5){
  const p=where(g[k]);if(p&&Math.hypot(p[0]-at[0],p[1]-at[1])<70&&agenda(g[k])&&m.wildDen(g[k])&&needs(g[k])[0]<.4)ids.push(g[k])}}
 assert(ids.length>8,'too few animals '+ids.length)
 // To a place 25 m away, before anything but danger.
 const sent=ids.slice(0,8).map(id=>{const [x,y]=where(id);return {id,x:x+(x>0?-25:25),y}})
 const undo=sent.map(o=>urges.add(o.id,{go:{x:o.x,y:o.y}},300,{owner:'test'}))
 step(10);assert(sent.every(o=>Math.abs(agenda(o.id)[6+5*6+1]-.85)<.01),'the rank is on the list')
 step(600)
 const near=sent.filter(o=>{const p=where(o.id);return p&&Math.hypot(p[0]-o.x,p[1]-o.y)<6}).length
 assert(near>=6,'reached the place: '+near+' of 8')
 // They stay there. The ones that nobody sent live on as before.
 step(300);assert(sent.filter(o=>{const p=where(o.id);return p&&Math.hypot(p[0]-o.x,p[1]-o.y)<8}).length>=6,'and stay')
 undo[0]();step(10);assert.equal(agenda(sent[0].id)[6+5*6+1],0,'taken back');assert(agenda(sent[1].id)[6+5*6+1]>.8)
 urges.end('test');step(10);assert(sent.every(o=>agenda(o.id)[6+5*6+1]===0),'the owner takes back all')
 // Home, with a time limit.
 const far=sent.map(o=>({id:o.id,den:[...new Float64Array(m.memory.buffer,m.wildDen(o.id),2)]}))
 urges.add(far.map(o=>o.id),{go:'home'},60);step(550)
 const back=far.filter(o=>{const p=where(o.id);return p&&Math.hypot(p[0]-o.den[0],p[1]-o.den[1])<8}).length
 assert(back>=6,'went home: '+back+' of 8');step(100);assert.equal(urges.size,0,'the time is over')
 // Danger is stronger than any of it.
 const {id}=sent.find(o=>where(o.id)),p=where(id);urges.add(id,{stay:true},60);step(20)
 m.startle(id,p[0]+3,p[1],2,1);step(20);const q=where(id);assert(Math.hypot(q[0]-p[0],q[1]-p[1])>3,'it runs all the same')
 assert.throws(()=>urges.add(id,{dance:1}));assert.throws(()=>urges.add(id,{stay:true},9,{rank:3}))
 console.log(near,'of 8 wild animals went where they were sent,',back,'of 8 went home')
}
// Pets, in a world of their own.
{
 const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports;m.prepare();m.bake()
 const c=new Float32Array(m.memory.buffer,m.config(),256)
 const lib=['effects','physics','universe','alpine','wild','aiming','forge','reserves','lives','weighing','natures','decide','kinds','things','urges','herd','wayfinder','sanctuary','companions','characters','jobs','elbow-room','trail'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
 const stub=()=>({children:[],querySelector:stub,after(){},style:{setProperty(){}},dataset:{},classList:{add(){},remove(){},toggle(){}},append(...e){this.children.push(...e)},replaceChildren(...e){this.children=e},setAttribute(){},addEventListener(){},focus(){},showModal(){},close(){}})
 const el={},$=id=>el[id]??=stub();$('toolTabs').children=[stub(),stub(),stub()]
 const data=new Map([['perigee.bonds.v1',JSON.stringify({pets:[[1,103,.7,'Rex',0],[2,3,.8,'Dora',1],[3,103,.7,'Bo',2]],eggs:[]})]])
 const g=Function('wasm','values','$','document','window','localStorage',`
 let s,handlers={},keys={},panel='',paused=false,audio=false,canvas=window,joyX=0,joyY=0,joined=false,pendingFlight,firstPerson,mobileDisplay=false,pad={using:false}
 const fieldcraft={swish(){}},displays=()=>{},notify=()=>{},openPanel=()=>{},lineElement=()=>document.createElement()
 ${lib}
 s=home();forge.attach(wasm);companions.attach(wasm);trail.attach(wasm,values)
 return {park,companions,herd,view,displace,things,urges:globalThis.urges,local:alpine.local,get q(){return s}}`)(m,c,$,{...stub(),body:stub(),createElement:stub},stub(),{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)})
 const q=g.q,at=[120,-150];q.walk=true
 g.displace(q,...at.map((v,i)=>v-g.local(q)[i]));q.feet=m.elevation(...at)
 const step=seconds=>{for(let t=0;t<seconds;t+=.05){
  q.time+=.05;const p=g.view(q);c.set([...g.local(q),p.h,p.time,0,0,p.fov,...p.basis.flat()]);c[21]=q.feet;g.companions.step(.05);g.companions.prepare(p,c,[])}}
 step(3);const [rex,dora,bo]=g.companions.pets,start=[rex.x,rex.y]
 // A place, without any code of its own.
 const back=g.urges.add(rex,{go:{x:at[0]+14,y:at[1]-9}},60);step(12)
 assert(Math.hypot(rex.x-at[0]-14,rex.y-at[1]+9)<2.5,'Rex went there '+[rex.x-at[0],rex.y-at[1]])
 assert(g.things.mind('animal',rex)[0].name==='Go there','it is on his list')
 // Home is one row in the list, and only for the one it was given to.
 const home=g.things.home('animal',dora);assert(Math.hypot(home.x-280,home.y)<120)
 g.urges.add(dora,{go:'home'});step(.2)
 assert(dora.journey&&!bo.journey&&!rex.journey,'only Dora sets off');step(6)
 // A scare on the way: she runs first and walks on after.
 const x=dora.x,y=dora.y,gap=()=>Math.hypot(dora.x-home.x,dora.y-home.y),before=gap(),dir=Math.atan2(y-home.y,x-home.x)
 dora.fright={dir,x:x+16*Math.cos(dir),y:y+16*Math.sin(dir),end:q.time+3,severity:2,kick:0};step(3)
 assert(gap()>before+4,'she runs from danger');const away=gap();step(8);assert(dora.journey&&gap()<away-6,'and walks on')
 // Saved on the way and taken back.
 g.companions.flush();assert.equal(JSON.parse(data.get('perigee.bonds.v1')).walks.length,1)
 g.urges.done(dora);step(.2);assert(!dora.journey,'taken back');back();step(20)
 for(const r of [rex,dora,bo])assert(Math.hypot(r.x-at[0],r.y-at[1])<42,r.name+' is back')
 g.urges.add([rex,dora,bo],{go:'home'});step(150)
 for(const r of [rex,dora,bo])assert(r.house!=null,r.name+' is home')
 assert.equal(g.urges.size,0)
 console.log('A pet goes where it is sent, runs from danger first, and "go home" is one row in its list')
}
// People, by the same model: danger first, then what somebody asked, then
// their own day. Two of them, from different places.
{
 const g=(0,eval)(['wild','lives','weighing','natures','decide'].map(n=>read('public/'+n+'.js','utf8')).join('\n')+';decide'),did=[]
 for(const seed of [3,900]){
  const o={},say=name=>()=>(did.push(name),1),day={name:'Walk around',weight:.2,act:say('day')}
  const alarm=need=>({name:'Stay safe',drive:'safety',need,seed,act:say('safe')}),told={name:'Go home',weight:.85,act:say('told')}
  const now=(...list)=>{did.length=0;g.pick(o,[...list,day]);return did[0]}
  assert.equal(now(),'day');assert.equal(now(told),'told');assert.equal(now(told,alarm(.93)),'safe')
  assert.equal(now(told,alarm(.35)),'told','a noise far off does not turn it round')
  assert.equal(now({name:'Fight',drive:'defend',need:.7,seed,act:()=>null}),'day','nobody near to fight')
  assert.deepEqual(o.wants.map(q=>q.name),['Walk around'])
 }
 // A need that is full outweighs a priority at the usual rank, for every kind.
 for(const type of ['person','car',0,16,85])for(const d of natures.drives)assert(g.weight(type,5,d,1)>.99)
 console.log('A person runs from danger, then does as asked, then goes about the day')
}
