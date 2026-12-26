// Simulations of real events: that every record is one, that the first plays
// out as it should with and without the player, that wind takes what can't hold
// on, that nobody notices a camera, and what the tables and the API hold.
import assert from 'node:assert/strict'
import {existsSync,readFileSync as read,readdirSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {simulations,simulationsPage,parts,forget} from '../worker/simulations.js'
import {publicGames} from '../worker/public-games.js'
import {species as listed} from '../worker/species.js'
const file=n=>read('public/'+n+'.js','utf8'),species=listed(file('wild')),{gameCheck}=globalThis
Function(file('makings'))();Function(file('elbow-room'))();Function(file('frames'))();Function(file('warmth'))()
const {createCast,narration}=Function(file('game-cast')+'\nreturn {createCast,narration}')(),gameRun=Function(file('games').split('// The referee')[0]+'return gameRun')()
const copy=o=>structuredClone(o)

// ---- The records ----------------------------------------------------------
const own=Object.fromEntries(readdirSync('public/simulations').filter(n=>n.endsWith('.json')).map(n=>[n.slice(0,-5),read('public/simulations/'+n,'utf8')])),worker=read('worker/index.ts','utf8')
for(const [id,text] of Object.entries(own)){
 const g=JSON.parse(text)
 assert.match(id,/^[a-z0-9]{8}$/,id+' fits an address');assert(existsSync('public/simulations/'+id+'.webp'),id+' has a picture')
 assert.match(/const events=\{(.*)\}/.exec(worker)[1],new RegExp('\\b'+id+'\\b'),id+' is served')
 assert(g.event,id+' names what happened');assert.deepEqual(gameCheck.check({...g,id},species),[],id)
}
const tristate={...JSON.parse(own.tristate),id:'tristate'}
const problems=change=>{const g=copy(tristate);change(g);return gameCheck.check(g,species).join('\n')}
assert.equal(problems(g=>{delete g.event}),'','an ordinary game may call a storm too')
assert.match(problems(g=>{delete g.event.sources}),/sources/)
assert.match(problems(g=>{g.event.date='yesterday'}),/1925-03-18/)
assert.match(problems(g=>{g.event.sources[0].link='javascript:alert(1)'}),/https/)
assert.match(problems(g=>{g.solo=false}),/solo:true/)
assert.match(problems(g=>{g.modes[1].camera.seats[0].on='nobody'}),/nothing is called/)
assert.match(problems(g=>{g.scene.people.mother.cut='mullet'}),/cut/)
assert.match(problems(g=>{g.modes[1].acts=[{id:'a',name:'Press'}]}),/camera has no acts/)
// The looks are those of characters.js, so a person never arrives half made.
const people=file('characters')
for(const [k,list] of Object.entries({cut:gameCheck.person.cut,hat:gameCheck.person.hat,face:gameCheck.person.face}))for(const n of list)assert(new RegExp('\\b'+n+'\\b').test(people),k+' '+n+' exists')

// ---- Playing it -----------------------------------------------------------
// A flat field without a picture. The storm of this stage comes over the farm
// when the record says that it does.
const steps=5
function play(as,{storm=true,help,after,game=tristate,wind}={}){
 const mode=game.modes.find(m=>m.id===as),player={p:[0,0,1],v:[0,0,0],yaw:0},heard=[],struck=[],voiced=[],skies=[],plan=narration(game,mode),scene=copy(game.scene)
 plan.unseen=!!mode.camera
 // What games.js makes of a person or an animal: legs that carry it.
 for(const d of Object.values(scene.kinds))if(Object.hasOwn(scene.people||{},d.look))Object.assign(d,{person:1,hover:.9,r:.36,kg:60});else if(species.includes(d.look))Object.assign(d,{beast:1,hover:.5,kg:d.tags?.includes('stock')?400:15})
 const blow=()=>storm&&run.vars.t>=108&&run.vars.t<128?[60,20,14]:null
 const world={floor:()=>0,gravity:()=>9.81,player:()=>player,walk:()=>0,sound:(name,p)=>voiced.push(name),strike(o,p){struck.push({...o});return {at:p,r:300,begun:true,over:false,stop(){}}},sky:(...o)=>skies.push(o),wind:wind||blow,cut:(o,p)=>{struck.push(o);if(p)player.p=[...p,1];return true}}
 let run;const cast=createCast(scene,world,(name,f)=>{heard.push([name,f]);run.hear(name,f)},7,plan)
 run=gameRun(game,mode,{act:cast.act,count:cast.count,owns:cast.owns,now:()=>cast.clock});cast.begin(run)
 const until=t=>{while(run.vars.t<t&&!run.over)for(let i=0;i<60/steps;i++){for(let j=0;j<steps;j++)cast.step();run.hear('beat',{seconds:steps/60});after?.(steps/60);help?.({run,cast,player})}}
 return {run,cast,player,heard,struck,voiced,skies,until,one:k=>cast.actors.find(a=>a.kind===k&&!a.gone)}
}
const said=t=>t.heard.filter(h=>h[0]==='lifted').map(h=>h[1].who).flat()
// Without the player it still goes the way it went: Walter fetches Ada.
{
 const t=play('watch');t.until(3)
 assert.equal(t.struck.length,1);assert.deepEqual([t.struck[0].strike,t.struck[0].heading,t.struck[0].pace],['tornado',69,32.6])
 assert(t.one('ada')&&t.one('clover'),'everybody is on the farm');t.player.p=[...t.one('ada').p];t.until(20)
 assert(!t.heard.some(([n,f])=>['touch','stay'].includes(n)&&[f.who,f.what].flat().includes('player')),'nothing meets a camera')
 t.until(105);assert.equal(t.run.vars.saved,6,'everyone is in the cellar in time');assert.equal(t.run.vars.loose,2)
 t.until(135);const gone=said(t);for(const k of ['house','barn','washing'])assert(gone.includes(k),k+' is torn away')
 for(const k of ['ruth','will','walter','ada','biscuit','tansy'])assert(!gone.includes(k),k+' is safe below ground')
 assert(t.one('ruin')&&t.one('barnruin')&&!t.one('house'));for(const k of ['ruin','barnruin'])assert.equal(t.one(k).p[2],0,k+' lies on the ground');assert(!gone.includes('player'))
 t.until(160);assert(!t.one('ruth').holder,'they come out again');t.until(200);assert.equal(t.run.over.title,'18 March 1925')
}
// Whoever stands outside is carried off, and whoever helps saves everybody.
{
 const t=play('walk');t.until(125);assert.equal(t.run.over?.title,'The storm reached you first')
 const did=new Set(),near=(o,k,id)=>{const a=o.cast.actors.find(a=>a.kind===k&&!a.gone);if(did.has(k)||!a)return;did.add(k);o.player.p=[...a.p];o.run.hear('act',o.cast.about(a,{value:id}));o.cast.settle()}
 const b=play('walk',{help(o){const t=o.run.vars.t
  if(t===40)near(o,'clover','free');if(t===42)near(o,'duke','free');if(t===44)near(o,'tansy','call');if(t===60)near(o,'ada','call')
  if(t>=46&&t<60||t>=62&&t<85){const c=o.cast.whereIs('cellar');o.player.p=[c[0],c[1]+1,1]}
  if(t===90)near(o,'cellar','enter')}})
 b.until(200);assert.deepEqual([b.run.vars.saved,b.run.vars.loose,b.run.vars.caught],[6,2,0]);assert.equal(b.run.over.title,'Everyone answered')
}

// Apollo 11: the lander comes down along its course and stays, everything can
// be set up, and it takes off again, the same for a camera.
Function(file('courses'))()
{
 const moon={...JSON.parse(own.apollo11),id:'apollo11'},high=t=>t.one('upper')?.p[2]
 const land=play('land',{game:moon,storm:false});land.until(2);assert(high(land)>180,'it starts high up');land.until(120);assert(high(land)>5&&high(land)<30,'and is nearly down after two minutes')
 land.until(170);assert(high(land)<.5&&Math.hypot(land.one('lower').p[0],land.one('lower').p[1]+5.6)<.5,'it stands where it should');assert.equal(land.run.vars.eva,0)
 land.until(188);assert.equal(land.run.vars.eva,1,'and then come the first steps')
 const go=(o,id,kind)=>{const a=o.cast.actors.find(a=>a.kind===kind&&!a.gone);assert(a,kind+' is there');o.player.p=[a.p[0],a.p[1]+1,1];o.run.hear('act',o.cast.about(a,{value:id}));o.cast.settle()}
 const turns=[['lift','tvcase'],['tvcase','tvspot'],['lift','flagkit'],['flagkit','flagspot'],['lift','seiscase'],['seiscase','seisspot'],['lift','mirrorcase'],['mirrorcase','mirrorspot'],...Array(5).fill([['lift','rock'],['store','rockbox']]).flat()]
 let last=0;const walk=play('walk',{game:moon,storm:false,help(o){const v=o.run.vars,t=Math.round(v.t);if(t===last)return;last=t
  if(t===20)o.run.hear('act',{value:'scoop'});if(t>40&&turns.length)go(o,...turns.shift());else if(t>40&&!v.up&&!turns.length)go(o,'climb','lower')}})
 walk.until(1000);const v=walk.run.vars;assert.deepEqual([v.sample,v.tvup,v.flagup,v.seisup,v.mirrorup,v.rocks,v.tasks],[1,1,1,1,1,5,5]);assert(walk.one('aldrin'),'Aldrin came down too')
 walk.until(1030);assert(walk.one('rising').p[2]>50&&walk.one('lower').p[2]===0,'the upper half leaves, the lower half stays');assert(walk.one('fallen'),'the flag falls');walk.until(1040);assert.equal(walk.run.over.title,'Splashdown')
 const seen=play('watch',{game:moon,storm:false});seen.until(275);for(const k of ['flag','seis','mirror','armstrong','aldrin'])assert(seen.one(k),k+' is there without the player');seen.until(1040);assert.equal(seen.run.over.title,'Splashdown')
 assert.deepEqual(seen.struck.filter(q=>q.cut).map(q=>q.cut),['1969-07-21T02:56Z','1969-07-21T17:54Z'])
}

// The asteroid: whoever is below ground when the sky glows lives through it, in
// the open nobody does, and a camera sees all of it. Long ago needs an age.
{
 const old={...JSON.parse(own.kpgtanis),id:'kpgtanis'},wrong=change=>{const g=copy(old);change(g);return gameCheck.check(g,species).join('\n')}
 assert.match(wrong(g=>{delete g.event.when}),/when/);assert.match(wrong(g=>{g.event.ago=5}),/ago/);assert.match(wrong(g=>{g.modes[0].physics.eye=9}),/eye/)
 assert.match(wrong(g=>{g.rules.find(r=>r.do?.some(o=>o.sky)).do.find(o=>o.sky).sky='red'}),/c8401a/)
 const one=(o,k)=>o.cast.actors.find(a=>a.kind===k&&!a.gone),act=(o,id)=>{const a=one(o,'den');o.player.p=[a.p[0],a.p[1]+1,1];o.run.hear('act',o.cast.about(a,{value:id}));o.cast.settle()}
 const seed=o=>{const a=one(o,'seed');o.player.p=[a.p[0],a.p[1]+.5,1];o.run.hear('act',o.cast.about(a,{value:'pick'}));o.cast.settle()}
 let step=0;const hide=play('hide',{game:old,storm:false,help(o){const t=o.run.vars.t;if(step===0&&t>8){step=1;seed(o)}else if(step===1&&t>10){step=2;act(o,'store')}else if(step===2&&t>70){step=3;act(o,'in')}else if(step===3&&t>230){step=4;act(o,'leave')}}})
 hide.until(100);assert.deepEqual([hide.run.vars.seeds,hide.run.vars.held,hide.run.vars.inside],[1,0,1])
 assert.deepEqual(hide.struck.filter(q=>q.strike).map(q=>q.strike),['earthquake','earthquake']);assert(hide.skies[0][4],'the light comes from one side')
 hide.until(150);assert.equal(hide.skies.at(-1)[4],null,'and then from everywhere');assert(hide.struck.some(q=>q.strike==='tsunami'));hide.until(200);for(const k of ['rex','bill','horned'])assert(!hide.one(k),'no large dinosaur is left: '+k);assert(hide.one('burnt'))
 hide.until(235);assert(hide.one('brake')&&hide.one('duck'),'ferns and birds come back');hide.until(400);assert.equal(hide.run.over.title,'A new world')
 assert.deepEqual(hide.struck.filter(q=>q.cut).map(q=>q.cut),['2001-01-20T18:00Z','2004-05-12T15:00Z']);assert(hide.skies.at(-1)[1]<.5,'the sky clears')
 const open=play('hide',{game:old,storm:false});open.until(400);assert.equal(open.run.over.title,'The heat came too soon')
 const film=play('watch',{game:old,storm:false});film.until(400);assert.equal(film.run.over.title,'A new world')
}

// The bomb of 1953: the real wave reaches each thing when and as hard as it
// did, the house falls, the shelter holds, and who stands up is knocked down.
Function(file('shockwave'))()
const nevada={...JSON.parse(own.nevada53),id:'nevada53'}
{
 const wrong=change=>{const g=copy(nevada);change(g.modes[2].rules[0].do[0]);return gameCheck.check(g,species).join('\n')}
 assert.match(wrong(d=>{delete d.fuse}),/belong together/);assert.match(wrong(d=>{d.strike='meteor'}),/nuclear burst/)
 const cut=change=>{const g=copy(nevada);change(g.modes[2].rules.flatMap(r=>r.do||[]).find(d=>d.cut));return gameCheck.check(g,species).join('\n')}
 assert.match(cut(d=>{d.cut='1953-03-17T10:00Z'}),/later moment/);assert.match(cut(d=>{d.cut='1953-05-17T10:00Z'}),/later moment/);assert.match(cut(d=>{d.cut='soon'}),/later moment/)
 assert.match(problems(g=>{delete g.event;g.rules.push({on:'beat',wait:3,do:[{cut:'1953-03-17T14:30Z'}]})}),/needs a simulation/)
 const blast=as=>{
  shockwave.clear();let lit=false
  const set=nevada.modes.find(m=>m.id===as),t=play(as,{game:nevada,wind:(p,r)=>shockwave.passed(p[0],p[1],0,.3),after(dt){
   const q=t.struck.find(o=>o.strike);if(!q)return
   q.left??=q.fuse;q.left-=dt
   if(q.left<=0&&!lit){lit=true;q.zero=t.run.vars.t;shockwave.add({x:q.p?.[0]||0,y:q.at[1],r:350,burst:q.high})}
   shockwave.step({walk:false},dt)
  }});return t
 }
 const w=blast('watch');w.until(44);assert(w.one('house')&&w.one('tower')&&!said(w).length);w.until(47)
 assert(Math.abs(w.struck[0].zero-45)<=1,'the bomb goes off when the count is over');assert(w.one('singed')&&!w.one('tower'),'the paint burns before the wave comes')
 w.until(52);assert(w.one('wreck')&&!w.one('house')&&!w.one('singed'),'the house falls');assert(w.one('flatcar')&&w.one('lying')&&w.one('plank'));assert(w.one('shelter')&&w.one('far'),'the shelter and the second house stand')
 w.until(151);assert(w.struck.some(o=>o.cut));assert.equal(w.run.over.title,'17 March 1953')
 const up=blast('trench');up.until(75);assert.equal(up.run.vars.fell,1);up.until(151);assert.equal(up.run.over.title,'You were on your feet')
 const low=blast('trench');low.until(40);low.player.p=[...low.one('trench').p];low.run.hear('act',low.cast.about(low.one('trench'),{value:'down'}));low.cast.settle()
 low.until(58);assert.equal(low.one('trench').held.length,10,'everybody is down in time');low.until(100);assert.equal(low.run.vars.fell,0,'the trench keeps the wave off');assert(!said(low).some(k=>['sergeant','private','reporter'].includes(k)));low.until(151);assert.equal(low.run.over.title,'17 March 1953')
}

// Hiroshima: a noodle shop two kilometres away. The light comes first, the wave
// more than six seconds later, and then the glass, the front and the roof.
const august={...JSON.parse(own.aug61945),id:'aug61945'}
{
 const wrong=change=>{const g=copy(august);change(g);return gameCheck.check(g,species).join('\n')}
 assert.match(wrong(g=>{delete g.scene.town}),/needs a town/);assert.match(wrong(g=>{g.scene.kinds.old.pose='stand'}),/pose/)
 assert.match(wrong(g=>{g.scene.town.rivers.push(...Array(30).fill([[-9,9,9],[9,9,9]]))}),/town/);assert.match(wrong(g=>{delete g.event;g.scene.models.wreck.parts.length=1;g.scene.models.counter.parts.length=1}),/event/)
 assert.match(wrong(g=>{g.modes[0].rules.flatMap(r=>r.do||[]).find(d=>d.tint).tint='white'}),/#83f6c4/)
 const sit=(as,help)=>{
  shockwave.clear();let lit=0
  const t=play(as,{game:august,help,wind:(p,r)=>shockwave.passed(p[0],p[1],0,.3),after(dt){
   const q=t.struck.find(o=>o.strike);if(!q)return
   q.left??=q.fuse;q.left-=dt
   if(q.left<=0&&!lit){lit=t.run.vars.t;shockwave.add({x:0,y:q.at[1],r:350,burst:q.high})}
   shockwave.step({walk:false},dt)
  }});t.lit=()=>lit;return t
 }
 const t=sit('walk'),startPasser=[...t.one('passer').p]
 t.until(20);assert(Math.hypot(t.one('passer').p[0]-startPasser[0],t.one('passer').p[1]-startPasser[1])>5,'street passers-by walk past the shop')
 assert(t.one('student')&&t.one('old').def.pose==='eat'&&t.voiced.includes('cicada')&&t.voiced.includes('tram'),'morning street life, eating pose and sounds play')
 t.run.hear('act',t.cast.about(t.one('bowl'),{value:'eat'}));t.run.hear('act',t.cast.about(t.one('tea'),{value:'sip'}));t.run.hear('act',t.cast.about(t.one('cook'),{value:'talk'}))
 assert(!t.run.asking,'talking happens in-world without a modal menu');assert.deepEqual([t.run.vars.ate,t.run.vars.tea],[1,1],'morning actions work in the shop')
 t.until(48);assert(t.one('bomber')&&t.one('oldup')&&t.one('clerkup')&&t.one('cookup'),'plane appears and people walk out to the street')
 t.until(52);assert(t.one('chute')&&t.run.vars.warned===1,'falling object spotted and shelter warning sounds')
 t.until(62);assert.equal(t.lit(),0);assert.equal(t.cast.actors.filter(a=>a.kind==='pane'&&!a.gone).length,7)
 t.until(68);assert(Math.abs(t.lit()-64)<=1,'the light comes when the story says so');assert(t.one('olddown')&&!t.one('oldup'),'those still outside drop');assert(t.one('singed')&&!t.one('noren'),'heat singes the doorway before the wave');assert(t.one('pane'),'the glass still stands in the silence')
 t.until(73);assert(!t.one('pane')&&!t.one('front')&&!t.one('roof')&&t.one('shard')&&t.one('beam'),'the wave takes the front of the shop');assert(t.voiced.includes('shatter')&&t.voiced.includes('crash'),'breaking glass and timber are heard')
 // The front can go in the same step as its glass, so nothing that breaks may be where a sound comes from.
 assert(august.rules.flatMap(r=>r.do||[]).filter(o=>['shatter','crash'].includes(o.voice)).every(o=>['shell','what','who'].includes(o.at)),'what breaks is heard from the shop, which still stands')
 for(const [k,p] of Object.entries(august.scene.people))assert(p.trim&&p.lining,k+' would wear the yellow trim of a flight suit')
 assert(!said(t).some(k=>['cookdown','olddown','clerkdown','player'].includes(k)),'nobody is thrown about')
 t.until(82);assert(t.one('wreck')&&!t.one('shell')&&!t.one('bowl')&&t.one('ember')&&t.one('refugee'));t.until(240);assert.equal(t.run.vars.up,0);assert.match(t.run.over.text,/^You walked out/)
 const did=new Set(),b=sit('walk',({run,cast,player})=>{if(run.vars.t<86)return;const a=cast.actors.find(a=>!a.gone&&a.def.tags?.includes('down')&&!did.has(a.id));if(!a)return;did.add(a.id);player.p=[...a.p];run.hear('act',cast.about(a,{value:'lift'}));cast.settle()})
 b.until(240);assert.equal(b.run.vars.up,3,'three people are helped up');assert.match(b.run.over.text,/three others/);assert(!b.one('olddown')&&b.one('oldup'),'they stand again')
 const goneToRiver=new Set(),r=sit('walk',({run,cast,player})=>{
  if(run.vars.t<86)return
  const a=cast.actors.find(a=>!a.gone&&a.def.tags?.includes('down')&&!goneToRiver.has(a.id))
  if(a){goneToRiver.add(a.id);player.p=[...a.p];run.hear('act',cast.about(a,{value:'lift'}));cast.settle();return}
  if(run.vars.up===3&&!run.vars.river){const q=cast.whereIs('quay');if(q)player.p=[...q]}
 })
 r.until(240);assert.deepEqual([r.run.vars.up,r.run.vars.river],[3,1],'reaching the Enko River together');assert.match(r.run.over.text,/reached the Enko River together/)
 // Racing to the air-raid shelter during the 14-second warning saves the player and anyone called along.
 let called=new Set(),entered=false
 const sh=sit('walk',({run,cast,player})=>{
  if(run.vars.t>=51&&run.vars.t<62){
   const o=cast.actors.find(a=>!a.gone&&a.def.tags?.includes('out')&&!called.has(a.id))
   if(o){called.add(o.id);player.p=[...o.p];run.hear('act',cast.about(o,{value:'call'}));cast.settle();return}
   if(!entered){const s=cast.actors.find(a=>a.kind==='shelter');if(s){entered=true;player.p=[...s.p];run.hear('act',cast.about(s,{value:'enter'}));cast.settle()}}
  }
  if(run.vars.t>=84&&!run.vars.river){const q=cast.whereIs('quay');if(q)player.p=[...q]}
 })
 sh.until(68);assert.equal(sh.run.vars.inShelter,1,'player reached the air-raid shelter');assert.equal(sh.run.part,'below')
 sh.until(240);assert(sh.run.vars.sheltered>=1,'called survivors made it into the shelter');assert.equal(sh.run.vars.river,1);assert.match(sh.run.over.text,/air-raid shelter in time, and walked out to the Enko River/)
 const w=sit('watch');w.until(60);assert(w.one('chute')&&!w.run.vars.warned&&!w.run.vars.sheltered,'who only watches sees it as it was: no alarm, nobody runs')
 w.until(240);assert.match(w.run.over.text,/140,000/)
 // Only a real event may take more room than a shared game.
 const big=copy(august);big.name='x'.repeat(61000);assert.match(gameCheck.check(big,species).join(),/60,000/);delete big.event;big.name='x'.repeat(41000);assert.match(gameCheck.check(big,species).join(),/40,000/)
}

// ---- The tables and the API -----------------------------------------------
const tables=read('drizzle/0010_simulations.sql','utf8'),db=new DatabaseSync(':memory:'),asked=[]
const DB={prepare(q){return {bind(...v){return {q,v,run:async()=>{asked.push(q);return {results:db.prepare(q).all(...v)}}}}}},
 async batch(list){db.exec('BEGIN');try{for(const q of list)await q.run();db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}}}
const ask=async(path='',{method='GET',files=own,base=DB}={})=>{const r=await simulations(new Request('https://test.local/api/simulations'+path,{method}),{DB:base},tables,files,1);return [r.status,await r.json()]}
{
 const [status,all]=await ask();assert.equal(status,200);assert.equal(all.simulations.length,Object.keys(own).length)
 for(const e of all.simulations)assert.deepEqual(e.roles.map(r=>r.id),JSON.parse(own[e.id]).modes.map(m=>m.id),'the roles, in the order of the file')
 const first=all.simulations[0];assert.deepEqual([first.id,first.date],['kpgtanis',null]);assert(first.year<-65e6,'the oldest comes first')
 const [,one]=await ask('/tristate');assert.deepEqual(one.game,JSON.parse(own.tristate));assert.equal(one.open,'https://test.local/simulations/tristate')
 const rows=(await ask('/tristate/parts'))[1].parts;assert.equal(rows.length,parts(tristate).length)
 for(const kind of ['actor','moment','role','fact'])assert(rows.some(r=>r.kind===kind),kind)
 assert(rows.filter(r=>r.kind==='moment').some(r=>r.at===33&&/cellar/.test(r.name)));assert.deepEqual((await ask('/parts?kind=actor&name=Ada'))[1].parts.map(r=>r.id),['ada'])
 assert.deepEqual((await Promise.all(['/nobody12','/tristate/x','/a/b/c'].map(p=>ask(p)))).map(r=>r[0]),[404,404,404]);assert.equal((await ask('/parts?kind=x'))[0],400)
 for(const method of ['POST','PUT','DELETE'])assert.equal((await ask('/tristate',{method}))[0],405)
 assert.equal((await ask('',{base:null}))[0],503)
 // Unchanged files write nothing. A changed one replaces its rows, a file that is gone takes them along.
 const writes=()=>asked.filter(q=>/^(INSERT|DELETE)/.test(q)).length,before=writes();forget();await ask();assert.equal(writes(),before)
 const g=JSON.parse(own.tristate);g.name='Changed';delete g.scene.kinds.bale;forget();await ask('',{files:{tristate:JSON.stringify(g)}})
 assert.equal((await ask('/tristate'))[1].name,'Changed');assert.equal((await ask('/parts?kind=actor&name=Hay%20bale'))[1].parts.length,0)
 forget();assert.equal((await ask('',{files:{}}))[1].simulations.length,0);assert.equal(db.prepare('SELECT count(*) AS n FROM simulation_parts').get().n,0)
 for(const q of new Set(asked))if(/^SELECT/.test(q))for(const p of db.prepare('EXPLAIN QUERY PLAN '+q).all(...Array((q.match(/\?/g)||[]).length).fill('x')))assert(!/^SCAN/.test(p.detail)||/USING (COVERING )?INDEX/.test(p.detail),p.detail+' in '+q)
 // The open list of games doesn't take one.
 const r=await publicGames(new Request('https://test.local/api/games/check',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({game:JSON.parse(own.tristate)})}),{},'',species,'{}');assert.equal(r.status,400);assert.match(JSON.stringify(await r.json()),/game\.event/)
}
// The page has every one with its roles, facts and sources, as text.
{
 const evil=JSON.parse(own.tristate);evil.event.name='<script>"x"';const shell=read('source/simulations-page.html','utf8')
 const page=simulationsPage(shell,own);for(const part of ['simulations/tristate?as=walk','simulations/tristate?as=watch','weather.gov','18 March 1925','6 August 1945 ·','17 March 1953','66 million years ago'])assert(page.includes(part),part)
 assert(!simulationsPage(shell,{tristate:JSON.stringify(evil)}).includes('<script>"'))
}
console.log('Simulations: records, playing with and without the player, a camera nobody notices, tables, API and page passed')
