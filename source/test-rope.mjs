// A rope and what swings on it, buttons that are held, things that keep coming
// ahead, and Skyhook from its first balloon to the ground.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {species as listed} from '../worker/species.js'
const file=n=>read('public/'+n+'.js','utf8'),species=listed(file('wild'))
for(const n of ['makings','elbow-room','frames','warmth','effects','weighing'])Function(file(n))()
for(const n of ['game-check','game-list'])Function(file(n))()
const {gameList,gameCheck}=globalThis
const createCast=Function(file('game-cast')+'\nreturn createCast')(),gameRun=Function(file('games').split('// The referee')[0]+'return gameRun')()
let hand=[0,0,0]
const plain={vars:{},value:v=>v,hear(){},over:null},near=(a,b,by=.1)=>assert(Math.abs(a-b)<by,a+' is not '+b),size=v=>Math.hypot(...v)
const me=(more)=>({name:'Me',look:'rock',r:.5,kg:60,weight:1,hangs:{reach:30,reel:0,short:4,push:6,drag:0,...more},mind:[{steer:'player'}]}),post={name:'Post',look:'crate',r:1,fixed:true,solid:false,tags:['hold']}
const stage=(start,{kinds={},more,keep}={})=>{
 const told=[],c=createCast({kinds:{me:me(more),post,bare:{name:'Bare',look:'crate',r:1,fixed:true,solid:false},...kinds}},{floor:()=>0,gravity:()=>9.81,player:()=>({p:[0,0,1],v:[0,0,0],yaw:0}),fits:()=>true,hand:()=>hand},(n,f)=>told.push([n,f]),7,{setup:{start},keep})
 c.begin(plain)
 return {c,told,go:s=>{for(let i=0;i<s*60;i++)c.step()},of:k=>c.actors.find(a=>!a.gone&&a.kind===k),do:q=>{c.act([q],{});c.settle()}}
}
const energy=a=>9.81*a.p[2]+size(a.v)**2/2

// ---- A swing: the rope keeps its length, nothing is won and nothing lost.
{
 hand=[0,0,0];const {go,of,told,do:act}=stage([{kind:'me',at:[0,0,60]},{kind:'post',at:[0,15,75]}])
 act({hook:'me',to:'hold'});const a=of('me'),long=size(a.p.map((q,i)=>q-of('post').p[i])),had=energy(a);assert.equal(told.at(-1)[0],'hooked');near(told.at(-1)[1].metres,21,1)
 let low=99,far=-99;for(let i=0;i<300;i++){go(1/60);low=Math.min(low,a.p[2]);far=Math.max(far,a.p[1]);near(size(a.p.map((q,i)=>q-of('post').p[i])),long,.5)}
 near(low,75-long,.6);assert(far>27,'over to the other side, '+far);assert(Math.abs(energy(a)-had)<.06*9.81*21,'energy '+(energy(a)-had))
}
// ---- Let go on the way up it flies on, and says how.
{
 const {go,of,told,do:act}=stage([{kind:'me',at:[0,0,60]},{kind:'post',at:[0,15,75]}]);act({hook:'me',to:'hold'});const a=of('me');while(!(a.v[2]>4))go(1/60)
 const v=[...a.v];act({unhook:'me'});const off=told.at(-1);assert.equal(off[0],'unhooked');near(off[1].up,v[2],.3);go(.5);near(a.v[1],v[1],.01);near(a.v[2],v[2]-4.9,.3);assert.equal(a.rope,null)
 go(8);const hits=told.filter(t=>t[0]==='landed');assert(hits.length>0&&hits.length<4,'each time it meets the ground, not all the time')
}
// ---- Pulling the rope in makes it shorter and faster, down to its least.
{
 const still=stage([{kind:'me',at:[0,0,60]},{kind:'post',at:[0,15,75]}]),pull=stage([{kind:'me',at:[0,0,60]},{kind:'post',at:[0,15,75]}],{more:{reel:5}});for(const q of [still,pull])q.do({hook:'me',to:'hold'})
 still.go(1.4);pull.go(1.4);assert(size(pull.of('me').v)>size(still.of('me').v)+1);pull.go(20);near(pull.of('me').rope.length,4,.01)
}
// ---- What it catches: ahead and above, in reach, with the tag, and not the same again.
{
 const {c,of}=stage([{kind:'me',at:[0,0,60]},{kind:'post',at:[0,-10,65]},{kind:'post',at:[0,14,66]},{kind:'post',at:[0,40,70]},{kind:'bare',at:[0,8,64]},{kind:'post',at:[0,9,30]}]),a=of('me'),got=c.anchor(a,'hold');near(got.p[1],14,.01);const next=c.anchor(a,'hold',got);near(next.p[1],-10,.01);assert.equal(c.anchor(a,'nothing'),null)
}
// ---- A balloon that is gone, or no longer something to hold, lets go.
{
 const kinds={old:{...post,tags:[],name:'Old'}},t=stage([{kind:'me',at:[0,0,60]},{kind:'post',at:[0,15,75]}],{kinds});t.do({hook:'me',to:'hold'});t.do({all:'post',to:{kind:'old'}});t.go(.1);assert.equal(t.of('me').rope,null);assert(t.told.some(q=>q[0]==='unhooked'))
 const u=stage([{kind:'me',at:[0,0,60]},{kind:'post',at:[0,15,75]}]);u.do({hook:'me',to:'hold'});u.c.act([{remove:'who'}],{actors:{who:u.of('post')}});u.go(.1);assert.equal(u.of('me').rope,null)
}
// ---- One that rises takes its passenger up.
{
 const t=stage([{kind:'me',at:[0,0,60]},{kind:'gas',at:[0,2,70]}],{kinds:{gas:{...post,fixed:false,weight:-.3}}});t.do({hook:'me',to:'hold'});t.go(3);assert(t.of('me').p[2]>63,'up it goes, '+t.of('me').p[2])
}
// ---- Things keep coming ahead at the height of whoever flies, and what was passed makes room.
{
 const t=stage([{kind:'me',at:[0,0,200]}],{keep:[{kind:'post',near:'player',ring:[20,60],arc:[-20,20],level:true,up:[-5,5],count:5,after:3}]}),a=t.of('me'),all=()=>t.c.actors.filter(o=>o.kind==='post'&&!o.gone)
 assert.equal(all().length,5);for(const o of all()){near(o.p[2],200,6);assert(o.p[1]>15)}
 a.def={...a.def,weight:0};for(let i=0;i<40;i++){a.p=[0,a.p[1]+10,200];a.v=[0,0,0];t.go(.3)}
 assert(all().filter(o=>o.p[1]>a.p[1]).length>=3,'still some ahead');assert(all().length<=6)
}
// ---- The game itself.
{
 const game=gameList.find(g=>g.id==='skyhook');assert.deepEqual(gameCheck.check(game,species),[]);assert(JSON.stringify(game).length<40000)
 const bad=JSON.parse(JSON.stringify(game));bad.rules[1].do=[{hook:'me',to:'nobody'}];assert(gameCheck.check(bad,species).length);bad.rules[1].do=[{unhook:'me'}];bad.scene.kinds.me.hangs.reach=9999;assert(gameCheck.check(bad,species).length)
 for(const mode of game.modes){
  let far=0,t=0;const did=[],run=gameRun(game,mode,{act:list=>did.push(...list),count:()=>0,now:()=>t,measure:w=>w[1]==='ground'?90:far})
  run.hear('ready',{});assert.deepEqual(did,[{hook:'me',to:'hold'}]);run.hear('act',{value:'grab'});run.hear('release',{value:'grab'});assert.deepEqual(did.slice(1),[{hook:'me',to:'hold'},{unhook:'me'}])
  run.hear('hooked',{who:['me'],what:['red','hold']});assert.equal(did.at(-1).to.kind,'used');t=9;run.hear('hooked',{who:['me'],what:['gold','hold','lifter']});assert.equal(did.at(-1).to.kind,'lift');assert.equal(run.vars.hooks,2);assert.equal(run.vars.score,50)
  t=30;far=120;for(let i=0;i<5;i++)run.hear('beat',{seconds:.2});assert.equal(run.vars.score,150);assert.equal(run.vars.next,200)
  far=400;run.hear('landed',{who:['me'],value:'ground',speed:30});assert.equal(run.over.title,'Well swung')
 }
}
console.log('Ropes, swings, balloons ahead and Skyhook passed')
