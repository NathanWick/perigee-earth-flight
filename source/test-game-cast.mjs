// Games with actors: everything that can go wrong when things meet, spawn,
// carry and end at the same moment. Runs the shared parts without a world.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const file=n=>read('public/'+n+'.js','utf8')
Function(file('makings'))();Function(file('elbow-room'))();Function(file('frames'))();Function(file('warmth'))();Function(file('effects'))();Function(file('weighing'))()
const {createCast,narration,gameRun,gameList}=Function(file('game-cast')+file('game-list')+file('games').split('// The referee')[0]+'return {createCast,narration,gameRun,gameList}')()
// A flat world and one game on it.
function stage(game,mode,o={}){
 const player={p:[0,0,1],v:[0,0,0],yaw:0},heard=[],world={floor:()=>0,gravity:()=>9.81,player:()=>player,sweep:o.sweep,...o.world}
 let run;const cast=createCast(game.scene||{},world,(name,f)=>{heard.push([name,f]);run.hear(name,f)},o.seed??7,narration(game,mode))
 run=gameRun(game,mode,{act:cast.act,count:cast.count,owns:cast.owns,now:()=>cast.clock})
 if(!o.empty)cast.begin(run)
 const go=seconds=>{for(let i=0;i<Math.round(seconds*60);i++){cast.step();run.hear('beat',{seconds:1/60})}}
 const outside=(name,f)=>{run.hear(name,cast.outside(f));cast.settle()}
 return {cast,run,player,heard,go,outside,of:kind=>cast.actors.filter(a=>a.kind===kind&&!a.gone),count:name=>heard.filter(h=>h[0]===name).length}
}
const named=id=>gameList.find(g=>g.id===id),mode=(g,id)=>g.modes.find(m=>m.id===id)
const kill=(o={})=>({outcome:'killed',by:'player',pet:false,sex:'male',stage:'adult',points:12,horn:0,mass:150,label:'Red deer stag',at:[0,30,0],...o})
const game=(scene,rules=[],vars={score:0})=>({vars,rules,scene:{kinds:{},...scene},results:[{title:'End',text:''}]})

// The same world with two goals. Only the rows that say what counts differ.
{
 const g=named('camps')
 const a=stage(g,mode(g,'bucks')),b=stage(g,mode(g,'supply'))
 for(const t of [a,b])t.outside('animal',kill())
 assert.equal(a.run.vars.score,150);assert.equal(b.run.vars.score,0,'a hunt is worth nothing when only food counts')
 assert.equal(b.of('food').length,2,'the deer leaves two');assert.equal(a.of('food').length,2,'in both, because the world is the same')
 b.outside('animal',kill({outcome:'hurt'}));assert.equal(b.of('food').length,2,'a wound leaves nothing')
 // Pick both up, carry them home.
 b.go(.5);b.player.p=[...b.of('food')[0].p];b.go(.1);b.player.p=b.of('food').find(f=>!f.holder)?.p.slice()||b.player.p;b.go(.6)
 assert.equal(b.cast.you.held.length,2);assert.equal(b.count('taken'),2)
 b.player.p=[7,16,1];b.go(.1)
 assert.deepEqual([b.run.vars.score,b.run.vars.stored,b.cast.you.held.length],[50,2,0])
 b.go(2);assert.equal(b.run.vars.stored,2,'standing in the camp pays once')
 // Look back from the score to the shot.
 const paid=b.run.trace.filter(t=>t.score===25);assert.equal(paid.length,2)
 const by=n=>b.run.trace.find(t=>t.event===n);assert.equal(by(paid[0].cause).name,'touch')
 // A truck that rams the drone ends it, and it comes back later.
 const d=b.of('drone')[0];b.outside('touch',{who:['vehicle','buggy'],what:d.tags,whatId:d.id,speed:12,push:4000,by:'player'})
 assert.equal(b.of('drone').length,0);b.go(31);assert.equal(b.of('drone').length,1)
 // The rival takes what is left and is paid by its own rule.
 b.outside('animal',kill({at:[-30,60,0]}));b.go(30)
 assert(b.run.vars.rival>=1,'the drone brings one home');assert.equal(b.run.vars.stored,2)
}
// Two after one crate in the same moment: one gets it.
{
 const t=stage(game({player:{holds:1,tags:['taker']},kinds:{crate:{r:.5,carried:true},other:{tags:['taker'],holds:1,r:.5}},
  rules:[{on:'touch',when:{who:'taker',what:'crate',free:true,room:true},do:[{take:'what'}]}]}),null,{empty:true})
 t.cast.make('crate',{p:[0,0,1]});t.cast.make('other',{p:[.2,0,1]});t.go(.1)
 assert.equal(t.count('taken'),1);assert.equal(t.cast.you.held.length+t.of('other')[0].held.length,1)
 // Whoever carries it is lost, the crate is not.
 const o=t.of('other')[0];if(o.held.length){t.cast.act([{remove:'what'}],{actors:{what:o}});t.go(.1);assert.equal(t.of('crate').length,1)}
}
// Two shots at once: one end, one reward. The second flies on.
{
 const t=stage(game({kinds:{shot:{r:.1,damage:5,by:'player'},jar:{r:.5,hp:5,worth:10,kg:5}},
  rules:[{on:'touch',when:{who:'shot',what:'jar'},do:[{harm:'what',by:'damage'},{remove:'who'}]}]},
  [{on:'ended',when:{who:'jar',by:'player'},add:{score:'worth'}}]),null,{empty:true})
 t.player.p=[50,50,1];t.cast.make('jar',{p:[0,0,2]})
 for(const x of [-9,9])t.cast.make('shot',{p:[x,0,2],v:[Math.sign(-x)*300,0,0]})
 t.go(.2);assert.equal(t.run.vars.score,10);assert.equal(t.heard.filter(([n,f])=>n==='ended'&&f.who.includes('jar')).length,1)
 assert.equal(t.of('shot').length,1)
 assert(t.heard.some(([n,f])=>n==='touch'&&Math.abs(f.speed-300)<1),'5 m a step, and nothing was skipped')
}
// Health decides what a hit means.
{
 const g=game({kinds:{deer:{r:.5,hp:60,kg:80}},round:40,rules:[{on:'touch',when:{who:'round'},do:[{harm:'what',by:'damage'}]},{on:'hurt',when:{who:'deer'},do:[{change:'who',to:{mind:[{flee:'player',speed:6}]}}]}]})
 const t=stage(g,null,{empty:true}),deer=t.cast.make('deer',{p:[5,0,.5]})
 const hit=t.cast.ray([0,0,.5],[1,0,0],50);assert.equal(hit.actor,deer);assert(Math.abs(hit.d-4.5)<1e-9)
 t.cast.shot(deer,[1,0,0],700);assert.equal(deer.hp,20);assert.equal(t.count('ended'),0)
 assert(Math.abs(deer.v[0]-.0097*700/80)<1e-9,'the round passes on its momentum')
 t.go(2);assert(deer.p[0]>10,'it runs');t.cast.shot(deer,[1,0,0],700);t.cast.shot(deer,[1,0,0],700)
 assert.equal(t.count('ended'),1)
}
// A rock storm is the same parts with other data.
{
 const g=named('storm'),t=stage(g,g.modes[0]);t.player.p=[0,0,-40]
 assert.equal(t.of('big').length,4);assert.equal(t.run.vars.rocks,0);t.go(.05);assert.equal(t.run.vars.rocks,4)
 const rock=t.of('big')[0],sum=k=>[0,1,2].map(i=>t.of(k).reduce((n,a)=>n+a.kg*a.v[i],0))
 for(const r of t.of('big'))if(r!==rock)r.p=[r.p[0],r.p[1],500+100*r.id]
 rock.w=[0,0,0];const before=rock.v.map(n=>n*rock.kg)
 t.cast.act([{harm:'what',by:9}],{by:'player',actors:{what:rock}});t.cast.settle();t.cast.act([],{})
 assert.equal(t.of('mid').length,2);assert(sum('mid').every((n,i)=>Math.abs(n-before[i])<1e-6),'the halves move on together as the whole did')
 assert.equal(t.run.vars.score,20)
 // A bolt from the trigger breaks a fragment.
 const mid=t.of('mid')[0];mid.v=[0,0,0];mid.mind=null;mid.p=[20,0,10]
 t.outside('fire',{by:'player',at:[0,0,10],ray:[1,0,0]});t.outside('fire',{by:'player',at:[0,0,10],ray:[1,0,0]})
 assert.equal(t.of('bolt').length,1,'the trigger has its own pace');t.go(.3)
 assert.equal(t.of('small').length,2);assert.equal(t.run.vars.score,120,'the second in a row counts twice')
 // Clearing them all brings a bigger wave.
 for(let i=0;i<9;i++){for(const a of [...t.cast.actors])if(a.tags.includes('rock'))t.cast.act([{harm:'what',by:9}],{by:'player',actors:{what:a}});t.cast.settle();if(t.run.vars.wave>1)break}
 assert.deepEqual([t.run.vars.wave,t.run.vars.next,t.run.vars.rocks],[2,5,5],'rocks on their way count')
 t.go(2.1);assert.equal(t.of('big').length,5)
 // A rock costs one shield, then there is a moment to recover.
 for(const r of t.of('big')){r.mind=null;r.v=[0,0,0]}
 const [p,q]=t.of('big');t.player.p=[...p.p];t.go(.1);t.player.p=[...q.p];t.go(.1);assert.equal(t.run.vars.shields,2)
 t.go(2);t.player.p=[0,0,-40];t.go(.2)
 for(let i=0;i<2;i++){t.player.p=[...p.p];t.go(.1);t.player.p=[0,0,-40];t.go(1.6)}
 assert.equal(t.run.over.title,'Shields gone')
}
// A rule that feeds itself stays within bounds, and says so.
{
 const t=stage(game({most:90,kinds:{cell:{r:.1,hp:1,life:.2,passes:['cell']}},rules:[{on:'ended',when:{who:'cell'},do:[{spawn:'cell',count:5,at:'who',spread:1}]}]}),null,{empty:true})
 t.cast.make('cell',{p:[0,0,9]});const from=performance.now();t.go(6);const ms=(performance.now()-from)/360
 const q=t.cast.stats;assert(q.peak<=90);assert(q.refused.crowded>0||q.refused.busy>0);assert(q.refused['too deep']>0);assert.equal(q.actors,0,'and it dies out')
 console.log('Runaway spawning: '+q.made+' made, most at once '+q.peak+', refused '+JSON.stringify(q.refused)+', '+ms.toFixed(3)+' ms a step')
}
// Something that is to return later does so where it belongs.
{
 const g=game({kinds:{guard:{r:.5,hp:1}},place:[{kind:'guard',at:[3,9]}],rules:[{on:'ended',when:{who:'guard'},do:[{spawn:'guard',at:'home',after:30}]}]})
 const t=stage(g),first=t.of('guard')[0].id;t.of('guard')[0].p=[40,40,0];t.cast.act([{remove:'what'}],{actors:{what:t.of('guard')[0]}});t.cast.settle()
 t.player.p=[9000,0,1];t.go(29.8);assert.equal(t.of('guard').length,0);t.go(.4)
 const again=t.of('guard')[0];assert(again.id!==first);assert.deepEqual(again.p.slice(0,2),[3,9])
}
// Many at once, timed. And the same seed plays the same way.
{
 const g=game({kinds:{ball:{r:.5,bounce:1,hp:9}},bounds:{radius:40,low:1,high:30,edge:'wrap'},place:[{kind:'ball',count:110,ring:[0,40],up:[2,28],speed:9}]})
 const a=stage(g),b=stage(g);const from=performance.now();a.go(5);const ms=(performance.now()-from)/300;b.go(5)
 assert.deepEqual(a.cast.actors.map(q=>q.p),b.cast.actors.map(q=>q.p));assert(ms<4)
 console.log('110 moving: '+ms.toFixed(3)+' ms a step, '+a.cast.stats.pairs+' pairs compared, '+a.count('touch')+' contacts in 5 s')
}
// A crowd takes turns to shoot at the player, on a beat, with no new code.
{
 const t=stage(game({kinds:{raider:{r:1,fixed:true,team:'raiders'},spit:{r:.2,life:3,passes:['raider']}},place:[{kind:'raider',count:6,ring:[20,30],up:[10,20]}],
  rules:[{on:'beat',every:{seconds:1.5},do:[{spawn:'spit',any:'raider',aim:'player',speed:30,keep:['team','credit']}]},{on:'touch',when:{who:'spit',what:'player',friendly:false},do:[{remove:'who'}]}]},
  [{on:'touch',when:{who:'spit',what:'player'},add:{score:-1}}]))
 t.go(10);assert(t.count('touch')>=4&&t.run.vars.score<=-4,'their shots arrive')
}
// A solid is not passed through.
{
 const t=stage(game({kinds:{ball:{r:.5,bounce:1}}}),null,{empty:true,sweep:(a,b,r)=>a[0]<10-r&&b[0]>=10-r?{t:(10-r-a[0])/(b[0]-a[0]),nx:-1,ny:0}:null})
 const o=t.cast.make('ball',{p:[0,0,5],v:[60,0,0]});t.go(.4);assert(o.p[0]<10&&o.v[0]===-60)
}
// The narrator. A made-up countryside answers for the wild animals.
const country=(o={})=>{
 const list=[];let n=0
 return {list,seen:o.seen||(()=>false),animals:{able:()=>!o.shared,
  put(name,fits,x,y,roll){
   if(o.lake?.(x,y))return null
   for(let i=0;i<200;i++){const q={sex:roll()<.4?'male':'female',points:Math.floor(roll()*16),stage:'adult',mass:150,label:name};if(q.sex==='female')q.points=0
    if(fits(q)){const h={id:++n,name,p:[x,y,0],alive:true,traits:q};list.push(h);return h}}
   return null},
  look:h=>h.left?null:h,leave(h){h.left=true}}}
}
{
 const g=named('hunt'),w=country(),t=stage(g,mode(g,'five'),{world:w}),bucks=()=>w.list.filter(h=>h.alive&&!h.left&&h.traits.sex==='male')
 assert.equal(bucks().length,10,'ten bucks to begin with');assert(bucks().every(h=>h.traits.points>=2&&Math.hypot(...h.p)<=200&&Math.hypot(...h.p)>=50))
 const corners=new Set(bucks().map(h=>Math.floor((Math.atan2(h.p[1],h.p[0])+Math.PI)/(Math.PI/2))));assert(corners.size>=3,'on every side')
 // One is taken. After a while another arrives, once, and the card says so.
 bucks()[0].alive=false;t.go(5);assert.equal(bucks().length,9);t.go(20);assert.equal(bucks().length,10);t.go(60);assert.equal(bucks().length,10,'never more than asked for')
 assert.equal(t.heard.filter(([n,f])=>n==='placed'&&f.again).length,1)
 // All of them at once: they come back a few at a time.
 for(const h of bucks())h.alive=false;t.go(30);assert.equal(bucks().length,10)
 // Walk far away: the old ones are let go and new ones are near.
 t.player.p=[3000,0,1];t.go(8);assert.equal(bucks().length,10);assert(bucks().every(h=>Math.hypot(h.p[0]-3000,h.p[1])<=200));assert.equal(w.list.filter(h=>!h.left&&h.alive).length,13)
 t.cast.leave();assert(w.list.every(h=>h.left||!h.alive),'all leave with the game')
 const big=country();stage(g,mode(g,'trophy'),{world:big});assert.equal(big.list.filter(h=>h.name==='Elk'&&h.traits.points>=10).length>=2,true)
}
// The way to go. The hunt points to the nearest buck it brought and stays with
// it, the camp game to whatever comes next, the raid to who is at the camp.
{
 const lead=(t,old)=>t.cast.leads(t.run.guide,t.run.all,old),far=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
 const g=named('hunt'),w=country(),t=stage(g,mode(g,'five'),{world:w}),bucks=()=>w.list.filter(h=>h.alive&&h.traits.sex==='male').sort((a,b)=>far(a.p,t.player.p)-far(b.p,t.player.p))
 const [first,second]=bucks();let now=lead(t);assert.equal(now.length,1);assert.deepEqual(now[0].at().slice(0,2),first.p.slice(0,2))
 second.p=[first.p[0]*.9,first.p[1]*.9,0];now=lead(t,now);assert.deepEqual(now[0].at().slice(0,2),first.p.slice(0,2),'a little nearer is not enough')
 first.alive=false;assert.equal(now[0].at(),null);now=lead(t,now);assert.deepEqual(now[0].at().slice(0,2),second.p.slice(0,2))
 const big=country(),h=stage(g,mode(g,'trophy'),{world:big}),aim=lead(h)[0].at();assert(big.list.find(q=>far(q.p,aim)<.01).traits.points>=10)
 const c=named('camps'),b=stage(c,mode(c,'supply'),{world:country()}),says=()=>lead(b).map(q=>q.row.say)
 assert.deepEqual(says(),['Deer']);b.outside('animal',kill());b.go(.5);assert.deepEqual(says(),['Food'])
 b.player.p=[...b.of('food')[0].p];b.go(.6);for(const f of b.of('food'))if(!f.holder)b.cast.act([{remove:'what'}],{actors:{what:f}})
 b.go(.1);assert.deepEqual(says(),['Your camp']);assert.deepEqual(lead(b)[0].at().slice(0,2),b.of('camp')[0].p.slice(0,2),'home, not the rival')
 const r=named('raid'),k=stage(r,mode(r,'dozen')),reds=lead(k);assert.equal(reds.filter(q=>q.row.edge).length,3);assert.equal(reds.length,4)
}
// Who gives what: whole or not at all, nothing appears or vanishes in a plain
// sale, and whatever is left over lands with someone.
{
 const {deal,holder}=makings,a=holder({coins:10},{bread:2}),b=holder({bread:9,coins:0}),all=()=>JSON.stringify([a.has,b.has])
 const sale={who:{gives:{coins:4}},what:{gives:{bread:1},left:{thanks:1}}}
 assert(deal(sale,a,b).ok);assert.deepEqual([a.has,b.has],[{coins:6,bread:1},{bread:8,coins:4,thanks:1}])
 let before=all();assert.deepEqual(deal(sale,a,b,2),{ok:false,why:'short',side:'who',good:'coins'});assert.equal(all(),before,'nothing half done')
 assert(deal(sale,a,b).ok);a.has.coins=99;before=all();assert.equal(deal(sale,a,b).why,'full');assert.equal(all(),before)
 for(const n of [-1,NaN,Infinity])assert.equal(deal(sale,a,b,n).why,'amount');assert.equal(all(),before)
 const meal={who:{gives:{hay:1}},what:{gets:{strength:3},left:{dung:1}}},cow=holder(),farmer=holder({hay:1})
 assert(deal(meal,farmer,cow).ok);assert.deepEqual(cow.has,{strength:3,dung:1},'hay becomes strength, and something is left')
 const theft={part:true,what:{gives:{coins:50}}},wolf=holder({},{coins:20}),rich=holder({coins:30});assert(deal(theft,wolf,rich).ok);assert.deepEqual([wolf.has.coins,rich.has.coins],[20,10],'full pockets leave the rest')
 assert.equal(deal(theft,holder(),holder()).why,'nothing')
 // A vampire takes three and keeps two. The third is gone. The last drops are
 // shared the same way, and a full vampire takes no more than it can hold.
 const drain={part:true,what:{gives:{life:3},lost:{life:1}}},vampire=holder({},{life:5}),prey=holder({life:20})
 let q=deal(drain,vampire,prey);assert.deepEqual([vampire.has.life,prey.has.life,q.lost.what.life],[2,17,1])
 deal(drain,vampire,prey);deal(drain,vampire,prey);assert.deepEqual([vampire.has.life,prey.has.life],[5,12]);assert(!deal(drain,vampire,prey).ok)
 const weak=holder({life:1});deal(drain,holder(),weak);assert.equal(weak.has.life,0)
 // What flows gives the same in one long step as in many short ones, whatever
 // it turns into, and stops when one side has no more.
 const burn={fine:true,part:true,every:1,who:{gives:{wood:4},gets:{ash:1}},what:{gets:{smoke:2}}}
 const ends=[.5,.01].map(dt=>{
  const tree=holder({wood:10}),air=holder(),book=new Map();let t=0
  for(let i=0;i<4/dt;i++){t+=dt;const n=makings.pace(burn,book,'a',t);if(n)deal(burn,tree,air,n)}
  return [tree.has.wood,tree.has.ash,air.has.smoke]
 })
 for(const e of ends)[0,2.5,5].forEach((n,i)=>assert(Math.abs(e[i]-n)<1e-6,ends.join(' and ')))
 // Counted goods wait for their turn.
 const book=new Map(),slow={every:2};assert.deepEqual([0,.5,1.9,2,2.5,4].map(t=>makings.pace(slow,book,'x',t)),[1,0,0,1,0,1])
}
// Market day, played by someone who follows the arrow. Coins only come from
// the inn, and a thief that is stopped gives back what it took.
{
 const g=named('fair'),t=stage(g,mode(g,'five'));let steps=0,ways=new Set()
 t.cast.actors.filter(a=>a.kind==='thief').forEach(a=>a.mind=null)
 while(steps++<400&&t.run.vars.score<60){const q=t.cast.leads(t.run.guide,t.run.all).find(q=>!q.row.edge);ways.add(q.row.say);t.player.p=[...q.at()];t.player.p[2]=1;t.go(.55)}
 assert(t.run.vars.score>=60,'it earns: '+JSON.stringify(t.run.vars)+[...ways]);assert.equal(ways.size>=4,true,[...ways].join())
 assert.equal(t.run.vars.coins,t.cast.you.purse.count('coins'));const had=t.run.vars.coins,thief=t.of('thief')[0]
 t.player.p=[300,300,1];t.go(.1);thief.p=[300,300.5,1];t.go(.1);assert.equal(t.run.vars.coins,Math.max(0,had-10));assert(thief.purse.count('coins')>0)
 t.cast.shot(thief,[0,1,0],700);assert.equal(t.run.vars.coins,had,'the loot comes back')
 // Without a coin the orchard still helps, so nobody is ever stuck.
 t.cast.you.purse.has.coins=0;t.cast.you.purse.has.apple=0;t.player.p=[...t.of('orchard')[0].p];t.go(3);assert(t.run.vars.apples>=2)
}
// Gates: through one, the next one stands somewhere else and the clock grows.
{
 for(const id of ['foot','wheels']){
  const g=named('gates'),t=stage(g,mode(g,id));let old
  for(let i=1;i<=12;i++){
   const [q]=t.cast.leads(t.run.guide,t.run.all);old=q.at();const left=t.run.left;t.player.p=[...old];t.go(.1)
   assert.equal(t.run.vars.gates,i);assert(t.run.left>left);assert.equal(t.cast.actors.length,1);assert(Math.hypot(...t.cast.actors[0].p.map((n,j)=>n-old[j]))>=70)
  }
  assert.equal(t.run.vars.bonus,t.run.vars.least,"it asks for more and more");t.run.pass(999);assert.match(t.run.over.text,/^12 gates/)
 }
}
// Nobody appears in sight, a lake is walked round, and friends keep nature.
{
 const g=named('hunt');let watch=false;const w=country({seen:()=>watch,lake:x=>x>0}),t=stage(g,mode(g,'five'),{world:w})
 assert(w.list.filter(h=>h.traits.sex==='male').length>=9&&w.list.every(h=>h.p[0]<=0))
 watch=true;const n=w.list.length;w.list[0].alive=false;t.go(60);assert.equal(w.list.length,n,'not while the player looks');watch=false;t.go(1);assert.equal(w.list.length,n+1)
 const shared=country({shared:true});stage(g,mode(g,'five'),{world:shared});assert.equal(shared.list.length,0)
}
// A pond near by is what the hunt is about. The deer stand round its shore,
// the arrow leads there first, and arriving is told once. Without a pond the
// deer stand around the player, as the tests above have it.
{
 const pond={x:200,y:40,level:3,radius:25},g=named('hunt')
 for(const id of ['five','trophy']){
  let asked;const w=country();w.sites={water:(x,y,range)=>{asked=range;return pond}}
  const t=stage(g,mode(g,id),{world:w}),shore=h=>Math.hypot(h.p[0]-pond.x,h.p[1]-pond.y)-pond.radius
  assert.equal(asked,280);const deer=w.list.filter(h=>h.name==='Red deer');assert.equal(deer.length,9);assert(deer.every(h=>shore(h)>=12&&shore(h)<=165),'around the water')
  const lead=()=>t.cast.leads(t.run.guide,t.run.all)[0]
  for(const h of w.list)if(Math.hypot(...h.p)<60)h.alive=false
  assert.equal(lead().row.say,'Water hole');assert.deepEqual(lead().at(),[200,40,3])
  t.player.p=[140,40,1];t.go(1);assert.equal(t.run.vars.watered,0);t.player.p=[150,40,1];t.go(1);assert.equal(t.run.vars.watered,1);assert.match(lead().row.say,/uck$/)
  t.player.p=[140,40,1];t.go(1);t.player.p=[150,40,1];t.go(1);assert.equal(t.heard.filter(([n])=>n==='reached').length,1)
  for(const h of deer)h.alive=false;t.go(60);assert(w.list.filter(h=>h.alive&&!h.left&&h.name==='Red deer').every(h=>shore(h)<=165),'and so do those who come later')
 }
}
// Pool: a cue ball and a rack of fifteen, touching but not overlapping. The
// rack is laid again when the table is clear, and nothing scores for it.
{
 const g={vars:{score:0,balls:0},scene:{kinds:{cue:{r:.028,kg:.17,fixed:true},ball:{r:.028,kg:.16,fixed:true}},tally:{balls:'ball'}},
  narrator:{setup:{start:[{kind:'cue',at:[0,1]}],rack:[{kind:'ball',rack:5,gap:.057,at:[0,2]}]}},
  rules:[{on:'ready',when:{value:'start'},do:[{setup:'rack'}]},{on:'ended',when:{who:'ball'},add:{score:1},more:true},{on:'ended',when:{who:'ball'},if:{balls:0},do:[{setup:'rack',after:2}]}],results:[{title:'',text:''}]}
 const t=stage(g);t.go(.1);const balls=t.of('ball');assert.equal(balls.length,15)
 const gaps=balls.flatMap((a,i)=>balls.slice(i+1).map(b=>Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1])));assert(Math.min(...gaps)>.056&&gaps.filter(d=>d<.058).length===30)
 for(const b of balls)t.cast.act([{remove:'what'}],{actors:{what:b}});t.cast.settle();assert.equal(t.run.vars.score,15)
 t.go(3);assert.equal(t.of('ball').length,15);t.cast.act([{setup:'rack'}],{});t.go(.1)
 assert.equal(t.of('ball').length,15,'laid again, not doubled');assert.equal(t.run.vars.score,15);assert.equal(t.of('cue').length,1)
}
// Marching in ranks. No row knows a path: it follows from keeping on, turning
// back at the edge and doing what the neighbour did.
{
 const g=named('march'),t=stage(g,mode(g,'three'),{world:{floor:(x,y)=>.2*y+Math.sin(x/9)}}),glims=()=>t.cast.actors.filter(a=>a.tags.includes('glim')&&!a.gone),at=()=>glims().map(a=>t.cast.frame.of(a.p))
 t.player.p=[0,0,2];assert.equal(glims().length,40);const first=at(),turns=[];let last=1
 for(let i=0;i<240;i++){
  t.go(.1);const way=Math.sign(glims()[0].v[0]);if(way&&way!==last){turns.push(at());last=way}
  assert(at().every(([r])=>Math.abs(r)<23.2),'nobody leaves the field')
 }
 assert(turns.length>=2,'they come back from both edges')
 const now=at(),fell=first.map((q,i)=>q[1]-now[i][1]);assert(Math.min(...fell)>=4.9&&Math.max(...fell)<=7.6,'each came nearer by whole steps');assert(new Set(fell.map(n=>Math.round(n/2.5))).size<=2)
 // Ranks hold, although each only minds its neighbours.
 for(let r=0;r<5;r++){const row=now.slice(r*8,r*8+8);for(let i=1;i<8;i++)assert(Math.abs(row[i][0]-row[i-1][0]-3.6)<1.2,'ranks hold')}
 for(const a of glims())assert(Math.abs(a.p[2]-(.2*a.p[1]+Math.sin(a.p[0]/9))-1.7-a.lift)<1,'they follow the hill')
 // The outer files fall: the rest go farther before they turn.
 const t2=stage(g,mode(g,'three')),list=()=>t2.cast.actors.filter(a=>a.tags.includes('glim')&&!a.gone);t2.player.p=[0,-50,1]
 for(const a of list())if(t2.cast.frame.of(a.p)[0]>0)t2.cast.act([{harm:'what',by:1}],{actors:{what:a},by:'player'})
 t2.cast.settle();assert.equal(list().length,20);assert.equal(t2.run.vars.score,1260,'all in a row, up to four times');assert(t2.run.vars.pace>3,'fewer are faster')
 let most=0;for(let i=0;i<120;i++){t2.go(.1);most=Math.max(most,...list().map(a=>t2.cast.frame.of(a.p)[0]))}
 assert(most>21&&t2.count('edge')>0)
 // Two bands out of each other's reach go their own ways.
 const two=stage({...g,narrator:{...g.narrator,setup:{start:[{kind:'bell',at:[15,60],move:[1,0,0]},{kind:'bell',at:[-15,60],move:[1,0,0]}]}}},mode(g,'three'));two.player.p=[0,-50,1];two.go(5.3)
 const [p,q]=two.of('bell').map(a=>Math.sign(a.v[0]));assert.equal(p,-1);assert.equal(q,1)
 // All down: the next round is laid out again, faster, and only once.
 for(const a of list()){t2.cast.act([{harm:'what',by:1}],{actors:{what:a},by:'player'});t2.cast.settle()}
 assert.equal(t2.run.vars.wave,2);assert.equal(t2.run.vars.pace,2.5);t2.go(4);assert.equal(list().length,40);assert.equal(t2.of('flag').length,6);assert.equal(t2.of('boulder').length,4)
 // One of them at the near end is the end.
 const a=list()[0],[dx,dy]=t2.cast.frame.way(0,.5);a.p=[dx,dy,1.7];a.mind=null;t2.go(.1);assert.equal(t2.run.over?.title,'The hill is theirs')
}
console.log('Contacts, carrying, spawning, credit and the games on the same parts passed')
