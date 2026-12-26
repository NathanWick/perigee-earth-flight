// What floats, what has floors of its own and what can be steered. The water
// is first a made-up one with known depth and speed, then the real engine with
// a tsunami over a valley.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {ark,arkKind} from './ark.mjs'
const file=n=>read('public/'+n+'.js','utf8'),near=(a,b,e,why)=>assert(Math.abs(a-b)<=e,(why||'')+': '+a+' is not '+b)
Object.assign(globalThis,{s:{body:0},localGravity:()=>9.81,gravityHere:()=>9.81,mix:(a,b,t)=>a+(b-a)*t})
;(0,eval)(['makings','elbow-room','frames','warmth','effects','weighing','game-check','bodies','afloat','decks'].map(file).join('\n')+';globalThis.physicalBodies=physicalBodies')
const createCast=(0,eval)(file('game-cast')+';createCast'),source=file('games')
const carve=(0,eval)('(()=>{'+source.slice(source.indexOf(' function carve'),source.indexOf(' // One row for each solid'))+';return carve})()')
const ship={...arkKind,model:carve(ark),size:1,r:8}
// Water of depth d(x,y,t) over a flat bed, running at u,v.
function basin(o={}){
 const w={depth:0,u:0,v:0,bed:()=>0,...o},player={p:[500,500,1],v:[0,0,0],yaw:0},heard=[]
 const world={sea:(x,y)=>{const b=w.bed(x,y),d=Math.max(0,w.depth-b);return [b+d,d,d?w.u:0,d?w.v:0,b]},floor:(x,y)=>w.bed(x,y),depth:(x,y)=>Math.max(0,w.depth-w.bed(x,y)),gravity:()=>9.81,player:()=>player,walk:(from,x,y)=>w.depth-w.bed(x,y)>1.2?null:w.bed(x,y),bumps:o.bumps,weather:o.weather,broke:o.broke}
 const cast=createCast({kinds:{ark:ship,crate:{name:'Crate',look:'crate',r:.5,floats:.4,weight:1},horse:{name:'Horse',look:'crate',beast:1,size:1,r:.6,hover:.7,kg:400,floats:1,speed:4,mind:[{go:'home'}]},cow:{name:'Cow',look:'crate',beast:1,size:1,r:.6,hover:.7,kg:400,carried:true},cart:{name:'Cart',look:'crate',r:1,kg:300,steer:{speed:10}},...o.kinds},...o.scene},world,(n,f)=>heard.push([n,f]),3,o.plan||{setup:{start:[]}})
 cast.begin({signals:['afloat','aground','wet','dry','saw']})
 return {w,cast,player,heard,go:t=>{for(let i=0;i<t*60;i++)cast.step()},told:n=>heard.filter(h=>h[0]===n).length}
}
// It rests on the ground, holds on in shallow water, rises with the flood,
// goes as fast as the stream and stays where the water leaves it.
{
 const b=basin(),a=b.cast.make('ark',{p:[0,0,5]});b.go(1)
 const keel=a.body.box.keel;near(a.p[2],-keel,.02,'on the ground');assert(a.kg>5e4,'it weighs what it pushes aside')
 Object.assign(b.w,{depth:.5,u:2});b.go(5);near(a.p[0],0,.01,'shallow water does not move it');assert.equal(b.told('afloat'),0)
 b.w.depth=4;b.go(60);near(a.p[2],4-1.2-keel,.25,'its draft is under water');near(a.v[0],2,.1,'as fast as the stream');assert.equal(b.told('afloat'),1)
 b.w.depth=.2;b.go(8);near(a.p[2],-keel,.03,'aground');near(a.v[0],0,.001,'at rest');assert.deepEqual([b.told('afloat'),b.told('aground')],[1,1])
 assert.equal(b.heard.filter(h=>h[0]==='wet'&&h[1].name==='Ark').length,1)
}
// Lifted out of the stream it goes where it is pushed, falls back and floats on.
{
 const b=basin({depth:4,u:2}),a=b.cast.make('ark',{p:[0,0,5]});b.go(20);const z=a.p[2],x=a.p[0]
 for(let i=0;i<180;i++){a.v=[0,1,5];b.go(1/60)}
 assert(a.p[2]>z+10,'up in the air');near(a.p[0],x,1.5,'the stream has no hold on it');b.go(20);near(a.p[2],z,.5,'afloat again');near(a.v[0],2,.2,'and on its way')
}
// Half on the bank, half in the river, it stays. That is where a game puts it.
{
 const b=basin({depth:0,u:1.5,bed:(x,y)=>-.12*y}),a=b.cast.make('ark',{p:[0,2,5]});b.w.depth=-.2;b.go(20)
 assert(Math.hypot(a.p[0],a.p[1]-2)<.05&&a.body.held>.3,'at the edge of the water it stays: '+a.p);assert(Math.hypot(a.body.pitch,a.body.roll)>.05,'and leans with the bank')
 b.w.depth=3;b.go(12);assert(a.p[0]>8,'until the flood takes it')
}
// A stream that is faster on one side turns it, and a bank stops it.
{
 const b=basin({depth:5});b.cast.make('ark',{p:[0,0,5]});const a=b.cast.actors[0],sea=b.w
 b.cast.actors[0].body=undefined
 const c=basin({depth:5,bed:x=>x>40?9:0,u:3}),d=c.cast.make('ark',{p:[0,0,5]});c.go(30)
 assert(d.p[0]<45&&d.p[0]>15&&Math.abs(d.v[0])<.6,'the bank stops it: '+d.p[0]);assert(sea&&a)
}
// What the game itself tells a hull about: trunks beside it stop it, itself and
// small things don't. Taken out of games.js, with the shapes of bodies.js.
{
 const at=source.indexOf('  bumps(box,a){'),bumps=(0,eval)('(laws,things)=>({'+source.slice(at,source.indexOf('\n  },',at)+4)+'}).bumps')
 const trees=[{x:14,y:6,z:-1,h:12,r:.5},{x:14,y:-6,z:-1,h:12,r:.5},{x:5,y:0,z:-1,h:12,r:.5,mass:40}],list=skip=>[{kind:'animal'},{kind:'actor'}].filter(o=>!skip.includes(o.kind)).concat(trees)
 const b=basin({depth:5,u:3,bumps:bumps(null,{standing:()=>[],around:(x,y,r,skip)=>list(skip)})}),a=b.cast.make('ark',{p:[0,0,5]});b.go(20)
 assert(a.p[0]>5&&a.p[0]<14&&a.p.every(Number.isFinite),'two trunks hold it: '+a.p);assert(Math.abs(a.v[0])<.6,'and the stream runs past')
}
// Something that breaks rests, and the others and the game go on.
{
 let on=true;const told=[],b=basin({depth:5,u:3,bumps(h,a){if(on&&a.kind==='ark')throw Error('broken');return []},broke:(a,e)=>told.push(a.kind+' '+e.message)})
 const a=b.cast.make('ark',{p:[0,0,5]}),crate=b.cast.make('crate',{p:[0,30,5]});b.go(10)
 assert.deepEqual(told,['ark broken'],'told once');assert(a.p.every(Number.isFinite)&&!a.gone);assert(crate.p[0]>8,'the crate drifts on')
 on=false;const x=a.p[0];b.go(6);assert(a.p[0]>x+4,'and it goes on as soon as it can')
}
// Small things float too, an animal that floats swims home, and a cart drives.
{
 const b=basin({depth:3,u:1}),crate=b.cast.make('crate',{p:[0,0,4]}),horse=b.cast.make('horse',{p:[20,0,1],home:[60,0,0]}),cow=b.cast.make('cow',{p:[0,20,.7]});b.go(8)
 assert(crate.p[0]>4&&Math.abs(crate.p[2]-3.1)<.15,'a crate drifts: '+crate.p);assert(horse.p[0]>40&&horse.p[2]>2.5,'a horse swims: '+horse.p);near(cow.p[2],.7,.01,'whoever does not float stays on the ground')
 const c=basin(),cart=c.cast.make('cart',{p:[0,0,1]});for(let i=0;i<240;i++){cart.helm={forward:1,side:0,until:1e9};c.cast.step()}
 assert(Math.hypot(...cart.v)>6,'a cart drives');cart.helm=null;c.go(4);near(Math.hypot(...cart.v),0,.01,'and stops')
}
// The rudder and the throttle.
{
 const b=basin({depth:5,v:1}),a=b.cast.make('ark',{p:[0,0,5]});b.go(10)
 const yaw=a.body.yaw;a.helm={forward:1,side:1,until:1e9};b.go(8)
 assert(a.body.yaw<yaw-.8,'side turns it to the right');a.helm={forward:1,side:0,until:1e9};b.go(10)
 const along=(a.v[0])*a.axes[0][0]+(a.v[1]-1)*a.axes[0][1];near(along,6,.8,'its own speed through the water')
}
// Whoever it holds stands inside, apart from each other, and turns with it.
{
 const b=basin({depth:5,u:2,plan:{setup:{start:[{kind:'ark',at:[0,0]},{kind:'cow',aboard:'ark',count:12}]}}});b.go(6)
 const a=b.cast.actors.find(o=>o.kind==='ark'),cows=b.cast.actors.filter(o=>o.kind==='cow');assert.equal(a.held.length,12)
 for(const c of cows){const [f,r,u]=frames.local(a,c.p);assert(Math.abs(f)<11&&Math.abs(r)<3.4&&Math.abs(u-.7)<.1,'inside, on the floor: '+[f,r,u])}
 for(const c of cows)for(const d of cows)if(c!==d)assert(Math.hypot(c.p[0]-d.p[0],c.p[1]-d.p[1])>1.2,'not in each other')
 b.w.depth=0;b.go(5);b.cast.act([{drop:'who'}],b.cast.about(a)&&{actors:{who:a}});assert(cows.every(c=>!c.holder&&frames.local(a,c.p)[0]>11),'they leave over the bow')
}
// Places on board: the one asked for, else the next free one, and nobody moves
// when somebody else leaves.
{
 const b=basin({plan:{setup:{start:[{kind:'ark',at:[0,0]},{kind:'cow',aboard:'ark',berth:7,count:2},{kind:'cow',aboard:'ark'}]}}});b.go(1)
 const a=b.cast.actors.find(o=>o.kind==='ark'),cows=b.cast.actors.filter(o=>o.kind==='cow');assert.deepEqual(cows.map(c=>c.place),[6,7,0])
 const more=b.cast.make('cow',{p:[0,30,.7]});b.cast.act([{take:'what',for:'who',berth:7}],{actors:{who:a,what:more}});assert.equal(more.place,8,'the next free one')
 b.go(.1);const was=frames.local(a,cows[2].p);b.cast.act([{remove:'what'}],{actors:{who:a,what:cows[0]}});b.go(.1);frames.local(a,cows[2].p).forEach((n,i)=>near(n,was[i],.001,'it stays where it was'))
 const next=b.cast.make('cow',{p:[0,30,.7]});b.cast.act([{take:'what',for:'who',berth:7}],{actors:{who:a,what:next}});assert.equal(next.place,6)
}
// Floors, walls, the door and the ramp.
{
 near(decks.floor(ship,0,0,.1),0,1e-6);near(decks.floor(ship,0,0,3.3),3.2,1e-6);assert(decks.ceiling(ship,0,0,0)<3.01)
 assert.equal(decks.floor(ship,0,20,1),null);const [,r]=decks.clear(ship,-6,3.2,0);near(r,3.4-.125-.28,.02,'a wall');near(decks.clear(ship,0,3.4,0)[1],3.4,1e-6,'the door is open')
 let u=-1.5,y=7.3;while(y>3){y-=.05;const t=decks.floor(ship,0,y,u);assert(t!==null&&Math.abs(t-u)<.3,'up the ramp at '+y);u=t}near(u,0,1e-6,'the ramp leads in')
 const h=decks.helm(ship);assert(h[2]>5&&h[2]<6&&h[0]<0,'the helm is on the roof of the cabin: '+h)
 assert(decks.sight(ship,[0,0,1.6],[0,-9,0])<.4,'a camera stays inside')
}
// The player: in over the ramp, along while it turns, and off the edge.
{
 const b=basin({depth:0}),a=b.cast.make('ark',{p:[0,0,5]});b.go(1);b.cast.advance(.001)
 let pos=[7.5+0,0];const q=s;Object.assign(s,{walk:true,yaw:0,jump:0,jv:0,east:0,north:0,v:0,stride:0})
 // The bow looks north (0,1), so its right side is east.
 globalThis.alpine={local:()=>pos.slice(),height:p=>Number.isFinite(p.feet)?p.feet:Math.max(0,b.w.depth)}
 Object.assign(globalThis,{chartMove:(q,x,y)=>{pos[0]+=x;pos[1]+=y},footGravity:()=>11.6,footCadence:q=>q.v*2,hipStep(){},landOnFoot:q=>{q.jump=q.jv=0;q.falling=false},notify(){},games:{ships:()=>[a],around:{sea:(x,y)=>{const o=b.w.bed(x,y),d=Math.max(0,b.w.depth-o);return [o+d,d,0,0,o]}}}})
 const step=(t,c={})=>{for(let i=0;i<t*60;i++){b.cast.advance(1/60);if(!decks.step(q,1/60,c)){const f=c.forward||0,r=c.side||0;q.feet=undefined;chartMove(q,(f*Math.sin(q.yaw)+r*Math.cos(q.yaw))*3/60,(f*Math.cos(q.yaw)-r*Math.sin(q.yaw))*3/60);if(q.falling){q.jv-=.19;q.jump=Math.max(0,q.jump+q.jv/60);if(!q.jump){q.falling=false;q.jv=0}}}}}
 pos=[10,0];step(3.2,{side:-1});assert.equal(decks.on,a,'on board at '+pos);assert(decks.at[2]>-.1&&Math.abs(decks.at[1])<3.2,'inside: '+decks.at)
 step(3,{side:-1});near(decks.at[1],-3.4+.125+.28,.03,'the far wall holds')
 step(1);const at=[...decks.at],yaw=q.yaw,turned=a.body.yaw;Object.assign(b.w,{depth:5,u:3});a.helm={forward:1,side:1,until:1e9};step(12)
 assert(a.p[0]>15&&Math.abs(a.body.yaw-turned)>.8,'it moves and turns');at.forEach((n,i)=>near(decks.at[i],n,.03,'and takes the player along'))
 near(Math.sin(q.yaw-yaw),Math.sin(turned-a.body.yaw),.02,'the view turns with it');const w=frames.world(a,decks.at);near(pos[0],w[0],.01);near(q.feet,w[2],.01)
 q.jv=4.4;step(.3);assert(q.jump>.4,'a jump');step(1);assert.equal(q.jump,0);assert.equal(decks.on,a)
 // Out of the door, over the ramp and into the water.
 q.yaw=frames.course(a);step(Math.abs(decks.at[0])/2.9+.02,{forward:decks.at[0]>0?-1:1});step(6,{side:1});assert.equal(decks.on,null,'off the ramp: '+decks.at)
}
// More wave, more rock, the larger ship less, and none on the ground.
{
 const rock=(o,t=70)=>{const b=basin({depth:14,...o}),a=b.cast.make('ark',{p:[0,0,14]});let most=0;b.go(20);for(let i=0;i<t*60;i++){b.cast.step();most=Math.max(most,Math.hypot(a.body.pitch,a.body.roll))}return most}
 const calm=rock({}),river=rock({u:6}),storm=rock({weather:()=>[25,0]})
 assert(calm>.002&&calm<.05,'calm water breathes: '+calm);assert(river>1.6*calm&&storm>1.6*river&&storm<.8,'rougher water rocks it more: '+[calm,river,storm])
 assert(rock({depth:0,weather:()=>[25,0]})<.001,'a gale does nothing to a ship on land')
}
// All that is on board leans with it. Built-in parts never move, animals and
// loose cargo slide when it leans far, stay between the walls, and the animals
// go back to their places when it is calm.
{
 const pen={name:'Pen',look:'crate',r:.12,hover:.001,model:carve({parts:[[0,-1.5],[0,1.5]].map(at=>({shape:'box',at:[...at,.6],size:[3,.1,1.2],color:'#884422'})).concat([[1.5,0],[-1.5,0]].map(at=>({shape:'box',at:[...at,.6],size:[.1,3,1.2],color:'#884422'})))})}
 const berths=[[4,0,0,0],[4,0,0,0],[-4,0,0,30]],def={...ship,holds:6,berths}
 const b=basin({depth:14,kinds:{ark:def,pen,box:{name:'Box',look:'crate',r:.4,carried:true}},plan:{setup:{start:[{kind:'ark',at:[0,0]},{kind:'pen',aboard:'ark',berth:1},{kind:'cow',aboard:'ark',berth:2},{kind:'box',aboard:'ark',berth:3}]}}})
 const a=b.cast.actors.find(o=>o.kind==='ark'),of=k=>b.cast.actors.find(o=>o.kind===k),cow=of('cow'),cage=of('pen'),box=of('box'),where=o=>frames.local(a,o.p)
 b.go(5);const start=[cow,cage,box].map(where)
 const lean=(r,t,p=0)=>{for(let i=0;i<t*60;i++){Object.assign(a.body,{roll:r,pitch:p,nod:0,sway:0});b.cast.step();b.cast.advance(0)}}
 lean(.08,3,.1)
 for(const o of [cow,cage])for(let i=0;i<3;i++)near(o.axes[i].reduce((s,v,j)=>s+v*a.axes[i][j],0),1,1e-6,o.kind+' leans with the deck')
 ;[cow,cage,box].forEach((o,i)=>near(Math.hypot(...where(o).map((v,j)=>v-start[i][j])),0,.01,'a gentle lean moves nobody'))
 lean(.4,4);const slid=[cow,cage,box].map(where)
 near(Math.hypot(...slid[1].map((v,j)=>v-start[1][j])),0,.01,'the pen is part of the ship')
 assert(slid[0][1]<start[0][1]-.4&&slid[0][1]>-1.5,'the cow slides down to the fence: '+slid[0]);assert(slid[2][1]<-1.5&&slid[2][1]>-3.4,'the box to the wall: '+slid[2]);assert.equal(cow.want,'rest','it could not stay on its feet')
 lean(0,15);near(where(cow)[1],start[0][1],.05,'the cow walks back');near(where(box)[1],slid[2][1],.4,'the box stays where it slid');assert.notEqual(cow.scramble>.05,true)
 // A sudden stop throws them forward.
 const at=where(box)[0];a.body.kick=[-4,0];lean(0,1.5);assert(where(box)[0]>at+.4,'a blow against the bow: '+[at,where(box)[0]])
}
// The real water: a tsunami brings its own current, lifts a ship that lay dry,
// carries it down the valley and sets it down.
{
 const {m}=await import('./earth-fixture.mjs')
 const run=(x,y)=>{
  m.resetWorld();m.liveFlow(1);const floor=(x,y,z)=>physicalBodies.bed(m,x,y,m.footing(x,y,z+.3)),heard=[]
  const cast=createCast({kinds:{ark:ship}},{floor,gravity:()=>9.81,player:()=>({p:[0,0,0],v:[0,0,0],yaw:0}),sea:(x,y,z)=>{const o=[...new Float32Array(m.memory.buffer,m.waterMotion(x,y,z),4)];o[4]=floor(x,y,z);return o}},n=>heard.push(n),1,{setup:{start:[]}})
  cast.begin({signals:['afloat','aground']});const a=cast.make('ark',{p:[x+25,y,floor(x+25,y,1e3)]}),go=t=>{for(let i=0;i<t*10;i++){m.flowStep(.1);for(let j=0;j<6;j++)cast.step()}}
  go(3);const from=[...a.p];near(Math.hypot(...a.v),0,.001,'it lies still');m.startSurge(x,y,5,1);go(34)
  assert(heard.includes('afloat')&&heard.includes('aground'),'lifted and set down');near(Math.hypot(...a.v),0,.05,'at rest again')
  return [Math.hypot(a.p[0]-from[0],a.p[1]-from[1]),from[2]-a.p[2]]
 }
 const [far,down]=run(907,-2932);assert(far>60&&down>15,'down the valley: '+far+' m, '+down+' m lower')
 assert(run(3600,-140)[0]>20)
}
// How deep a thing lies follows from its weight and its load, by the same
// calculation for a raft, a car and a ship.
{
 const {box,line,lift,displaced}=buoyancy;near(line(box(4,2,1),4000),.5,1e-9,'half the water of its box');assert.equal(line(box(4,2,1),8001),null,'too heavy');near(lift(4000,box(4,2,1)),2,1e-9)
 const log=[{size:2,mid:0,half:.3,round:true}];near(displaced(log,line(log,1100)),1.1,1e-3,'a round log')
 const parts=[{shape:'box',at:[0,0,.05],size:[6,2.4,.1],color:'#884422'},...[-1.15,1.15].map(y=>({shape:'box',at:[0,y,.5],size:[6,.1,.8],color:'#884422'}))],boat={name:'Boat',look:'crate',r:1,hover:.001,model:carve({parts}),floats:true,kg:900,aboard:true,holds:12,steer:{turn:30}}
 const kinds=o=>({ark:{...boat,...o},stone:{name:'Stone',look:'crate',r:.3,kg:2500,carried:true}}),lies=(o,t=8,w={})=>{const b=basin({depth:6,...w,kinds:kinds(o)}),a=b.cast.make('ark',{p:[0,0,6]});b.go(t);return {b,a,deep:()=>6-(a.p[2]+a.body.box.keel)}}
 const empty=lies({});near(empty.deep(),900/(600*6*2.4),.06,'its draft follows from its weight');assert(lies({kg:3000}).deep()>empty.deep()+.2,'a heavier one lies deeper')
 const {b,a,deep}=empty,put=()=>b.cast.act([{take:'what',for:'who'}],{actors:{who:a,what:b.cast.make('stone',{p:[0,3,6]})}})
 put();b.go(8);near(deep(),3400/8640,.08,'and so does one with a load');put();b.go(8);near(deep(),5900/8640,.08)
 put();put();put();b.go(12);assert(a.p[2]<1,'too much on it and it goes under: '+a.p[2]);const from=a.p[2]
 while(a.held.length)b.cast.act([{remove:'what'}],{actors:{who:a,what:a.held[0]}});b.go(12);assert(a.p[2]>from+4,'empty again it comes up')
 // Older records name the draft, and it stays what it was.
 near(lies({floats:.5,kg:undefined}).deep(),.5,.06)
 // A motor by its power, a sail by the wind, a keel against the drift.
 const go=(o,helm,w={},t=60)=>{const q=lies({kg:1500,...o},4,w),d=q.a.body;if(helm.yaw!==undefined)d.yaw=helm.yaw;q.a.helm={forward:1,side:0,until:1e9,...helm};q.b.go(t);const c=Math.cos(d.yaw),n=Math.sin(d.yaw);return {along:q.a.v[0]*c+q.a.v[1]*n,side:q.a.v[0]*n-q.a.v[1]*c,lean:Math.abs(d.roll)}}
 const slow=go({motor:{power:4}},{}),fast=go({motor:{power:32}},{});assert(slow.along>1.5&&fast.along>1.6*slow.along&&fast.along<14,'eight times the power, about twice the speed: '+[slow.along,fast.along])
 near(go({motor:{power:32},steer:{speed:3}},{}).along,3,.3,'no faster than its helm allows')
 const north=()=>[0,9],sail={sail:{area:18}},run=a=>go(sail,{yaw:a},{weather:north},50),before=run(Math.PI/2),across=run(0),into=run(-Math.PI/2)
 assert(before.along>1.5&&across.along>1.5,'before the wind and across it: '+[before.along,across.along]);assert(into.along<.3,'never straight into it: '+into.along)
 const held=go({...sail,keel:{deep:1.2}},{yaw:0},{weather:north},50);assert(Math.abs(held.side)<.6*Math.abs(across.side),'a keel holds its line: '+[across.side,held.side]);assert(go(sail,{yaw:0,forward:0},{weather:north},30).along<.3,'no way with the sail down')
}
// The words of a record: the guide's own example is right, and mistakes are named.
{
 const guide=read('docs/games.md','utf8'),part=guide.slice(guide.indexOf('## Boats, and')).split('```')[1].replace(/^js/,''),record=(0,eval)('({'+part+'})')
 const game=change=>{const g=structuredClone({id:'flood',name:'Flood',note:'A boat waits',intro:'Wait for the water',solo:true,minutes:5,vars:{score:0},show:[['Score','{score}']],results:[{title:'Score',text:'{score}'}],modes:[{id:'one',name:'One',note:'Alone'}],...record});change?.(g.scene.kinds.ark,g);return gameCheck.check(g,['Red deer'])}
 assert.deepEqual(game(),[]);const wrong=(change,word)=>assert(game(change).some(q=>q.includes(word)),word+': '+game(change))
 wrong(k=>k.floats=40,'floats');wrong(k=>k.steer.speed=900,'speed');wrong(k=>k.wing=1,'unknown field wing');wrong(k=>k.sail=1,'must be an object');wrong(k=>{k.keel={deep:1};delete k.floats},'needs floats');assert.deepEqual(game(k=>Object.assign(k,{floats:true,kg:9e4,keel:{deep:1},sail:{area:120},motor:{power:80}})),[]);assert.deepEqual(game(k=>k.floats={full:.4,tall:2}),[]);wrong(k=>k.look='crate','aboard needs a model');wrong(k=>k.fixed=true,'something fixed')
 wrong(k=>{k.berths=[[0,0,0,0]];delete k.holds},'berths');wrong((k,g)=>g.narrator.setup.start[1].aboard='raft','aboard')
 assert.deepEqual(game((k,g)=>{g.narrator.setup.start[1].berth=3;g.scene.kinds.deer.berth=2}),[]);wrong((k,g)=>g.narrator.setup.start[0].berth=3,'berth')
}
console.log('Floating, floods, floors, berths, steering and a real tsunami passed')
