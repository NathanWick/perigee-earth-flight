// Build whole houses with the same controller actions a player uses, on
// level and on sloping ground. Every wall has to join, stay standing and
// come back unchanged after a reload.
import assert from 'node:assert/strict'
import {game,frame,wasm,data,restore} from './timber-fixture.mjs'
// Fall of the ground over a house: none, 1 in 9 and 2 in 9.
const sites={level:[-36,-68],slope:[436,-324],steep:[404,-380]}
const ground=(x,y)=>wasm.terrainLevel(x,y)
const timber=()=>[...game.kit.beams.values()].filter(t=>t.stage===3)
const press=action=>{game.kit.padBuild(action);frame(.02);return game.notice}
const label=()=>game.tools.innerHTML.replace(/<svg.*?<\/svg>/g,'').replace(/<[^>]+>/g,'|').replace(/\|+/g,'|')
const wait=seconds=>{for(let i=0;i<seconds*30;i++)frame(1/30)}
function reset(){
 wasm.resetWorld();restore(new Map());game.trials.materials=true;game.pad.using=true
}
// Stand on the ground at one place and look at another.
function look(x,y,tx,ty,z){
 const feet=ground(x,y)
 game.s.testFloor=feet;game.at(x,y)
 Object.assign(game.s,{feet,jump:0,yaw:Math.atan2(tx-x,ty-y),tilt:Math.atan2(feet+1.72-z,Math.hypot(tx-x,ty-y))})
 frame(.02);frame(.02)
}
function hold(shape){
 press('build')
 for(let i=0;i<4&&!label().startsWith('|'+shape);i++)press('shape')
 assert(label().startsWith('|'+shape),label())
}
function put(note){
 const n=timber().length,said=press('place')
 assert(timber().length>n,note+': '+said+' '+label());return said
}
const joined=()=>new Set(timber().map(t=>t.group||t)).size===1
// D-pad up, as the controller decides it.
const copy=()=>game.kit.beamKey(game.kit.moveGroupSize&&game.kit.canCopyOne?'copyOne':game.kit.canStack?'ArrowUp':'KeyC')
// Walk to one end of a board and saw it at an angle.
const tool={axe:true,saw:false,select(i){this.saw=i===15}}
const middle=p=>[0,1,2].map(i=>(p[i]+p[i+3])/2)
function mitre(t,end,angle){
 const p=t.pose,q=game.joinery.at(p,end?.985:.015),l=Math.hypot(p[3]-p[0],p[4]-p[1])
 tool.saw=true
 for(let i=0;i<6;i++)game.kit.sawKey('less')
 for(let i=0;i<angle/15+3;i++)game.kit.sawKey('more')
 look(q[0]+1.6*(p[4]-p[1])/l,q[1]-1.6*(p[3]-p[0])/l,...q)
 assert.equal(game.kit.target.wood,t);assert.equal(game.kit.target.saw.label,'Miter · +'+angle+'°')
 game.kit.holdAxe('pointer');for(let i=0;i<4;i++){frame(.24);frame(.29)}
 game.kit.releaseAxe('pointer');frame(.02);tool.saw=false
}
// Nothing sags, slides or topples afterwards, and a reload changes nothing.
function stands(name,count){
 const before=timber().map(t=>[t,t.pose])
 assert(joined(),name+' has loose parts')
 if(count)assert.equal(before.length,count,name)
 wait(2)
 for(const [t,p] of before)assert(p.slice(0,6).every((v,i)=>Math.abs(v-t.pose[i])<.02),name+' moved')
 const poses=()=>timber().map(t=>t.pose.slice(0,6).map(v=>v.toFixed(3)).join()).sort()
 const saved=poses(),[x,y]=game.local()
 restore(new Map(data));game.trials.materials=true;game.pad.using=true;game.at(x,y)
 assert.deepEqual(poses(),saved,name+' changed after a reload')
 assert(joined(),name+' came apart after a reload')
}
const quarter=i=>[[0,-1],[-1,0],[0,1],[1,0]][i]
function kits(X,Y){
 for(let i=0;i<4;i++){
  const [a,b]=quarter(i),x=X+1.5*a,y=Y+1.5*b
  look(x+2.6*a,y+2.6*b,x,y,ground(x,y)+.3)
  game.$('makewallKit').onclick();frame(.02);frame(.02);put('wall '+i)
 }
 assert(joined(),'four wall kits join')
}
function posts(X,Y,width){
 const h=width/2
 for(const [a,b] of [[-h,-h],[h,-h],[h,h],[-h,h]]){
  look(X+a,Y+b-2,X+a,Y+b,ground(X+a,Y+b));press('build');press('stand');put('post')
 }
}
for(const [site,[X,Y]] of Object.entries(sites)){
 for(const [shape,width] of [['Log',3.34],['Plank',3.34],['Log',2.6],['Plank',2.6]]){
  reset();posts(X,Y,width)
  const h=width/2
  let rows=0
  for(let i=0;i<4;i++){
   const [a,b]=quarter(i),x=X+h*a,y=Y+h*b
   const level=Math.max(ground(x+h*b,y+h*a),ground(x-h*b,y-h*a))
   for(let k=0;k<5;k++){
    look(x+2.4*a,y+2.4*b,x,y,level+.22+.36*k);hold(shape)
    assert.match(put(shape+' row'),/Fitted to both posts/,site+' '+shape+' '+width);rows++
   }
  }
  if(shape==='Plank')assert(timber().filter(t=>t.pose[12]).every(t=>Math.abs(t.pose[11])>.99),'boards between posts stand on edge')
  stands(site+' '+shape+' post house',4+rows)
 }
 // One log on the ground, then more on top of it, and round the corners.
 reset()
 for(let i=0;i<4;i++){
  const [a,b]=quarter(i),x=X+1.5*a,y=Y+1.5*b
  look(x+2.4*a,y+2.4*b,x,y,ground(x,y)+.1);press('build');put('sill')
  // A level sill stands clear of steep ground on its low side.
  const sill=timber().at(-1).pose
  look(x+2.4*a,y+2.4*b,(sill[0]+sill[3])/2,(sill[1]+sill[4])/2,sill[2])
  for(let k=0;k<6;k++){assert(copy());frame(.02);put('course')}
 }
 stands(site+' log cabin',28)
 // Tap Up takes one log, holding it takes the whole cabin, even while the
 // axe is set to cut one piece.
 {
  const [a,b]=quarter(0),p=timber()[3].pose,aim=()=>look(X+3.9*a,Y+3.9*b,...[0,1,2].map(i=>(p[i]+p[i+3])/2))
  aim();for(const scope of ['through','only']){
   game.kit.beamKey(scope);aim()
   assert.match(label(),/Tap ↑\|Copy one/);assert.match(label(),/Hold ↑\|Copy group · 28/)
   assert(copy());frame(.02);assert.match(label(),/Copy one · 1 log/)
   assert(game.kit.beamKey('copyAll'));frame(.02)
   assert.match(label(),/Copy · 28 logs|Square/,site+' '+label());press('cancel');aim()
  }
  game.kit.beamKey('through')
 }
 // Planks across its top, from one corner to the other, over a doorway.
 look(X,Y-4,X,Y-1.5,ground(X,Y-1.5)+1.2);press('house')
 assert.match(press('join'),/Doorway cut/)
 const front=timber().map(t=>t.pose).filter(p=>Math.abs(p[1]-p[4])<.1&&p[1]<Y).sort((a,b)=>b[2]-a[2])[0]
 const before=timber().length
 for(let i=0;i<8;i++){
  const x=front[0]+.05+.36*i
  look(x,front[1]-3,x,front[1],front[2]+.18);hold('Plank')
  assert.match(put('roof board'),/Joined both ends/,site+' cabin roof '+i)
 }
 stands(site+' log cabin roof',before+8)
 // One board with both ends sawn at an angle, copied round the corners and
 // then up. Four sides at 45 degrees, six at 30.
 for(const [sides,angle] of [[4,45],[6,30]]){
  reset();game.setTool(tool)
  look(X,Y-3.9,X,Y-1.5,ground(X,Y-1.5)+.1);hold('Plank');put('plank')
  for(const end of [0,1])mitre(timber()[0],end,angle)
  const p=timber()[0].pose,[u,v,z]=middle(p),g=game.joinery
  const radius=Math.hypot(...g.sub(g.miterCenter(p,0),g.miterCenter(p,1)))/2/Math.tan(Math.PI/sides)
  const face=(i,z)=>{
   const turn=-Math.PI/2-2*Math.PI*i/sides,a=Math.cos(turn),b=Math.sin(turn)
   const x=u+radius*a,y=v+radius*(1+b)
   look(x+2.2*a,y+2.2*b,x,y,z)
  }
  for(let i=1;i<sides;i++){
   face(i-1,z);assert(copy());frame(.02);face(i,z)
   assert.match(put('angled corner'),/joined/,site+' '+sides+' sides, corner '+i)
  }
  for(let k=0;k<10;k++)for(let i=0;i<sides;i++){
   face(i,z+.13*k);assert(copy());frame(.02);put('angled course')
  }
  stands(site+' '+sides+'-sided plank house',11*sides)
 }
 // Kits with a doorway, a window and the roof from the wall menu.
 reset();kits(X,Y)
 const count=timber().length
 for(const [a,b,turns] of [[0,-1,0],[1,0,1]]){
  look(X+4*a,Y+4*b,X+1.5*a,Y+1.5*b,ground(X+1.5*a,Y+1.5*b)+1.2);press('house')
  for(let i=0;i<turns;i++)press('turn')
  assert.match(press('join'),/cut/)
 }
 assert(timber().length>count)
 look(X-4,Y,X-1.5,Y,ground(X-1.5,Y)+1.2);press('house')
 for(let i=0;i<3&&!/Flat roof/.test(label());i++)press('turn')
 assert.match(press('join'),/Roof joined/,site)
 stands(site+' cabin with a door, a window and a roof')
 // Planks laid from wall to wall. Raising one wall pitches the roof.
 for(const pitch of [0,3]){
  reset();kits(X,Y)
  const walls=timber().filter(t=>Math.abs(t.pose[1]-t.pose[4])<.1)
  const top=y=>walls.filter(t=>Math.abs(t.pose[1]-y)<.1).reduce((a,b)=>a.pose[2]>b.pose[2]?a:b).pose
  const front=top(Math.min(...walls.map(t=>t.pose[1]))),back=top(Math.max(...walls.map(t=>t.pose[1])))
  for(let i=0;i<pitch;i++){
   look(X,back[1]+3,X,back[1],back[2]+.36*i);assert(copy());frame(.02);put('raise')
  }
  for(let i=0;i<8;i++){
   const x=X-1.3+.36*i
   look(x,front[1]-3,x,front[1],front[2]+.18);hold('Plank')
   assert.match(put('roof board'),/both ends/,site+' board '+i)
  }
  const boards=timber().filter(t=>t.pose[12])
  assert.equal(boards.length,8)
  assert(boards.every(t=>pitch?Math.abs(t.pose[5]-t.pose[2])>.9:Math.abs(t.pose[5]-t.pose[2])<.05))
  stands(site+' plank roof',28+pitch+8)
 }
 // A floor of planks side by side and a wall of upright boards.
 reset()
 for(let i=0;i<5;i++){const y=Y-1+.38*i;look(X,Y-3,X,y,ground(X,y));hold('Plank');put('floor')}
 assert(new Set(timber().map(t=>t.pose[2].toFixed(3))).size===1,'the floor is level')
 stands(site+' floor',5)
 reset()
 for(let i=0;i<5;i++){const x=X-1+.37*i;look(x,Y-2,x,Y,ground(x,Y));hold('Plank');press('stand');put('board')}
 stands(site+' board wall',5)
 console.log(site+' ground: post houses, log cabin, angled planks, kit cabin, plank roofs, floor and board wall passed')
}
// Copy a log and aim between two posts. It fits at once, whatever its own
// length and thickness, also when it is part of a building.
{
 const [X,Y]=sites.level
 for(const radius of [.18,.1834])for(const [length,grouped] of [[3,0],[3,1],[2.6,0],[3.6,0]]){
  reset()
  for(const x of [X-1.67,X+1.67]){look(x,Y-2,x,Y,0);press('build');press('stand');put('post')}
  look(X+6,Y-2.4,X+6,Y,0);press('build');game.kit.goods.beam.len=length;frame(.02);put('sample')
  if(grouped){assert(copy());frame(.02);put('second')}
  for(const t of timber())if(t.pose[0]>X+3){t.r=radius;t.pose[6]=radius}
  for(const key of ['ArrowUp','copyOne',...(grouped?[]:['KeyC'])]){
   look(X+6,Y-2.4,X+6,Y,.18);assert(game.kit.beamKey(key),key);frame(.02)
   look(X,Y-2.4,X,Y,.9);assert.match(put('copy'),/Fitted to both posts/,[radius,length,key].join())
  }
 }
 console.log('A copied log fits between two posts without being set down first')
}
// A footing holds only while there is ground under it.
{
 const [X,Y]=sites.slope
 reset();look(X,Y-2,X,Y,ground(X,Y));press('build');press('stand');put('post')
 const post=timber()[0],foot=post.pose[2]
 wait(1);assert.equal(post.pose[2],foot)
 assert(wasm.edit(X,Y,Math.round(100*(foot-1)),31))
 assert(ground(X,Y)<foot-.6,'dug out');game.kit.dynamics.nearby(X,Y,3);wait(3)
 assert(Math.min(post.pose[2],post.pose[5])<foot-.4,'an undermined post comes down')
 console.log('Digging out a footing still brings the wood down')
}
