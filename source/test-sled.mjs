// Runners on a slope, flying and landing, what they strike, measured numbers,
// running snow, and Outrun the Mountain from the first gate to both ends.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {species as listed} from '../worker/species.js'
const file=n=>read('public/'+n+'.js','utf8'),species=listed(file('wild'))
for(const n of ['makings','elbow-room','frames','warmth','effects','weighing'])Function(file(n))()
for(const n of ['game-check','game-list'])Function(file(n))()
const {gameList,gameCheck}=globalThis
const createCast=Function(file('game-cast')+'\nreturn createCast')(),gameRun=Function(file('games').split('// The referee')[0]+'return gameRun')()
let hand=[0,0,0]
const plain={vars:{},value:v=>v,hear(){},over:null},near=(a,b,by=.1)=>assert(Math.abs(a-b)<by,a+' is not '+b)
const sled={name:'Sled',look:'rock',r:.5,rests:0,kg:90,weight:1,coasts:{rub:.05,drag:.009,turn:1.7,grip:3.2,brake:5,push:3},mind:[{steer:'player'}]}
const stage=(floor,{world={},scene={},start=[{kind:'sled',at:[0,0]}],run=plain}={})=>{
 const told=[],c=createCast({kinds:{sled,post:{name:'Post',look:'crate',r:1,fixed:true,solid:false}},...scene},{floor,gravity:()=>9.81,player:()=>({p:[0,0,1],v:[0,0,0],yaw:0}),fits:()=>true,hand:()=>hand,...world},(n,f)=>{told.push([n,f]);run.hear(n,f)},7,{setup:{start}})
 c.begin(run)
 return {c,told,go:s=>{for(let i=0;i<s*60;i++)c.step()},of:k=>c.actors.find(a=>!a.gone&&a.kind===k)}
}
const speed=a=>Math.hypot(...a.v)

// ---- Down a plane of 30 percent: the pull of the slope less friction and air.
{
 hand=[0,0,0];const {go,of}=stage((x,y)=>-.3*y);go(3)
 const t=Math.atan(.3),pull=9.81*(Math.sin(t)-.05*Math.cos(t)),a=of('sled')
 assert(speed(a)>.8*3*pull&&speed(a)<3*pull,'about '+3*pull+', was '+speed(a));near(a.p[2],-.3*a.p[1],.05);go(40);near(speed(a),Math.sqrt(pull/.009),.6);assert(Math.abs(a.p[0])<.5,'straight down')
 // Leaning forward is faster, braking stops it, and on the flat it runs out.
 hand=[0,1,0];const most=speed(a);go(15);assert(speed(a)>1.1*most);hand=[0,-1,0];go(12);assert(speed(a)<1)
 hand=[0,0,0];const flat=stage(()=>0);flat.go(2);assert(speed(flat.of('sled'))<.01,'nothing pulls on the flat');hand=[0,1,0];flat.go(4);assert(speed(flat.of('sled'))>3,'it can be pushed off')
}
// ---- It turns, and the edges take it along instead of letting it slip.
{
 hand=[0,0,0];const {go,of}=stage((x,y)=>-.3*y);go(4);hand=[1,0,0];go(.5);hand=[0,0,0];go(1.5);const a=of('sled');assert(a.p[0]>3,'to the right');const f=a.axes[0],v=speed(a);assert((f[0]*a.v[0]+f[1]*a.v[1]+f[2]*a.v[2])/v>.97,'it goes where it points')
}
// ---- Off an edge it flies, and says how long.
{
 hand=[0,0,0];const {go,of,told}=stage((x,y)=>y<60?-.35*y:-.35*y-12);go(12);const a=of('sled'),down=told.find(t=>t[0]==='landed'&&t[1].seconds>.6)
 assert(down,'it flew');assert.equal(down[1].value,'ground');assert(down[1].seconds<3);assert.equal(a.air,0)
}
// ---- A trunk costs speed, a stone below the runners nothing, and it never hangs.
{
 const wall=(high)=>({sweep:(a,b,r)=>{if(b[2]-r+.3*b[1]>high)return null;const d=Math.hypot(b[0]-.2,b[1]-30);return d<r+.5?{t:0,nx:(b[0]-.2)/d,ny:(b[1]-30)/d}:null}})
 hand=[0,0,0];const tree=stage((x,y)=>-.3*y,{world:wall(9)});tree.go(9);const hit=tree.told.filter(t=>t[1].value==='solid');assert(hit.length>0&&hit[0][1].speed>5);assert(tree.of('sled').p[1]>40,'on it goes')
 const stone=stage((x,y)=>-.3*y,{world:wall(.2)});stone.go(9);assert(!stone.told.some(t=>t[1].value==='solid'))
}
// ---- Running snow takes what stands in it, once, and not what flies over it.
{
 const {go,told}=stage(()=>0,{world:{slide:(x,y)=>[1.2,0,9,0]},run:{...plain,signals:['swept']}});go(1)
 const snow=told.filter(t=>t[0]==='swept');assert.equal(snow.length,2,'the sled and the player')
}
// ---- Numbers a game keeps by itself.
{
 const {c,go}=stage((x,y)=>-.3*y,{start:[{kind:'sled',at:[0,0]},{kind:'post',at:[0,50]}]});hand=[0,0,0];const from=c.measure(['sled','post']);assert(from>48&&from<54);go(3);assert(c.measure(['sled','post'])<from-5);near(c.measure('sled'),speed(c.actors[0]),.01);assert.equal(c.measure(['sled','avalanche']),9999)
}
// ---- The game itself.
{
 const game=gameList.find(g=>g.id==='mountain');assert.deepEqual(gameCheck.check(game,species),[]);assert(JSON.stringify(game).length<40000)
 const bad=JSON.parse(JSON.stringify(game));bad.scene.measures.gap=['sled','nobody'];assert(gameCheck.check(bad,species).length);bad.scene.measures.gap='sled';bad.scene.kinds.sled.coasts.rub=9;assert(gameCheck.check(bad,species).length)
 let gap=9999,togo=700,run;const did=[],now={t:0}
 const fresh=()=>{did.length=0;gap=9999;togo=700;run=gameRun(game,game.modes[0],{act:list=>did.push(...list),count:()=>0,now:()=>now.t,measure:w=>w==='sled'?20:w[1]==='goal'?togo:gap});run.hear('ready',{})}
 const beat=()=>{now.t+=.2;run.hear('beat',{seconds:.2,by:'narrator'})},pass=n=>run.hear('touch',{who:['sled'],what:['gate'],otherWorth:50})
 fresh();assert.equal(did[0].strike,'avalanche');now.t=5;pass();assert.equal(run.vars.score,50);now.t=10;pass();assert.equal(run.vars.score,150,'a row counts more');assert.equal(run.vars.gates,2)
 now.t=60;gap=20;for(let i=0;i<10;i++)beat();assert(run.vars.score>150,'close behind pays');gap=200
 togo=300;for(let i=0;i<5;i++)beat();assert.equal(did.filter(d=>d.strike).length,2,'the second slide');togo=100;for(let i=0;i<5;i++)beat();togo=20;for(let i=0;i<3;i++)beat();assert.equal(run.over.tone,'good')
 fresh();togo=100;for(let i=0;i<5;i++)beat();togo=200;for(let i=0;i<5;i++)beat();assert.match(run.over.title,/past the arch/)
 fresh();run.hear('swept',{who:['sled'],speed:9,depth:2});assert.equal(run.over.tone,'bad')
}
console.log('Sledding, jumps, trunks, running snow, measured numbers and Outrun the Mountain passed')
