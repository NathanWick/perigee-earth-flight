// Games with sections, buttons, questions, a camera, laws of their own and
// explosions: the rules by themselves, the parts in motion, and a whole farm
// and a battle played through the referee against a stand-in screen.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {species as listed} from '../worker/species.js'
const file=n=>read('public/'+n+'.js','utf8'),species=listed(file('wild'))
Function(file('makings'))();Function(file('elbow-room'))();Function(file('frames'))();Function(file('warmth'))()
for(const n of ['effects','weighing','game-check','game-list'])Function(file(n))()
const {gameList,gameCheck}=globalThis,named=id=>JSON.parse(JSON.stringify(gameList.find(g=>g.id===id)))
const gameRun=Function(file('games').split('// The referee')[0]+'return gameRun')()
const createCast=Function(file('game-cast')+'\nreturn createCast')()

// ---- One section at a time answers, and a question stops the clock.
{
 const g={vars:{score:0,coins:20,n:0},minutes:1,show:[['A','{n}']],results:[{title:'End',text:''}],
  sections:{
   field:{show:[['Coins','{coins}']],acts:[{id:'dig',name:'Dig {n}'},{id:'rich',name:'Rich',if:{coins:{min:99}}}],rules:[{on:'act',when:{value:'dig'},add:{n:1}},{on:'act',when:{value:'shop'},go:'shop'}]},
   shop:{end:[{if:{coins:{max:0}}}],rules:[{on:'chosen',when:{value:'buy'},add:{coins:-10},more:true},{on:'chosen',when:{value:'bye'},go:'field'},
    {on:['entered','chosen'],ask:{text:'{coins} left',choices:[{say:'Buy',value:'buy',if:{coins:{min:10}}},{say:'Bye',value:'bye'}]}}]}},
  rules:[{on:'entered',add:{score:1}}]}
 const r=gameRun(g,null);assert.equal(r.part,'field');assert.deepEqual(r.open()[0],{text:'',go:'field'});assert.equal(r.vars.score,1)
 assert.deepEqual([r.acts.map(a=>a.id),r.lines],[['dig'],[['Coins','20']]])
 r.hear('act',{value:'dig'});assert.equal(r.vars.n,1)
 const said=r.hear('act',{value:'shop'});assert(said.some(o=>o.go==='shop')&&said.some(o=>o.ask));assert.equal(r.asking.text,'20 left')
 assert.deepEqual(r.lines,[['A','1']],'what a section leaves out is the game\'s')
 r.pass(30);assert.equal(r.left,60,'the clock waits for the answer')
 r.hear('act',{value:'dig'});assert.equal(r.vars.n,1,'the rules of a closed section are silent')
 r.answer(0);assert.equal(r.vars.coins,10);assert.equal(r.asking.choices.length,2);r.answer(5);assert(r.asking,'only a real choice counts')
 r.answer(1);assert.deepEqual([r.part,r.asking],['field',null]);r.pass(30);assert.equal(r.left,30)
 r.hear('act',{value:'shop'});r.answer(0);assert(r.over,'a section may end the game')
 // Two sections that throw the player back and forth don't hang.
 const loop=gameRun({vars:{},minutes:1,show:[],results:[{title:'',text:''}],sections:{a:{rules:[{on:'entered',go:'b'}]},b:{rules:[{on:'entered',go:'a'}]}}},null)
 assert(loop.open().length<20)
}

// ---- States, priorities, laws and explosions.
const flat=(more={})=>({floor:()=>0,gravity:()=>9.81,player:()=>({p:[0,0,1],v:[0,0,0],yaw:0}),fits:()=>true,...more})
const play=(kinds,rows,world={},rules=[],more={})=>{
 const heard=[],scene={kinds,rules,place:rows,...more};let run
 const cast=createCast(scene,flat(world),(n,f)=>{heard.push([n,f]);run.hear(n,f)},7)
 run=gameRun({vars:{score:0},minutes:9,scene,show:[],results:[{title:'',text:''}]},null,{act:cast.act,count:cast.count,now:()=>cast.clock});cast.begin(run)
 return {cast,heard,run,go:s=>{for(let i=0;i<s*60;i++)cast.step()},of:k=>cast.actors.filter(a=>a.kind===k)}
}
{
 const {cast,heard,go,of}=play({seed:{name:'Seed',look:'crate',fixed:true,grows:{into:'plant',after:2}},plant:{name:'Plant',look:'rock',tags:['green'],fixed:true,hp:3}},[{kind:'seed',at:[0,5],count:3}])
 go(1);assert.equal(of('seed').length,3);const [first]=cast.actors;go(1.5);assert.equal(of('plant').length,3)
 assert.equal(cast.actors[0],first,'the same thing in its next state');assert.equal(first.hp,3);assert.equal(heard.filter(h=>h[0]==='grown').length,3)
 cast.act([{all:'green',to:{kind:'seed'}}],{});assert.equal(of('seed').length,3)
}
{
 const {cast,go,of}=play({wolf:{name:'Wolf',look:'crate',hover:1,speed:4,mind:[{seek:'bait'}]},bait:{name:'Bait',look:'rock',fixed:true,solid:false}},[{kind:'wolf',at:[0,0]},{kind:'bait',at:[0,60]}])
 const [w]=of('wolf');go(2);assert(w.v[1]>2);cast.act([{urge:'wolf',to:{flee:'bait'},for:2}],{});go(1);assert(w.v[1]<0,'a new priority goes above the others');go(4);assert(w.v[1]>2,'and is gone after its time')
 const sent=[];const wild=play({x:{name:'X',look:'rock',fixed:true}},[{kind:'x',at:[0,9],name:'here'}],{animals:{able:()=>true,rally:(n,at)=>(sent.push([n,at&&at.slice(0,2)]),true)}})
 wild.cast.act([{urge:'Grey wolf',to:{seek:'x'},for:3}],{});assert.deepEqual(sent,[['Grey wolf',[0,9]]]);wild.go(4);assert.deepEqual(sent[1],['Grey wolf',null],'and is taken back')
}
{
 const seen=[],{cast,heard,go,of}=play({pin:{name:'Pin',look:'crate',hp:5,kg:5,hover:1},wall:{name:'Wall',look:'rock',hp:50,fixed:true}},[{kind:'pin',at:[0,4]},{kind:'pin',at:[0,7]},{kind:'pin',at:[0,40]},{kind:'wall',at:[3,2]}],{blast:(p,size)=>seen.push(size)})
 cast.act([{size:9,harm:6,push:10,blast:'here',spares:'wall'}],{at:[0,3,1]});cast.settle()
 assert.deepEqual(seen,[9]);assert(of('pin').length===3);go(.1);assert.equal(of('pin').length,2,'the near one fell, the far one stands')
 const far=of('pin').find(a=>a.p[1]>30);assert.equal(far.hp,5);assert.equal(of('wall')[0].hp,50)
 assert(heard.some(([n,f])=>n==='hurt'&&f.who[0]==='player'&&f.lost>0),'the player hears of it, the rules decide');assert(heard.some(([n,f])=>n==='blast'&&f.value===9))
 for(let i=0;i<30;i++)cast.act([{blast:'here',size:2}],{at:[0,0,0]});assert.equal(cast.stats.refused['too many blasts'],18+0)
}
{
 const drop=laws=>{const {go,of}=play({ball:{name:'Ball',look:'bolt',r:.2,weight:1,bounce:0,bound:false}},[{kind:'ball',at:[0,5,30]}],{laws:()=>laws});go(1);return of('ball')[0]}
 const free=drop(null),wind=drop({wind:[4,0]}),thick=drop({drag:2});assert(Math.abs(wind.p[0]-free.p[0])>1.5);assert(thick.p[2]>free.p[2]+1)
}

// ---- What the check says of them.
{
 const wrong=(id,change,words)=>{const g=named(id);change(g);const found=gameCheck.check(g,species);assert(found.some(p=>words.test(p)),words+' not in '+JSON.stringify(found))}
 for(const id of ['farm','lodge','siege'])assert.deepEqual(gameCheck.check(named(id),species),[],id)
 wrong('farm',g=>g.begin='barn',/no section "barn"/)
 wrong('farm',g=>g.sections.fields.rules[1].go='barn',/no section "barn"/)
 wrong('farm',g=>delete g.narrator.controls,/acts need controls without roam/)
 wrong('farm',g=>g.sections.fields.controls={roam:true},/acts need controls without roam/)
 wrong('farm',g=>g.sections.fields.acts[0].near='goat',/nothing in this game is called "goat"/)
 wrong('farm',g=>g.view={from:'above',distance:9},/tilt of -20/)
 wrong('farm',g=>g.screen.bars[0].color='red',/must look like/)
 wrong('farm',g=>g.screen.html='<b>',/unknown field html/)
 wrong('farm',g=>g.sections.fields.rules[0].ask.choices=[{say:'x',value:1,if:{day:1}}],/one choice must have no if/)
 wrong('farm',g=>g.view.lens=5,/lens/)
 wrong('farm',g=>g.scene.player.look='nobody',/nobody in scene.people is called "nobody"/)
 wrong('farm',g=>g.sections.fields.rules[0].ask.face='nobody',/nobody in scene.people is called "nobody"/)
 wrong('farm',g=>g.scene.kinds.daisies.plant.of='Weed',/plant\.of/)
 wrong('farm',g=>g.sections.fields.acts[0].tool='chainsaw',/tool/)
 wrong('farm',g=>g.world.month=13,/month/)
 wrong('farm',g=>g.scene.kinds.bed.grows={into:'tree',after:1},/no kind "tree"/)
 wrong('siege',g=>g.scene.rules[1].do=[{blast:'who',size:500}],/size.*1 to 150/)
 wrong('siege',g=>g.physics={gravity:0},/gravity.*0\.05 to 4/)
 wrong('siege',g=>g.rules[0].do=[{urge:'Grey wolf',to:{go:'home'}}],/real animal can only be sent/)
 wrong('siege',g=>g.rules[0].do=[{urge:'Yeti',to:{seek:'player'}}],/nobody is called "Yeti"/)
}

// ---- A whole game through the referee.
class Node{constructor(){this.children=[];this.dataset={};this.style={setProperty(){},removeProperty(){}};this.hidden=true}append(...a){this.children.push(...a)}replaceChildren(...a){this.children=a}querySelector(){return new Node()}toggleAttribute(){}hasAttribute(){return false}setAttribute(){}getBoundingClientRect(){return null}}
const nodes={},$=id=>nodes[id]??=new Node(),notes=[],G={gameCheck,makings:globalThis.makings,physicalBodies:null},shown={acts:[],ask:null,dress:null}
let clock=0
const at=[0,0],s={walk:true,body:0,third:false,walkDistance:3.75,tilt:.1,yaw:0,lat:0,lon:0,east:0,north:0,time:0}
const ground={footing:()=>0,elevation:()=>0,waterDepth:()=>0,solidHit:()=>0,memory:{buffer:new ArrayBuffer(64)}}
const env={s,species,ac:null,audio:false,room:null,started:true,paused:false,panel:'',$,notify:t=>notes.push(t),R:1,
 alpine:{local:()=>[...at],height:()=>0,hydro:()=>ground},trail:{selected:1,select(i){this.selected=i}},things:{sweep:()=>null},
 chartMove:(q,x,y)=>{at[0]+=x;at[1]+=y},setGeo:(q,lat,lon,yaw)=>{q.lat=lat;q.lon=lon;q.yaw=yaw},
 physicalBodies:{pull:1,gravity:()=>9.81,bed:()=>0},skyRules:{calm:false,show(h){shown.hour=h},set(q,k,v,remote){assert.equal(remote,true,'the sky is never saved');this.calm=v}},
 performance:{now:()=>clock},setInterval:()=>1,clearInterval(){},getComputedStyle:()=>({visibility:'visible'}),document:{hidden:false,createElement:()=>new Node(),getElementById:$,body:{classList:{contains:()=>false}}}}
G.physicalBodies=env.physicalBodies
// The season is staged for the eye, and a costume is only lent.
env.skyTime={utc:Date.UTC(2026,11,25,3),stage(ms){shown.day=ms}}
env.characters={lend(q){(shown.looks||=[]).push(q);return shown.looks.length},giveBack(){},redress(){},dressUp(slot){shown.costume=slot}}
env.spawnLife={scale:()=>1};env.plants={kinds:gameCheck.greens.map(name=>({name}))};env.cropList=[['Corn'],['Turnip']]
env.vantage=G.vantage={zoom(v){shown.lens=v},clear(){shown.lens=0},sit(){},step(){},say(){}}
G.gameScreen={dress:v=>shown.dress=v,offer:l=>shown.acts=l.map(a=>a.name),bars(){},press(){},ask(q,done){shown.ask=q;shown.done=done},key:()=>true,clear(){shown.cleared=true;shown.ask=null}}
const rules=[];G.wildRules={set:(...a)=>rules.push(a),charisma(){},reset:()=>rules.push('reset'),rally(){}};G.gameBlasts={add(){shown.blasts=(shown.blasts||0)+1},clear(){}}
const code=['signals','game-list','game-cast','way-arrow','games'].map(file).join('\n').replaceAll('globalThis.','G.').replace(/^const /gm,'var ')
const {signals,games}=Function('W','with(W){'+code+'\nreturn {signals:G.signals,games:G.games}}')(new Proxy({...env,G},{has:(t,k)=>k in t||k==='signals',get:(t,k)=>k==='signals'?G.signals:k in env?env[k]:t[k]}))
const beat=(n=1)=>{for(let i=0;i<n;i++){clock+=200;for(let k=0;k<12;k++)games.frame(1/60);games.step()}}
const step=q=>{games.pen(q)},answer=v=>shown.done(shown.ask.choices.findIndex(c=>c.value===v)),key=k=>{assert(games.key(k,false),k);beat()}
{
 const before=JSON.stringify([s.third,s.walkDistance,s.tilt])
 assert(games.start('farm','week'));assert.match(shown.ask.text,/new farmer/)
 assert.deepEqual([env.skyRules.calm,rules[0]],[true,['*',{count:0}]]);assert(shown.dress.bare)
 assert.deepEqual(games.rein(s,{side:1,forward:1,boost:true}).forward,0,'nobody walks off in the middle of a talk')
 assert.equal(new Date(shown.day).toISOString(),'2026-05-18T10:00:00.000Z','a farm in spring, whatever the date');assert.equal(shown.hour,10,'and in the morning light');assert.equal(env.skyTime.utc,Date.UTC(2026,11,25,3),'the clock of the world is left alone')
 assert.deepEqual([shown.looks[shown.costume-1].hat,shown.lens],['brim',36]);assert(games.centred)
 answer('start');step(s);assert.deepEqual([s.third,s.walkDistance,s.tilt.toFixed(2)],[true,8,'0.65'])
 // A save in the middle keeps the world as it was before.
 const kept=games.before(s);assert.deepEqual([kept.third,kept.walkDistance,kept.tilt],[false,3.75,.1]);assert.equal(games.before({}),null)
 assert.equal(games.swing(s,.4),0,'the picture never turns');assert(games.key('KeyV',false));assert(!games.key('KeyW',false))
 s.north=2;for(let i=0;i<40;i++)step(s);assert(Math.abs(s.walkOrbit)<.01);s.north=0;s.east=2;for(let i=0;i<40;i++)step(s);assert(Math.abs(s.walkOrbit+Math.PI/2)<.01,'the body turns to where it walks');s.east=0
 // Up to the plots: till, sow, water and sleep twice.
 const plot=games.cast.actors.find(a=>a.kind==='soil');at[0]=plot.p[0];at[1]=plot.p[1];beat()
 assert.equal(shown.acts[0],'Till');key('KeyY');assert.equal(plot.kind,'bed');{const c=new Float32Array(256);games.wield(c,{});assert.deepEqual([c[248],c[250]],[15,-1],'a hoe in the hands')}
 assert.equal(shown.acts[0],'Sow turnips · 6');key('KeyY');assert.equal(plot.kind,'turnip0');{const c=new Float32Array(256);games.wield(c,{});assert.equal(c[250],1,'turnip seeds in the hand')}beat(2);key('KeyY');assert.equal(plot.kind,'turnip0wet')
 const engine={memory:{buffer:new ArrayBuffer(12000)},guestPlants:()=>0},rows=new Float32Array(engine.memory.buffer);games.plantOut(engine);assert.deepEqual([rows[0],rows[7]],[games.plants().length,games.plants()[0].kind],'the engine hears of the plants, too')
 s.time+=1;for(let i=0;i<30;i++){s.time+=.1;games.plants()}const small=games.plants().find(q=>q.kind===gameCheck.greens.indexOf('Turnip'));assert(small.grown>.05&&small.grown<.08)
 assert.equal(games.active.vars.energy,21)
 const house=games.cast.actors.find(a=>a.kind==='cottage'),wagon=games.cast.actors.find(a=>a.kind==='wagon'),to=o=>{at[0]=o.p[0];at[1]=o.p[1];beat(12)}
 to(house);assert.deepEqual(shown.acts,['Sleep until morning']);key('KeyY');assert.equal(plot.kind,'turnip1');assert.deepEqual([games.active.vars.day,games.active.vars.energy],[2,24])
 to(plot);assert(games.primary(),'a click is the first button');beat();assert.equal(plot.kind,'turnip1wet');to(house);key('KeyY');assert.equal(plot.kind,'turnip')
 to(plot);const pressed=Array(16).fill(false);pressed[0]=true;assert.equal(games.pad(pressed),false);assert.equal(pressed[0],false,'the button is used up');beat();assert.equal(games.active.vars.load,16);for(let i=0;i<9;i++){s.time+=2;const c=new Float32Array(256);games.wield(c,{});if(i)assert.equal(c[248],0,'the hands are free again')}
 to(wagon);key('KeyY');assert.equal(games.active.section,'wagon');answer('sell');assert.equal(games.active.vars.score,16);assert(shown.ask);answer('bye');assert.equal(games.active.section,'fields')
 // Left alone, every day still passes and the week ends.
 for(let i=0;i<5000&&!games.active.over;i++)beat()
 assert.equal(games.active.over.title,'The season is over');assert.deepEqual([env.skyRules.calm,shown.cleared],[false,true])
 assert.equal(JSON.stringify([s.third,s.walkDistance,s.tilt]),before,'the view comes back');games.stop();games.plantOut(engine);assert.equal(rows[0],0);assert.equal(shown.hour,null);assert.deepEqual([shown.day,shown.costume,shown.lens??0,games.plants()],[null,0,0,[]],'and so do the season, the clothes, the lens and the ground');assert.equal(rules.at(-1),'reset')
}
{
 assert(games.start('siege','moon'));assert.equal(games.laws.gravity,.35);assert.equal(env.physicalBodies.pull,.35);assert.equal(s.third,false)
 beat(30);assert(games.active.vars.enemies>=9);games.key('KeyY');beat(12);assert.equal(shown.blasts,1,'a grenade goes off');games.key('KeyR');beat(60);assert(shown.blasts>2,'and so do the bombs, until the wave is beaten')
 for(let i=0;i<400&&!shown.ask&&!games.active.over;i++){for(const a of games.cast.actors)if(a.tags.includes('enemy'))a.hp=0;games.cast.act([{all:'enemy',to:{hp:1}}],{});for(const a of games.cast.actors.filter(a=>a.tags.includes('enemy')))games.shot(a,[0,1,0],800);beat()}
 assert.match(shown.ask.text,/wave 2/);const left=games.active.vars.grenades;answer('grenades');assert.equal(games.active.vars.grenades,left+8)
 beat(5);assert.equal(games.active.vars.wave,2);assert(games.active.vars.enemies>8)
 for(let i=0;i<4000&&!games.active.over;i++){if(shown.ask)answer('mend');beat()}
 assert(games.active.over,'an army that nobody stops wins');games.stop();assert.equal(env.physicalBodies.pull,1);assert.equal(games.laws,null)
}
console.log('Sections, buttons, questions, views, laws, priorities and explosions passed')
