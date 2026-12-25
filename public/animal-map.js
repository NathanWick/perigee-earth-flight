// The animals on the maps: who lives around the player, as pictures. Animals
// beside the player are the very ones that walk there. Farther off each herd
// is looked up without waking it, and pens and zoo houses are asked who is in
// them. One kind in one part of the map shares a picture with its number.
globalThis.animalMap=(()=>{
 const CELL=41,every=500,rows=6
 // How far round the player each map looks, in metres.
 const small=300,large=500
 const engine=()=>typeof alpine!=='undefined'?alpine.hydro?.():null
 const hash=n=>{n^=n>>>16;n=Math.imul(n,0x7feb352d);n^=n>>>15;n=Math.imul(n,0x846ca68b);return (n^(n>>>16))>>>0}
 // The number of one member of a herd, as bonds::key in the engine makes it.
 const member=(id,i,type)=>(hash((hash((id+4117*i)>>>0)+Math.imul(0x914ab33,type+1))>>>0)|1)>>>0
 const far=d=>d<1000?Math.round(d<20?d:d/10)*(d<20?1:10)+' m':(d/1000).toFixed(1)+' km'
 // Bees, ants and other crawlers live everywhere by the hundred. They would
 // hide everybody else, so the maps leave them out.
 const crawler=type=>typeof lifeProfiles!=='undefined'&&/insect|bug|arachnid|invertebrate/i.test(lifeProfiles[type]?.family||'')
 let homes=[],scan=null,beside={at:null,time:-1e9,list:[]},list=[],readAt=-1e9,world,centre=[0,0],round=0

 // Find the herds around a place, a few rows of cells at a time.
 function survey(m,x,y,now){
  const span=Math.ceil((large+90)/CELL)
  if(!scan&&(!homes.from||Math.hypot(homes.from[0]-x,homes.from[1]-y)>CELL||now-homes.time>8000))
   scan={at:[x,y],a:Math.floor(x/CELL),b:Math.floor(y/CELL),row:-span,found:[]}
  if(!scan)return
  // A jump or a fast ride starts over and looks at everything at once.
  const lost=!homes.from||Math.hypot(homes.from[0]-x,homes.from[1]-y)>3*CELL
  if(lost)Object.assign(scan,{at:[x,y],a:Math.floor(x/CELL),b:Math.floor(y/CELL),row:-span,found:[]})
  for(let n=lost?2*span+1:rows;n--&&scan.row<=span;scan.row++)for(let i=-span;i<=span;i++){
   const spot=[scan.a+i,scan.b+scan.row]
   if(Math.hypot(i,scan.row)<=span&&m.wildHome(...spot))scan.found.push({spot})
  }
  if(scan.row<=span)return
  // The named grounds of each kind, which no cell knows about.
  for(let type=0;type<species.length;type++){
   const p=m.wildGround(type)
   if(!p)continue
   const [,,u,v]=new Float64Array(m.memory.buffer,p,4)
   if(Math.hypot(u-x,v-y)<large+90)scan.found.push({type})
  }
  homes=scan.found;homes.from=scan.at;homes.time=now;scan=null
 }
 // The animals that are simulated around the player. The engine follows the
 // camera, so while a map looks down from elsewhere the last look counts.
 function company(x,y,now){
  const away=globalThis.godMode?.active||typeof earthChart!=='undefined'&&earthChart.camera
  if(!away&&typeof trail!=='undefined')beside={at:s.h<200?[x,y]:null,time:now,
   list:trail.nearby().filter(o=>!o.ref||o.ref.visitor&&!o.ref.down).map(o=>({id:o.id,type:o.type,x:o.x,y:o.y,n:1}))}
  return beside.at&&Math.hypot(beside.at[0]-x,beside.at[1]-y)<40?beside.list:null
 }
 function gather(m,x,y,now){
  const close=company(x,y,now),out=close?close.slice():[],known=new Set(out.map(o=>o.id))
  const add=(type,u,v,n)=>{if(Number.isFinite(u+v)&&Math.hypot(u-x,v-y)<large)out.push({type,x:u,y:v,n})}
  // Ask after a quarter of the herds each time. Far away they are in no hurry.
  round=(round+1)%4
  for(const [i,g] of homes.entries()){
   if(!g.now||i%4===round){
    const p=g.spot?m.wildHome(...g.spot):m.wildGround(g.type)
    g.now=p?Array.from(new Float64Array(m.memory.buffer,p,8)):[]
   }
   if(!g.now.length)continue
   const [type,id,a,b,n,key,u,v]=g.now
   // Beside the player only animals that are really there count.
   if(close&&Math.hypot(a-x,b-y)<70)continue
   let left=n
   if(known.size){
    if(g.id!==id||g.kind!==type){g.id=id;g.kind=type;g.keys=Array.from({length:48},(_,i)=>member(id,i,type))}
    for(const k of g.keys)if(known.has(k))left--
   }
   if(left>0)add(type,...known.has(key)?[a,b]:[u,v],left)
  }
  // Farm herds, town critters and the two zoos.
  const kept=r=>{if(!r.down)add(r.type,r.x,r.y,1)}
  if(typeof park!=='undefined'&&park.populate){
   const time=park.clock(s)
   park.populate(x,y,time,kept,large);globalThis.civic?.populate?.(x,y,time,kept,large)
  }
  for(const o of out)o.d=Math.hypot(o.x-x,o.y-y)
  return out.filter(o=>!crawler(o.type)).sort((a,b)=>a.d-b.d)
 }
 function read(){
  const m=engine(),now=performance.now()
  if(!m?.wildHome||typeof species==='undefined'||s.trip||s.h>3000||(s.body||0)!==(globalThis.groundId||0))return list=[]
  const place=(typeof room!=='undefined'&&room||globalThis.worldVault?.current?.id||'solo')+'/'+(globalThis.groundId||0)
  if(place!==world){world=place;homes=[];scan=null;beside.at=null;readAt=-1e9}
  if(now-readAt<every&&now>=readAt)return list
  const [x,y]=centre=alpine.local(s)
  survey(m,x,y,now);readAt=now
  return list=gather(m,x,y,now)
 }

 // Put one kind in one part of the map together. `project` turns metres into
 // canvas pixels and `gap` is how close two of a kind share a picture.
 function groups(items,project,gap){
  const out=[]
  for(const o of items){
   const at=project(o.x,o.y)
   if(!at)continue
   let best=null,least=gap
   for(const g of out)if(g.type===o.type){const d=Math.hypot(g.u-at[0],g.v-at[1]);if(d<least){least=d;best=g}}
   if(best){best.n+=o.n;continue}
   // The nearest one leads, so a picture always stands on a real animal.
   out.push({type:o.type,n:o.n,d:o.d,u:at[0],v:at[1]})
  }
  return out
 }
 let art=null
 const wide=new Map(),narrow=new Map()
 function picture(){
  if(!art&&typeof Image!=='undefined'){art=new Image();art.src=/url\(["']?(.+?)["']?\)/.exec(getComputedStyle(document.documentElement).getPropertyValue('--art-animals'))?.[1]||'animals.webp'}
  return art?.complete&&art.naturalWidth?art:null
 }
 // Panels that lie over a map, in CSS pixels, measured twice a second.
 const covers=new Map()
 function covered(selector){
  const now=performance.now(),old=covers.get(selector)
  if(old&&now-old.at<500&&now>=old.at)return old.list
  const list=[...document.querySelectorAll(selector)].map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height).map(r=>[r.left,r.top,r.right,r.bottom])
  covers.set(selector,{at:now,list});return list
 }
 // Draw them. `unit` is the size of a CSS pixel on this canvas. `avoid` lists
 // boxes that something else covers, as [left, top, right, bottom], and `under`
 // names the panels that lie over a map as large as the window.
 function marks(ctx,project,unit,{names=false,avoid=[],under=''}={}){
  const reach=names?large:small,size=(names?17:12)*unit,{width,height}=ctx.canvas
  const seen=groups(read().filter(o=>o.d<reach),project,(names?150:74)*unit)
   .filter(g=>g.u>0&&g.v>0&&g.u<width&&g.v<height)
  if(!seen.length)return seen
  const sheet=picture(),placed=[],boxes=avoid.concat(under?covered(under).map(q=>q.map(v=>v*unit)):[]).map(([l,t,r,b])=>[(l+r)/2,(t+b)/2,r-l,b-t]),kinds=new Set(),h=19*unit
  // The player's own arrow stays in sight.
  const me=project(...centre),middle=me||[width/2,height/2]
  if(me)placed.push({x:me[0],y:me[1],r:.75*size})
  const free=(x,y,w,t,own)=>x-w/2>2&&y-t/2>2&&x+w/2<width-2&&y+t/2<height-2&&
   !boxes.some(b=>Math.abs(b[0]-x)<(b[2]+w)/2+unit&&Math.abs(b[1]-y)<(b[3]+t)/2+unit)&&
   !placed.some(p=>p!==own&&Math.hypot(Math.max(0,Math.abs(p.x-x)-w/2),Math.max(0,Math.abs(p.y-y)-t/2))<p.r+unit)
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='600 '+12*unit+'px Space,Inter,sans-serif'
  // A picture that had to move keeps its place while there is room.
  const spots=names?wide:narrow,order=new Map()
  for(const g of seen){
   // The full map names the closest group of each kind. The rest are dots.
   if(names?kinds.has(g.type)||placed.length>=(me?13:12):placed.length>12)continue
   const text=names?(species[g.type]||'Animal')+(g.n>1?' × '+g.n:'')+' · '+far(g.d):''
   const w=text?ctx.measureText(text).width+14*unit:0,below=size+h/2+2*unit
   // On the spot itself if there is room, or a little way off on a line,
   // first on the side that faces away from the player.
   const out=Math.atan2(g.v-middle[1],g.u-middle[0])
   const turn=order.get(g.type)||0,key=g.type+'/'+turn,tries=[[0,0]]
   order.set(g.type,turn+1)
   // With no room for the closest, a farther one must not take its name.
   if(names)kinds.add(g.type)
   if(spots.has(key))tries.push(spots.get(key))
   for(const step of names?[1.5,2.3,3.2,4.2,5.4,7,9]:[1.5,2.3,3.2])for(let i=0;i<12;i++)tries.push([step,out+(i%2?-1:1)*Math.ceil(i/2)*Math.PI/6])
   for(const [step,a] of tries){
    const x=g.u+step*size*Math.cos(a),y=g.v+step*size*Math.sin(a),own={x,y,r:size}
    if(!free(x,y,2*size,2*size))continue
    if(text&&!free(x,y+below,w,h,own))continue
    placed.push(own);if(text)boxes.push([x,y+below,w,h])
    Object.assign(g,{x,y,w,text,full:true})
    if(step)spots.set(key,[step,a]);else spots.delete(key)
    break
   }
  }
  const dot=(g,r)=>{
   ctx.beginPath();ctx.arc(g.u,g.v,r,0,7);ctx.fillStyle='#ffe9a8';ctx.fill()
   ctx.lineWidth=unit;ctx.strokeStyle='#052539';ctx.stroke()
  }
  for(const g of seen){
   if(g.full&&(g.x!==g.u||g.y!==g.v))for(const [w,c] of [[3.5,'#052539'],[1.5,'#ffe9a8']]){
    ctx.beginPath();ctx.moveTo(g.u,g.v);ctx.lineTo(g.x,g.y);ctx.lineWidth=w*unit;ctx.strokeStyle=c;ctx.stroke()
   }
   dot(g,2.6*unit)
  }
  for(const g of seen.filter(g=>g.full).reverse()){
   ctx.beginPath();ctx.arc(g.x,g.y,size,0,7);ctx.fillStyle='#e9f6e4';ctx.fill()
   ctx.lineWidth=1.5*unit;ctx.strokeStyle='#052539';ctx.stroke()
   if(sheet){
    const w=sheet.naturalWidth/12,h=sheet.naturalHeight/12,k=1.86*size/w
    ctx.drawImage(sheet,g.type%12*w,Math.floor(g.type/12)*h,w,h,g.x-w*k/2,g.y-h*k/2,w*k,h*k)
   }
   if(g.text){
    const y=g.y+size+h/2+2*unit
    ctx.fillStyle='#071c2be0';ctx.beginPath();ctx.roundRect(g.x-g.w/2,y-h/2,g.w,h,9*unit);ctx.fill()
    ctx.fillStyle='#ffe9a8';ctx.fillText(g.text,g.x,y+.5*unit)
   }else if(g.n>1){
    ctx.font='700 '+10*unit+'px Space,Inter,sans-serif'
    const w=Math.max(12*unit,ctx.measureText(g.n).width+6*unit),u=g.x+.72*size,v=g.y+.78*size
    ctx.fillStyle='#052539';ctx.beginPath();ctx.roundRect(u-w/2,v-6*unit,w,12*unit,6*unit);ctx.fill()
    ctx.fillStyle='#fff';ctx.fillText(g.n,u,v+.5*unit)
   }
  }
  ctx.restore()
  return seen
 }
 // Changes when someone has moved by `step` metres, to know when to redraw.
 const trace=step=>read().reduce((sum,o)=>o.d<small+step?sum+o.type+','+o.n+','+Math.round(o.x/step)+','+Math.round(o.y/step)+';':sum,'')
 return {read,marks,groups,trace,member,small,large,get homes(){return homes},get scanning(){return !!scan}}
})()
