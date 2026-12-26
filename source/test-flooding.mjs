// Water inside a hull (public/flooding.js) and what games do with it: a hole
// sinks a ship by its own physics, a small one with walls between the rooms does
// not, a boat comes down on ropes and floats off, and people keep their deck.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const run=f=>(0,eval)(readFileSync(new URL('../public/'+f,import.meta.url),'utf8'))
run('flooding.js')
const liner=o=>flooding.begin({long:269,wide:28,tall:22,full:.65,line:10.5,rooms:16,walls:14,...o}),kg=10.5*.65*269*28
const sink=(w,most=6000)=>{let t=0;while(!w.sunk&&t<most){flooding.step(w,.1,kg,9.81);t+=.1}return t}
{
 const w=liner();for(let i=0;i<3000;i++)flooding.step(w,.1,kg,9.81)
 assert(Math.abs(w.line-10.5)<.05&&Math.abs(w.trim)<1e-3&&!w.share,'A whole hull lies still')
}
{
 // Six rooms open at the bow: it settles by the bow and goes down.
 const w=liner();flooding.leak(w,{at:[88,13,4],size:9,long:84})
 let last=w.line;for(let i=0;i<1000;i++)flooding.step(w,.1,kg,9.81)
 assert(w.line>last+.5&&w.trim>.005,'The bow goes down');assert(w.list>0&&w.list<.12,'It leans to the side of the hole')
 assert.equal(w.water[0],0,'The stern is still dry')
 const t=sink(w);assert(t<2000&&w.trim>.2,'It sinks, bow first')
 const slow=liner();flooding.leak(slow,{at:[88,13,4],size:3,long:84});assert(sink(slow,9000)>2*t,'A smaller hole gives more time')
}
{
 // One room open is no danger: the water stops at the level of the sea.
 const w=liner();flooding.leak(w,{at:[60,13,4],size:9});assert(sink(w,3000)>=3000,'One full room does not sink it')
 assert(w.line<12.5,'It only lies a little deeper');assert.equal(w.water.filter(n=>n>1).length,1)
}
{
 // Without walls the same hole fills everything.
 const w=liner({rooms:1});flooding.leak(w,{at:[60,13,4],size:9});assert(sink(w,9000)<9000,'Without walls it goes down')
 assert(Math.abs(w.trim)<.02)
}

// ---- In a game ------------------------------------------------------------
// The Titanic at /simulations, on a flat sea without a picture: both parts to
// the end. The player walks where a person would, up the stair and to the boats.
const file=n=>readFileSync(new URL('../public/'+n+'.js',import.meta.url),'utf8')
Object.assign(globalThis,{s:{body:0},localGravity:()=>9.81,gravityHere:()=>9.81,mix:(a,b,t)=>a+(b-a)*t})
;(0,eval)(['makings','elbow-room','frames','warmth','effects','weighing','game-check','bodies','afloat','decks','courses'].map(file).join('\n')+';globalThis.physicalBodies=physicalBodies')
const {createCast,narration}=Function(file('game-cast')+'\nreturn {createCast,narration}')(),source=file('games'),gameRun=Function(source.split('// The referee')[0]+'return gameRun')()
const carve=(0,eval)('(()=>{'+source.slice(source.indexOf(' function carve'),source.indexOf(' // One row for each solid'))+';return carve})()')
const night=JSON.parse(readFileSync(new URL('../public/simulations/titanic1.json',import.meta.url),'utf8'))
{
 const wrong=change=>{const g=structuredClone(night);change(g);return gameCheck.check({...g,id:'titanic1'},[]).join('\n')},ship=g=>g.scene.models.ship.parts
 assert.equal(wrong(()=>{}),'')
 assert.match(wrong(g=>{ship(g)[0].size=20}),/a length, a width and a depth/);assert.match(wrong(g=>{ship(g)[1].sheer=2}),/only a hull/)
 assert.match(wrong(g=>{ship(g).find(q=>q.shape==='tube').lights={color:'#ffffff'}}),/rows of windows/)
 assert.match(wrong(g=>{g.scene.kinds.ship.lamps=[[0,0,3,90]]}),/how bright/);assert.match(wrong(g=>{g.modes[0].aboard.on='berg'}),/with aboard/)
 assert.match(wrong(g=>{g.scene.kinds.first.mind=[{go:'home',steps:true}]}),/goes with seek/)
}
function play(as,help){
 const mode=night.modes.find(m=>m.id===as),player={p:[0,0,1],v:[0,0,0],yaw:0},heard=[],cuts=[],scene=structuredClone(night.scene),plan=narration(night,mode);plan.unseen=!!mode.camera
 for(const d of Object.values(scene.kinds)){
  if(Object.hasOwn(scene.people,d.look)){const tall=scene.people[d.look].height??1;Object.assign(d,{person:1,hover:.9*tall,r:.36,kg:72*tall**2.4,size:tall})}
  else if(scene.models[d.look]){const model=carve(scene.models[d.look]),size=d.size??1;Object.assign(d,{model,size,r:d.r??Math.max(.05,Math.min(20,.7*model.reach*size))})}
 }
 const world={sea:()=>[0,3700,0,0,-3700],depth:()=>3700,floor:()=>-3700,gravity:()=>9.81,player:()=>player,walk:()=>null,sound(){},strike:()=>({stop(){}}),sky(){},cut:o=>{cuts.push(o.cut);return true},weather:()=>0}
 let run;const cast=createCast(scene,world,(name,f)=>{heard.push([name,f,run?.vars.t]);run?.hear(name,f)},7,plan)
 run=gameRun(night,mode,{act:cast.act,count:cast.count,owns:cast.owns,now:()=>cast.clock});cast.begin(run)
 const o={run,cast,player,heard,cuts,one:k=>cast.actors.find(a=>a.kind===k&&!a.gone),all:k=>cast.actors.filter(a=>a.tags.includes(k)&&!a.gone),when:n=>heard.filter(h=>h[0]===n).map(h=>h[2])}
 // Right, ahead and up on the ship, whatever it does.
 o.at=(r,a,u)=>frames.world(o.one('ship'),[a,r,u]);o.place=p=>{const [a,r,u]=frames.local(o.one('ship'),p);return [r,a,u]}
 o.until=t=>{while(run.vars.t<t&&!run.over)for(let i=0;i<12;i++){for(let j=0;j<5;j++)cast.step();run.hear('beat',{seconds:1/12});help?.(o,1/12)}}
 return o
}
const press=(o,kind,id)=>{const a=o.one(kind);assert(a,kind+' is there');o.run.hear('act',o.cast.about(a,{value:id}));o.cast.settle()}
// A walk along corners on the deck at 3 m a second.
const well=8.9,top=17.9,up=[[0,-79,well],[8.2,-80,well],[8.2,-77,well],[8.2,-61.5,top],[9.5,-57,top]]
function walker(o){let way=[],here=[-6,-66,well];return {go(...w){way=[...w]},done:()=>!way.length,step(dt){
 let go=3*dt;while(go>0&&way.length){const d=way[0].map((n,i)=>n-here[i]),l=Math.hypot(...d);if(l<=go){here=way.shift();go-=l}else{here=here.map((n,i)=>n+d[i]/l*go);go=0}}
 if(o.one('ship'))o.player.p=o.at(...here)}}}
{
 let w,step=0,stood=0;const o=play('steward',(o,dt)=>{w??=walker(o);const t=o.run.vars.t;if(step<9)w.step(dt)
  if(step===0&&t>=66){step=1;press(o,'first','lead1');w.go([0,-68,well],...up,[-9.5,-57,top])}
  else if(step===1&&w.done()&&t>112){step=2;press(o,'gate16','help1')}
  else if(step===2&&t>140){step=3;assert.equal(o.run.vars.saved,6,'the first families sit in boat 16');for(const a of o.all('g1')){assert.equal(a.holder.kind,'b16');for(const b of o.all('g1'))if(a!==b)assert(Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1])>.4,'each on a seat of their own')}
   w.go([9.5,-57,top],...[...up].reverse(),[0,-68,well],[-6,-66,well])}
  else if(step===3&&t>=242){step=4;press(o,'second','lead2');w.go([0,-68,well],...up,[10,-56,top])}
  else if(step===4&&w.done()&&t>290){step=5;press(o,'gate15','help2')}
  else if(step===5&&t>330){step=6;press(o,'gate15','oar')}
  else if(step===6&&o.when('launched').length>14){step=9}})
 o.until(60);const S=o.one('ship');assert(S.flood.share>0&&!S.sunk);assert.equal(o.cast.count?.('nobody')??0,0)
 o.until(112);for(const a of o.all('g1'))assert(o.place(a.p)[2]>top-1.4,'they came up the stair in the steps of the steward: '+o.place(a.p))
 o.until(345);assert.deepEqual([o.run.vars.saved,o.run.vars.inboat],[12,1]);
 o.until(2000)
 assert.equal(o.when('launched').length,16,'every boat reaches the water');assert(o.when('sunk')[0]>440&&o.when('sunk')[0]<520,'it goes down at about 02:20 of its own accord')
 assert.deepEqual(o.cuts,['1912-04-15T09:00Z']);assert.equal(o.run.over.title,'Boat 15 is away');assert.equal(o.all('g1').length+o.all('g2').length,12,'whoever was led to a boat lives')
}
console.log('A hull fills, tips and sinks, walls between its rooms save it, and the night of the Titanic plays to its end')
