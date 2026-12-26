// Being watched, being hunted and being afraid: what a thing of a game knows
// of the player's eyes, things that move where nobody looks, sounds by name,
// and Mister Withy from the first page to the gate through the referee.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {species as listed} from '../worker/species.js'
const file=n=>read('public/'+n+'.js','utf8'),species=listed(file('wild'))
Function(file('makings'))();Function(file('elbow-room'))();Function(file('frames'))();Function(file('warmth'))();Function(file('game-sounds'))()
for(const n of ['effects','weighing','game-check','game-list'])Function(file(n))()
const {gameList,gameCheck,gameSounds}=globalThis
const createCast=Function(file('game-cast')+'\nreturn createCast')()
const eyes=(yaw=0,clear=()=>true)=>({eye:[0,0,1.6],way:[Math.sin(yaw),Math.cos(yaw),0],cos:.68,clear})
const cast=(kinds,start,world={},rules=[])=>{
 const heard=[],c=createCast({kinds,rules},{floor:()=>0,gravity:()=>9.81,player:()=>({p:[0,0,1],v:[0,0,0],yaw:0}),fits:()=>true,...world},(n,f)=>heard.push([n,f]),7,{setup:{start}})
 c.begin({vars:{},value:v=>v,hear(){},over:null});return {c,heard,go:s=>{for(let i=0;i<s*60;i++)c.step()},of:k=>c.actors.find(a=>a.kind===k)}
}
const pole={name:'Pole',look:'crate',hover:1,sight:30}

// ---- Seen or not: the picture, the distance, and what stands between.
{
 let q=eyes();const {heard,go,of}=cast({pole},[{kind:'pole',at:[0,10]}],{view:()=>q})
 const told=()=>heard.filter(h=>h[0]==='gaze').map(h=>h[1].outcome)
 go(1);assert(of('pole').seen);assert.deepEqual([told()[0],told()[1]],['began','holds']);assert(told().length<=5,'four times a second')
 assert.equal(heard.find(h=>h[0]==='gaze')[1].metres,10)
 q=eyes(Math.PI);go(.5);assert(!of('pole').seen);assert.equal(told().at(-1),'ended');const n=told().length;go(1);assert.equal(told().length,n,'nothing is told while it is out of view')
 q=eyes(0,()=>false);go(.5);assert(!of('pole').seen,'behind a trunk');q=eyes(0,(a,b)=>b[2]>1.5);go(.5);assert(of('pole').seen,'a head above a wall is enough')
}
{
 const {go,heard}=cast({pole},[{kind:'pole',at:[0,40]}],{view:()=>eyes()});go(1);assert(!heard.some(h=>h[0]==='gaze'),'beyond its sight')
 let asked=0;const plain=cast({box:{name:'Box',look:'crate'}},[{kind:'box',at:[0,5]}],{view:()=>{asked++;return eyes()}});plain.go(1);assert.equal(asked,0,'no cost for a game that doesn\'t ask')
}
// It only comes closer while nobody looks.
{
 let q=eyes();const {go,of}=cast({stalk:{...pole,name:'Stalk',speed:3,ghost:true,mind:[{seek:'player',speed:3,if:'unseen'},{seek:'player',speed:0}]}},[{kind:'stalk',at:[0,20]}],{view:()=>q})
 go(1);const y=of('stalk').p[1];go(2);assert(Math.abs(of('stalk').p[1]-y)<.3,'it stands still while it is seen');q=eyes(Math.PI);go(3);assert(of('stalk').p[1]<y-5)
}

// ---- Turning up somewhere else, a part of a ring, sounds and the view.
{
 const heard=[],faced=[];let q=eyes()
 const {c,go,of}=cast({pole},[{kind:'pole',at:[0,10]}],{view:()=>q,sound:(...a)=>heard.push(a),face:p=>faced.push(p)})
 go(.5);c.act([{bring:'pole',at:'player',ring:[15,20],hidden:true}],{});assert.equal(of('pole').p[1],10,'never while it is seen')
 q=eyes(Math.PI);go(.5);for(let i=0;i<20;i++){c.act([{bring:'pole',at:'player',ring:[15,20],hidden:true}],{});const p=of('pole').p,d=Math.hypot(p[0],p[1]);assert(d>=14.9&&d<=20.1);assert(p[1]/d>-.7,'only where the player does not look')}
 c.act([{bring:'pole',at:'player',ring:[15,20],away:'player'}],{})
 for(let i=0;i<9;i++){c.act([{bring:'pole',at:'here',ring:[15,20],away:'player'}],{at:[0,30,0]});assert(Math.hypot(...of('pole').p.slice(0,2))>=29.9,'on the far side')}
 q={...eyes(),cos:-2};go(.5);c.act([{bring:'pole',at:'player',ring:[15,20]}],{});q=eyes()
 c.act([{voice:'snap',at:'pole'},{voice:'creak',at:'player',ring:[6,8]},{voice:'gate',at:'pole',after:1}],{});assert.deepEqual(heard.map(h=>h[0]),['snap','creak']);assert(Math.hypot(heard[1][1][0],heard[1][1][1])>5);go(1.2);assert.equal(heard[2][0],'gate')
 c.act([{look:'pole',up:1.5}],{});assert.equal(faced[0][2],of('pole').p[2]+1.5)
}
for(let seed=0;seed<20;seed++){
 const {of}=cast({box:{name:'Box',look:'crate',fixed:true}},[{kind:'box',ring:[30,40],arc:[80,100]}]);const [x,y]=of('box').p,to=Math.atan2(x,y)*180/Math.PI;assert(to>79&&to<101,'to the right: '+to)
}

// ---- What the check says.
const withy=()=>JSON.parse(JSON.stringify(gameList.find(g=>g.id==='withy')))
assert.deepEqual(gameCheck.check(withy(),species),[])
assert.deepEqual([...gameCheck.sounds].sort(),[...gameSounds.names].sort(),'every sound that can be named can be heard')
const wrong=(change,words)=>{const g=withy();change(g);const found=gameCheck.check(g,species);assert(found.some(p=>words.test(p)),words+' not in '+JSON.stringify(found))}
wrong(g=>g.sections.search.rules[0].sound='scream',/sound/);wrong(g=>g.world.hour=30,/hour/);wrong(g=>delete g.scene.kinds.withy.sight,/needs a kind with sight/)
wrong(g=>g.nerves={value:'$dread'},/most/);wrong(g=>g.rules[2].do[2].look='nobody',/nobody/);wrong(g=>g.screen.quiet=-1,/quiet/);wrong(g=>g.physics.top=0,/top/)

// ---- The whole game through the referee.
class Node{constructor(){this.children=[];this.dataset={};this.flags={};this.style={setProperty(){},removeProperty(){}};this.hidden=true}append(...a){this.children.push(...a)}replaceChildren(...a){this.children=a}querySelector(){return new Node()}toggleAttribute(k,v){this.flags[k]=v}hasAttribute(){return false}setAttribute(){}getBoundingClientRect(){return null}}
const nodes={},$=id=>nodes[id]??=new Node(),G={gameCheck,makings:globalThis.makings},rang=[],fear=[]
let clock=0,festive=true
const at=[0,0],s={walk:true,body:0,third:false,walkDistance:3.75,tilt:.1,yaw:0,lat:0,lon:0,east:0,north:0,time:0}
const ground={footing:()=>0,elevation:()=>0,waterDepth:()=>0,solidHit:()=>0,treeNear:(x,y,r)=>r>3,memory:{buffer:new ArrayBuffer(64)}}
const env={s,species,ac:null,audio:false,room:null,started:true,paused:false,panel:'',$,notify(){},R:1,
 alpine:{local:()=>[...at],height:()=>0,hydro:()=>ground},trail:{selected:1,select(i){this.selected=i}},things:{sweep:()=>null,clear:()=>true},
 chartMove:(q,x,y)=>{at[0]+=x;at[1]+=y},setGeo(){},
 physicalBodies:{pull:1,gravity:()=>9.81,bed:()=>0},skyRules:{calm:false,shown:null,set(q,k,v){this.calm=v},show(h){this.shown=h}},
 performance:{now:()=>clock},setInterval:()=>1,clearInterval(){},getComputedStyle:()=>({visibility:'visible'}),document:{hidden:false,createElement:()=>new Node(),getElementById:$,body:{classList:{contains:()=>false}}}}
Object.assign(G,{physicalBodies:env.physicalBodies,gameSounds:{play:n=>rang.push(n)},nerves:{set:n=>fear.push(n),clear:()=>fear.push(null),draw(){}},
 gameScreen:{dress(){},offer(){},bars(){},press(){},ask(){},key:()=>true,clear(){}},wildRules:{set(){},charisma(){},reset(){},rally(){}},gameBlasts:{clear(){}}})
const code=['signals','game-list','game-cast','way-arrow','games'].map(file).join('\n').replaceAll('globalThis.','G.').replace(/^const /gm,'var ')
const scope={...env,G,get festive(){return festive},set festive(v){festive=v}}
const {games}=Function('W','with(W){'+code+'\nreturn {games:G.games}}')(new Proxy(scope,{has:(t,k)=>k in t||k==='signals',get:(t,k)=>k==='signals'?G.signals:t[k],set:(t,k,v)=>{if(k==='signals')G.signals=v;else t[k]=v;return true}}))
const beat=(n=1)=>{for(let i=0;i<n;i++){clock+=200;for(let k=0;k<12;k++)games.frame(1/60);games.step()}}
const of=k=>games.cast?.actors.find(a=>a.kind===k),go=a=>{at[0]=a.p[0];at[1]=a.p[1]},v=()=>games.active.vars
const spots=['stump','stones','cart','well','scarecrow','tent','signpost','chair']
const back=()=>assert.deepEqual([env.skyRules.shown,festive,env.skyRules.calm,games.laws??null,fear.at(-1)],[null,true,false,null,null],'the day, the holiday and a clear head come back')
// Away from him for as long as he runs.
const run=()=>{for(let i=0;i<200&&games.active?.section==='search'&&v().hunt;i++){const w=of('withy'),d=Math.hypot(at[0]-w.p[0],at[1]-w.p[1])||1;at[0]+=(at[0]-w.p[0])/d*1.16;at[1]+=(at[1]-w.p[1])/d*1.16;s.yaw=Math.atan2(at[0]-w.p[0],at[1]-w.p[1]);beat()}}
for(const mode of ['dusk','night']){
 assert(games.start('withy',mode));assert.deepEqual([env.skyRules.shown,festive,env.skyRules.calm,games.laws.top],[0,false,true,5.8]);beat(5)
 assert(!of('withy'),'nobody there before the first page')
 for(const [i,k] of spots.entries()){
  // Not looking at him: while he is seen, he stays where he is.
  // The test jumps from page to page, and must not pass through him.
  if(of('withy'))games.cast.act([{bring:'withy',at:'here',ring:[24,28],away:'player'}],{at:of(k).p});go(of(k));for(let n=0;n<5;n++){const w=of('withy');if(w)s.yaw=Math.atan2(at[0]-w.p[0],at[1]-w.p[1]);beat()}
  assert(games.key('KeyY',false));beat();assert.equal(v().score,i+1,k);assert(of(k+'Bare'))
  if([2,4,6].includes(i)){assert(v().hunt>0,'a chase after page '+(i+1));run();assert.equal(games.active.section,'search',mode+': who runs away gets away');assert.equal(v().hunt,0)}
 }
 assert.equal(games.active.section,'flee');const gate=of('open');assert(gate&&!of('shut'))
 for(let i=0;i<400&&!games.active.over;i++){const d=Math.hypot(gate.p[0]-at[0],gate.p[1]-at[1])||1,n=Math.min(d,1.16);at[0]+=(gate.p[0]-at[0])/d*n;at[1]+=(gate.p[1]-at[1])/d*n;beat()}
 assert.equal(games.active.over.title,'You got away',mode);back();games.stop();at[0]=at[1]=0
 for(const n of ['paper','growl','creak','gate'])assert(rang.includes(n),n)
}
// Who stops and lets him come is caught, and so is who stares.
assert(games.start('withy','night'));beat(5)
for(const k of spots.slice(0,3)){go(of(k));beat(5);games.key('KeyY',false);beat()}
for(let i=0;i<90&&!games.active.over;i++)beat();assert.equal(games.active.over.title,'He has you');assert(rang.includes('shriek'));back();games.stop();at[0]=at[1]=0
assert(games.start('withy','dusk'));beat(5);go(of('stump'));beat(5);games.key('KeyY',false);beat()
beat(110);assert(rang.includes('snap'),'a twig snaps when he has moved')
for(let i=0;i<150&&!games.active.over;i++){if(v().dread<100){games.cast.act([{bring:'withy',at:'player',ring:[8,9]}],{});const w=of('withy');s.yaw=Math.atan2(w.p[0]-at[0],w.p[1]-at[1]);s.tilt=0}beat()}
assert.equal(games.active.over.title,'He has you');assert(Math.max(...fear)===1);back();games.stop()
// Leaving in the middle puts everything back too.
assert(games.start('withy','dusk'));beat(3);games.stop();back()
console.log('Being seen, stalked, chased and caught, sounds by name and Mister Withy passed')
