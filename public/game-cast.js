// The narrator of a game: an invisible actor with a mind but no body. It lays
// out the pieces before play begins, keeps enough of them within reach while
// the game runs, and can lay them out again. What it does is data:
//  setup  {start:[rows],rack:[rows]}   layouts. `start` runs by itself
//  keep   [{animal or kind,count,…}]   how many there should always be
//  watch  [{name,at,r} or {name,date or hour,lasts}]   invisible things that
//         wait: for water, for somebody to come, or for their time
//  field  {width,ahead,behind} or {radius}   how far the game reaches
//  controls {side:true,…}   what the player can do meanwhile (games.js)
// A row {find:'water',name,within,reach} names a place that the land already
// has, and tells once when the player gets there.
// It has no idea what anything is worth.
const createNarrator=(plan,cast)=>{
 const LOOK=.5,{you,world,roll,between,refuse,tell,fact,frame}=cast
 const self={id:-2,kind:'narrator',tags:['narrator'],def:{name:'Narrator',solid:false},team:'',by:'narrator',p:[0,0,0],v:[0,0,0],held:[],holder:null,gone:false,guest:true}
 const laid=new Map(),ready=new Map(),aims=(plan.keep||[]).map(row=>({row,list:[],due:[]}))
 let value=n=>n,all=()=>true,look=0,hears=()=>false
 const amount=row=>Math.max(0,Math.min(row.most??40,40,Math.round(value(row.count??1))||0))
 // Both sorts of thing answer the same three questions.
 const actor=a=>({here:()=>!a.gone,at:()=>a.p,leave(){if(!a.gone)cast.dismiss(a)}})
 const beast=(h,name)=>({name,traits:h.traits,id:h.id,here:()=>!!world.animals.look(h)?.alive,at:()=>world.animals.look(h)?.p||frame.o,leave:()=>world.animals.leave(h)})
 const middle=(row,usual)=>row.near==='player'?you.p:cast.places.get(row.near)||usual
 // A row beside a place that isn't there lays its ring round the usual middle,
 // `otherwise` wide. A wide place is measured from its edge.
 const rim=row=>cast.widths.get(row.near)||0
 const span=row=>{const lost=row.near&&row.near!=='player'&&!cast.places.has(row.near);return (lost&&row.otherwise||row.ring)?.map(n=>n+rim(row))}
 const sites=[]
 // What nobody sees and everything can set off. Each tells once when it
 // begins, and again only after it was over.
 const posts=(plan.watch||[]).map(row=>({row,inside:new Set()}))
 function told(q,name,more,o=null){
  const about={value:q.row.name,at:q.p||you.p,...more}
  const f=!o?fact(self,null,{by:'narrator',...about}):o.traits?fact(self,null,{...about,who:['animal',o.name],name:o.name,species:o.name,by:'other'}):fact(o,null,about)
  tell(name,f)
 }
 function post(q){
  const {row}=q
  if(!row.at)return timed(q)
  if(Math.hypot(q.p[0]-you.p[0],q.p[1]-you.p[1])>(row.within??2000))return
  const far=row.r??3
  if((hears('wet')||hears('dry'))&&world.depth){
   let depth=0
   for(const [e,n] of [[0,0],[.7,0],[-.7,0],[0,.7],[0,-.7]])depth=Math.max(depth,world.depth(q.p[0]+e*far,q.p[1]+n*far)||0)
   const wet=q.wet?depth>.04:depth>.12
   // The first look only learns how things stand.
   if(q.wet!==undefined&&wet!==q.wet)told(q,wet?'wet':'dry',{depth:+depth.toFixed(2)})
   q.wet=wet
  }
  if(!hears('reached'))return
  for(const o of [you,...cast.actors(),...wild()]){
   const p=o.traits?o.at():o.p,key=o.traits?'w'+o.id:o.id,near=!o.gone&&!o.holder&&Math.hypot(p[0]-q.p[0],p[1]-q.p[1])<=far+(o.r||0)
   if(!near)q.inside.delete(key)
   else if(!q.inside.has(key)){q.inside.add(key);told(q,'reached',{},o)}
  }
 }
 // A date comes once, an hour every day. Whoever arrives a little later still
 // finds it going on, and `late` says by how many minutes.
 function timed(q){
  const {row}=q,now=hears('due')&&world.date?.()
  if(!now)return
  const last=q.last,lasts=row.lasts??(row.date?60:5),late=row.date?(now.utc-Date.parse(row.date))/6e4:((now.hour-row.hour)*60+1440)%1440
  q.last=now.utc
  const passed=last===undefined?0:(now.utc-last)/6e4
  // A fast clock may step right over a short time.
  const on=late>=0&&(late<lasts||passed>0&&passed<=30&&late<passed)
  if(on&&!q.on)told(q,'due',{late:Math.round(late)})
  q.on=on
 }
 const wild=()=>aims.flatMap(a=>a.list).concat(...laid.values()).filter(o=>o.traits&&o.here())
 // A triangle of balls, or ranks and files, as steps right and ahead.
 function pattern(row){
  const gap=row.gap??1,out=[]
  if(row.rack)for(let r=0;r<row.rack;r++)for(let i=0;i<=r;i++)out.push([(i-r/2)*gap,r*gap*.866])
  else if(row.grid)for(let r=0;r<row.grid[1];r++)for(let i=0;i<row.grid[0];i++)out.push([(i-(row.grid[0]-1)/2)*gap,r*gap,r*(row.rise||0)])
  return out
 }
 function announce(what,more){tell('placed',fact(self,what,{by:'narrator',...more}))}
 // Somewhere in the ring where this animal can live. Each try looks a little
 // farther out, so a lake or a town does not leave the game empty.
 function animal(row,centre,turn,again){
  if(!world.animals?.able())return null
  for(let i=0;i<14;i++){
   const a=i<4&&turn!==undefined?turn+(roll()-.5)*.6:Math.PI*2*roll(),d=between(span(row)||[60,180])*(1+i*.06)
   const x=centre[0]+d*Math.cos(a),y=centre[1]+d*Math.sin(a)
   if(again&&row.hidden!==false&&world.seen?.(x,y))continue
   const h=world.animals.put(row.animal,q=>all(row.when,q),x,y,roll)
   if(!h)continue
   announce(null,{what:['animal',row.animal],other:row.animal,...h.traits,at:[x,y,centre[2]],again})
   return beast(h,row.animal)
  }
  return null
 }
 function piece(row,p,home,lift){
  if(cast.full())return refuse('crowded'),null
  const way=[2*roll()-1,2*roll()-1,(2*roll()-1)*.3],l=Math.hypot(...way)||1,speed=between(row.speed)
  // A drift in any direction, or a course: metres a second right, ahead, up.
  const v=row.move?frame.way(...row.move.map(value)):way.map(q=>q/l*speed)
  return cast.make(row.kind,{p,v,lift,turn:row.turn,team:row.team,by:row.by,home:cast.places.get(row.home)||home||p})
 }
 function site(q){
  const at=world.sites?.[q.find]?.(you.p[0],you.p[1],q.within??300)
  if(!at)return
  const p=[at.x,at.y,at.level]
  cast.places.set(q.name,p);cast.widths.set(q.name,at.radius||0)
  if(q.reach!=null)sites.push({name:q.name,p,far:(at.radius||0)+q.reach})
 }
 function row(q){
  const out=[]
  if(q.find)return site(q),out
  if(q.animal){
   const n=amount(q),turn=roll()*Math.PI*2,centre=middle(q,frame.o)
   for(let i=0;i<n;i++){const o=animal(q,centre,turn+2*Math.PI*i/n,false);o?out.push(o):world.animals?.able()&&refuse('no ground')}
   return out
  }
  const centre=middle(q,frame.o)
  // A round may put the player back where it began.
  if(q.kind==='player'){const [x,y]=frame.way(...q.at||[0,0]);world.put?.(centre[0]+x,centre[1]+y);return out}
  const steps=pattern(q),n=steps.length||amount(q),[r,a,u=0]=q.at||[0,0,0]
  // Already on board of something that was laid out before it.
  if(q.aboard){
   const ship=cast.actors().find(o=>!o.gone&&o.tags.includes(q.aboard))
   for(let i=0;ship&&i<Math.min(n,40);i++){const o=piece(q,ship.p,null,0);if(!o)break;if(!cast.board(o,ship,q.berth===undefined?undefined:q.berth+i)){o.gone=true;refuse('no room aboard');break}out.push(actor(o))}
   if(!ship)refuse('nothing to go aboard')
   return out
  }
  // Free on the deck of something, at places of it: right, ahead and up.
  if(q.on){
   const of=cast.actors().find(o=>!o.gone&&o.tags.includes(q.on));if(!of)refuse('nothing to stand on')
   for(let i=0;of&&i<Math.min(n,40);i++){
    const [dx,dy,dz=0]=steps[i]||[0,0],def=cast.kinds[q.kind],at=[a+dy,r+dx,u+dz+(def.hover||(def.r??.5)*(def.rests??1))],o=piece(q,frames.world(of,at),null,0)
    if(!o)break
    o.rest={of,at,loose:true,way:frames.course(of)};o.axes=frames.pose(of).axes.map((_,j)=>j===2?[0,0,1]:o.axes[j]);out.push(actor(o))
   }
   return out
  }
  for(let i=0;i<Math.min(n,40);i++){
   const [dx,dy,dz=0]=steps[i]||[0,0],[e,n]=frame.way(r+dx,a+dy),x=centre[0]+e,y=centre[1]+n
   const p=q.ring?cast.ring({...q,ring:span(q)},centre):[x,y,(q.level?centre[2]:world.floor(x,y,centre[2]+50))+u+dz+(cast.kinds[q.kind].hover||0)]
   if(q.name&&!i)cast.places.set(q.name,p)
   const o=piece(q,p,null,u+dz)
   if(o)out.push(actor(o))
  }
  return out
 }
 // The same layout laid out again takes its old pieces away first.
 function lay(name){
  if(!plan.setup?.[name])return refuse('no setup '+name)
  if(cast.clock()<(ready.get(name)??-1))return refuse('setup too soon')
  ready.set(name,cast.clock()+1)
  for(const o of laid.get(name)||[])o.leave()
  laid.set(name,plan.setup[name].flatMap(row))
  tell('ready',fact(self,null,{by:'narrator',value:name}))
 }
 function fill(aim,turn,again){
  const {row}=aim,centre=middle(row,you.p)
  if(row.animal){const o=animal(row,centre,turn,again);if(o)aim.list.push(o);return !!o}
  let p
  if(row.ring){
   for(let i=0;i<8;i++){p=cast.ring({...row,ring:span(row)},centre);if(!again||!row.hidden||!world.seen?.(p[0],p[1]))break;p=null}
   if(!p)return false
  }else p=[centre[0],centre[1],world.floor(...centre)+between(row.up)+(cast.kinds[row.kind].hover||0)]
  const o=piece(row,p);if(!o)return false
  aim.list.push(actor(o));announce(o,{again});return true
 }
 const passed=(p,centre,row)=>{const d=[p[0]-centre[0],p[1]-centre[1]],l=Math.hypot(...d);if(l<Math.max(12,span(row)[0]*.6))return false;const [e,n]=frame.a,on=Math.atan2(d[0]*n-d[1]*e,d[0]*e+d[1]*n)*180/Math.PI,mid=(row.arc[0]+row.arc[1])/2,half=Math.abs(row.arc[1]-row.arc[0])/2;return Math.abs(((on-mid+540)%360+360)%360-180)>Math.min(170,half+60)}
 // Opportunity: whoever is lost is replaced after a while. Whoever was left
 // far behind is let go, and somebody new turns up nearer by.
 function mind(){
  const now=cast.clock()
  if(now<look)return
  look=now+LOOK
  for(let i=sites.length;i--;){
   const q=sites[i]
   if(Math.hypot(q.p[0]-you.p[0],q.p[1]-you.p[1])<=q.far){sites.splice(i,1);tell('reached',fact(self,null,{by:'player',value:q.name,at:q.p}))}
  }
  for(const q of posts)post(q)
  for(const aim of aims){
   const {row}=aim,centre=middle(row,you.p),far=row.ring?1.7*span(row)[1]+20:Infinity
   if(row.animal&&!world.animals?.able())continue
   aim.list=aim.list.filter(o=>{
    if(!o.here()){aim.due.push(now+value(row.after??10));o.leave();return false}
    const p=o.at()
    // Of an arc only that side counts: what was passed makes room.
    if(row.arc&&passed(p,centre,row)&&!world.seen?.(p[0],p[1])){aim.due.push(now);o.leave();return false}
    if(Math.hypot(p[0]-centre[0],p[1]-centre[1])<far||world.seen?.(p[0],p[1]))return true
    o.leave();return false
   })
   const want=amount(row)
   aim.due=aim.due.filter(t=>t>now).slice(0,want)
   for(let i=want-aim.list.length-aim.due.length,n=0;i>0&&n<2;i--,n++)if(!fill(aim,undefined,true))break
  }
 }
 function begin(read={}){
  value=read.value||value;all=read.all||all;hears=name=>!!read.signals?.includes(name)
  // Points on the real map that the game gave a name (games.js).
  for(const [name,[x,y]] of Object.entries(plan.spots||{}))cast.places.set(name,[x,y,world.floor(x,y,1e4)])
  for(const q of posts)if(q.row.at||q.row.near){const [e,n]=frame.way(...q.row.at||[0,0]),o=middle(q.row,frame.o),x=o[0]+e,y=o[1]+n;q.p=[x,y,world.floor(x,y,1e4)];cast.places.set(q.row.name,q.p)}
  self.p=[...you.p]
  if(plan.setup?.start)lay('start')
  // Whoever plays as something is there now.
  cast.follow?.()
  const turn=roll()*Math.PI*2
  aims.forEach((aim,k)=>{const n=amount(aim.row);for(let i=0;i<n;i++)fill(aim,turn+k*.7+2*Math.PI*i/n,false)})
 }
 const brings=(name,wanted)=>(plan.setup?.[name]||[]).reduce((n,q)=>n+(q.kind&&wanted(q.kind)?pattern(q).length||amount(q):0),0)
 return {self,begin,mind,lay,brings,
  leave(){for(const o of [...laid.values(),...aims.map(a=>a.list)].flat())o.leave()},
  // The animals it brought that are still there, for whoever shows the way.
  get wild(){return wild()},
  get kept(){return aims.map(a=>({of:a.row.animal||a.row.kind,want:amount(a.row),here:a.list.filter(o=>o.here()).length,waiting:a.due.length,at:a.list.map(o=>o.at())}))}}
}
// Everything a game starts with. A mode adds its own rows to the game's.
// Rows under scene.place are the older way to write setup.start.
const narration=(game,mode)=>{
 const a=game.narrator||{},b=mode?.narrator||{}
 return {setup:{...a.setup,...b.setup,start:[...game.scene?.place||[],...a.setup?.start||[],...b.setup?.start||[]]},keep:[...a.keep||[],...b.keep||[]],watch:[...a.watch||[],...b.watch||[]],field:b.field||a.field,controls:b.controls||a.controls}
}

// What a game puts into the world: balls of matter with a kind, a side and a
// purpose. A kind is data (game-list.js). An actor made by a rule, such as a
// fragment or dropped food, can do everything that one placed at the start
// can. This file moves them, notices what happens and reports it as plain
// facts. What a fact means is up to the rules of the game (games.js).
// Nothing here is saved, and nothing runs without a game.
//
// `world` is the little it needs to know of the real one:
//  floor(x,y,z)     height of what a thing there would rest on
//  gravity()        m/s²
//  sweep(a,b,r)     first solid that a ball meets from a to b: {t,nx,ny}
//  player()         {p:[x,y,z],v:[x,y,z],yaw}
//  walk(from,x,y,r) the floor an animal steps onto there, or null (optional)
//  fits(x,y,z,r)    whether something may be put down there (optional)
//  depth(x,y), date()  water there, and {utc,hour} of the world (optional)
//  view()           where the player looks: {eye,way,cos,clear(a,b)} (optional)
//  hand()           the player's own stick and the way they look: [right, ahead, yaw] (optional)
//  face(p)          turns the player's view to a place (optional)
//  rain()           how hard it rains, 0 to 1; it drowns footsteps (optional)
//  sound(name,p)    a sound from there, by the names in game-check.js (optional)
//  event(o)         puts a named event on the maps (optional)
//  sea(x,y,z)       [waterline, depth, east, north, bed] for what floats (optional)
//  bumps(box,a)     trees and rocks that a box from afloat.js touches (optional)
//  weather(x,y,z)   the wind there in m/s, east and north; it raises waves (optional)
//  broke(a,error)   told once of a thing that broke, which then rests (optional)
//  wind(p,r)        air in a storm there: [east, north, upward pull] (optional)
//  strike(o,p)      a force of nature there: {at,r,begun,over,stop()} (optional)
//  cut(o,p,way)     goes on at a later time, with the player at p (optional)
//  wash(p,floor,force)  what thrust blows off the ground under it (optional)
// Metres, kilograms and seconds, in the chart: east, north, up.
const createCast=(scene,world,emit,seed=1,plan={setup:{start:scene.place||[]}})=>{
 const STEP=1/60,most=scene.most||120,burst=12,deepest=6,perTick=40
 const kinds=scene.kinds||{},actors=[],places=new Map(),widths=new Map(),events=[],later=[],refused={}
 // Where the game was laid out: its middle, and which way is ahead.
 const field=plan.field,frame={o:[0,0,0],a:[0,1],way:(right,ahead,up=0)=>[frame.a[0]*ahead+frame.a[1]*right,frame.a[1]*ahead-frame.a[0]*right,up],
  of(p){const x=p[0]-frame.o[0],y=p[1]-frame.o[1];return [x*frame.a[1]-y*frame.a[0],x*frame.a[0]+y*frame.a[1]]}}
 let value=n=>n,hears=new Set(),soaked=0,smothered=0
 let touching=new Map(),dealt=new Map(),clock=0,lag=0,gazed=0,ids=plan.first||0,made=0,peak=0,pairs=0,state=seed>>>0||1,cause=0,serial=0
 // The same seed plays the same way, so a test or a replay can repeat it.
 const roll=()=>{state=Math.imul(state^state>>>15,0x2c1b3c6d)+0x9e3779b9>>>0;let x=Math.imul(state^state>>>12,0x297a2d39);return ((x^x>>>15)>>>0)/4294967296}
 const between=a=>Array.isArray(a)?a[0]+(a[1]-a[0])*roll():a??0
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],size=v=>Math.hypot(...v)
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const some=()=>{const z=2*roll()-1,a=Math.PI*2*roll(),k=Math.sqrt(1-z*z);return [k*Math.cos(a),k*Math.sin(a),z]}
 const refuse=why=>{refused[why]=(refused[why]||0)+1}

 // Things face the way the game does, unless they are laid out turned.
 const heading=deg=>{const a=deg*Math.PI/180,f=frame.way(Math.sin(a),Math.cos(a));return [[f[0],f[1],0],[f[1],-f[0],0],[0,0,1]]}
 // What floats weighs as much as the water it pushes aside, unless it says so.
 const heft=def=>def.kg??(globalThis.afloat?.has(def)?afloat.weight(def):1)
 // What each kind gives and gets (effects.js), worked out once.
 const powers=Object.fromEntries(Object.entries(kinds).map(([k,d])=>[k,effects.of(d.effects)]))
 function make(kind,o={}){
  const def=kinds[kind]
  if(!def)throw new Error('No kind '+kind+' in this game')
  const a={id:++ids,kind,def,tags:[kind,...def.tags||[]],team:o.team??def.team??'',by:o.by??def.by??'',hp:def.hp??Infinity,life:1,effects:powers[kind],
   p:[...o.p],old:[...o.p],v:[...o.v||[0,0,0]],axes:heading(o.turn||0),w:def.spin?some().map(n=>n*between(def.spin)):[0,0,0],
   r:def.r??.5,kg:heft(def),age:0,ends:between(def.life)||Infinity,depth:o.depth||0,from:o.from??null,held:[],holder:null,gone:false,lift:o.lift||0,
   home:o.home||[...o.p],mind:def.mind||(def.wants?[{go:'about'}]:null),purse:makings.holder({...def.has},def.room),seed:Math.floor(roll()*1e6)}
  if(def.screen){a.holder=glass;a.push=[0,0];a.set=[def.screen.rest||0,def.screen.rest||0]}
  if(def.nature||def.wants)enliven(a)
  if(def.stands&&def.fixed)a.p[2]=world.floor(...a.p)+def.hover
  // What floats begins on the water, not on the bed far below it.
  const deep=def.floats!==undefined&&world.depth?.(a.p[0],a.p[1])||0
  if(deep>1){const top=world.floor(a.p[0],a.p[1],1e4)+deep;if(a.p[2]<top){a.p[2]=top;a.old=[...a.p]}}
  // Two that arrive at one place take places side by side.
  if(globalThis.elbowRoom&&!def.fixed&&standsApart(a)){
   const [x,y,z]=a.p,at=elbowRoom.clear(x,y,z,girth(def,a.r),actors.filter(o=>standsApart(o)&&!passes(a,o)&&!passes(o,a)).map(stander),(u,v)=>!world.fits||world.fits(u,v,world.floor(u,v,z+1),a.r))
   if(at[0]!==x||at[1]!==y){a.p=[...at,z+world.floor(...at,z+1)-world.floor(x,y,z+1)];a.old=[...a.p]}
  }
  actors.push(a);made++;peak=Math.max(peak,actors.length)
  if(def.lasts)comeBack(a)
  return a
 }
 // Things of the screen: a stick, a button, a meter. They are actors like all
 // others, so rules bring, change, harm and remove them. Only, they are held
 // by the glass and not by the world, so nothing meets, sees or moves them.
 // `set` is where a control stands and `push` what a hand does to it, from
 // -1 to 1, right and up.
 const glass={id:-3,def:{inside:true},p:[0,0,0],held:[],guest:false}
 const control=tag=>actors.find(a=>a.def.screen&&!a.gone&&a.tags.includes(tag))
 // A character from a cast (cast-check.js) also has a nature of its own and
 // skills. Nothing else here is different for it.
 function enliven(a){castMind.born(a,roll);a.skills=(a.def.skills||[]).map(k=>({...k,ready:clock+roll()*Math.min(4,k.every)}))}
 // The same thing in its next state: seed to flower, egg to bird, shut to
 // open. It keeps its place, its side and whoever gets the credit.
 function become(a,kind){
  const def=kinds[kind]
  if(!def)throw new Error('No kind '+kind+' in this game')
  const foot=a.p[2]-(a.def.hover||0),torn=a.aloft
  Object.assign(a,{kind,def,tags:[kind,...def.tags||[]],hp:def.hp??Infinity,effects:powers[kind],r:(def.r??.5)*(a.grown||1),kg:heft(def)*(a.grown||1)**3,body:undefined,age:0,ends:between(def.life)||Infinity,mind:def.mind||(def.wants?[{go:'about'}]:null),asleep:false,aloft:false})
  a.drives=a.wants=a.senses=undefined
  if(def.nature||def.wants)enliven(a);else a.skills=a.wits=undefined
  a.packages=a.voice=undefined
  a.holder=def.screen?glass:a.holder===glass?null:a.holder
  if(def.screen){a.push||=[0,0];a.set||=[0,0]}
  a.p[2]=foot+(def.hover||0)
  // What a storm made of a thing that stood fast lies on the ground.
  if(def.fixed){a.v=[0,0,0];a.w=[0,0,0];if(torn)a.p[2]=world.floor(a.p[0],a.p[1],a.p[2])+(def.hover||0)}
 }
 // One thing may be larger or smaller than its kind, and get there bit by bit.
 function grow(a,dt){
  const now=a.grown||1,to=a.growing;if(!to)return
  a.grown=Math.abs(to/now-1)<.002?to:now+(to-now)*(1-Math.exp(-3*dt));if(a.grown===to)a.growing=null
  a.r=(a.def.r??.5)*a.grown;a.kg=heft(a.def)*a.grown**3;a.asleep=false
 }
 // The player takes part like everyone else, but moves by the real world.
 const you={id:0,kind:'player',def:{name:'You',group:'person',...scene.player},tags:['player',...scene.player?.tags||[]],team:scene.player?.team??'home',by:'player',hp:scene.player?.hp??Infinity,life:1,effects:effects.of(scene.player?.effects),
  p:[0,0,0],v:[0,0,0],w:[0,0,0],axes:[[0,1,0],[1,0,0],[0,0,1]],r:scene.player?.r??.9,kg:75,age:0,ends:Infinity,depth:0,held:[],holder:null,gone:false,guest:true,purse:makings.holder({...scene.player?.has},scene.player?.room)}
 // Somebody who only watches has no body: nothing meets, sees or harms them.
 if(plan.unseen)you.holder={def:{}}
 const steerable=Object.values(kinds).some(d=>d.mind?.some(r=>r.steer==='player')),body=()=>actors.find(a=>!a.gone&&a.def.mind?.some(r=>r.steer==='player')),bounded=steerable&&!Object.values(kinds).some(d=>d.coasts||d.hangs)
 function follow(){
  const q=world.player();if(!q)return
  // Who comes down from a jump or a ledge lands with a thump.
  you.air=q.air||0;if(you.air>.02)you.fell=Math.max(you.fell||0,q.fall||0);else{if(you.fell>2)din(q.p,4*you.fell,you);you.fell=0}
  you.p=q.p;you.v=q.v;you.yaw=q.yaw;you.low=!!q.low
  // Who plays as something else is where that is.
  if(steerable){const a=body();if(a){you.p=[...a.p];you.v=[...a.v]}}
 }

 // ---- Facts -------------------------------------------------------------
 // One fact tells one side of what happened: `who` did or met `what`.
 function fact(who,what,more={}){
  const f={whoId:who?.id,whatId:what?.id,who:who?.tags,what:what?.tags,name:who?.def.name||who?.kind,other:what?.def.name||what?.kind,
   by:who?.by||who?.team||'',team:who?.team||'',otherTeam:what?.team||'',friendly:!!who&&!!what&&who.team===what.team,
   damage:who?.def.damage||0,worth:who?.def.worth||0,otherWorth:what?.def.worth||0,kg:who?.kg,at:[...(who||what).p],...more}
  // These can change between two facts of the same moment, so they are read
  // when a rule asks. That is why one crate never has two owners.
  Object.defineProperties(f,{
   free:{enumerable:true,get:()=>!!what&&!what.gone&&!what.holder&&what.def.carried===true},
   room:{enumerable:true,get:()=>!!who&&who.held.length<(who.def.holds||0)},
   carrying:{enumerable:true,get:()=>who?.held.length||0},
   actors:{value:{who,what}}})
  return f
 }
 function tell(name,f){
  if(events.length>=400)return refuse('events')
  f.event=++serial;f.cause=cause;f.time=+clock.toFixed(3);events.push([name,f])
 }
 function settle(){
  let n=0
  while(events.length&&n++<200){
   const [name,f]=events.shift(),{who,what}=f.actors||{}
   // Whoever is already gone can't act again in the same moment.
   if((name==='touch'||name==='stay')&&(who.gone||what.gone))continue
   cause=f.event;emit(name,f);cause=0
  }
  if(events.length)refuse('events put off')
 }

 // ---- What a rule can do --------------------------------------------------
 function end(a,by,why){
  if(a.gone)return
  a.gone=true;a.cause=why
  if(a.force&&why!=='over')a.force.stop()
  // Nothing vanishes with its carrier.
  release(a)
  if(a.holder){a.holder.held.splice(a.holder.held.indexOf(a),1);a.holder=null}
  tell('ended',fact(a,null,{by,why}))
 }
 // The only place where anything of a game loses health. `from` is whoever
 // does it, if anybody. What one gives and the other gets is multiplied in.
 function harm(a,points,by,from){
  if(!a||a.gone||a.force)return
  points*=effects.passes('damage',from?.effects,a.effects)
  if(!(points>0))return
  a.hp-=points
  if(a.guest)return tell('hurt',fact(a,null,{by,lost:points}))
  a.hp>0?tell('hurt',fact(a,null,{by,lost:points,left:a.hp})):end(a,by,'harm')
 }
 function release(a){
  for(const [i,o] of a.held.splice(0).entries()){
   if(a.def.aboard){ashore(a,o,i);tell('dropped',fact(a,o));continue}
   o.holder=null;o.p=[a.p[0],a.p[1],a.p[2]+.2];o.v=[a.v[0]*.5+(roll()-.5)*2,a.v[1]*.5+(roll()-.5)*2,1.5];o.shy=[a.id,clock+1.5]
   tell('dropped',fact(a,o))
  }
 }
 function take(o,a,want){
  if(!o||!a||o.gone||a.gone||o.holder||a.def.screen||o.def.screen||!a.def.whirls&&(a.held.length>=(a.def.holds||0)||o.def.carried!==true))return false
  if(o.shy?.[0]===a.id&&o.shy[1]>clock)return false
  if(a.def.whirls){if(o===a||o.held.includes(a))return false;while(a.held.length>=(a.def.holds||12))fling(a);o.caught=clock;o.from3=o.p.map((q,i)=>q-a.p[i]);o.aloft=false}
  o.holder=a;a.held.push(o);o.ends=Infinity;o.slid=o.slidOld=o.slip=o.nook=undefined;o.lies=o.scramble=0;o.place=vacant(a,o,want);tell('taken',fact(a,o));return true
 }
 // What a whirl holds goes round in it, each at its own height and pace, from
 // where it was caught. When there is no more room the first is thrown out.
 function whirl(o,a){
  const w=a.def.whirls,k=a.grown||1,u=(o.id*.618)%1,far=k*(w.wide??3)*(.45+.75*u),high=k*((w.high??6)*(.08+.8*((o.id*.382)%1))+.25*Math.sin(clock*1.7+o.id))-a.r*(a.def.rests??1)
  const t=o.id*2.4-clock*(w.pace??9)*k/far,to=[far*Math.cos(t),far*Math.sin(t),high+.6*o.r],q=1-Math.exp(-2.2*(clock-o.caught))
  o.old=o.p;o.p=a.p.map((n,i)=>n+o.from3[i]*(1-q)+to[i]*q);o.w=[.9,1.4,2].map((n,i)=>n*((o.id>>i&1)*2-1)*(1+u));turnBody(o,STEP)
 }
 function fling(a){
  const o=a.held.shift();if(!o)return
  const d=[o.p[0]-a.p[0],o.p[1]-a.p[1]],l=Math.hypot(...d)||1,go=4+3*Math.sqrt(a.grown||1)
  o.holder=null;o.flung=true;o.v=[a.v[0]+(d[0]-d[1])/l*go,a.v[1]+(d[1]+d[0])/l*go,go];o.shy=[a.id,Infinity];o.ends=o.age+20
 }
 // A ship lets go of what it holds in front of its bow, not through its floor.
 function ashore(a,o,i){
  const [f,r]=a.axes,l=(a.body?.box.front??a.r)+1.5+1.3*Math.floor(i/4),w=(i%4-1.5)*1.3
  const x=a.p[0]+f[0]*l+r[0]*w,y=a.p[1]+f[1]*l+r[1]*w
  Object.assign(o,{holder:null,v:[0,0,0],shy:[a.id,clock+4],asleep:false,p:[x,y,world.floor(x,y,a.p[2]+1)+(o.def.hover||o.r)]})
 }
 function board(o,a,want){
  if(a.held.length>=(a.def.holds||0))return false
  o.holder=a;a.held.push(o);o.ends=Infinity;o.place=vacant(a,o,want);return true
 }
 // Everybody keeps their place on board, whoever leaves. The one asked for,
 // counted from 1, or else the next that is free.
 function vacant(a,o,want=o.def.berth){
  const n=Math.max(1,a.def.holds||0,a.def.berths?.length||0),used=new Set(a.held.filter(q=>q!==o).map(q=>q.place)),from=want>=1?Math.round(want)-1:0
  for(let i=0;i<n;i++)if(!used.has((from+i)%n))return (from+i)%n
  return 0
 }
 // How far the middle of a thing is above the floor it stands on.
 const foot=o=>o.def.hover||(o.def.model?-afloat.box(o.def).keel:o.r)
 const berthOf=(o,a)=>a.berths[(o.place??a.held.indexOf(o))%(a.berths.length||1)]||[0,0,0,0]
 // Whoever is on board stands at a place of their own and moves with the ship.
 // `part` is how much of a step has passed since the last one, for a picture.
 function berth(o,a,part=1){
  if(!a.berths||a.berthsOf!==a.def){a.berthsOf=a.def;a.berths=globalThis.decks?.berths(a.def,a.def.holds)||[]}
  const q=berthOf(o,a)
  const [x,y]=o.slid||[0,0],[x0,y0]=o.slidOld||[x,y]
  frames.follow(frames.rest(o,a,[q[0]+x0+(x-x0)*part,q[1]+y0+(y-y0)*part,q[2]+foot(o)-(o.hang||0)],q[3]||0));o.v=[0,0,0]
  o.want=o.lies>clock||!(o.scramble>.02)&&o.id%3===0?'rest':'stand'
 }
 function winch(o,a){
  const w=o.winch,d=w.to-(o.hang||0),go=w.speed*STEP
  o.hang=(o.hang||0)+Math.max(-go,Math.min(go,d))
  if(o.hang<.01&&w.to<=0)o.hang=0
  if(Math.abs(d)<=go){o.winch=null;tell('arrived',fact(o,a,{value:'lower'}));return}
  if(d>0&&o.def.floats!==undefined&&world.sea){
   const q=world.sea(...o.p);if(!(q[1]>.05)||o.p[2]+afloat.box(o.def).keel+Math.min(20,afloat.draft(o.def,burden(o)))>q[0])return
   a.held.splice(a.held.indexOf(o),1);Object.assign(o,{holder:null,winch:null,hang:0,v:frames.pace(a,o.p),shy:[a.id,clock+30],asleep:false,body:undefined,rest:undefined})
   tell('launched',fact(o,a))
  }
 }
 // On board at a place of its own, or in the hands or on the back of a holder.
 function along(o,a){
  if(a.def.aboard)berth(o,a)
  else frames.follow(frames.rest(o,a,[0,0,(a.guest?.4:-.55)-.28*a.held.indexOf(o)],0,true))
 }
 // Animals, people and cargo only stand there. The rest is built in.
 const loose=o=>o.def.beast!==undefined||o.def.person!==undefined||o.def.carried===true
 // The walls around its place, worked out once and again when the load changes.
 function nookOf(o,a,q){
  const n=o.nook
  if(n&&n.of===a&&n.load===a.held.length&&n.place===o.place)return n
  const r=o.def.beast!==undefined?Math.max(.2,Math.min(1.1,.42*o.def.size)):Math.min(.5,o.r)
  const built=a.held.filter(p=>p!==o&&!loose(p)&&p.def.model).map(p=>[p.def,...berthOf(p,a),foot(p)])
  return o.nook={of:a,load:a.held.length,place:o.place,r,boxes:decks.nook(a.def,built,q,r)}
 }
 // When a ship leans too far, or stops with a blow, what stands on it slides:
 // down the deck, up to a wall, a fence or each other. An animal that slid
 // lies down to hold on, and walks back to its place once it is calm.
 function slide(a){
  for(const o of a.held)o.slidOld=o.slid&&[...o.slid]
  const b=a.body,g=world.gravity(),fall=[-Math.sin(b.pitch)*g,-Math.sin(b.roll)*g],lean=Math.hypot(...fall),jolt=Math.hypot(...b.kick)>.5?b.kick:null
  a.calm=lean<.08*g&&!jolt?(a.calm||0)+STEP:0
  if(lean>.1*g||jolt||a.astir){
   const all=a.held.filter(loose);let astir=false
   for(const o of all){
    const q=berthOf(o,a),at=o.slid||=[0,0],v=o.slip||=[0,0],alive=o.def.beast!==undefined||o.def.person!==undefined
    if(jolt){v[0]-=.7*jolt[0];v[1]-=.7*jolt[1]}
    const holds=(o.lies>clock?.22:.13+.04*(o.id%4)/3)*g
    // Pressed against a wall it stays there until the deck leans another way.
    const jammed=o.jam&&!jolt&&lean>holds&&o.jam[0]*fall[0]+o.jam[1]*fall[1]>.9*lean;if(!jammed)o.jam=null
    let speed=jammed?0:Math.hypot(...v)
    if(jammed){v[0]=v[1]=0;if(lean>.24*g&&alive)o.lies=clock+2.5+o.id%3}
    else if(speed>.02||lean>holds){
     v[0]+=fall[0]*STEP;v[1]+=fall[1]*STEP;speed=Math.hypot(...v)
     const k=Math.max(0,1-.1*g*STEP/Math.max(speed,1e-6))*Math.min(1,3.5/Math.max(speed,1e-6));v[0]*=k;v[1]*=k;speed*=k
     if((speed>.9||lean>.24*g)&&alive)o.lies=clock+2.5+o.id%3
    }else v[0]=v[1]=speed=0
    let go=[at[0]+v[0]*STEP,at[1]+v[1]*STEP],home=false
    // Back on its feet it goes back to where it belongs.
    if(!speed&&alive&&a.calm>1.5&&!(o.lies>clock)){const l=Math.hypot(...at),d=Math.min(l,.55*STEP);if(l>.001){go=[at[0]*(1-d/l),at[1]*(1-d/l)];home=true}}
    o.scramble=(o.scramble||0)+((speed>.02?Math.min(.8,.35+.3*speed):home?.28:lean>.1*g&&alive?.16:0)-(o.scramble||0))*.12
    if(go[0]!==at[0]||go[1]!==at[1]){
     const {r,boxes}=nookOf(o,a,q)
     const to=home?go:decks.settle(boxes,q,go,at,r)
     if(!home)for(const p of all)if(p!==o){
      const w=berthOf(p,a),x=q[0]+to[0]-w[0]-(p.slid?.[0]||0),y=q[1]+to[1]-w[1]-(p.slid?.[1]||0)
      if(Math.abs(q[2]-w[2])>1)continue
      const l=Math.hypot(x,y),least=Math.min(2*r,Math.hypot(q[0]-w[0],q[1]-w[1]));if(l<least&&l>.01){const back=decks.settle(boxes,q,[to[0]+x/l*(least-l),to[1]+y/l*(least-l)],to,r);to[0]=back[0];to[1]=back[1]}
     }
     if(speed&&Math.hypot(to[0]-at[0],to[1]-at[1])<.2*speed*STEP){v[0]*=-.2;v[1]*=-.2;if(speed<.6)o.jam=fall.map(n=>n/(lean||1))}
     at[0]=to[0];at[1]=to[1]
    }
    astir||=speed>0||o.scramble>.01||(alive&&Math.hypot(...at)>.01)
   }
   a.astir=astir
  }
  b.kick[0]=b.kick[1]=0
 }
 // A force of nature stands here as a thing without a body, tagged with its
 // sort and its own name. It is where the force is, so things can flee it, be
 // caught in it and wait for its end. Its reach counts once it has begun.
 const called=()=>actors.filter(a=>a.force&&!a.gone)
 function strike(o,p,by,value){
  const force=world.strike?.({...o,...Object.fromEntries(['power','life','harm','push','wide'].filter(k=>k in o).map(k=>[k,value(o[k])]))},p)
  if(!force)return refuse('no force')
  const def={name:o.strike[0].toUpperCase()+o.strike.slice(1),group:'force',damage:value(o.harm??0),solid:false,bound:false,tags:o.name?[o.name]:[]}
  const a={id:++ids,kind:o.strike,def,tags:[o.strike,...def.tags],team:'',by:by||'',hp:Infinity,life:1,p:[p[0],p[1],p[2]??world.floor(p[0],p[1],1e4)],v:[0,0,0],axes:heading(0),w:[0,0,0],
   r:.01,kg:1,age:0,ends:Infinity,depth:0,from:null,held:[],holder:null,gone:false,lift:0,home:[...p],mind:null,purse:makings.holder({}),seed:0,force,push:value(o.push??0)}
  a.old=[...a.p]
  if(o.follows){a.leader=()=>whereIs(o.follows);a.ask=()=>({wide:value(o.wide??1)*(actors.find(q=>!q.gone&&q.tags.includes(o.follows))?.grown||1),power:value(o.power??3)})}
  for(const k of a.tags)places.set(k,a.p)
  actors.push(a)
 }
 function blow(a,dt){
  const {force}=a;force.step?.(dt)
  // One that follows somebody is wherever they are, and as wide and strong as
  // the game says at this moment. It ends with them.
  if(a.leader){const to=a.leader();if(!to)return end(a,a.by,'time');force.lead?.(to[0],to[1],a.ask())}
  a.old=[...a.p]
  if(force.over)return end(a,a.by,'over')
  const [x,y]=force.at;if(x!==a.p[0]||y!==a.p[1]){a.p[0]=x;a.p[1]=y;a.p[2]=world.floor(x,y,a.p[2]+50)}
  if(!force.begun){a.r=.01;return}
  a.r=force.r
  if(a.struck)return
  a.struck=true;tell('strike',fact(a,null,{value:a.kind}))
  // What falls from the sky or breaks out of the ground also hits as a blast.
  if(['meteor','meteor shower','nuclear burst','volcano'].includes(a.kind)&&(a.def.damage||a.push))engulf([...a.p],{},2.2*a.r,a.def.damage,a.push,a.by)
 }
 const spot=(name,f,who,what)=>name==='who'?who?.p:name==='what'?what?.p:name==='home'?who?.home:name==='player'?you.p:
  places.has(name)?places.get(name):f.at||you.p
 const bearing=deg=>{const t=deg*Math.PI/180,f=frame.way(Math.sin(t),Math.cos(t));return Math.atan2(f[1],f[0])}
 // Somewhere around a place. Whatever walks or rests there needs open ground,
 // so a trunk, a rock or a house is tried past.
 function ring(o,centre){
  const def=kinds[o.spawn||o.kind]||{}
  let p,best,flat=Infinity
  for(let i=0;i<(o.steep?40:12);i++){
   // `arc` is part of the ring, in degrees to the right of ahead.
   const a=o.arc?bearing(between(o.arc)):Math.PI*2*roll(),d=between(o.ring),x=centre[0]+d*Math.cos(a),y=centre[1]+d*Math.sin(a),z=world.floor(x,y,centre[2]+50)
   p=[x,y,(o.level?centre[2]:z)+between(o.up)]
   if(o.level&&p[2]<z+4)p[2]=z+4+roll()*8
   if(!o.up&&world.fits&&!world.fits(x,y,z,def.r??.5))continue
   // Whoever plays as a thing can't leave the field, so nothing is put outside.
   if(bounded&&field?.radius&&Math.hypot(...frame.of([x,y]))>field.radius)continue
   // `steep` asks for a way there that can be walked: so much up or down a metre.
   const lean=o.steep?Math.abs(z-world.floor(centre[0],centre[1],centre[2]+.5))/(d||1):0
   if(!best||lean<flat){best=p;flat=lean}
   if(lean<=(o.steep||0))break
  }
  return best||p
 }
 // One rule for everything that appears: fragments, dropped goods, shots,
 // waves and returns. `keep` lists what the new ones take from `who`.
 function spawn(o,f={},value=n=>n){
  // `any` picks one of a tag, so a crowd can take turns to act.
  if(o.any){
   const crowd=actors.filter(a=>!a.gone&&!a.holder&&a.tags.includes(o.any)),who=crowd[Math.floor(roll()*crowd.length)]
   return who&&spawn({at:'who',...o,any:undefined},fact(who),value)
  }
  const {who,what}=f.actors||{},count=Math.round(value(o.count??1)),at=spot(o.at||'here',f,who,what),depth=(who?.depth??-1)+1
  if(!at)return refuse('no place')
  if(count>burst)refuse('too many at once')
  if(depth>deepest)return refuse('too deep')
  const parent=who&&(o.keep||[]).includes('motion')?{v:[...who.v],w:[...who.w]}:null
  const plan={o,at:[...at],depth,n:Math.min(count,burst),parent,ray:f.ray,from:who?.id??null,
   team:o.team??((o.keep||[]).includes('team')?who?.team??f.team:undefined),by:(o.keep||[]).includes('credit')?f.by||who?.by:o.by,cause}
  o.after?later.push({time:clock+value(o.after),plan}):put(plan)
 }
 let budget=perTick
 function put({o,at,depth,n,parent,ray,from,team,by}){
  // Pushed apart evenly, so together they still move as the parent did.
  const turn=roll()*Math.PI*2,flat=!!o.flat
  const u=flat?[Math.cos(turn),Math.sin(turn),0]:some(),v=(()=>{let q=cross(u,flat?[0,0,1]:some());const l=size(q)||1;return q.map(n=>n/l)})()
  for(let i=0;i<n;i++){
   if(actors.length>=most){refuse('crowded');continue}
   if(budget<=0){refuse('busy');continue}
   budget--
   const a=2*Math.PI*i/n,out=n>1?u.map((q,j)=>q*Math.cos(a)+v[j]*Math.sin(a)):[0,0,0]
   const p=o.ring?ring(o,at):at.map((q,j)=>q+out[j]*(o.spread||0)+(j===2&&!Array.isArray(o.up)?o.up||0:0))
   const speed=between(o.speed),w=parent?cross(parent.w,out.map(q=>q*(o.spread||0))):[0,0,0]
   const to=o.aim==='player'?you.p.map((q,j)=>q-p[j]):null
   const way=o.aim==='ray'&&ray?ray:o.aim==='near'||o.aim==='ahead'?frame.way(0,o.aim==='near'?-1:1):to?to.map(q=>q/(size(to)||1)):o.ring?some().map((q,j)=>j===2?q*.3:q):out
   const vel=way.map((q,j)=>q*speed+(parent?parent.v[j]+w[j]:0))
   make(o.spawn,{p,v:vel,depth,from,team,by,home:at})
  }
 }
 const those=(name,f)=>name==='who'||name==='what'?[f.actors?.[name]].filter(a=>a&&!a.gone):actors.filter(a=>!a.gone&&a.tags.includes(name))
 const doing={
  // Something is heard from here, however it came about: a bone that cracks.
  noise(o,f,value){const {who,what}=f.actors||{},at=spot(o.noise,f,who,what),by=o.noise==='what'?what:o.noise==='player'?you:who;if(at)din(at,value(o.loud??20),by||you)},
  // Larger or smaller than its kind: `to` a size, or `by` so many times.
  hook(o,f){for(const a of o.hook==='who'?[f.actors?.who]:actors.filter(a=>!a.gone&&a.tags.includes(o.hook)))if(a?.def.hangs)hook(a,o.to)},
  unhook(o,f){for(const a of o.unhook==='who'?[f.actors?.who]:actors.filter(a=>!a.gone&&a.tags.includes(o.unhook)))if(a?.rope)castOff(a)},
  grow(o,f,value){const {who,what}=f.actors||{};for(const a of o.grow==='who'?[who]:o.grow==='what'?[what]:actors.filter(a=>a.tags.includes(o.grow)))if(a&&!a.gone&&!a.guest&&!a.def.screen&&!a.force)a.growing=Math.max(.02,Math.min(60,o.to!==undefined?value(o.to):(a.growing||a.grown||1)*value(o.by??1)))},
  setup(o,f,value){const name=o.setup;o.after?later.push({time:clock+value(o.after),name}):narrator.lay(name)},
  spawn:(o,f,value)=>spawn(o,f,value),
  harm:(o,f,value)=>harm(f.actors?.[o.harm],typeof o.by==='string'&&o.by[0]!=='$'?f[o.by]:value(o.by??1),f.by,f.actors?.[o.harm==='who'?'what':'who']),
  remove:(o,f)=>{const a=f.actors?.[o.remove];if(a&&!a.guest)a.gone||end(a,f.by,'removed')},
  // The player, onto the floor of something.
  board(o){const a=those(o.board)[0];if(a)world.board?.(a,o.at||[0,0,0],o.facing);else refuse('nothing to go aboard')},
  // A hole below the waterline of whatever floats (flooding.js).
  leak(o,f,value){for(const a of those(o.leak,f))if(a.body&&!afloat.leak(a,{at:o.at,size:value(o.size??1),long:o.long||0}))refuse('nothing to flood')},
  // On ropes, from its place on board, so many metres down, or up again. One
  // that floats is let go when the water carries it.
  lower(o,f,value){for(const a of those(o.lower,f))if(a.holder?.def.aboard)a.winch={to:(a.hang||0)+value(o.by??60),speed:value(o.speed??.6)}},
  take:(o,f,value)=>take(f.actors?.[o.take],!o.for||o.for==='who'||o.for==='what'?f.actors?.[o.for||'who']:those(o.for,f)[0],o.berth===undefined?undefined:value(o.berth)),
  drop(o,f){for(const a of ['who','what'].includes(o.drop)?[f.actors?.[o.drop]]:actors.filter(a=>!a.gone&&a.tags.includes(o.drop)))if(a)release(a)},
  deliver(o,f){
   const a=f.actors?.[o.deliver],to=f.actors?.what
   for(const q of a?.held.splice(0)||[]){q.holder=null;q.gone=true;tell('delivered',fact(q,to,{by:a.by||a.team,team:a.team,friendly:a.team===to?.team}))}
  },
  push(o,f,value){const a=f.actors?.[o.push],n=f.n||[0,0,1];if(a&&!a.guest){const k=value(o.by??1)/a.kg;a.v=a.v.map((q,i)=>q+n[i]*k)}},
  // Degrees all at once: a spell, a bucket of water.
  warm(o,f,value){
   for(const a of ['who','what'].includes(o.warm)?[f.actors?.[o.warm]]:actors.filter(a=>a.tags.includes(o.warm)))if(a&&!a.gone&&a.effects.heat.gets){
    a.degrees=(a.degrees??a.def.degrees??air(a).degrees)+value(o.by??10)*a.effects.heat.gets;a.warmAt=0;spells=true
   }
  },
  // What somebody feels, a share from 0 to 1 by any name: cold in a storm,
  // hope at the sight of a light. Their wants weigh it (weighing.js).
  feel(o,f,value){
   for(const a of ['who','what'].includes(o.feel)?[f.actors?.[o.feel]]:actors.filter(a=>a.tags.includes(o.feel)))if(a&&!a.gone){
    a.feels||={};a.feels[o.what]=Math.max(0,Math.min(1,(a.feels[o.what]||0)+value(o.by??1)));a.asleep=false
   }
  },
  // Everything of one sort at once: a night that all crops grow through.
  all(o){for(const a of actors.filter(a=>!a.gone&&a.tags.includes(o.all)))turn(a,o.to)},
  // A new priority above all others, for a while: one thing, all of a sort, or
  // a kind of real animal. How they get there is up to them.
  urge(o,f,value){
   const until=o.for?clock+value(o.for):Infinity
   if(kinds[o.urge]||['who','what'].includes(o.urge)||actors.some(a=>a.tags.includes(o.urge))){
    const list=['who','what'].includes(o.urge)?[f.actors?.[o.urge]]:actors.filter(a=>a.tags.includes(o.urge))
    for(const a of list)if(a&&!a.gone&&!a.guest)a.urges=[{row:o.to,until},...(a.urges||[]).filter(u=>u.until>clock)].slice(0,4)
    return
   }
   const {who,what}=f.actors||{},at=(['who','what','player'].includes(o.to.seek)||places.has(o.to.seek))&&spot(o.to.seek,f,who,what)||nearest(you,{tag:o.to.seek})?.p
   if(!at||!world.animals?.rally?.(o.urge,at))return refuse('nobody to urge')
   if(o.for)later.push({time:until,go:()=>world.animals.rally(o.urge,null)})
  },
  // An explosion. How it looks and sounds is the world's business. What it
  // does to a game's things falls off with distance, and to nothing else.
  blast(o,f,value){
   const {who,what}=f.actors||{},at=spot(o.blast,f,who,what);if(!at)return refuse('no place')
   const go=()=>explode([...at],o,value(o.size??6),value(o.harm??0),value(o.push??0),f.by||who?.by||'',who)
   o.after?later.push({time:clock+value(o.after),go}):go()
  },
  // A force of nature: here, at a place, or so far right and ahead. Where it
  // goes is settled when it comes, because the place may have moved by then.
  strike(o,f,value){
   const {who,what}=f.actors||{},by=f.by||who?.by
   const place=q=>{if(!Array.isArray(q))return spot(q,f,who,what);const [e,n]=frame.way(...q);return [frame.o[0]+e,frame.o[1]+n]}
   const go=()=>{
    let p=place(o.at||'here');if(!p)return refuse('no place')
    if(o.ring){const a=2*Math.PI*roll(),d=between(o.ring);p=[p[0]+d*Math.cos(a),p[1]+d*Math.sin(a)]}
    const to=o.toward&&place(o.toward)
    strike(to?{...o,heading:(Math.atan2(to[0]-p[0],to[1]-p[1])*180/Math.PI+360)%360}:o,p,by,value)
   }
   o.after?later.push({time:clock+value(o.after),go}):go()
  },
  calm(o){for(const a of called())if(o.calm==='strike'||a.tags.includes(o.calm)){a.force.stop();end(a,'','calm')}},
  // The picture goes dark or white, and clears again.
  dim(o,f,value){
   const go=()=>world.dim?.(value(o.dim),value(o.over??.5),o.tint)
   o.after?later.push({time:clock+value(o.after),go}):go()
  },
  // A colour over the whole sky, and how much light comes through.
  sky(o,f,value){
   const go=()=>{
    const a=o.from*Math.PI/180,side=o.from===undefined?null:frame.way(Math.sin(a),Math.cos(a)).slice(0,2)
    world.sky?.(o.sky,value(o.share??1),value(o.light??1),value(o.over??2),side)
   }
   o.after?later.push({time:clock+value(o.after),go}):go()
  },
  // Fire goes through the fallen houses of the scene's town.
  burn(o,f,value){world.burn?.(o.burn,value(o.over??60))},
  // Something that is already there turns up somewhere else. `hidden` never
  // moves it while the player sees it, and only to where they don't look.
  // `away` names a thing that has to stay on the other side, such as a way out.
  bring(o,f,value){
   const go=()=>{
    const {who,what}=f.actors||{},eyes=o.hidden&&world.view?.(),exit=o.away&&whereIs(o.away)
    for(const a of actors.filter(a=>!a.gone&&!a.holder&&a.tags.includes(o.bring))){
     if(eyes&&a.seen)continue
     const from=spot(o.at||'player',f,who,what);if(!from)return refuse('no place')
     let p=null
     for(let i=0;i<40&&!p;i++){
      p=o.ring?ring({...o,kind:a.kind},from):[from[0],from[1],world.floor(from[0],from[1],from[2]+1)]
      if(eyes&&inView(eyes,[p[0],p[1],p[2]+(a.def.hover||a.r)],a.def.sight||60))p=null
      else if(exit&&Math.hypot(p[0]-exit[0],p[1]-exit[1])<Math.hypot(from[0]-exit[0],from[1]-exit[1]))p=null
     }
     if(!p){refuse('always in sight');continue}
     a.p=[p[0],p[1],p[2]+(a.def.hover||a.r*(a.def.rests??1))];a.old=[...a.p];a.v=[0,0,0];a.asleep=false;a.course=null
     const d=[you.p[0]-a.p[0],you.p[1]-a.p[1]],l=Math.hypot(...d)||1;a.axes=[[d[0]/l,d[1]/l,0],[d[1]/l,-d[0]/l,0],[0,0,1]]
     tell('placed',fact(a,null,{again:true,metres:Math.round(l)}))
    }
   }
   o.after?later.push({time:clock+value(o.after),go}):go()
  },
  // The player's eyes go to something, whatever they were looking at.
  look(o,f){const {who,what}=f.actors||{},a=o.look==='who'?who:o.look==='what'?what:whereIs(o.look,true),p=a&&(a.p||a);if(p)world.face?.([p[0],p[1],p[2]+(o.up||0)])},
  voice(o,f,value){
   const go=()=>{
    const {who,what}=f.actors||{},own=kinds[o.at]||actors.some(a=>a.tags.includes(o.at)),from=own?whereIs(o.at):spot(o.at||'here',f,who,what)
    if(from)world.sound?.(o.voice,o.ring?ring({ring:o.ring,up:1},from):from)
   }
   o.after?later.push({time:clock+value(o.after),go}):go()
  },
  // Later that day, in a simulation.
  cut(o,f,value){
   const go=()=>{const at=o.at&&frame.way(...o.at);world.cut?.(o,at&&[frame.o[0]+at[0],frame.o[1]+at[1]],frame.a)||refuse('no other time')}
   o.after?later.push({time:clock+value(o.after),go}):go()
  },
  change(o,f){const a=f.actors?.[o.change];if(a)turn(a,o.to)},
  // A name for what happens now, listed with the storms and floods.
  event(o,f,value,fill){
   const {who,what}=f.actors||{}
   world.event?.({name:fill(o.event),what:fill(o.what||''),why:fill(o.why||''),tone:o.tone||'',r:o.r||0,seconds:value(o.seconds??20),over:!!o.over,at:[...spot(o.at||'here',f,who,what)||you.p]})
  }
 }
 function turn(a,to){
  if(to.kind&&!a.guest)become(a,to.kind)
  for(const k of ['team','hp','mind'])if(k in to)a[k]=to[k]
  // The same course again starts from its first point.
  if(to.mind)a.trip=null
  if(to.lit!==undefined)a.lamps=to.lit
  if(to.effects){a.effects=effects.over(a.effects,to.effects);a.asleep=false}
  if(to.learn)learn(a,to.learn)
  if(to.forget)forget(a,to.forget)
 }
 // Anything may come to know an ability while it lives, or lose one.
 function learn(a,name){
  const k=scene.learn?.(name)
  if(!k||a.guest)return
  a.whole??=a.hp;a.skills||=[]
  if(k.package)return pack(a,k)
  if(!a.skills.some(q=>q.id===name)&&a.skills.length<12)a.skills.push({...k,ready:clock})
 }
 // One of a kind that `lasts` is somebody in particular: the third guard is
 // the same guard next time (remember.js). `lasting` finds them by that name.
 const lasting=new Map()
 function comeBack(a){
  // Whoever takes the place of a dead one is somebody new.
  let n=1;while(lasting.get(a.kind+'.'+n)?.gone===false)n++
  const known=!lasting.has(a.kind+'.'+n)&&scene.known?.[a.kind+'.'+n];lasting.set(a.kind+'.'+n,a);a.began={kind:a.kind,team:a.team}
  if(!known)return
  turn(a,{...known.kind&&kinds[known.kind]&&{kind:known.kind},...known.team!==undefined&&{team:known.team},...known.effects&&{effects:known.effects}})
  for(const k of known.learn||[])learn(a,k)
  for(const k of known.lost||[])forget(a,k)
  if(a.nature)for(const [k,v] of Object.entries(known.nature||{}))if(k in a.nature)a.nature[k]=v
 }
 // What each of them is like now, only as far as it is its own. Null for the dead.
 function lives(){
  const out={},round=n=>Math.round(n*1000)/1000
  for(const [name,a] of lasting){
   if(a.gone){out[name]=null;continue}
   const own=a.def.skills||[],q={},usual=powers[a.kind]
   if(a.kind!==a.began.kind)q.kind=a.kind
   if(a.team!==a.began.team)q.team=a.team
   const learnt=[...(a.packages||[]).filter(k=>!a.def.packages?.includes(k)),...(a.skills||[]).filter(k=>!k.of&&!own.some(o=>o.id===k.id)).map(k=>k.id)],lost=own.filter(k=>!a.skills?.some(o=>o.id===k.id)).map(k=>k.id)
   if(learnt.length)q.learn=learnt
   if(lost.length)q.lost=lost
   if(a.nature&&Object.keys(a.nature).length)q.nature=Object.fromEntries(Object.entries(a.nature).map(([k,v])=>[k,round(v)]))
   for(const k of Object.keys(a.effects||{}))for(const way of effects.list[k]?.ways||[])if(a.effects[k][way]!==usual[k][way])((q.effects||={})[k]||={})[way]=a.effects[k][way]
   out[name]=q
  }
  return out
 }
 // A whole package: what it can do, wants and is like, and how it takes part in
 // effects. It becomes theirs alone, whatever they are. A rock may get one.
 function pack(a,k){
  if((a.packages||=[...a.def.packages||[]]).includes(k.id)||a.packages.length>=12)return
  a.packages.push(k.id);if(!a.tags.includes(k.id))a.tags=[...a.tags,k.id]
  for(const q of k.skills)if(a.skills.length<12&&!a.skills.some(o=>o.id===q.id))a.skills.push({...q,ready:clock,of:k.id})
  if(k.effects)a.effects=effects.over(a.effects,k.effects)
  if(k.nature||k.drives||k.feels||k.wants){castMind.gains(a,k,roll);if(!a.mind&&(k.drives||k.wants))a.mind=[{go:'about'}]}
  if(k.voice)a.voice=k.voice
  a.asleep=false
 }
 // An ability, or a package with all that came with it. What its kind gives it
 // stays, and so does a setting that a rule changed since.
 function forget(a,name){
  if(a.skills)a.skills=a.skills.filter(k=>k.id!==name&&k.of!==name)
  if(!a.packages?.includes(name)||a.def.packages?.includes(name))return
  a.packages=a.packages.filter(k=>k!==name);a.tags=a.tags.filter(k=>k!==name)
  const k=scene.learn?.(name)
  if(k?.effects)a.effects=effects.over(a.effects,Object.fromEntries(Object.keys(k.effects).map(e=>[e,powers[a.kind]?.[e]||effects.usual[e]])))
  if(k)castMind.loses(a,k)
  if(k?.voice)a.voice=undefined
 }
 // What a skill does, in the words of cast-skills.js. Harm, blasts and pushes
 // are the ones that everything else in a game uses.
 let beams=[]
 const feats={
  harm(a,o,d){if(!o||o.gone)return;harm(o,d.harm,a.by||a.kind,a);if(o.gone&&castMind.eats(a,o))castMind.fed(a)},
  push(a,o,d){if(!o||o.guest||o.def.fixed)return;const l=Math.hypot(o.p[0]-a.p[0],o.p[1]-a.p[1])||1;o.v[0]+=(o.p[0]-a.p[0])/l*d.push;o.v[1]+=(o.p[1]-a.p[1])/l*d.push;o.asleep=false},
  leap(a,o,d){if(o)a.leap={from:clock,length:.65,speed:d.leap,way:Math.atan2(o.p[1]-a.p[1],o.p[0]-a.p[0])}},
  beam(a,o,d){if(!o)return;if(beams.length>=24)beams.shift();beams.push({a,o,from:[...a.p],to:[...o.p],color:parseInt(d.beam.slice(1),16),jagged:!!d.jagged,born:clock,until:clock+(d.jagged?.35:.22),seed:Math.floor(roll()*1e5)});tell('struck',fact(a,o,{by:a.by||a.kind}))},
  scare(a,o,d){for(const q of crowd(a,'prey',d.around??18))q.urges=[{row:{flee:a.kind,whom:a},until:clock+d.scare},...q.urges||[]].slice(0,4)},
  gather(a,o,d){for(const q of crowd(a,'friend',d.around??60))q.urges=[{row:{seek:a.kind,whom:a,stop:3},until:clock+d.gather},...q.urges||[]].slice(0,4)},
  heal(a,o,d){a.hp=Math.min(a.whole,a.hp+d.heal)},
  mend(a,o,d){if(o&&!o.gone)o.hp=Math.min(o.whole??o.def.hp??o.hp,o.hp+d.mend)},
  blast(a,o,d){explode([...a.p],{},d.blast,d.damage??40,8,a.by||a.kind,a)},
  // A force of nature or another thing of the game, called by this one: upon
  // whom it means, or else upon itself.
  strike(a,o,d){doing.strike({strike:d.strike,at:'what',power:d.power??2,...d.ring?{ring:[0,d.ring]}:{},...d.life?{life:d.life}:{}},fact(a,o||a),n=>n)},
  spawn(a,o,d){kinds[d.spawn]?spawn({spawn:d.spawn,count:d.count??1,at:'who',ring:[a.r+1,a.r+6],keep:['team','credit']},fact(a)):refuse('no kind '+d.spawn)},
  voice(a){const v=a.voice||a.def.voice;if(v)world.voice?.(a,v)},
  learn:(a,o,d)=>learn(a,d.learn),forget:(a,o,d)=>forget(a,d.forget)}
 const crowd=(a,sort,far)=>actors.filter(o=>o!==a&&!o.gone&&!o.guest&&!o.force&&castMind.sorts[sort](a,o)&&Math.hypot(o.p[0]-a.p[0],o.p[1]-a.p[1])<=far)
 const skills=globalThis.castSkills&&(scene.learn||Object.values(kinds).some(d=>d.skills))?castSkills.runner({clock:()=>clock,roll,size:()=>actors.length,actors:()=>actors,
  nearest(a,sort,far,beyond){
   let best=null,gap=far
   for(const o of [you,...actors]){
    if(o===a||o.gone||o.force||o.holder||!castMind.sorts[sort](a,o))continue
    // Reach is from skin to skin.
    const d=Math.hypot(o.p[0]-a.p[0],o.p[1]-a.p[1],o.p[2]-a.p[2])-a.r-o.r
    if(d<=gap&&d>=beyond){best=o;gap=d}
   }
   return best
  },
  act(a,o,d){for(const k of Object.keys(feats))if(k in d){feats[k](a,o,d);return}}}):null
 let bursts=0
 function explode(p,o,size,points,push,by,who){
  if(bursts>=12)return refuse('too many blasts')
  bursts++;world.blast?.(p,size);engulf(p,o,size,points,push,by,who)
 }
 function engulf(p,o,size,points,push,by,who){
  tell('blast',fact(who||you,null,{at:p,by,value:size}))
  for(const a of [you,...actors]){
   if(a.gone||a.force||a.holder||o.spares&&a.tags.includes(o.spares))continue
   const d=a.p.map((q,i)=>q-p[i]),l=Math.hypot(...d),near=1-Math.max(0,l-a.r)/size
   if(near<=0)continue
   if(push&&!a.guest&&!a.def.fixed){const k=push*near/(l||1);a.v=a.v.map((q,i)=>q+d[i]*k+(i===2?push*near*.5:0));a.asleep=false}
   if(points)harm(a,Math.max(1,Math.round(points*(.25+.75*near))),by,who)
  }
 }
 // Two hand things over, by the one rule for that in makings.js. What each
 // has is a list of amounts. Both the deal and its refusal are facts.
 const named=(k,n)=>{const word=scene.goods?.[k];return word?word[n===1?0:1]||word[0]:k}
 const listed=list=>Object.entries(list||{}).map(([k,n])=>n+' '+named(k,n)).join(' and ')
 doing.deal=(o,f,value)=>{
  const role=k=>k==='player'?you:f.actors?.[k],a=role(o.from||'who'),b=role(o.with||'what')
  if(!a||!b||a===b)return
  const row=scene.deals[o.deal]
  if(!makings.pace(row,dealt,o.deal+' '+a.id+' '+b.id,clock))return
  const q=makings.deal(row,a.purse,b.purse,value(o.times??1),value)
  if(!q.ok)return tell('refused',fact(a,b,{value:o.deal,why:q.why,good:named(q.good,2)}))
  tell('dealt',fact(a,b,{value:o.deal,gave:listed(q.gives.who),got:listed(q.gets.who),coins:(q.gets.who.coins||0)-(q.gives.who.coins||0)}))
 }
 // Shelves and purses that fill up again by themselves, as long as there is room.
 function restock(a){
  for(const [k,m] of Object.entries(a.def.makes||{})){
   const due=(a.due||={})[k]??=clock+m.every
   if(clock<due)continue
   a.due[k]=clock+m.every
   const n=Math.min(m.count||1,a.purse.room(k));if(n>0)a.purse.add(k,n)
  }
 }
 // Carries out the `do` list of one rule.
 function act(list,f,value=n=>n,fill=t=>t){
  for(const o of list||[]){
   const name='blast' in o?'blast':'strike' in o?'strike':Object.keys(o).find(k=>k in doing)
   if(!name)throw new Error('Unknown action '+Object.keys(o).join())
   doing[name](o,f,value,fill)
  }
 }

 // Somebody notices somebody: told when it begins, and again only after they
 // lost each other for a while.
 function notices(a,o,afraid){
  const last=(a.known||=new Map()).get(o.id);a.known.set(o.id,clock)
  if(last===undefined||clock-last>6)tell('saw',fact(a,o,{outcome:afraid?'flees':'chases',distance:Math.round(size(o.p.map((q,i)=>q-a.p[i]))),metres:Math.round(size(you.p.map((q,i)=>q-a.p[i])))}))
 }
 // Whether the player sees a thing: in the picture, near enough to be made
 // out, and nothing in between. Head or middle is enough.
 function inView(q,p,far,tall=0){
  const d=p.map((n,i)=>n-q.eye[i]),l=size(d)
  if(l>far||l>1&&dot(d,q.way)/l<q.cos)return false
  return q.clear(q.eye,p)||tall>0&&q.clear(q.eye,[p[0],p[1],p[2]+tall])
 }
 // Told when it begins, four times a second while it lasts, and at the end.
 function gaze(){
  const q=you.holder?null:world.view()
  for(const a of actors){
   if(!a.def.sight||a.gone)continue
   const on=!!q&&!a.holder&&inView(q,a.p,a.def.sight,.8*(a.def.hover||0)),was=!!a.seen;a.seen=on
   if(on||was)tell('gaze',fact(you,a,{by:'player',outcome:on?was?'holds':'began':'ended',seconds:on?.25:0,metres:Math.round(size(a.p.map((n,i)=>n-you.p[i])))}))
  }
 }
 const watched=Object.values(kinds).some(d=>d.sight)
 // ---- Hearing ---------------------------------------------------------------
 // Everybody who moves makes a noise, by one rule: faster, heavier and loaded
 // is louder, crouching is quieter, and so is rain on the leaves. How loud is
 // told in metres: as far as an ordinary ear (`hears:1`) can make it out. A
 // stroll is heard at 6 metres and a sprint at 40. Nobody asks where it came
 // from: a game, the player and a rolling stone are all the same to an ear.
 const eared=Object.values(kinds).some(d=>d.hears!==undefined)||!!scene.player?.loud
 // `audible`: how near the player is to being heard. From 1 on somebody does.
 let echoes=[],listened=0,audible=0
 function din(p,loud,by){if(eared&&loud>0){if(echoes.length>=24)echoes.shift();echoes.push({p:[...p],loud,by,until:clock+.5})}}
 function loudness(a){
  if(a.gone||a.force||a.def.fixed||a.def.ghost||a.asleep||a.holder||!a.guest&&!legs(a)&&a.def.hover)return 0
  if(a.guest&&you.air>.3)return 0
  const go=Math.hypot(a.v[0],a.v[1]),load=a.held.reduce((n,o)=>n+o.kg,0)
  return 1.15*go**1.5*Math.cbrt(Math.min(50,(a.kg||75)/75))*(1+load/25)*(a.guest&&you.low?.4:1)*(1-.5*(world.rain?.()||0))
 }
 // How loud the player is now: steps, or something that just went off by them.
 const own=()=>echoes.reduce((n,e)=>e.by===you?Math.max(n,e.loud):n,loudness(you))
 function listen(){
  const mine=own();audible=0;echoes=echoes.filter(e=>e.until>clock)
  const steps=[you,...actors].map(a=>({p:a.p,loud:loudness(a),by:a})).filter(e=>e.loud>.5)
  for(const a of actors){
   if(a.def.hears===undefined||a.gone||a.holder)continue
   const ear=value(a.def.hears);let best=null,most=0
   audible=Math.max(audible,ear*mine/Math.max(.5,size(you.p.map((n,i)=>n-a.p[i]))-a.r))
   for(const e of [...steps,...echoes]){
    if(e.by===a||e.by.kind===a.kind&&e.by!==you)continue
    const far=ear*e.loud,d=Math.hypot(e.p[0]-a.p[0],e.p[1]-a.p[1],e.p[2]-a.p[2])-a.r
    // 0 at the very edge of what it can hear, 1 right beside it.
    const near=far>0?1-Math.max(0,d)/far:0
    if(near>most){most=near;best=e}
   }
   const was=!!a.heard;a.heard=!!best
   if(best)a.noise=best.p.slice()
   if(best||was)tell('heard',fact(a,best?.by||a.heardBy||you,{by:best?.by.by,outcome:best?was?'holds':'began':'ended',...best&&{at:best.p.slice()},value:+most.toFixed(2),seconds:best?.25:0,metres:Math.round(size(a.p.map((n,i)=>n-(best||you).p[i])))}))
   a.heardBy=best?.by
  }
 }
 // Water reaches a thing, or leaves it. Four looks a second.
 function soak(){
  for(const a of [you,...actors]){
   if(a.gone||a.force||a.holder)continue
   if(a.body&&sails(a)){const wet=a.body.wet>(a.wet?.01:.04);if(a.wet!==undefined&&wet!==a.wet)tell(wet?'wet':'dry',fact(a,null,{depth:+(a.body.wet*Math.min(20,a.body.draft||1)).toFixed(2)}));a.wet=wet;continue}
   const depth=world.depth(a.p[0],a.p[1])||0,over=a.p[2]-(a.guest?.95:a.def.hover||a.r)>world.floor(a.p[0],a.p[1],a.p[2])+depth+.3,wet=!over&&(a.wet?depth>.04:depth>.12)
   if(a.wet!==undefined&&wet!==a.wet)tell(wet?'wet':'dry',fact(a,null,{depth:+depth.toFixed(2)}))
   a.wet=wet
  }
 }

 // Who stands in snow or mud that runs, deep and fast enough to take them.
 function smother(){
  for(const a of [you,...actors]){
   if(a.gone||a.force||a.holder||a.def.fixed)continue
   const [deep=0,u=0,v=0]=world.slide(a.p[0],a.p[1])||[],fast=Math.hypot(u,v),in_=deep>.45&&fast>3&&(a.air||0)<.4
   if(in_&&!a.swept)tell('swept',fact(a,null,{speed:+fast.toFixed(1),depth:+deep.toFixed(1)}))
   a.swept=in_
  }
 }
 // What a game wants to know all the time: how fast a thing is, or how far it
 // is from another, edge to edge. An avalanche begins where its snow does.
 function measure(what){
  if(what[1]==='ground'){const a=what[0]==='player'?you:actors.find(a=>!a.gone&&a.tags.includes(what[0]));return a?Math.max(0,a.p[2]-a.r-world.floor(a.p[0],a.p[1],a.p[2])):9999}
  const [one,other]=[what].flat().map(k=>k==='player'?you:actors.find(a=>!a.gone&&a.tags.includes(k)))
  if(!Array.isArray(what))return one?size(one.v):0
  if(!one||!other)return 9999
  if(other.force?.near)return Math.min(999,other.force.near(one.p[0],one.p[1]))
  return Math.min(9999,Math.max(0,size(one.p.map((q,i)=>q-other.p[i]))-one.r-other.r))
 }

 // ---- Minds ---------------------------------------------------------------
 // Rows are tried from the top. The first that has something to go to wins.
 function nearest(a,want){
  let best=null,gap=want.within||Infinity
  for(const o of [you,...actors]){
   if(o===a||o.gone||o.holder||!o.tags.includes(want.tag))continue
   if(want.team==='own'&&o.team!==a.team||want.team==='other'&&o.team===a.team)continue
   const d=Math.hypot(o.p[0]-a.p[0],o.p[1]-a.p[1],o.p[2]-a.p[2])
   if(d<gap){best=o;gap=d}
  }
  return best
 }
 // Marching in ranks is not a path that somebody drew. Each one keeps on its
 // course, turns back at the edge of the field, and does what the neighbour
 // with the latest news does. The rest follows from that.
 // A course is news: which way, how far to step nearer first, and since when.
 const course=a=>a.course||=(()=>{const [right,ahead]=frame.of([frame.o[0]+a.v[0],frame.o[1]+a.v[1]]),l=Math.hypot(right,ahead);return {way:l>.01?[right/l,ahead/l]:[1,0],news:0,heard:0,step:0}})()
 function outlook(a){
  const [right,ahead]=frame.of(a.p),w=field.radius?Math.sqrt(Math.max(0,field.radius**2-ahead**2)):field.width/2
  a.brink=right>w-a.r?'right':right<a.r-w?'left':''
  const near=ahead<(field.radius?-field.radius:-(field.behind||0))+a.r?'near':ahead>(field.radius||field.ahead)-a.r?'far':''
  const at=near||a.brink
  if(at!==(a.at||'')){a.at=at;if(at&&a.def.bound!==false)tell('edge',fact(a,null,{value:at}))}
 }
 function turnBack(a,row){
  const c=course(a)
  if(c.step>0||!(a.brink==='right'&&c.way[0]>0||a.brink==='left'&&c.way[0]<0))return
  c.way=[-c.way[0],c.way[1]];c.step=c.told=value(row.step||0);c.news=c.heard=clock
 }
 function hearsay(a,row){
  const c=course(a),lag=row.after??.05,far=(row.within??5)**2
  let best=null
  for(const o of actors){
   if(o===a||o.gone||!o.course||o.course.news<=c.news||clock-o.course.heard<lag||!o.tags.includes(row.match))continue
   if((o.p[0]-a.p[0])**2+(o.p[1]-a.p[1])**2<=far&&(!best||o.course.news>best.news))best=o.course
  }
  // The whole step is still ahead of it, wherever the neighbour has got to.
  if(best){c.way=[...best.way];c.step=best.told??best.step;c.told=c.step;c.news=best.news;c.heard=clock}
 }
 function keepOn(a,row,dt){
  const c=course(a),speed=value(row.speed??a.def.speed??3),v=c.step>0?frame.way(0,-speed):frame.way(...c.way.map(q=>q*speed))
  c.step=Math.max(0,c.step-speed*dt);a.v[0]=v[0];a.v[1]=v[1];if(!a.def.hover)a.v[2]=v[2]
  a.want='on'
 }
 // It goes where the hand on a control points, at its own speed. With
 // `to:'place'` the control is a map of the field, from its left edge to its
 // right one. It never leaves the field.
 function steered(a,row,dt){
  const own=row.steer==='player'&&world.hand?.(),c=own?{set:own}:control(row.steer);if(!c)return false
  // What coasts is only steered: the slope moves it.
  if(a.def.coasts||a.def.hangs){a.hand=c.set;a.want='steer';return true}
  const most=value(row.speed??a.def.speed??3)*(own?Math.sqrt(a.grown||1):1),[right,ahead]=frame.of(a.p),w=field?.width?field.width/2-a.r:Infinity
  let x=c.set[0]*most,y=c.set[1]*most
  // The player's own stick goes by where they look, and not by the field.
  if(own){const [e,n]=[Math.cos(own[2])*x+Math.sin(own[2])*y,Math.cos(own[2])*y-Math.sin(own[2])*x];[x,y]=frame.of([frame.o[0]+e,frame.o[1]+n])}
  if(row.to==='place'){const gap=c.set[c.def.screen.way==='up'?1:0]*w-right;x=Math.max(-most,Math.min(most,gap/dt));y=0}
  if(field?.width){
   x=Math.max(Math.min(0,(-w-right)/dt),Math.min(Math.max(0,(w-right)/dt),x))
   y=Math.max(Math.min(0,(-(field.behind||0)-ahead)/dt),Math.min(Math.max(0,(field.ahead-ahead)/dt),y))
  }else if(field?.radius){const [e,n]=[right+x*dt,ahead+y*dt],l=Math.hypot(e,n);if(l>field.radius&&l>Math.hypot(right,ahead)){
   // The player glides along the edge. A thing on a slider stops there.
   const out=own?(x*right+y*ahead)/(Math.hypot(right,ahead)**2||1):0;x=own?x-out*right:0;y=own?y-out*ahead:0
  }}
  const v=frame.way(x,y),go=Math.hypot(x,y);a.want='steer'
  if(afoot(a)){if(go>.05){a.aim=Math.atan2(v[1],v[0]);a.haste=go}return true}
  // `turn` is how fast it can change its way, in metres a second each second.
  if(own&&a.def.turn){const d=[v[0]-a.v[0],v[1]-a.v[1]],k=Math.min(1,a.def.turn*dt/(Math.hypot(...d)||1));a.v[0]+=d[0]*k;a.v[1]+=d[1]*k;return true}
  a.v[0]=v[0];a.v[1]=v[1]
  return true
 }
 // `steps`: it goes the way the one it follows has gone, up the stair and round
 // the corner, and never straight at a wall between them. Whoever is followed
 // leaves a mark every .7 m, on the deck it stood on, so the way sails along.
 const PACE=.7
 function footprints(o){
  const w=o.prints??={first:0,marks:[]},at=m=>m.of&&!m.of.gone?frames.world(m.of,m.at):m.at,last=w.marks.at(-1)
  if(w.at!==clock){
   w.at=clock
   if(!last||size(at(last).map((n,i)=>n-o.p[i]))>PACE){
    footing(o,o.p[0],o.p[1],o.p[2],-1e9);w.marks.push(deck?{of:deck,at:frames.local(deck,o.p)}:{at:[...o.p]})
    if(w.marks.length>400){w.marks.shift();w.first++}
   }
  }
  return {first:w.first,marks:w.marks,at}
 }
 // Where to put its feet next, and how far it is along that way.
 function inSteps(a,o){
  const w=footprints(o),end=w.first+w.marks.length,far=n=>{const p=w.at(w.marks[n-w.first]);return Math.abs(p[2]-a.p[2])>1.4?1e9:Math.hypot(p[0]-a.p[0],p[1]-a.p[1])}
  // It sets out for where the other stands now, and where the way comes by
  // again later it leaves out the round between.
  if(a.tread?.of!==o)a.tread={of:o,n:end-1,look:0}
  const q=a.tread,all=clock>q.look;q.n=Math.max(q.n,w.first);if(all)q.look=clock+.4
  for(let i=all?end-1:Math.min(end-1,q.n+4);i>=q.n;i--)if(far(i)<(a.blocked?1.7:.8)){q.n=i+1;break}
  const to=q.n<end?w.at(w.marks[q.n-w.first]):o.p
  return {to,more:PACE*Math.max(0,end-1-q.n)}
 }
 function think(a,dt){
  a.aim=undefined
  const full=a.held.length>=(a.def.holds||0)
  if(a.urges)a.urges=a.urges.filter(u=>u.until>clock)
  for(const row of a.urges?.length?[...a.urges.map(u=>u.row),...a.mind||[]]:a.mind){
   if(row.match){hearsay(a,row);continue}
   if(row.turn){turnBack(a,row);continue}
   if(row.along)continue
   if(row.steer){if(steered(a,row,dt))return;continue}
   if(row.go==='on'){keepOn(a,row,dt);return}
   if(row.if==='full'&&!full||row.if==='carrying'&&!a.held.length||row.if==='room'&&full||row.if==='seen'&&!a.seen||row.if==='unseen'&&a.seen||row.if==='heard'&&!a.heard||row.if==='unheard'&&a.heard)continue
   // It lies down where it is, until another wish comes first.
   if(row.go==='rest'){a.want='rest';a.v[0]*=Math.exp(-6*dt);a.v[1]*=Math.exp(-6*dt);return}
   // `about`: whatever its own drives say.
   const own=row.go==='about'&&a.wits?castMind.wish(a,{clock:()=>clock,roll,find:(a,tag,within)=>nearest(a,{tag,within}),all:()=>[you,...actors.filter(o=>!o.force)]}):null
   if(own?.still){a.want=own.graze?'graze':own.doze?'rest':'stand';if(!steers(a)){a.v[0]*=Math.exp(-4*dt);a.v[1]*=Math.exp(-4*dt)}return}
   const o=row.whom?row.whom.gone?null:row.whom:own?own.to||own.flee:row.seek||row.flee?nearest(a,{tag:row.seek||row.flee,...row}):null,walk=o&&row.steps?inSteps(a,o):null,to=walk?walk.to:o?o.p:own?own.spot:row.go==='home'?a.home:row.go==='noise'?a.noise:null
   if(!to)continue
   if(o&&hears.has('saw'))notices(a,o,row.flee||own?.flee)
   const k=row.flee||own?.flee?-1:1,d=[0,1,2].map(i=>k*(to[i]-a.p[i]));if(a.def.hover)d[2]=0
   const l=size(d)+(walk?.more||0),goal=value(row.speed??a.def.speed??3)*(own?.pace??1),stop=row.stop??own?.stop??0,off=row.flee||own?.flee||row.pull
   const near=off?1:stop&&legs(a)&&globalThis.elbowRoom?.waits(a,l-stop)?0:Math.max(0,Math.min(1,(l-stop)/2))
   a.want=row.seek||row.flee||a.wits?.why||row.go
   if(l<.05)return
   if(walk){const q=l/(size(d)||l);for(let i=0;i<3;i++)d[i]*=q}
   // Legs carry a body where it looks, so one on foot only sets out a course.
   if(!row.pull){a.aim=Math.atan2(d[1],d[0]);a.haste=goal*near;if(steers(a)){if(row.stop)a.face=[d[0]/l,d[1]/l,0];return}}
   if(row.stop)a.face=[d[0]/l,d[1]/l,0]
   // `pull` only bends the path a little. Otherwise it steers with purpose.
   const speed=size(a.v),rate=(row.pull??(a.def.turn||8))*dt
   if(row.pull){a.v=a.v.map((q,i)=>q+d[i]/l*rate);const now=size(a.v),cap=Math.max(goal,Math.min(speed,now));if(now>cap)a.v=a.v.map(q=>q*cap/now)}
   else for(let i=0;i<(a.def.hover?2:3);i++){const gap=d[i]/l*goal*near-a.v[i];a.v[i]+=Math.max(-rate,Math.min(rate,gap))}
   return
  }
  if(a.def.hover&&!sails(a)){a.v[0]*=Math.exp(-2*dt);a.v[1]*=Math.exp(-2*dt)}
 }

 // ---- Motion ---------------------------------------------------------------
 // An animal goes on foot. It walks round what is in its way, keeps to the
 // side it chose, and never climbs a wall. One that has been held up for long
 // slips through, so no game waits for an animal that cannot get out.
 const legs=a=>a.def.beast!==undefined||a.def.person!==undefined
 const afoot=a=>legs(a)&&!a.def.ghost&&!!world.walk
 // What floats or is steered goes by afloat.js. Something with legs only does
 // while the water is too deep to stand in.
 const sails=a=>!!world.sea&&!!globalThis.afloat?.has(a.def)&&!a.def.fixed&&(!legs(a)||!!a.adrift),steers=a=>afoot(a)||sails(a)
 const sweepWay=[.45,.9,1.35,1.8,2.3,2.8]
 // How high it stands there, or null where something is in the way.
 function onto(a,foot,x,y){
  const z=a.free>clock||a.rest?world.floor(x,y,foot[2]):world.walk(foot,x,y,a.r)
  return carriers.length&&(a.rest||z!==null)?footing(a,x,y,foot[2],z):z
 }
 function stride(a,dt){
  // Whoever is new begins on its feet, however tall it is.
  if(a.age<.05&&!a.rest)a.p[2]=Math.max(a.p[2],world.floor(a.p[0],a.p[1],a.p[2])+(a.def.hover||0))
  // A leap keeps the way it set out on, faster than legs, and comes down again.
  const leap=a.leap&&(clock-a.leap.from)/a.leap.length
  if(leap>=1)a.leap=null
  if(a.leap){a.aim=a.leap.way;a.haste=a.leap.speed}
  const now=Math.hypot(a.v[0],a.v[1]),gain=(a.leap?60:a.def.turn||8)*dt,wish=a.aim===undefined?0:a.haste
  const speed=now+Math.max(-gain,Math.min(gain,wish-now)),foot=[a.p[0],a.p[1],a.p[2]-(a.def.hover||0)-(a.air||0)]
  a.air=a.leap?Math.sin(Math.PI*leap)*.16*a.leap.speed:0
  if(clock>(a.markAt??-1)){
   const stood=a.mark&&Math.hypot(a.p[0]-a.mark[0],a.p[1]-a.mark[1])<1.5
   if(stood&&a.blocked){a.free=clock+1.5}
   a.mark=[...a.p];a.markAt=clock+5;a.blocked=false
  }
  if(speed>.05){
   const want=a.aim??Math.atan2(a.v[1],a.v[0])
   if(!(a.sideUntil>clock))a.side=0
   const sides=a.side?[a.side,-a.side]:a.id%2?[1,-1]:[-1,1]
   let done=false
   for(const w of [0,...sides.flatMap(q=>sweepWay.map(n=>n*q))]){
    const x=foot[0]+Math.cos(want+w)*speed*dt,y=foot[1]+Math.sin(want+w)*speed*dt
    const z=onto(a,foot,x,y)
    if(z===null)continue
    a.v[0]=Math.cos(want+w)*speed;a.v[1]=Math.sin(want+w)*speed
    if(w){a.side=Math.sign(w);a.sideUntil=clock+2;a.blocked=true}
    a.p=[x,y,z+(a.def.hover||0)+a.air];done=true;break
   }
   if(!done){a.v[0]=a.v[1]=0;a.blocked=true}
  }else a.p[2]=(onto(a,foot,foot[0],foot[1])??foot[2])+(a.def.hover||0)+a.air
  if(carriers.length||a.rest){onto(a,[a.p[0],a.p[1],a.p[2]-(a.def.hover||0)-a.air],a.p[0],a.p[1]);settleOn(a,(a.def.hover||0)+a.air)}
  a.v[2]=0;facing(a,dt)
 }
 function facing(a,dt){
  const go=Math.hypot(a.v[0],a.v[1]),f=a.def.faces?frame.way(0,a.def.faces==='near'?-1:1):go>.3?[a.v[0]/go,a.v[1]/go,0]:a.face
  if(!f)return
  if(!legs(a)){a.axes=[f,[f[1],-f[0],0],[0,0,1]];return}
  // Nothing with legs turns on the spot in one frame.
  const from=Math.atan2(a.axes[0][1],a.axes[0][0]),gap=Math.atan2(f[1],f[0])-from,turn=from+Math.max(-7*dt,Math.min(7*dt,Math.atan2(Math.sin(gap),Math.cos(gap))))
  const e=[Math.cos(turn),Math.sin(turn),0];a.axes=[e,[e[1],-e[0],0],[0,0,1]]
 }
 // ---- On something that moves -----------------------------------------------
 // Whatever has floors (`aboard`) carries what comes to lie or stand on them:
 // a ship, a cart, a lift, a beast with a tower on its back (frames.js).
 // `HOLD` is how firmly a thing lies there, as a share of its weight.
 const HOLD=.3
 let carriers=[]
 // One that neither floats nor is steered has a box as well.
 function stand(a){
  const b=a.body||=afloat.begin(a.def,a.axes),[f,r]=a.axes,yaw=Math.atan2(f[1],f[0]),d=yaw-b.yaw
  b.spin=Math.atan2(Math.sin(d),Math.cos(d))/STEP;b.yaw=yaw;b.pitch=Math.asin(Math.max(-1,Math.min(1,f[2])));b.roll=Math.asin(Math.max(-1,Math.min(1,r[2]/Math.max(.1,Math.cos(b.pitch)))))
 }
 const aboveDeck=(c,at,r=0)=>{const {back,front,left,right,keel}=c.body.box;return at[0]>back-r&&at[0]<front+r&&at[1]>left-r&&at[1]<right+r&&at[2]>keel-.5}
 // The floor under a foot at x, y, z: [height, whose floor it is], the ground's
 // own when nothing carries.
 let deck=null
 function footing(a,x,y,z,ground){
  deck=null
  for(const c of carriers)if(c!==a&&c.body&&afloat.near(c,x,y,0)&&!frames.on(c,a)){
   const at=frames.local(c,[x,y,z]),top=!aboveDeck(c,at)?null:c.top?(q=>q<=at[2]+.55?q:null)(c.top(at[0],at[1])):decks.floor(c.def,...at)
   if(top!==null){const h=frames.world(c,[at[0],at[1],top])[2];if(h>ground){ground=h;deck=c}}
  }
  return ground
 }
 const floorOf=(a,x,y,z,low)=>carriers.length?footing(a,x,y,z-low,world.floor(x,y,z)):(deck=null,world.floor(x,y,z))
 // Before it moves by itself, what carries it moves it.
 function ride(a){
  const c=a.rest.of
  if(c.gone||c.holder||c.aloft||!c.body){frames.free(a);a.asleep=false;return}
  frames.take(a)
  const b=c.body,g=world.gravity(),fall=[-Math.sin(b.pitch)*g,-Math.sin(b.roll)*g]
  a.rest.slips=Math.hypot(...fall)>HOLD*g&&!legs(a)
  if(a.rest.slips){
   const [f,r]=c.axes;a.asleep=false
   for(let i=0;i<2;i++)a.v[i]+=(f[i]*fall[0]+r[i]*fall[1])*STEP
  }
 }
 function hold(a,dt){const l=Math.hypot(a.v[0],a.v[1]),k=l?Math.max(0,1-HOLD*world.gravity()*dt/l):0;a.v[0]*=k;a.v[1]*=k}
 // After it has moved: does it lie on a floor of something, and stay inside?
 function settleOn(a,low){
  if(!deck){if(a.rest)frames.free(a);return}
  if(a.rest?.of===deck&&!a.def.ghost&&!deck.top){
   const at=frames.local(deck,a.p),[f,r]=decks.clear(deck.def,at[0],at[1],at[2]-low,Math.min(.5,a.r),Math.max(.8,2*a.r))
   if(f!==at[0]||r!==at[1]){a.p=frames.world(deck,[f,r,at[2]]);a.v[0]*=.3;a.v[1]*=.3}
  }
  frames.lie(a,deck)
 }
 function turnBody(a,dt){
  const angle=size(a.w)*dt
  if(angle<1e-5)return
  const n=a.w.map(q=>q*dt/angle),c=Math.cos(angle),s=Math.sin(angle)
  a.axes=a.axes.map(q=>{const d=dot(q,n)*(1-c),x=cross(n,q);return q.map((e,i)=>e*c+x[i]*s+n[i]*d)})
 }
 // A storm takes whatever can't hold on. `grip` is the wind, in metres a
 // second, that tears a thing loose. Air drags it by its size and its weight,
 // it falls again where the wind lets go, and it lies where it came down.
 function carried(a,dt){
  if(clock>=(a.airAt||0)){a.airAt=clock+(a.aloft?.05:.2)+a.id%7*.01;a.air3=world.wind(a.p,a.r,a.def.grip)}
  const air=a.air3,speed=air?Math.hypot(air[0],air[1]):0
  if(!a.aloft){
   if(speed<=(a.def.grip??(a.def.fixed?45:a.body&&a.kg>500?60:22)))return false
   a.aloft=true;a.asleep=false;a.w=some().map(n=>n*(1+2*roll()));tell('lifted',fact(a,null,{speed:Math.round(speed)}))
   if(a.gone||!a.aloft)return true
  }
  const v=air||[0,0,0],d=[v[0]-a.v[0],v[1]-a.v[1]],k=Math.min(4,2.4*a.r*a.r*Math.hypot(...d)/a.kg)*dt
  a.v[0]+=d[0]*Math.min(1,k);a.v[1]+=d[1]*Math.min(1,k)
  a.v[2]+=(Math.min(1,.35+4/Math.cbrt(a.kg))*v[2]-world.gravity()*a.effects.gravity.gets)*dt;a.v[2]=Math.max(-40,Math.min(25,a.v[2]))
  a.p=a.p.map((q,i)=>q+a.v[i]*dt)
  const rest=world.floor(a.p[0],a.p[1],a.p[2])+a.r*(a.def.rests??.5)
  if(a.p[2]<rest){
   a.p[2]=rest;const fall=-a.v[2];a.v[0]*=.9;a.v[1]*=.9;a.v[2]=Math.max(0,.25*fall);a.w=a.w.map(q=>.7*q)
   if(speed<8&&Math.hypot(...a.v)<1.5){a.v=[0,0,0];a.w=[0,0,0];a.aloft=false;a.airAt=clock+1;if(legs(a)){const f=Math.atan2(a.axes[0][1],a.axes[0][0]);a.axes=[[Math.cos(f),Math.sin(f),0],[Math.sin(f),-Math.cos(f),0],[0,0,1]]}else a.asleep=true;tell('landed',fact(a,null,{speed:Math.round(fall)}))}
  }
  return true
 }
 // Lifted by somebody strong, or let go up there. It falls, bounces off walls,
 // and gets up where it comes to rest.
 function tossed(a,dt){
  a.body=undefined;a.v[2]=Math.max(-60,a.v[2]-world.gravity()*(a.def.weight||1)*a.effects.gravity.gets*dt)
  const to=a.p.map((q,i)=>q+a.v[i]*dt),hit=world.sweep?.(a.p,to,a.r)
  if(hit){
   const into=a.v[0]*hit.nx+a.v[1]*hit.ny
   for(let i=0;i<2;i++)to[i]=a.p[i]+(to[i]-a.p[i])*Math.max(0,hit.t-.01)
   if(into<0){a.v[0]-=1.3*into*hit.nx;a.v[1]-=1.3*into*hit.ny}
  }
  a.p=to
  const rest=world.floor(a.p[0],a.p[1],a.p[2])+a.r*(a.def.rests??1)
  if(a.p[2]>=rest||a.v[2]>0)return
  const speed=-a.v[2];a.p[2]=rest;a.v=[a.v[0]*.85,a.v[1]*.85,Math.max(0,.2*speed-.5)]
  if(a.def.breaks&&speed>1)tell('landed',fact(a,null,{speed}))
  if(!a.gone&&Math.hypot(...a.v)<.5){a.v=[0,0,0];a.w=[0,0,0];a.tossed=false}
 }
 // The wind reaches the player too, unless they are inside something.
 function swept(){
  if(!hears.has('lifted')||you.holder||clock<(you.airAt||0))return
  you.airAt=clock+.25
  const air=world.wind(you.p,.5),speed=air?Math.hypot(air[0],air[1]):0
  const holds=you.def.grip??22
  if(speed>holds&&!you.aloft)tell('lifted',fact(you,null,{speed:Math.round(speed)}))
  you.aloft=speed>holds
 }
 // ---- Courses ---------------------------------------------------------------
 // A line of points in time (courses.js). Heights are above the ground or the
 // water under each point. Whoever sets out beside the first point stays that
 // far beside the line, so several on one course are a formation.
 const foothold=a=>a.def.hover||a.r*(a.def.rests??1)
 const routes=new Map()
 function route(name){
  if(!routes.has(name)){
   const c=scene.courses?.[name];if(!c)return null
   const points=c.points.map(([right,ahead,up])=>{const [e,n]=frame.way(right,ahead),x=frame.o[0]+e,y=frame.o[1]+n,z=world.floor(x,y,1e4);return [x,y,z+(world.depth?.(x,y)||0)+up]})
   if(c.loop)points.push([...points[0]])
   routes.set(name,courses.make(points,{when:c.speed?undefined:c.points.map(q=>q[3]),speed:c.speed,loop:c.loop,rest:c.rest}))
  }
  return routes.get(name)
 }
 // The first wish of a mind that is a course, unless it is over.
 const bound=a=>{const row=(a.urges?.length?[...a.urges.filter(u=>u.until>clock).map(u=>u.row),...a.mind||[]]:a.mind)?.[0];return row?.along&&a.trip?.over!==row?row:null}
 function travel(a,row,dt){
  const c=route(row.along);if(!c)return false
  let q=a.trip
  if(q?.row!==row){
   const o=c.at(0),sea=world.depth?.(a.p[0],a.p[1])||0,up=a.age<.1&&(a.lift||sea&&a.def.floats===undefined)?(a.lift||0)+world.floor(a.p[0],a.p[1],1e4)+sea:a.p[2]-foothold(a),l=Math.hypot(o.v[0],o.v[1])||1,f=[o.v[0]/l,o.v[1]/l],d=[a.p[0]-o.p[0],a.p[1]-o.p[1]]
   q=a.trip={row,t:-(row.after||0),side:[d[0]*f[1]-d[1]*f[0],d[0]*f[0]+d[1]*f[1],up-o.p[2]].map(n=>Math.abs(n)<.5?0:n),f}
   a.axes=courses.pose(a.def.flies,o.v,o.a,world.gravity(),a.axes)
  }
  a.asleep=false
  if((q.t+=dt)<0){a.v=[0,0,0];return true}
  const o=c.at(q.t),l=Math.hypot(o.v[0],o.v[1])
  if(l>.3)q.f=[o.v[0]/l,o.v[1]/l]
  const [r,h,u]=q.side,to=[o.p[0]+q.f[1]*r+q.f[0]*h,o.p[1]-q.f[0]*r+q.f[1]*h,o.p[2]+u+foothold(a)]
  a.v=to.map((n,i)=>q.last?(n-q.last[i])/dt:o.v[i]);q.last=to;a.p=[...to];a.want='along'
  a.axes=courses.ease(a.axes,courses.pose(a.def.flies,o.v,o.a,world.gravity(),a.axes),1-Math.exp(-dt*(a.def.flies==='thrust'?1.6:3)))
  if(a.def.flies==='thrust'&&world.wash&&clock>(a.washed||0)){
   a.washed=clock+.1;const floor=world.floor(a.p[0],a.p[1],a.p[2]),gap=a.p[2]-foothold(a)-floor
   if(gap<35&&(!c.loop&&q.t<c.whole))world.wash(a.p,floor,1-gap/35)
  }
  if(!c.loop&&q.t>=c.whole){q.over=row;if(scene.courses[row.along].rest&&scene.courses[row.along].rest!=='start')a.v=[0,0,0];tell('arrived',fact(a,null,{value:row.along}))}
  return true
 }
 // What it carries, and what that carries in its turn.
 function burden(a,deep=0){
  let kg=world.rider?.(a)||0
  for(const o of a.held)kg+=o.kg+(o.held.length&&deep<4?burden(o,deep+1):0)
  if(a.def.aboard)for(const o of actors)if(o.rest?.of===a&&!o.holder&&!o.gone&&o!==you)kg+=o.kg+(deep<4?burden(o,deep+1):0)
  return kg
 }
 function sail(a,dt){
  const helm=a.helm?.until>clock?a.helm:a.aim!==undefined&&a.haste>.05?{way:a.aim,forward:Math.min(1,a.haste/(a.def.steer?.speed??a.def.speed??3))*Math.max(.15,Math.cos(a.aim-(a.body?.yaw??a.aim)))}:null
  if(!(clock<a.loadAt)){a.loadAt=clock+.5;a.load=burden(a)}
  const {news,knock}=afloat.step(a,dt,world,helm)
  // Told at every twentieth of the hull that has filled, and once it is under.
  if(a.flood){
   const n=Math.floor(20*a.flood.share),f=()=>fact(a,null,{value:5*n,lean:Math.round(Math.abs(a.flood.trim)*180/Math.PI)})
   if(n>(a.filled||0)){a.filled=n;tell('flooding',f())}
   if(a.flood.sunk&&!a.sunk){a.sunk=true;tell('sunk',f())}
  }
  if(news)tell(news,fact(a,null,{speed:+Math.hypot(a.v[0],a.v[1]).toFixed(1),depth:+(a.body.wet*Math.min(20,a.body.draft)).toFixed(2)}))
  if(knock>1&&clock>(a.knocked||0)){a.knocked=clock+.5;tell('landed',fact(a,null,{speed:+knock.toFixed(1)}))}
 }
 // Something that can hang from a rope. In the air only its weight, the wind
 // and a little push of the hand move it. A taut rope takes away whatever leads
 // out of its reach and leaves the rest, which is all that a swing is. Pulling
 // the rope in shortens it, and like any swing it gets faster by that.
 function hang(a,dt){
  const c=a.def.hangs,q=a.rope,[side,ahead,yaw=0]=a.hand||[0,0,0],push=(c.push??4)*(q?1:.45)*dt
  a.v[0]+=(Math.cos(yaw)*side+Math.sin(yaw)*ahead)*push;a.v[1]+=(Math.cos(yaw)*ahead-Math.sin(yaw)*side)*push
  const slow=Math.max(0,1-(c.drag??.004)*size(a.v)*dt);a.v=a.v.map(n=>n*slow)
  let up=[0,0,1]
  if(q){
   if(q.to.gone||q.to.holder||!q.to.tags.includes(q.tag))castOff(a)
   else{
    q.length=Math.max(q.least,q.length-(c.reel??0)*dt)
    const d=a.p.map((n,i)=>n-q.to.p[i]),l=size(d)||1,n=d.map(k=>k/l)
    if(l>=q.length){const out=dot(a.v,n)+Math.min(9,(l-q.length)*8);if(out>0)a.v=a.v.map((k,i)=>k-out*n[i])}
    up=n.map(k=>-k)
   }
  }
  const go=Math.hypot(a.v[0],a.v[1]),soft=1-Math.exp(-6*dt),was=a.axes[2]
  // It faces the way it flies. On the way back of a swing it doesn't turn round.
  a.course3??=Math.atan2(frame.a[0],frame.a[1])
  const way=Math.atan2(a.v[0],a.v[1])-a.course3,off=Math.atan2(Math.sin(way),Math.cos(way))
  if(go>3&&(!q||Math.abs(off)<1.4))a.course3+=off*(1-Math.exp(-(q?1.1:1.8)*dt))
  // `steady` takes the sideways sway out, for whoever wants to get somewhere.
  if(c.steady){const to=a.hand?.[2]??a.course3,r=[Math.cos(to),-Math.sin(to)],aside=(a.v[0]*r[0]+a.v[1]*r[1])*(1-Math.exp(-c.steady*dt));a.v[0]-=aside*r[0];a.v[1]-=aside*r[1]}
  // The one it would catch now stands out.
  if(c.marks&&clock>=(a.sought||0)){a.sought=clock+.1;const o=anchor(a,c.marks,q?.to);if(o)o.picked=clock+.15}
  const w0=was.map((k,i)=>k+(up[i]-k)*soft),wl=size(w0)||1,w=w0.map(k=>k/wl),f=[Math.sin(a.course3),Math.cos(a.course3),0],k=dot(f,w),g=f.map((m,i)=>m-k*w[i]),gl=size(g)||1,fore=g.map(m=>m/gl)
  a.axes=[fore,cross(fore,w),w]
 }
 // What a rope would catch: something of that sort within reach that is not far
 // below, rather ahead and above than behind. Ahead is where the player looks.
 function anchor(a,tag,not){
  const reach=a.def.hangs?.reach??40,yaw=a.hand?.[2]??a.course3??Math.atan2(frame.a[0],frame.a[1])
  let best=null,most=-1e9
  for(const o of actors){
   if(o===a||o===not||o.gone||o.holder||!o.tags.includes(tag))continue
   const d=o.p.map((n,i)=>n-a.p[i]),l=size(d);if(l>reach||l<1||d[2]<-.15*l)continue
   const worth=1.2*(d[0]*Math.sin(yaw)+d[1]*Math.cos(yaw))/l+.5*d[2]/l-.6*l/reach
   if(worth>most){most=worth;best=o}
  }
  return best
 }
 const hung=()=>actors.filter(a=>a.rope&&!a.gone)
 function castOff(a){const q=a.rope;if(!q)return;a.rope=null;tell('unhooked',fact(a,q.to,{speed:+size(a.v).toFixed(1),up:+a.v[2].toFixed(1),seconds:+(clock-q.since).toFixed(1)}))}
 function hook(a,tag){
  const o=a&&!a.gone&&anchor(a,tag,a.rope?.to);if(!o)return refuse('nothing to hook')
  if(a.rope)castOff(a)
  const l=size(a.p.map((n,i)=>n-o.p[i]))
  a.rope={to:o,tag,length:l,least:Math.min(l,a.def.hangs?.short??5),since:clock};a.asleep=false
  tell('hooked',fact(a,o,{metres:Math.round(l)}))
 }
 // Something on runners, skis or a smooth belly. Gravity draws it down the real
 // slope, the ground takes back what goes into it, and it leaves the ground
 // where the land falls away faster than it does. The hand turns it, leans it
 // forward or brakes, and the edges hold it to the way it points.
 function coast(a,dt){
  const c=a.def.coasts,low=a.r*(a.def.rests??1),at=(x,y)=>world.floor(x,y,a.p[2]+1),[x,y]=a.p,e=.9
  let n=[at(x-e,y)-at(x+e,y),at(x,y-e)-at(x,y+e),2*e];const l=size(n);n=n.map(q=>q/l)
  const gap=a.p[2]-at(x,y)-low,into=dot(a.v,n),[side,ahead]=a.hand||[0,0],was=a.air||0
  a.course3??=Math.hypot(a.v[0],a.v[1])>.3?Math.atan2(a.v[0],a.v[1]):Math.atan2(frame.a[0],frame.a[1])
  // A small dip is ridden out, from a real edge it flies.
  const down=gap<.03||!was&&gap<.35&&into<1.6
  if(!down){
   a.air=was+dt;a.course3+=side*(c.turn??1.5)*.5*dt
  }else{
   if(gap>0&&!was)a.p[2]-=gap
   a.v=a.v.map((q,i)=>q-into*n[i])
   if(was>.25)tell('landed',fact(a,null,{speed:+Math.max(0,-into).toFixed(1),seconds:+was.toFixed(1),value:'ground'}))
   a.air=0
   let go=size(a.v);a.course3+=side*(c.turn??1.5)*Math.min(1,go/5)*dt
   const f=[Math.sin(a.course3),Math.cos(a.course3),0],k=dot(f,n),h0=f.map((q,i)=>q-k*n[i]),hl=size(h0)||1,h=h0.map(q=>q/hl)
   let along=dot(a.v,h);const slip=a.v.map((q,i)=>q-along*h[i]),kept=Math.exp(-(c.grip??3)*dt),lost=dot(slip,slip)*(1-kept*kept)
   // Most of what the edges take from the slip goes into the new way.
   along=Math.sign(along||1)*Math.sqrt(along*along+.75*lost)
   const rub=(c.rub??.06)*world.gravity()*n[2]+(ahead<0?-ahead*(c.brake??5):0),air=(c.drag??.008)*(ahead>0?1-.35*ahead:1)
   along-=Math.sign(along)*Math.min(Math.abs(along),(rub+air*along*along)*dt)
   if(ahead>0&&along<6)along+=ahead*(c.push??2.5)*dt
   a.v=h.map((q,i)=>q*along+slip[i]*kept)
  }
  // It lies on the slope, and leans into the turn.
  const up0=a.up3||n,soft=1-Math.exp(-(a.air?1.5:9)*dt),up1=up0.map((q,i)=>q+((a.air?[0,0,1][i]:n[i])-q)*soft),ul=size(up1),up=up1.map(q=>q/ul);a.up3=up
  const f=[Math.sin(a.course3),Math.cos(a.course3),0],k=dot(f,up),g=f.map((q,i)=>q-k*up[i]),gl=size(g)||1,fore=g.map(q=>q/gl),right=cross(fore,up)
  a.lean=(a.lean||0)+(side*.28-(a.lean||0))*(1-Math.exp(-7*dt));const cs=Math.cos(a.lean),sn=Math.sin(a.lean)
  a.axes=[fore,right.map((q,i)=>q*cs-up[i]*sn),up.map((q,i)=>q*cs+right[i]*sn)]
 }
 function move(a,dt){
  if(a.force)return blow(a,dt)
  a.old=[...a.p]
  if(a.flung){a.v[2]-=world.gravity()*dt;a.p=a.p.map((q,i)=>q+a.v[i]*dt);if(a.p[2]<world.floor(a.p[0],a.p[1],a.p[2])-a.r)end(a,a.by,'time');return}
  if(world.wind&&!a.def.whirls&&carried(a,dt)){a.body=undefined;return}
  const trip=scene.courses&&bound(a)
  if(trip){travel(a,trip,dt);return}
  if(a.def.fixed)return
  if(a.tossed){if(a.rest)frames.free(a);return tossed(a,dt)}
  if(a.rest){if(a.rest.loose)ride(a);else a.rest=undefined}
  if(a.asleep)return
  if(field)outlook(a)
  if(a.def.floats!==undefined&&legs(a)&&world.sea&&clock>(a.sound||0)){
   a.sound=clock+.2;const deep=(world.depth?.(a.p[0],a.p[1])||0)>Math.min(20,afloat.draft(a.def))*(a.adrift?.9:1)
   if(deep!==!!a.adrift){a.adrift=deep;a.body=undefined;a.v[2]=0}
  }
  if(a.mind||a.urges?.length)think(a,dt)
  if(sails(a))return sail(a,dt)
  if(afoot(a))return stride(a,dt)
  // What it falls with: its kind says `weight`, and one of them may differ.
  const pulled=(a.def.weight||0)*a.effects.gravity.gets
  if(pulled)a.v[2]-=world.gravity()*pulled*dt
  // What the game says about the air: how much it slows things, and a wind.
  const laws=world.laws?.()
  if(laws?.drag){const k=Math.exp(-laws.drag*dt);a.v=a.v.map(q=>q*k)}
  if(laws?.wind){const w=frame.way(...laws.wind);a.v[0]+=w[0]*dt;a.v[1]+=w[1]*dt}
  if(a.def.coasts)coast(a,dt)
  if(a.def.hangs)hang(a,dt)
  const to=a.p.map((q,i)=>q+a.v[i]*dt),raised=q=>a.def.coasts?[q[0],q[1],q[2]+a.r+.25]:q
  // Runners go over what is low.
  const hit=a.def.ghost||a.free>clock&&a.def.coasts?null:world.sweep?.(raised(a.p),raised(to),a.r)
  // Wedged between two trunks for long, it slips through.
  if(a.def.coasts&&clock>(a.markAt??-1)){if(a.mark&&hit&&Math.hypot(a.p[0]-a.mark[0],a.p[1]-a.mark[1])<1.5)a.free=clock+1;a.mark=[...a.p];a.markAt=clock+1.5}
  if(hit){
   // Slide off trunks, walls and whatever else is solid.
   const into=a.v[0]*hit.nx+a.v[1]*hit.ny,back=1+(a.def.bounce??world.laws?.()?.bounce??.3)
   // On its way out of something it is free to go.
   if(into<0||!a.def.coasts)for(let i=0;i<3;i++)to[i]=a.p[i]+(to[i]-a.p[i])*Math.max(0,hit.t-.01)
   if(into<0){
    const was=[...a.v];a.v[0]-=back*into*hit.nx;a.v[1]-=back*into*hit.ny
    if(a.def.breaks||a.def.coasts)tell('landed',fact(a,null,{speed:+(-into).toFixed(1),value:'solid'}))
    // A slope would press it on for ever, so it is set beside what it struck.
    if(a.def.coasts){a.v[2]=Math.max(0,a.v[2]);to[0]+=hit.nx*.06;to[1]+=hit.ny*.06
     const f=[Math.sin(a.course3),Math.cos(a.course3)],on=Math.sign(f[1]*hit.nx-f[0]*hit.ny)||1
     a.course3=Math.atan2(f[0]-.8*on*hit.ny,f[1]+.8*on*hit.nx)
     // It glances off and goes on beside it with part of its speed.
     const go=Math.max(.45*size(was),a.v[1]*on*hit.nx-a.v[0]*on*hit.ny);a.v[0]=-on*hit.ny*go+hit.nx;a.v[1]=on*hit.nx*go+hit.ny}
    // Something that wants to get past goes round.
    if(a.mind&&!a.def.coasts){const side=a.id%2?1:-1;a.v[0]+=-hit.ny*side*2;a.v[1]+=hit.nx*side*2}
   }
  }
  a.p=to
  const low=a.def.hover||a.r*(a.def.rests??1),floor=floorOf(a,a.p[0],a.p[1],a.p[2],low)
  if(a.def.hover){
   const z=floor+a.def.hover+a.lift;a.p[2]=!legs(a)?a.p[2]+(z-a.p[2])*(1-Math.exp(-4*dt)):z;a.v[2]=0
   if(deck||a.rest)settleOn(a,low)
   // What has no will of its own stands on the deck like cargo.
   if(a.rest&&!a.mind&&!legs(a))hold(a,dt)
   facing(a,dt)
   return
  }
  const rest=floor+low
  if(a.def.hangs&&a.p[2]<rest&&!a.down){a.down=true;tell('landed',fact(a,null,{speed:+Math.max(0,-a.v[2]).toFixed(1),value:'ground'}))}else if(a.down&&a.p[2]>rest+1)a.down=false
  // What coasts has settled this with the slope itself.
  if(a.def.coasts){if(a.p[2]<rest){if(a.p[2]<rest-.6)a.v[2]=Math.max(a.v[2],0);a.p[2]=rest}return}
  if(a.rest&&(!deck||a.p[2]>rest+.35))frames.free(a),deck=null
  if(a.rest||deck&&a.p[2]<rest+.02)settleOn(a,low)
  if(a.p[2]<rest){
   a.p[2]=rest
   if(a.rest)a.rest.at=frames.local(a.rest.of,a.p)
   if(a.v[2]<0){
    const speed=-a.v[2];a.v[2]=speed*(a.def.bounce??world.laws?.()?.bounce??.3)
    if(pulled){if(a.rest)hold(a,dt);else for(let i=0;i<2;i++)a.v[i]*=.8;a.w=a.w.map(q=>q*.7)}
    if(a.def.breaks)tell('landed',fact(a,null,{speed}))
    if(pulled&&speed<.7&&Math.hypot(a.v[0],a.v[1])<.3&&!a.rest?.slips){a.v=[0,0,0];a.w=[0,0,0];a.asleep=true}
   }
  }
  const b=scene.bounds
  if(b&&a.def.bound!==false){
   // The edge turns a thing back, or brings it in again on the far side.
   const dx=a.p[0]-centre[0],dy=a.p[1]-centre[1],d=Math.hypot(dx,dy),nx=dx/d,ny=dy/d,out=a.v[0]*nx+a.v[1]*ny
   if(d>b.radius&&out>0){
    if(b.edge==='wrap'){a.p[0]-=2*nx*b.radius;a.p[1]-=2*ny*b.radius;a.old=[...a.p]}
    else{
     a.v[0]-=2*out*nx;a.v[1]-=2*out*ny
     // Whoever keeps a course keeps the new one.
     if(a.course){const w=frame.way(...a.course.way),o=w[0]*nx+w[1]*ny;if(o>0)a.course.way=frame.of([frame.o[0]+w[0]-2*o*nx,frame.o[1]+w[1]-2*o*ny])}
    }
   }
   const high=a.p[2]-floor
   if(high>b.high&&a.v[2]>0||high<b.low&&a.v[2]<0)a.v[2]*=-1
  }
 }

 // ---- Contacts --------------------------------------------------------------
 // Two moving balls, over the whole step, so nothing fast skips anything thin.
 function meets(a,b){
  const p=a.old.map((q,i)=>q-b.old[i]),d=a.p.map((q,i)=>q-b.p[i]-p[i]),r=a.r+b.r
  const c=dot(p,p)-r*r
  if(c<=0)return 0
  const aa=dot(d,d),bb=dot(p,d)
  if(aa<1e-12||bb>=0)return -1
  const disc=bb*bb-aa*c
  if(disc<0)return -1
  const t=(-bb-Math.sqrt(disc))/aa
  return t<=1?t:-1
 }
 function contact(a,b,t){
  const key=a.id<b.id?a.id+'/'+b.id:b.id+'/'+a.id
  const since=touching.get(key)
  if(since!==undefined){
   // Still together. That is told twice a second, never sixty times.
   const due=clock-since>=.5;now.set(key,due?clock:since)
   if(due){const f=fact(a,b,{seconds:.5});Object.defineProperty(f,'flip',{value:fact(b,a,{seconds:.5})});tell('stay',f)}
   return
  }
  now.set(key,clock)
  const pa=a.old.map((q,i)=>q+(a.p[i]-q)*t),pb=b.old.map((q,i)=>q+(b.p[i]-q)*t)
  let n=pa.map((q,i)=>q-pb[i]);const l=size(n)||1;n=n.map(q=>q/l)
  const speed=Math.max(0,-dot(a.v.map((q,i)=>q-b.v[i]),n)),soft=(o,q)=>o.def.aboard&&(q.guest||legs(q)||q.rest?.of===o||!!o.body&&aboveDeck(o,frames.local(o,q.p)))||q.guest&&!!o.body&&o.kg>300,solid=(o,q)=>o.def.solid!==false&&!o.holder&&!soft(o,q)&&!soft(q,o)
  let push=0
  if(solid(a,b)&&solid(b,a)&&speed>0){
   // The blow is shared by weight, once. The rules only hear of it.
   const ia=a.def.fixed||a.guest?0:1/a.kg,ib=b.def.fixed||b.guest?0:1/b.kg
   if(ia+ib){
    push=speed*(1+Math.min(a.def.bounce??world.laws?.()?.bounce??.3,b.def.bounce??world.laws?.()?.bounce??.3))/(ia+ib)
    a.v=a.v.map((q,i)=>q+n[i]*push*ia);b.v=b.v.map((q,i)=>q-n[i]*push*ib)
    a.asleep=b.asleep=false
   }
  }
  const at=pb.map((q,i)=>q+n[i]*b.r),more={speed,push,at,n:n.map(q=>-q)}
  const f=fact(a,b,more);Object.defineProperty(f,'flip',{value:Object.assign(fact(b,a,{...more,n})) })
  tell('touch',f)
 }
 const passes=(a,b)=>!!a.def.passes?.some(tag=>b.tags.includes(tag))
 // Nobody on legs stands inside somebody else, whatever `solid` says
 // (elbow-room.js). `r` is how far off a thing is met, which may be far more
 // than its body, so a pig that is easy to reach doesn't clear the yard.
 const girth=(def,r)=>def.nature?r:Math.min(r,def.person!==undefined?.33*(def.size??1):.1+.43*(def.size??1))
 const standsApart=a=>legs(a)&&!a.gone&&!a.holder&&!a.def.ghost&&!a.leap&&!a.aloft&&!a.adrift
 const stander=a=>({who:a,x:a.p[0],y:a.p[1],z:a.p[2],r:girth(a.def,a.r),kg:a.kg,vx:a.v[0],vy:a.v[1],fixed:!!a.def.fixed})
 function aside(o,x,y){
  const foot=[o.p[0],o.p[1],o.p[2]-(o.def.hover||0)],z=world.walk?onto(o,foot,x,y):world.floor(x,y,foot[2])
  if(z===null)return false
  o.p=[x,y,z+(o.def.hover||0)]
  // On a deck its place there is the truth, or the deck would take it back.
  if(o.rest&&deck===o.rest.of)o.rest.at=frames.local(deck,o.p)
  return true
 }
 const spaced=Object.values(kinds).some(def=>legs({def}))
 function makeRoom(){
  if(spaced)globalThis.elbowRoom?.part(actors.filter(standsApart).map(stander),STEP,aside,(a,b)=>passes(a,b)||passes(b,a))
 }
 let now=new Map(),centre=[0,0,0]
 function contacts(){
  now=new Map()
  // Sorted along one line, so only neighbours are compared.
  const list=[you,...actors].filter(a=>!a.gone&&!a.holder).map(a=>({a,lo:Math.min(a.old[0],a.p[0])-a.r,hi:Math.max(a.old[0],a.p[0])+a.r})).sort((p,q)=>p.lo-q.lo)
  const hits=[]
  for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length&&list[j].lo<=list[i].hi;j++){
   const {a}=list[i],{a:b}=list[j]
   if(Math.abs(a.p[1]-b.p[1])>a.r+b.r+Math.abs(a.p[1]-a.old[1])+Math.abs(b.p[1]-b.old[1])||a.def.fixed&&b.def.fixed)continue
   if(passes(a,b)||passes(b,a)||a.force&&b.force)continue
   pairs++
   const t=meets(a,b)
   if(t>=0)hits.push([t,a,b])
  }
  // Earliest first, so of two shots the one that got there counts.
  hits.sort((p,q)=>p[0]-q[0]||p[1].id-q[1].id)
  for(const [t,a,b] of hits)contact(a,b,t)
  touching=now
 }
 // ---- Warmth (warmth.js) ----------------------------------------------------
 // Only those are looked at for whom it changes something: a kind that `turns`,
 // that starts at `degrees` of its own, that wants something of being cold or
 // hot, or anybody alive when the rules listen for that. A game without any of
 // it does nothing here.
 const minds=d=>!!(d.turns||d.degrees!==undefined||d.mild||Object.values(d.wants||{}).some(q=>q&&[q.for,q.against].some(m=>m&&('cold' in m||'hot' in m))))
 const burns=d=>!!d.heat||d.degrees!==undefined
 let warmed=0,spells=Object.values(kinds).some(d=>minds(d)),lamps=[]
 const listens=()=>hears.has('cold')||hears.has('hot')||hears.has('mild')
 const air=a=>world.air?.(a.p)||{degrees:15,wet:false}
 function heats(){
  const told=listens()
  if(!spells&&!told)return
  if(clock>=warmed){
   warmed=clock+.5;lamps=[]
   for(const o of actors)if(!o.gone&&!o.def.screen){
    const kw=((o.def.heat?.power||0)+(o.degrees!==undefined&&Math.abs(o.degrees-(o.airs??o.degrees))>30?warmth.glow(o.degrees,o.airs,o.r):0))*o.effects.heat.gives
    if(kw)lamps.push([o,o.p,kw,warmth.reach(kw)])
   }
   for(const [x,y,z,kw] of world.fires?.(you.p)||[])lamps.push([null,[x,y,z],kw,warmth.reach(kw)])
  }
  for(const a of told?[you,...actors]:actors)if(!(clock<a.warmAt)&&!a.gone&&!a.def.screen&&!a.force&&(a.degrees!==undefined||minds(a.def)||told&&(a===you||legs(a))))warms(a)
 }
 function warms(a){
  const here=air(a),dt=clock-(a.warmed??clock);a.warmed=clock;a.airs=here.degrees
  let to=here.degrees
  for(const [o,p,kw,far] of lamps)if(o!==a){
   const d=Math.hypot(p[0]-a.p[0],p[1]-a.p[1],p[2]-a.p[2])
   if(d<far+a.r)to+=warmth.rise(kw,d-a.r-(o?.r||0)*.5)*(here.wet?.03:1)
  }
  const now=a.degrees??a.def.degrees??to,slow=warmth.lag(a.kg,a.r,here.wet)/a.effects.heat.gets
  let next=warmth.ease(now,to,dt,slow)
  // Ice stays at its point until it has taken what melting needs.
  for(const q of a.def.turns||[]){
   const at=q.above??q.below,up=q.above!==undefined
   if(up?next<at:next>at){if(a.takes)a.takes=Math.max(0,a.takes-Math.abs(next-now)*warmth.HOLDS*a.kg);continue}
   a.takes=(a.takes||0)+Math.abs(to-at)*(1-Math.exp(-dt/slow))*warmth.HOLDS*a.kg
   if(a.takes<(q.takes||0)*1000*a.kg||(up?to<=at&&now<=at&&q.takes:to>=at&&now>=at&&q.takes)){next=at;break}
   a.takes=0;a.degrees=next;become(a,q.into);tell('turned',fact(a,null,{degrees:Math.round(next)}));break
  }
  a.degrees=next
  const [lo,hi]=a.def.mild||warmth.mild,how=next<lo-(a.felt==='cold'?0:1)?'cold':next>hi+(a.felt==='hot'?0:1)?'hot':'mild'
  if(how!==(a.felt||'mild')&&(a===you||legs(a)||a.def.mild))tell(how,fact(a,null,{degrees:Math.round(next)}))
  a.felt=how
  a.warmAt=clock+warmth.wait(next,to,slow,Math.hypot(a.p[0]-you.p[0],a.p[1]-you.p[1])>120)
 }
 // One thing that breaks doesn't end the game for everybody. It goes back to
 // where it was and tries again a second later. Without `broke` it is an error.
 function mend(a,e){
  if(!world.broke)throw e
  a.rests=clock+1;if(a.old?.every(Number.isFinite))a.p=[...a.old]
  a.v=[0,0,0]
  if(!a.broken){a.broken=true;world.broke(a,e)}
 }
 function step(){
  clock+=STEP;budget=perTick;pairs=bursts=0
  // A step works with where things are, a picture with where they are `shown`.
  for(const a of actors){a.shown=null;if(a.rest)a.rest.was=a.rest.at}
  you.old=[...you.p];follow()
  if(Math.hypot(...you.p.map((q,i)=>q-you.old[i]))>10)you.old=[...you.p]
  for(let i=later.length;i--;)if(later[i].time<=clock){const [q]=later.splice(i,1);q.go?q.go():q.plan?put(q.plan):narrator.lay(q.name)}
  narrator.mind()
  if(world.wind)swept()
  if((hears.has('wet')||hears.has('dry'))&&world.depth&&clock>=soaked){soaked=clock+.25;soak()}
  if(hears.has('swept')&&world.slide&&clock>=smothered){smothered=clock+.1;smother()}
  if(eared&&clock>=listened){listened=clock+.25;listen()}
  if(watched&&world.view&&clock>=gazed){gazed=clock+.25;gaze()}
  carriers=actors.filter(a=>a.def.aboard&&!a.gone&&!a.holder&&!a.aloft)
  for(const a of carriers)if(!sails(a))stand(a)
  if(world.carriers)carriers.push(...world.carriers())
  heats()
  for(const a of actors){
   if(a.gone)continue
   a.age+=STEP;a.axesOld=a.axes
   if(a.growing)grow(a,STEP)
   if(a.holder?.def.whirls){whirl(a,a.holder);continue}
   if(a.def.screen){
    if(!a.rest)frames.rest(a,you,[0,0,0],0,true)
    frames.follow(a);a.old=a.p
    if(a.age>a.ends)end(a,a.by,'time')
    else if(a.def.grows&&a.age>=value(a.def.grows.after)){become(a,a.def.grows.into);tell('grown',fact(a))}
    continue
   }
   if(a.holder){a.old=a.p;if(a.winch)winch(a,a.holder);if(a.holder)along(a,a.holder);continue}
   if(a.age>a.ends){end(a,a.by,'time');continue}
   if(a.def.makes)restock(a)
   if(a.def.grows&&a.age>=value(a.def.grows.after)){become(a,a.def.grows.into);tell('grown',fact(a))}
   if(a.rests>clock)continue
   try{move(a,STEP);turnBody(a,STEP);if(a.body&&a.def.aboard&&a.held.length&&a.berths)slide(a)}catch(e){mend(a,e)}
  }
  skills?.step();if(beams.length&&beams[0].until<=clock)beams=beams.filter(b=>b.until>clock)
  contacts();makeRoom();settle()
  for(let i=actors.length;i--;)if(actors[i].gone||!actors[i].p.every(Number.isFinite))actors.splice(i,1)
 }
 // The game goes in even steps, and a picture falls anywhere between two of
 // them. Where a thing is drawn: on its way from the last step to this one, so
 // it glides at any frame rate and never enters what it has to stop at.
 function glide(a,part){
  const from=a.old,was=a.axesOld||a.axes,far=Math.hypot(a.p[0]-from[0],a.p[1]-from[1],a.p[2]-from[2])
  if(!(far>1e-6&&far<10)&&was===a.axes)return null
  const mixed=(u,v)=>u.map((q,i)=>q+(v[i]-q)*part),unit=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l)}
  let axes=a.axes
  if(was!==axes&&dot(was[0],axes[0])>.3&&dot(was[2],axes[2])>.3){
   const f=unit(mixed(was[0],axes[0])),up=mixed(was[2],axes[2]),d=dot(up,f),u=unit(up.map((q,i)=>q-d*f[i]))
   axes=[f,[f[1]*u[2]-f[2]*u[1],f[2]*u[0]-f[0]*u[2],f[0]*u[1]-f[1]*u[0]],u]
  }
  return {p:far<10?mixed(from,a.p):a.p,axes}
 }
 // All that stands on a ship, also in a pen or a cabin that is itself on board.
 function settled(a,part){for(const o of a.held){berth(o,a,part);o.shown=null;if(o.def.aboard)settled(o,part)}}
 function advance(dt){
  lag=Math.min(.25,lag+dt)
  while(lag>=STEP){lag-=STEP;step()}
  // Whoever stands on a ship sees every jerk of it, so ships are shown where
  // they are at this very moment.
  const part=lag/STEP
  world.carriers?.()
  for(const a of actors)if(!a.gone&&!a.holder&&!a.rest){
   a.shown=a.body?afloat.ahead(a,lag):glide(a,part)
   if(a.body&&a.def.aboard)settled(a,part)
  }
  // What goes along is drawn where its carrier is drawn.
  for(const a of actors)if(!a.gone&&(a.holder||a.rest)){
   if(a.def.screen||a.holder&&(a.holder.guest||a.holder.def.aboard))a.shown=null
   else if(a.rest){
    const {at,was=at}=a.rest
    a.shown=frames.seen(a,at.map((q,i)=>was[i]+(q-was[i])*part))
    if(a.body&&a.def.aboard)settled(a,part)
   }
  }
 }
 // The narrator is one more actor. It has no body, so nothing meets it.
 const narrator=createNarrator(plan,{frame,you,world,roll,between,refuse,tell,fact,places,widths,kinds,make,ring,board,clock:()=>clock,full:()=>actors.length>=most,actors:()=>actors.filter(a=>!a.force),
  // Put away, not beaten: nothing is told and nothing is scored.
  follow,dismiss(a){release(a);if(a.holder){a.holder.held.splice(a.holder.held.indexOf(a),1);a.holder=null}a.gone=true}})
 function begin(read){follow();you.old=[...you.p];centre=[...you.p];frame.o=[...you.p];frame.a=[Math.sin(you.yaw||0),Math.cos(you.yaw||0)];value=read?.value||value;hears=new Set(read?.signals);if(plan.open){frame.o=[0,0,0];frame.a=[0,1]}narrator.begin(read)}
 // The nearest thing the player could do something with: in reach, and those
 // in front of them first. `look` is the way they face, `fits` tests the fact.
 function within(tags,far,look,fits){
  let best=null,score=Infinity
  for(const a of actors){
   if(a.gone||a.def.screen||a.holder?.guest||!a.tags.some(t=>tags.includes(t)))continue
   const dx=a.p[0]-you.p[0],dy=a.p[1]-you.p[1],d=Math.hypot(dx,dy),gap=Math.max(0,d-a.r)
   if(gap>far||Math.abs(a.p[2]-you.p[2])>far+a.r+2)continue
   const n=gap+.9*(1-(dx*Math.sin(look)+dy*Math.cos(look))/(d||1))
   if(n<score&&(!fits||fits(fact(you,a)))){best=a;score=n}
  }
  return best
 }
 const about=(a,more)=>fact(you,a,{by:'player',...more})
 // The first actor a straight line meets, for aimed shots.
 function ray(from,way,len){
  let best=null,d=len
  for(const a of actors){
   if(a.gone||a.holder||a.def.solid===false)continue
   const m=a.p.map((q,i)=>from[i]-q),b=dot(m,way),disc=b*b-dot(m,m)+a.r*a.r
   if(disc<0)continue
   const t=-b-Math.sqrt(disc)
   if(t>0&&t<d){d=t;best=a}
  }
  return best&&{d,actor:best}
 }
 // A round of the real rifle arrives, or a blade. It meets the actor like
 // anything else.
 function shot(a,way,speed,kg=.0097,kind='round'){
  if(a.gone)return
  const round={id:-1,kind,tags:kind==='round'?['round','shot']:[kind],def:{name:kind==='round'?'Round':'Blade',damage:scene[kind]??1},team:you.team,by:'player',effects:you.effects,held:[],p:a.p.map((q,i)=>q-way[i]*a.r),kg,axes:you.axes}
  const push=kg*speed
  if(!a.def.fixed){a.v=a.v.map((q,i)=>q+way[i]*push/a.kg);a.asleep=false}
  tell('touch',fact(round,a,{speed,push,n:way}));settle()
 }
 // What a swing from here reaches: the nearest actor in front, within `reach`.
 function reach(from,way,far,wide){
  let best=null,score=Infinity
  for(const a of actors){
   if(a.gone||a.holder||a.def.solid===false)continue
   const d=a.p.map((q,i)=>q-from[i]),l=size(d),side=Math.acos(Math.max(-1,Math.min(1,dot(d,way)/(l||1))))
   if(l-a.r>far||side>wide||l+side>=score)continue
   best=a;score=l+side
  }
  return best
 }
 // Where the player should go, or what they should watch. Rows are tried from
 // the top. The first that finds something is shown, and `more` lets the rows
 // below it be shown as well. What was shown keeps its place until another is
 // clearly nearer, so the arrow never flips between two.
 function leads(rows,all,before=[]){
  const out=[]
  for(const row of rows){
   const wanted=[row.to].flat(),from=row.near?places.get(row.near)||you.p:you.p,found=[]
   for(const a of actors)if(!a.gone&&!a.holder&&a.tags.some(t=>wanted.includes(t))&&(!row.when||all(row.when,fact(you,a))))found.push({key:a.id,at:()=>a.gone?null:a.p,up:(a.def.markUp??a.r)+.4,named:a.def.mark||''})
   for(const o of narrator.wild)if(wanted.includes(o.name)&&all(row.when,o.traits))found.push({key:'w'+o.id,up:1.9,at(){const p=o.here()&&o.at();return p?[p[0],p[1],world.floor(p[0],p[1],1e4)]:null}})
   for(const name of wanted)if(places.has(name)&&!kinds[name])found.push({key:name,up:1,at:()=>places.get(name)})
   const near=found.map(t=>{const p=t.at(),old=before.find(q=>q.key===t.key&&q.row===row);return {...t,row,turn:old?.turn,d:Math.hypot(p[0]-from[0],p[1]-from[1])*(old?.75:1)}})
    .filter(t=>t.d<=(row.within??Infinity)).sort((a,b)=>a.d-b.d).slice(0,row.count??1)
   out.push(...near)
   if(near.length&&!row.more)break
  }
  return out
 }
 // Where something is: the first of a kind that is there, or a place. A seat
 // asks for the thing itself, because it turns with it.
 function whereIs(name,whole){
  const a=actors.find(a=>!a.gone&&a.tags.includes(name)&&!(a.holder&&!a.holder.def.inside))||(name==='player'?you:null)
  return a?whole?a:a.p:places.get(name)||null
 }
 // A fact from the real world, so its rules can use the same actions.
 const outside=f=>{if(f.actors)return f;const g={...f};Object.defineProperty(g,'actors',{value:{who:f.by==='player'?you:undefined,what:f.what&&actors.find(a=>a.id===f.whatId&&f.what[0]===a.kind)}});return g}
 // Things that are on their way count too, so a wave is never called twice.
 const kin=(kind,tag)=>kind===tag||!!kinds[kind]?.tags?.includes(tag)
 const count=tag=>actors.reduce((n,a)=>n+(!a.gone&&a.tags.includes(tag)),0)+later.reduce((n,q)=>n+(q.go?0:!q.plan?narrator.brings(q.name,k=>kin(k,tag)):kin(q.plan.o.spawn,tag)?q.plan.n:0),0)
 return {legs,begin,measure,anchor,field,frame,kinds,control,whereIs,within,about,leave(){for(const a of called())a.force.stop();narrator.leave()},narrator,advance,step,act,ray,reach,shot,outside,leads,count,named,lives,get noise(){return {loud:own(),audible}},owns:k=>you.purse.count(k),settle,make,you,get actors(){return actors},get beams(){return beams},get ropes(){return hung().map(a=>({a,o:a.rope.to,color:parseInt((a.def.hangs.color||'#e8dcc0').slice(1),16)}))},skills,get clock(){return clock},
  get stats(){return {actors:actors.length,peak,made,pairs,waiting:later.length,events:events.length,refused:{...refused}}}}
}
