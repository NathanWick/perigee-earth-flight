// Playing as something else, growing, a whirl that carries things round, a
// tornado that follows, and Little Twister from the first hay bale to the end.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {species as listed} from '../worker/species.js'
const file=n=>read('public/'+n+'.js','utf8'),species=listed(file('wild'))
for(const n of ['makings','elbow-room','frames','warmth','effects','weighing'])Function(file(n))()
for(const n of ['game-check','game-list'])Function(file(n))()
const {gameList,gameCheck}=globalThis
const createCast=Function(file('game-cast')+'\nreturn createCast')(),gameRun=Function(file('games').split('// The referee')[0]+'return gameRun')()
let hand=[0,0,0]
const led=[],strike=(o,at)=>({at:[at[0],at[1]],lead(x,y,o){this.at=[x,y];led.push([x,y,o])},stop(){}})
const stage=(scene,start,{run=null,plan={},world={}}={})=>{
 const told=[],c=createCast(scene,{floor:()=>0,gravity:()=>9.81,player:()=>({p:[0,0,1],v:[0,0,0],yaw:0}),fits:()=>true,hand:()=>hand,strike,...world},(n,f)=>{told.push([n,f]);run?.hear(n,f)},7,{setup:{start},...plan})
 return {c,told,go:s=>{for(let i=0;i<s*60;i++)c.step()},of:k=>c.actors.find(a=>!a.gone&&(a.kind===k||a.tags.includes(k)))}
}
const plain={vars:{},value:v=>v,hear(){},over:null}
const me={name:'Me',look:'rock',r:1,kg:10,speed:4,solid:false,mind:[{steer:'player'}]},near=(a,b,by=.1)=>assert(Math.abs(a-b)<by,a+' is not '+b)

// ---- The player's own stick, ahead being where they look.
{
 const {c,go,of}=stage({kinds:{me}},[{kind:'me',at:[0,0]}]);c.begin(plain)
 hand=[0,1,0];go(1);near(of('me').p[0],0);near(of('me').p[1],4)
 hand=[0,1,Math.PI/2];go(1);near(of('me').p[0],4);near(of('me').p[1],4)
 hand=[1,0,Math.PI/2];go(1);near(of('me').p[0],4);near(of('me').p[1],0);near(c.you.p[0],4,.2)
 hand=[0,0,0];const at=[...of('me').p];go(1);assert.deepEqual(of('me').p.map(Math.round),at.map(Math.round))
 const slow=stage({kinds:{me:{...me,turn:2}}},[{kind:'me',at:[0,0]}]);slow.c.begin(plain);hand=[0,1,0];slow.go(1);near(slow.of('me').v[1],2);slow.go(2);near(slow.of('me').v[1],4)
}
// ---- It stays inside the field.
{
 const {c,go,of}=stage({kinds:{me}},[{kind:'me',at:[0,0]}],{plan:{field:{radius:10}}});c.begin(plain);hand=[0,1,0];go(6);assert(of('me').p[1]<10.6);hand=[.5,1,0];go(2);assert(of('me').p[0]>1.5&&Math.hypot(of('me').p[0],of('me').p[1])<11,'along the edge');hand=[0,1,0];hand=[0,-1,0];go(1);assert(of('me').p[1]<8)
}
// ---- Growing: reach, weight and speed go along, and only this one.
{
 const {c,go,of}=stage({kinds:{me,box:{name:'Box',look:'crate',r:.5,fixed:true}}},[{kind:'me',at:[0,0]},{kind:'box',at:[30,0]}]);c.begin(plain);hand=[0,0,0]
 c.act([{grow:'me',to:4}],{});go(.2);assert(of('me').grown>1&&of('me').grown<4,'bit by bit');go(4);near(of('me').r,4,.02);near(of('me').kg,640,5);assert.equal(of('box').grown,undefined)
 hand=[0,1,0];const from=of('me').p[1];go(1);near(of('me').p[1]-from,8,.3);c.act([{grow:'me',by:.5}],{});go(4);near(of('me').r,2,.02)
 c.act([{grow:'me',to:1e9}],{});go(4);assert(of('me').grown<=60)
}
// ---- A whirl lifts anything, keeps it round itself and throws the first out.
{
 hand=[0,0,0]
 const {c,go,told}=stage({kinds:{me:{...me,holds:2,whirls:{wide:3,high:6,pace:8}},box:{name:'Box',look:'crate',r:.5,fixed:true}}},[{kind:'me',at:[0,0]},...[1,2,3].map(n=>({kind:'box',at:[n,0]}))]);c.begin(plain)
 const m=c.actors.find(a=>a.kind==='me'),b=c.actors.filter(a=>a.kind==='box'),take=o=>c.act([{take:'what'}],{actors:{who:m,what:o}})
 take(b[0]);take(b[1]);go(4);assert.equal(m.held.length,2);for(const o of m.held){const d=Math.hypot(o.p[0]-m.p[0],o.p[1]-m.p[1]);assert(d>1&&d<4.2,'round the middle '+d);assert(o.p[2]>.2&&o.p[2]<7)}
 const was=[...b[0].p];go(.5);assert(Math.hypot(...was.map((q,i)=>q-b[0].p[i]))>1,'they go round')
 take(b[2]);assert.equal(b[0].holder,null);assert.deepEqual(m.held,[b[1],b[2]]);go(8);assert(b[0].gone,'thrown out over the land');assert.equal(told.filter(t=>t[0]==='taken').length,3)
}
// ---- A tornado that follows a thing is where it is, as wide as it has grown.
{
 led.length=0;const {c,go,of}=stage({kinds:{me}},[{kind:'me',at:[0,0]}]);c.begin(plain);c.act([{strike:'tornado',at:'player',follows:'me',wide:.1,power:2}],{});hand=[0,1,0];go(1)
 near(led.at(-1)[1],of('me').p[1],.2);near(led.at(-1)[2].wide,.1,.001);c.act([{grow:'me',to:3}],{});go(3);near(led.at(-1)[2].wide,.3,.001)
 c.act([{remove:'who'}],{actors:{who:of('me')}});go(.2);assert(!c.actors.some(a=>a.force&&!a.gone),'it ends with what it follows')
}
// ---- A tall animal that is put somewhere in a ring stands on its feet.
{
 const {c,go,of}=stage({kinds:{cow:{name:'Cow',look:'x',beast:1,hover:1.4,r:.9,speed:3}}},[{kind:'cow',ring:[5,9]}],{world:{floor:()=>40,walk:(foot,x,y)=>Math.abs(foot[2]-40)>.8?null:40}});c.begin(plain);go(1);near(of('cow').p[2],41.4)
}
// ---- Little Twister: small things first, a barn only later, and a way to lose.
const twister=()=>JSON.parse(JSON.stringify(gameList.find(g=>g.id==='twister')))
assert.deepEqual(gameCheck.check(twister(),species),[])
const storm=id=>{
 const g=twister();let c;const run=gameRun(g,g.modes.find(m=>m.id===id),{act:(...a)=>c.act(...a),count:t=>c.count(t),owns:k=>c.owns(k),now:()=>c.clock})
 const q=stage(g.scene,[],{run,plan:g.narrator});c=q.c;c.begin(run);c.settle()
 return {...q,run,v:run.vars,go(s,each){for(let i=0;i<s*4&&!run.over;i++){each?.();q.go(.25);run.pass(.25);run.hear('beat',{seconds:.25})}}}
}
{
 const {c,go,v,of,run}=storm('farm'),m=of('me'),onto=k=>{const o=of(k);if(o)m.p=[o.p[0],o.p[1],m.p[2]]};hand=[0,0,0]
 go(1);assert(led.length);onto('barn');go(1);assert.equal(v.big,0,'a barn is too heavy for a dust devil')
 const bales=c.actors.filter(a=>a.kind==='bale'&&!a.holder).length;for(let i=0;i<6;i++){onto('t1');const o=c.actors.find(a=>a.tags.includes('t1')&&!a.holder&&!a.flung);if(o)m.p=[o.p[0],o.p[1],m.p[2]];go(.5)}
 assert(v.eaten>=4&&v.size>1.3&&v.score>0,JSON.stringify(v));assert(bales>0);go(2);near(m.grown,v.size,.1)
 v.size=15;onto('barn');go(1);assert.equal(v.big,1);assert(v.score>=800);assert(!run.over)
}
for(const id of ['farm','dry']){const {go,v,run,c}=storm(id),[m]=c.actors.filter(a=>a.kind==='me');hand=[0,0,0];go(100,()=>{m.p[0]=400});assert(run.over&&v.size<=.45,'who eats nothing fades: '+id)}
const wrong=(change,words)=>{const g=twister();change(g);const found=gameCheck.check(g,species);assert(found.some(p=>words.test(p)),words+' not in '+JSON.stringify(found))}
wrong(g=>g.scene.kinds.me.whirls={high:900},/high/);wrong(g=>g.rules[0].do[0].follows='nobody',/nobody/);wrong(g=>g.view.from='eyes',/what it is on/);wrong(g=>g.rules[0].do[0]={grow:'nobody',to:2},/nobody/);wrong(g=>g.rules[0].do[0]={strike:'fire',at:'player',follows:'me'},/follows/)
console.log('Steering by hand, growing, whirls, a tornado that follows and Little Twister passed')
