// Being heard: how loud somebody is, whom that reaches, things that go where
// they heard something, and Hush from the first purse to the last life.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {species as listed} from '../worker/species.js'
const file=n=>read('public/'+n+'.js','utf8'),species=listed(file('wild'))
for(const n of ['makings','elbow-room','frames','warmth','effects','weighing'])Function(file(n))()
for(const n of ['game-check','game-list'])Function(file(n))()
const {gameList,gameCheck}=globalThis
const createCast=Function(file('game-cast')+'\nreturn createCast')(),gameRun=Function(file('games').split('// The referee')[0]+'return gameRun')()
const me={p:[0,0,1],v:[0,0,0],yaw:0}
const stage=(scene,start,{run=null,plan={},world={}}={})=>{
 const heard=[],c=createCast(scene,{floor:()=>0,gravity:()=>9.81,player:()=>me,fits:()=>true,...world},(n,f)=>{heard.push([n,f]);run?.hear(n,f)},7,{setup:{start},...plan})
 return {c,heard,go:s=>{for(let i=0;i<s*60;i++)c.step()},of:k=>c.actors.find(a=>!a.gone&&(a.kind===k||a.tags.includes(k)))}
}
const plain={vars:{},value:v=>v,hear(){},over:null},still=()=>{me.p=[0,0,1];me.v=[0,0,0];delete me.low;delete me.air;delete me.fall}
const ear={name:'Ear',look:'crate',r:.5,fixed:true,hears:1}

// ---- How loud: faster, loaded, crouching, in the rain.
{
 let rain=0;const {c,go,heard}=stage({kinds:{ear}},[{kind:'ear',at:[0,10]}],{world:{rain:()=>rain}});c.begin(plain)
 const loud=(v,more={})=>{still();me.v=[v,0,0];Object.assign(me,more);go(.6);return c.noise.loud}
 assert.equal(loud(0),0);assert(!heard.some(h=>h[0]==='heard'),'who stands still is not heard')
 const walk=loud(1.5),jog=loud(5),sprint=loud(10.7);assert(walk>1.5&&walk<3);assert(jog>11&&jog<15);assert(sprint>36&&sprint<44)
 assert(loud(5,{low:true})<jog/2);rain=1;assert.equal(loud(5),jog/2);rain=0
 assert(loud(5,{air:1})===0,'nobody steps in the air');me.fall=6;go(.1);still();go(.1);assert(c.noise.loud>=20,'a landing is a thump')
}
// ---- Whom it reaches, and what is told.
{
 still();const {c,go,heard,of}=stage({kinds:{ear}},[{kind:'ear',at:[0,10]}]);c.begin(plain);const told=()=>heard.filter(h=>h[0]==='heard').map(h=>h[1])
 me.v=[3,0,0];go(1);assert(!of('ear').heard,'6 metres of noise do not reach 9');assert(c.noise.audible>.5&&c.noise.audible<1,'but it is close')
 me.v=[5,0,0];go(1);assert.deepEqual(told().slice(0,2).map(f=>f.outcome),['began','holds']);assert(told().length<=5);const f=told()[0]
 assert(f.who.includes('ear')&&f.what.includes('player')&&f.metres===10&&f.value>0&&f.value<1);assert.deepEqual(f.at,me.p,'the fact is where the noise was')
 still();go(1);assert.equal(told().at(-1).outcome,'ended');const n=told().length;go(1);assert.equal(told().length,n)
 c.act([{noise:'here',loud:30}],{at:[0,20,0]});go(.3);assert.deepEqual(of('ear').noise,[0,20,0])
 const deaf=stage({kinds:{box:{name:'Box',look:'crate'}}},[{kind:'box',at:[0,5]}]);deaf.c.begin(plain);me.v=[9,0,0];deaf.go(1);assert(!deaf.heard.some(h=>h[0]==='heard'),'no cost for a game without ears')
}
// ---- It goes to where it heard something, not to the player.
{
 still();const {c,go,of}=stage({kinds:{hunter:{name:'Hunter',look:'crate',r:.5,speed:6,hears:2,ghost:true,mind:[{go:'noise',speed:6,stop:1}]}}},[{kind:'hunter',at:[0,20]}]);c.begin(plain)
 go(1);assert(Math.hypot(of('hunter').v[0],of('hunter').v[1])<.1,'nothing heard yet');c.act([{noise:'here',loud:40}],{at:[30,20,0]});go(8)
 assert(Math.hypot(of('hunter').p[0]-30,of('hunter').p[1]-20)<2.5)
}
// ---- Amounts between two ends, and a law that reads a number.
{
 const run=gameRun({vars:{a:0,b:0},modes:[{}],minutes:1,show:[],results:[{title:'',text:''}],rules:[{on:'beat',set:{a:[3,6],b:[.1,.2]}}]},{}),seen=new Set()
 for(let i=0;i<200;i++){run.hear('beat',{});seen.add(run.vars.a);assert(run.vars.b>=.1&&run.vars.b<=.2)}
 assert.deepEqual([...seen].sort(),[3,4,5,6])
}
// ---- Hush through the referee: both nights can be won, lost and lit.
const hush=()=>JSON.parse(JSON.stringify(gameList.find(g=>g.id==='hush')))
assert.deepEqual(gameCheck.check(hush(),species),[])
const night=(id='heavy')=>{
 still();const g=hush(),mode=g.modes.find(m=>m.id===id);let c
 const run=gameRun(g,mode,{act:(...a)=>c.act(...a),count:t=>c.count(t),owns:k=>c.owns(k),loud:()=>c.noise,now:()=>c.clock})
 const q=stage(g.scene,[],{run,plan:g.narrator});c=q.c;c.begin(run);c.settle()
 const go=(s,each)=>{for(let i=0;i<s*4;i++){each?.();q.go(.25);run.pass(.25);run.hear('beat',{seconds:.25})}}
 return {...q,go,run,v:run.vars,dragon:()=>q.of('dragon')}
}
{
 const {go,v,run,dragon,c,of}=night();assert.equal(dragon().kind,'sleeper');assert.equal(c.count('loot'),v.gold,'the count of the gold is right')
 const kinds=new Set();go(60,()=>kinds.add(dragon().kind));assert.deepEqual([...kinds].sort(),['listener','sleeper'],'who stands still never wakes it');assert.equal(v.alarm,0)
 // A purse goes to the cart.
 const purse=of('purse');me.p=[...purse.p];run.hear('act',c.outside?{value:'take',actors:{who:c.you,what:purse},who:['player'],what:purse.tags}:{});go(.5);assert.equal(v.bag,1);assert(v.top<6)
 me.p=[...of('cart').p];go(1);assert.equal(v.score,10);assert.equal(v.bag,0);assert.equal(v.top,6)
}
{
 const {go,v,run,dragon,c}=night(),d=dragon(),nest=[...d.p]
 me.p=[nest[0]+9,nest[1],1];me.v=[5,0,0];go(6,()=>{if(v.awake)me.v=[0,0,0]});assert.equal(v.awake,1,'running beside it wakes it')
 me.p=[nest[0]+40,nest[1],1];c.act([{noise:'here',loud:80}],{at:[nest[0],nest[1]+24,0]});go(6);assert(d.p[1]>nest[1]+12,'a stone lures it off its gold')
 go(30);assert.equal(v.awake,0,'it goes home and sleeps again');assert(Math.hypot(d.p[0]-nest[0],d.p[1]-nest[1])<4);assert.equal(v.lives,3)
 for(let n=0;n<3;n++){me.p=[d.p[0]+8,d.p[1],1];go(9,()=>{me.v=v.awake===2?[0,0,0]:[6,0,0]});still();if(run.over)break;go(30)}
 assert(run.over&&v.lives===0,'whoever keeps running is caught three times')
}
const wrong=(change,words)=>{const g=hush();change(g);const found=gameCheck.check(g,species);assert(found.some(p=>words.test(p)),words+' not in '+JSON.stringify(found))}
wrong(g=>{for(const d of Object.values(g.scene.kinds))delete d.hears},/needs hears/);wrong(g=>g.scene.player.loud='nothing',/not in vars/);wrong(g=>g.physics.top='$nothing',/not in vars/)
wrong(g=>g.vars&&(g.rules[0].set={turn:[6,3]}),/range/);wrong(g=>g.rules[0].do=[{noise:'nowhere',loud:3}],/nowhere/)
console.log('Hearing, noises, luring and Hush passed')
