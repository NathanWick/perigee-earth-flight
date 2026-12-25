// A house read from one world stands the same in another, a stranger's build
// is checked before it is used, and the server keeps to its limits.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const source=n=>read('public/'+n+'.js','utf8')
Function(source('build-check'))()
const lib=Function(source('makings')+source('joinery')+source('build-plan')+';return {createJoinery,timberWorkshop,buildPlan}')()
const geo=lib.createJoinery(),id=ids=>ids.join(':')
const address=(id,side=0)=>[(parseInt(id.slice(0,8),16)&0x7fffffff)|(side<<31),parseInt(id.slice(8,16),16)|0]
const plans=lib.buildPlan(geo,address),token=()=>crypto.randomUUID().replaceAll('-','')
function world(){
 const beams=new Map()
 const shop=lib.timberWorkshop(geo,{beams,fallen:new Map(),settlement:-1,timberId:id,address,member(ids,pose,cm){
  const t={ids,key:id(ids),pose,cm,r:pose[6],bark:pose[7],stage:3,placed:true};beams.set(t.key,t);return t
 }})
 const put=(kind,x,y,z,yaw=0,len=300,r=18)=>{const k=token();shop.replay([0,0],[4,kind,len,r,0x70432a,x*1000,y*1000,z*1000,yaw,0,0].map(Math.round),k);return shop.lookup(address(k))}
 const join=(a,b)=>shop.replay(a.ids,shop.bind(a,b),token())
 return {beams,shop,put,join,live:()=>[...beams.values()].filter(t=>t.stage===3)}
}
const kind=k=>geo.recipes.findIndex(r=>r[0]===k)+1
function raise(data,at){
 const w=world(),{ops,heads}=plans.edits(data,at)
 for(const [k,x,y,args] of ops){assert(args.every(Number.isSafeInteger));w.shop.replay([x,y],args,k)}
 plans.bind(data,heads,w.shop,(ids,args)=>w.shop.replay(ids,args,token()))
 return w
}
// The same shape, wherever it stands: every piece of one has its twin.
function same(a,b,at,from,to,base,far=.03){
 const face=geo.rotation(-from,0,0),turn=geo.rotation(to,0,0),mid=([lo,hi])=>[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,base]
 const A=a.map(t=>geo.transform([t.pose],[0,0,0],[0,0,0],face)[0]),c=mid(plans.span(A)),left=new Set(b)
 for(const p of A){
  const q=[0,1].map(f=>geo.add(turn(geo.sub(geo.at(p,f),c)),[at.x,at.y,at.z]))
  const twin=[...left].find(t=>[[0,1],[1,0]].some(o=>o.every((f,i)=>Math.hypot(...geo.sub(geo.at(t.pose,f),q[i]))<far)))
  assert(twin,'no twin for '+q);left.delete(twin)
 }
 assert.equal(left.size,0)
}
// Four walls with a doorway and a window, a door, a roof truss, a chair on
// the dirt floor and a board with cut ends leaning far from square.
const a=world(),wall=kind('wallKit')
const walls=[a.put(wall,100,200-1.5,7,0),a.put(wall,101.68,200.18,7,90),a.put(wall,100,201.86,7,0),a.put(wall,98.32,200.18,7,90)]
for(let i=1;i<4;i++)a.join(walls[i-1],walls[i])
const cut=a.shop.opening(walls[0],'door',0,0);assert(cut&&!cut.blocked);a.shop.replay(walls[0].ids,cut.payload,token())
const pane=a.shop.opening(walls[2],'window',0,0);assert(pane&&!pane.blocked);a.shop.replay(walls[2].ids,pane.payload,token())
const chair=a.put(kind('rocker'),100,200.4,7,33),chest=a.put(kind('chest'),100.6,200.6,7,10)
a.shop.replay(chest.ids,[26,1],token())
assert(chest.item.controls[0].open)
const board=a.put(1,100,200.2,8.6,37,300,24);a.shop.replay(board.ids,[29,0,2,300],token())
const mitred=a.live().find(t=>geo.hasMiter(t.pose));a.shop.replay(mitred.ids,[29,1,-1,300],token())
const far=a.put(0,140,200,7.2),before=a.live().filter(t=>t!==far)
const got=plans.read(walls[1],a.beams,a.shop.parts,30)
assert(!got.problem,got.problem);assert.equal(buildCheck.check(got.data,geo.recipes.length),'')
assert.equal(got.pieces,before.length);assert.equal(got.nearly,0)
assert(got.data.parts.some(p=>p.length===12),'cut ends travel')
const tried=plans.open(JSON.parse(JSON.stringify(got.data)))
assert(!tried.problem,tried.problem);assert.equal(tried.pieces,before.length)
// The lid was open, so it is the one thing that differs.
a.shop.replay(chest.ids,[26,0],token())
for(const [at,yaw] of [[{x:-5000.25,y:812,z:-3.4},90],[{x:9,y:9,z:0},-217]]){
 const b=raise(got.data,{...at,yaw})
 same(before,b.live(),at,30,yaw,Math.min(...before.map(t=>geo.bottom([t.pose]))))
 const groups=w=>[...new Set(w.live().filter(t=>t.group).map(t=>t.group))].map(g=>g.size).sort().join()
 assert.equal(groups(b),[...new Set(before.filter(t=>t.group).map(t=>t.group))].map(g=>g.size).sort().join(),'joined as before')
 const lid=b.live().find(t=>t.item?.key==='chest');assert(b.shop.mechanism(lid),'the chest still opens')
 // Sharing a shared house changes nothing more.
 const again=plans.read(b.live().find(t=>t.group),b.beams,b.shop.parts,yaw)
 assert.equal(again.pieces,got.pieces);assert.equal(again.data.parts.length,got.data.parts.length)
}
// Every kit survives the trip whole.
for(let k=3;k<=geo.recipes.length;k++){
 const w=world(),t=w.put(k,50,50,5,71,300,k===7?36:24),r=plans.read(t,w.beams,w.shop.parts)
 assert(!r.problem,geo.recipes[k-1][0]+' '+r.problem);assert.equal(r.data.parts.length,1,geo.recipes[k-1][0])
 const b=raise(r.data,{x:0,y:0,z:0,yaw:12});same(w.live(),b.live(),{x:0,y:0,z:0},0,12,geo.bottom(w.live().map(t=>t.pose)))
}
// A stranger's file.
const good=JSON.stringify(got.data),bad=f=>{const d=JSON.parse(good);f(d);return buildCheck.check(d,geo.recipes.length)}
assert.equal(bad(()=>{}),'')
for(const f of [d=>d.version=2,d=>d.script='x',d=>d.parts=[],d=>d.parts[0][4]=1e9,d=>d.parts[0][0]=200,d=>d.parts[0][1]=.5,d=>d.parts[0][3]='<b>',
 d=>d.parts[0].push(1),d=>d.joins.push([0,1]),d=>d.joins=[[0,99999]],d=>d.joins=[[0,0]],d=>d.parts=Array(401).fill(d.parts[0]),d=>d.parts[0]=null])assert(bad(f),String(f))
for(const v of [null,[],7,'x',{}])assert(buildCheck.check(v))
assert(plans.open({format:'nmc-build',version:1,parts:Array(400).fill([kind('belfry'),300,24,0,0,0,0,0,0,0]),joins:[]}).problem,'a pile of towers is refused')
assert.equal(buildCheck.title('  <img src=x>  My   cabin\n№1 '),'img src x My cabin No1')
console.log('Shared builds: '+got.pieces+' pieces in '+got.data.parts.length+' parts, '+good.length+' bytes')
