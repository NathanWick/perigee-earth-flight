// Games are data on top of the world. Plays every game's rules on their own,
// the referee against a stand-in screen, and the real rifle in the real
// engine. A game may watch and count. It must never change the world.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const file=n=>read('public/'+n+'.js','utf8')
Function(file('makings'))();Function(file('elbow-room'))()
const load=(names,give,env={})=>Function(...Object.keys(env),names.map(file).join('\n').replaceAll('globalThis.','G.')+'\nreturn {'+give+'}')(...Object.values(env))
const species=['Red deer','Elk','Bison','Red fox']
const quiet=console.warn

// Signals: silent worlds do no work, a broken listener harms nobody.
{
 const G={},{createSignals,odometer}=load(['signals'],'createSignals,odometer',{G,species})
 const bus=createSignals();let worked=0,heard=[]
 bus.report('animal',()=>{worked++;return {}})
 assert.equal(worked,0,'no fact is built without a listener')
 console.warn=()=>{};bus.on('animal',()=>{throw Error('broken')});console.warn=quiet
 const off=bus.on('animal',f=>heard.push(f))
 console.warn=()=>{};bus.report('animal',()=>{worked++;return {a:1}});console.warn=quiet
 assert.deepEqual([worked,heard],[1,[{a:1}]])
 off();assert(bus.live('animal'))
 let at=[0,0],by='foot';const meter=odometer(()=>at,()=>by)
 assert(!meter.read(.2));at=[3,4];assert.deepEqual(meter.read(.2),{metres:5,by:'foot'})
 at=[9000,0];assert(!meter.read(.2),'fast travel is not distance')
 by='vehicle';at=[9010,0];assert(!meter.read(.2),'getting in is not distance')
 at=[9012,0];assert.deepEqual(meter.read(.2),{metres:2,by:'vehicle'})
}

const gameRun=Function(file('games').split('// The referee')[0]+'return gameRun')()
const {gameList}=load(['game-list'],'gameList',{G:{}})
const named=id=>gameList.find(g=>g.id===id),play=(id,mode)=>gameRun(named(id),named(id).modes.find(m=>m.id===mode))
// Every game is plain data, so it can be stored, sent or edited later.
assert.deepEqual(JSON.parse(JSON.stringify(gameList)),gameList)
assert.equal(new Set(gameList.map(g=>g.id)).size,gameList.length)
for(const g of gameList)for(const mode of g.modes){
 const run=gameRun(g,mode)
 assert(run.left>0&&g.results.at(-1).if===undefined,'a game ends and always has a result')
 // Text only names things that exist.
 const known=new Set([...Object.keys(g.vars),...Object.keys(g.scene?.measures||{}),'left','gain','time','gave','got','good','label','mass','points','species','other','otherWorth','worth']),both=k=>[...g[k]||[],...mode[k]||[],...g.scene?.[k]||[]]
 assert(both('show').length)
 for(const t of [...both('show').map(r=>r[1]),...both('rules').map(r=>r.say||''),...both('results').map(r=>r.text)])for(const [,k] of t.matchAll(/\{(\w+)\}/g))assert(known.has(k),g.id+' names '+k)
}

const kill=(o={})=>({outcome:'killed',by:'player',pet:false,sex:'male',stage:'adult',points:0,horn:0,mass:0,label:'Animal',...o})
{
 const h=play('hunt','five')
 const [a]=h.hear('animal',kill({points:14,mass:200,label:'Red deer stag, 7 by 7'}))
 assert.equal(h.vars.score,180);assert.equal(a.text,'Red deer stag, 7 by 7 · 200 kg · +180')
 const small=play('hunt','five');small.hear('animal',kill({points:4,mass:120}))
 assert(small.vars.score<h.vars.score/2,'a bigger buck is worth more')
 assert.equal(h.hear('animal',kill({sex:'female',points:0}))[0].text,'Animal · Female · −50')
 h.hear('animal',kill({stage:'young',sex:'female'}))
 assert.equal(h.vars.score,55,'one penalty for a young female');assert.equal(h.vars.mistakes,2)
 // Reindeer cows carry antlers. They are still females.
 h.hear('animal',kill({sex:'female',points:9}));assert.equal(h.vars.score,5)
 for(const f of [kill({by:'other',sex:'female'}),kill({outcome:'hurt',points:9}),kill({pet:true,sex:'female'}),kill({sex:'both'}),kill()])h.hear('animal',f)
 assert.equal(h.vars.score,5,'wounds, other hunters, pets and snails change nothing');assert.equal(h.vars.bucks,1)
 h.hear('travel',{metres:500,by:'foot'});assert.equal(h.vars.score,5)
 h.hear('animal',kill({horn:.8,trophy:80,mass:4200}));assert.equal(h.vars.score,85,'horned males score against their own kind')
 h.pass(299);assert(!h.over);assert.equal(h.clock(),'0:01');h.pass(2)
 assert.equal(h.over.text,'Score 85. Bucks: 2, best 14 antler points. Mistakes: 3')
 h.hear('animal',kill({points:20}));assert.equal(h.vars.score,85,'nothing counts after the end')
 const none=play('hunt','ten');none.pass(601);assert.match(none.over.text,/No bucks/)
 const t=play('hunt','trophy');t.hear('animal',kill({points:9}));assert(!t.over)
 t.pass(100);t.hear('animal',kill({points:11,mass:100}));assert.equal(t.over.title,'Trophy taken');assert.match(t.over.text,/^11 .*Score 220, with 8:20/)
 const miss=play('hunt','trophy');miss.pass(601);assert.equal(miss.over.title,'No trophy this time')
}
{
 const d=play('dash','two')
 for(let i=0;i<25;i++)d.hear('travel',{metres:10,by:i%2?'foot':'vehicle'})
 d.hear('travel',{metres:900,by:'wings'})
 assert.deepEqual([d.vars.score,d.vars.hundreds],[20,2]);d.hear('travel',{metres:150,by:'foot'});assert.equal(d.vars.score,40)
 d.pass(120);assert.equal(d.over.text,'Score 40. You covered 400 m')
}
// Quick hits count more, trouble ends that, medals and advice follow.
{
 const base={name:'x',vars:{score:0,hp:3},rules:[{on:'pop',add:{score:10},say:'{gain}'},{on:'ow',add:{hp:-1},tone:'bad',say:'Ow'},{on:'more',time:5,say:'{time} more'}],results:[{title:'End',text:'{score}'}],minutes:1}
 const g=gameRun({...base,chain:{seconds:3,most:3},medals:[50,100],nudge:{after:10,say:['a','b']}},null),gain=l=>l.find(o=>o.gain!==undefined&&!o.text)
 assert.deepEqual([0,1,2,3].map(()=>g.hear('pop',{at:[1,2,3]})).map(l=>[l[0].text,gain(l).gain,gain(l).times]),[['+10',10,1],['+20',20,2],['+30',30,3],['+30',30,3]])
 assert.equal(g.vars.score,90);assert.equal(g.chain.n,3);assert.deepEqual(g.next,['Silver',100])
 g.pass(4);assert.equal(g.chain,null);assert.equal(gain(g.hear('pop',{})).times,1);assert.equal(g.next,null)
 g.hear('pop',{});assert(gain(g.hear('ow',{})).bad);assert.equal(gain(g.hear('pop',{})).times,1,'a blow ends the row')
 const left=g.left;assert.equal(g.hear('more',{})[0].text,'5 more');assert.equal(g.left,left+5)
 assert.deepEqual([g.pass(9),g.pass(2)[0].text,g.pass(5),g.pass(6)[0].text],[[],'a',[],'b'])
 g.pass(99);assert.equal(g.over.medal,'Silver');assert.deepEqual(g.pass(1),[])
 const plain=gameRun({...base,minutes:undefined},null);plain.hear('more',{});assert.equal(plain.left,Infinity,'no clock, nothing to stretch');plain.hear('pop',{});plain.hear('pop',{});assert.equal(plain.vars.score,20)
}
// Nathan's third example needs no new code, only a signal and data.
{
 const boats=gameRun({vars:{score:0,own:0},rules:[{on:'vehicle',when:{outcome:'destroyed',kind:'boat',owner:'rival'},add:{score:1}},{on:'vehicle',when:{owner:'me'},add:{own:1}}],end:[{if:{score:{min:3}}}],results:[{title:'Won'}]})
 for(let i=0;i<3;i++)boats.hear('vehicle',{outcome:'destroyed',kind:'boat',owner:'rival'})
 assert.equal(boats.over.title,'Won');assert.equal(boats.left,Infinity)
}

// The referee, with a stand-in screen.
{
 class Node{constructor(){this.dataset={};this.attrs={};this.children=[];this.hidden=true;this.textContent=''}
  querySelector(q){return (this.found??={})[q]??=new Node()} append(...a){this.children.push(...a)} replaceChildren(...a){this.children=a}
  toggleAttribute(k,v){this.attrs[k]=v} setAttribute(k,v){this.attrs[k]=v} close(){}}
 const nodes={},notes=[],env={G:{},now:0,dial:null,timers:0}
 const $=id=>nodes[id]??=new Node(),picked=[]
 const world={get effects(){return env.G.effects},G:env.G,species,s:{walk:true,body:0},alpine:{local:()=>[env.x||0,0],height:()=>0,hydro:()=>({})},R:1,room:null,paused:false,panel:'',started:true,mobileDisplay:false,
  pad:{using:true,legend:t=>t},trail:{selected:-1,select(i){picked.push(i)}},itemDial:{show:o=>env.dial=o},menu(){},notify:t=>notes.push(t),sound(){},
  performance:{now:()=>env.now},setInterval:()=>{env.timers++;return 1},clearInterval(){env.timers=0},getComputedStyle:()=>({visibility:'visible'}),
  document:{hidden:false,createElement:()=>new Node(),getElementById:$,body:{classList:{contains:()=>false}}}}
 // `s` and the other globals change during play, as in the game.
 const code=['signals','effects','game-check','game-list','game-cast','way-arrow','games'].map(file).join('\n').replaceAll('globalThis.','G.')
 const {signals,games}=Function('W','with(W){'+code.replace(/^const /gm,'var ')+'\nreturn {signals:G.signals,games:G.games}}')(new Proxy(world,{has:(t,k)=>k in t||k==='signals'||k==='$',get:(t,k)=>k==='signals'?env.G.signals:k==='$'?$:t[k]}))
 const beat=(n=1)=>{for(let i=0;i<n;i++){env.now+=1000;for(let k=0;k<4;k++)games.frame(.25);games.step()}}
 assert(!signals.live('animal')&&!signals.live('travel')&&!games.active&&!env.timers,'nothing runs without a game')
 const before=JSON.stringify(world.s)
 games.open()
 assert.deepEqual(env.dial.items.map(i=>i.name),['Built-in games','Flying in games · Off'])
 assert.deepEqual(env.dial.items[0].children.map(i=>i.name),['Hush','Little Twister','Outrun the Mountain','Skyhook','Mister Withy','Moonberry farm',"Hunter's lodge",'Tin war','Timed hunt','Rival camps','Rock storm','Glim march','Glim cannon','Wolf raid','Market day','Gate run','Distance dash'])
 env.dial.items[0].children.find(i=>i.name==='Timed hunt').children[0].choose()
 assert.equal(games.active.id,'hunt');assert.deepEqual(picked,[4],'the hunt hands over the rifle');assert(!nodes.gameCard.hidden)
 signals.report('animal',kill({points:10,mass:100}))
 beat(10);assert.equal(games.active.vars.score,120);assert.equal(+games.active.left.toFixed(6),290)
 world.paused=true;beat(50);assert.equal(+games.active.left.toFixed(6),290,'a pause stops the clock');world.paused=false
 games.open();assert.deepEqual(env.dial.items.map(i=>i.name).slice(0,2),['Leave game','Start over'])
 env.dial.items[0].choose()
 assert(!games.active&&nodes.gameCard.hidden&&!signals.live('animal')&&!env.timers,'leaving clears everything')
 games.start('dash','two');beat();for(let i=0;i<30;i++){env.x=(env.x||0)+10;beat()}
 assert.equal(games.active.vars.score,30);beat(100)
 assert.equal(games.active.over.title,'Time is up');assert(!signals.live('travel'));beat(25);assert(!games.active,'the result clears itself')
 // Settings and the dial can begin it again, also after its card is gone.
 games.settings();assert(!nodes.restartGame.hidden);assert.equal(nodes.restartGame.textContent,'Play again');assert.match(nodes.gameStatus.textContent,/^Last played: Distance dash/)
 games.open();assert.equal(env.dial.items[0].name,'Play again')
 nodes.restartGame.onclick();assert.equal(games.active.id,'dash');assert.equal(games.active.mode,'two');beat(30)
 games.settings();assert.equal(nodes.restartGame.textContent,'Start over');assert.match(nodes.gameStatus.textContent,/^Playing /)
 {const left=games.active.left;nodes.restartGame.onclick();assert(games.active.left>left,'the clock starts again')}
 games.stop()
 games.start('dash','two');world.room='camp';beat();assert(!games.active,'another world ends the game');world.room=null
 world.s.body=1;assert.equal(games.start('hunt'),false);assert.match(notes.at(-1),/Earth/);world.s.body=0
 assert.equal(JSON.stringify(world.s),before,'a game only watches')

 // A field and fewer controls, and all of it back at the end.
 const at={x:40,y:7};world.alpine.local=()=>[at.x,at.y];world.chartMove=(s,x,y)=>{at.x+=x;at.y+=y};world.setGeo=(s,lat,lon,yaw)=>{at.x=lon;at.y=lat;s.yaw=yaw};world.physicalBodies={gravity:()=>9.81,bed:()=>0};world.canvas=null
 const hill=(x,y)=>Math.max(0,.2*(y-30));world.alpine.hydro=()=>({footing:hill,elevation:hill,waterDepth:()=>0,solidHit:()=>0})
 const q=world.s;Object.assign(q,{yaw:2,tilt:0,lat:7,lon:40});world.trail.select=i=>{if(games.allows('tools'))world.trail.selected=i};world.trail.selected=1
 const push={side:1,forward:1,lift:1,boost:true}
 assert.equal(games.rein(q,push),push,'no game, no limits');assert.equal(games.swing(q,.3),.3)
 q.rover={};assert.equal(games.start('march','three'),false,'not from a car');q.rover=null
 assert(games.start('march','three'));assert(Math.cos(q.yaw)>.9,'it faces the hill');assert.equal(world.trail.selected,4)
 const heading=q.yaw,foot={...at};assert.deepEqual([games.rein(q,push).side,games.rein(q,push).forward,games.rein(q,push).lift,games.rein(q,push).boost],[1,0,0,true])
 assert.equal(games.swing(q,.7),0,'it faces forward');assert(!games.allows('jump')&&games.allows('use')&&games.mutes('KeyZ')&&!games.mutes('KeyA')&&games.bars('buggy')&&!games.bars('games'))
 world.trail.select(2);assert.equal(world.trail.selected,4,'the tool stays')
 q.tilt=-1.5;games.pen(q);assert(Math.abs(q.tilt+50*Math.PI/180)<1e-9)
 at.x+=Math.cos(heading)*27;at.y-=Math.sin(heading)*27;games.pen(q);assert(Math.abs(Math.hypot(at.x-foot.x,at.y-foot.y)-23)<1e-6,'the edge holds')
 games.stop();assert.deepEqual([at.x,at.y,q.yaw,q.tilt,world.trail.selected],[40,7,2,0,1],'everything comes back')
 assert.equal(games.rein(q,push),push);assert(games.allows('jump')&&!games.mutes('KeyZ')&&!games.bars('buggy'))
 // The suit stays on the ground in every game, with controls or without,
 // unless the game is made for it or the player turns it on.
 {
  const up={side:1,forward:1,lift:1},wing=(more={})=>Object.assign(q,{wings:true,gliding:false,landLatch:false,swim:false,riding:null,plunge:false},more)
  wing();assert(games.mayFly);assert.equal(games.rein(q,up),up,'outside a game nothing changes');assert(!q.gliding&&!games.bars('wings'))
  games.start('dash','two');assert(!games.mayFly&&games.bars('wings'))
  assert.equal(games.rein(q,up).lift,0);assert(q.wings&&q.gliding&&q.landLatch,'whoever is in the air comes down')
  wing({swim:true});games.rein(q,up);assert(!q.wings,'and swims in water')
  for(const o of [{riding:{air:true}},{plunge:true}]){wing(o);assert.equal(games.rein(q,up).lift,1);assert(!q.gliding,'a flying animal and a slam are left alone')}
  wing();games.open();env.dial.items.at(-1).choose();assert.equal(env.dial.items.at(-1).name,'Flying in games · On');assert.equal(nodes.gameFlight.attrs['aria-pressed'],'true')
  assert(games.mayFly&&!games.bars('wings'));assert.equal(games.rein(q,up).lift,1);assert(!q.gliding)
  nodes.gameFlight.onclick();assert(!games.mayFly);games.stop();assert(games.mayFly)
  env.G.simWorld='x';assert(!games.mayFly,'nor in a simulation before it begins');delete env.G.simWorld
  world.gameCheck=env.G.gameCheck;const made=(id,more)=>({...JSON.parse(JSON.stringify(games.list.find(g=>g.id==='dash'))),id,...more})
  assert.deepEqual(games.bring([made('soar',{fly:true}),made('walk',{narrator:{controls:{side:true,forward:true,jump:true}}})]),['soar','walk'])
  games.start('soar');assert(games.mayFly);games.stop()
  // With controls: flying is no way out of the game once it is allowed.
  Object.assign(q,{wings:false,gliding:false});assert(games.start('walk'));assert(games.mutes('Digit0')&&games.bars('wings'))
  nodes.gameFlight.onclick();assert(!games.mutes('Digit0')&&!games.bars('wings')&&games.bars('buggy'))
  wing();beat();assert(games.active&&!games.active.over);assert.equal(games.rein(q,up).lift,1)
  nodes.gameFlight.onclick();games.rein(q,up);beat();assert(games.active&&q.gliding,'coming down is no way out either');games.stop()
  for(const k of ['wings','gliding','landLatch','swim','riding','plunge'])delete q[k]
 }
 // Taken elsewhere, or into a car: the game ends and does not pull back.
 for(const go of [()=>at.x+=900,()=>q.rover={}]){
  games.start('march','three');beat();assert(games.active);go();games.pen(q);const x=at.x;beat();assert(!games.active);assert.equal(at.x,x);assert(games.allows('jump'));q.rover=null
 }

 // Axe, pick and sword ask whatever they meet for its material and name, the
 // way things.js and camp.js do. Something of a game without one froze the
 // whole picture.
 const {materials}=Function('globalThis',file('kinds')+'\nreturn globalThis.kinds')({})
 world.gameCheck=env.G.gameCheck;world.species=[...species,'Grey wolf'];world.spawnLife={scale:()=>1};at.x=0;at.y=0
 for(const [id,mode,look,material] of [['raid','pack','Grey wolf','flesh'],['storm',undefined,'rock','stone']]){
  assert(games.start(id,mode),id);let met=0
  for(const a of games.cast.actors)if(a.def.look===look||a.def.beast!==undefined){
   const hit=games.aimed([a.p[0],a.p[1]-a.r-2,a.p[2]],[0,1,0],3)
   assert(hit?.actor,id);assert.equal(hit.material,material);assert(materials[hit.material]&&hit.name);assert.equal(games.madeOf(hit.actor.def),material);met++
  }
  assert(met,id+' has something to hit');games.stop()
 }
 // A mistake in one frame is reported, and the next frame still comes.
 const flight=file('flight'),from=flight.indexOf('function loop(timestamp)'),frames=[]
 const loop=Function('requestAnimationFrame','tick','let wakeTimer=0,padTimer=0,submitted=false,lastTime=0,paused=false;const pad={using:false};'+flight.slice(from,flight.indexOf('\n}',from)+2)+';return loop')(f=>frames.push(f),()=>{throw Error('broken frame')})
 assert.throws(()=>loop(16),/broken frame/);assert.equal(frames.length,1,'the picture goes on')
}
console.log('Rules, clock, results, referee and clean exit passed')

// The real rifle, in the real engine, with and without a listener.
{
 const {m}=await import('./earth-fixture.mjs')
 const c=new Float32Array(m.memory.buffer,m.config(),256)
 const stub=()=>({children:[],setAttribute(){},after(){},append(b){this.children.push(b);els[b.id]=b},querySelector(){return stub()},showModal(){},close(){},style:{},firstChild:{style:{}},lastChild:{}})
 const els={},$=id=>els[id]??=stub()
 const lib=['effects','physics','universe','wild','signals','lives','weighing','natures','decide','kinds','things','herd','traffic','characters','marksman','jobs','trail'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
  .replace('return {flush:save,attach','return {flush:save,hurt,crash,readAnimals,attach')
 const reserves=read('public/reserves.js','utf8').split('function reservePoint')[0]
 Function('m','c','$','document','localStorage','assert','const trials={sound:true,fear:true,falls:true},heard={},room="",H=1080;const liveWorld={on(k,f){heard[k]=f},post(a){heard[a[0]]?.(a,{mine:true,age:0,time:s.time})},now:()=>s.time};'+reserves+lib+`
let s=home(),panel='',joined=false,forge={enabled:false},audio=false,paused=false
const fieldcraft={lit:false,reward(){},swish(){}}
function notify(){}
function menu(v){paused=v}
const alpine={local:p=>[(p.lon-HOME_LON)*R*Math.cos(HOME_LAT),(p.lat-HOME_LAT)*R],height:()=>c[21],scout(i){m.scout(i,s.time);return c.slice(150,162)}}
trail.attach(m,c);trail.select(4);m.terrainBands();m.enableWalkTrees()
const x=0,y=-3600
for(let i=0;i<6;i++){
 s.time+=1/30;s.lat=HOME_LAT+y/R;s.lon=HOME_LON+x/(R*Math.cos(HOME_LAT))
 const p=view(s);c.set([x,y,1.72,s.time,0,0,1.235,...p.basis.flat(),0]);c[20]=c[128]=1;c[21]=m.walkHeight(x,y)
 trail.frame(p,x,y);m.prepareFrame(1920,1080,2,0);m.visualPass(1)
}
const heardFacts=[],near=trail.readAnimals()
assert(near.length>3)
const hit=o=>{for(let i=0;i<40&&!heardFacts.some(f=>f.id===o.id&&f.outcome==='killed');i++)trail.hurt(o,true,0,true,0)}
for(let i=0;i<9;i++)trail.hurt(near[0],true,0,true,0)
const off=signals.on('animal',f=>heardFacts.push(f))
hit(near[0]);assert.equal(heardFacts.length,0,'a dead animal is not reported again')
hit(near[1])
const last=heardFacts.at(-1)
assert.equal(heardFacts.filter(f=>f.outcome==='killed').length,1)
assert.deepEqual([last.id,last.species,last.cause,last.by,last.pet],[near[1].id,species[near[1].type],'rifle','player',false])
assert(['male','female','both'].includes(last.sex)&&last.mass>=0&&Number.isFinite(last.points)&&last.label)
assert.deepEqual(animalTraits({id:last.id,type:last.type,scale:near[1].k}),animalTraits({id:last.id,type:last.type,scale:near[1].k}),'the same animal reads the same')
trail.crash(near[2],3,0,0,true)
assert.deepEqual([heardFacts.at(-1).outcome,heardFacts.at(-1).cause,heardFacts.at(-1).by],['injured','vehicle','other'])
off()
`)(m,c,$,{createElement:stub,body:stub(),addEventListener(){},querySelector:()=>stub()},{getItem:()=>null,setItem(){}},assert)
 console.log('The rifle reports each animal once')
}
