// The knobs describe the ship, never the direction of the orbit camera.
globalThis.shipLights=(()=>{
 const store=globalThis.worldVault||localStorage,key='perigee.shipLights'
 const flux=$('beamFlux'),angle=$('beamAngle'),tilt=$('beamTilt')
 const lights={landing:true}
 try{
  const v=JSON.parse(store.getItem(key))
  if(Array.isArray(v)&&v.length===4&&v.every(Number.isFinite)){
   flux.value=v[0];angle.value=v[1];tilt.value=v[2];lights.landing=!!v[3]
  }
 }catch{}
 let last=100
 function refresh(save=true){
  if(+flux.value)last=+flux.value
  Object.assign(lights,{beam:+flux.value/100,angle:+angle.value,tilt:+tilt.value})
  for(const [id,text,on] of [['beamToggle','Headlight',!!lights.beam],['landToggle','Landing lights',lights.landing]]){
   $(id).setAttribute('aria-pressed',on)
   $(id).textContent=text+(on?' · On':' · Off')
  }
  $('fluxRead').textContent=(+flux.value*10000).toLocaleString()+' lm'
  $('angleRead').textContent=lights.angle*2+'°'
  $('tiltRead').textContent=lights.tilt?Math.abs(lights.tilt)+'° '+(lights.tilt>0?'down':'up'):'Straight ahead'
  if(save)try{store.setItem(key,JSON.stringify([+flux.value,lights.angle,lights.tilt,+lights.landing]))}catch{}
 }
 $('beamToggle').onclick=()=>{flux.value=lights.beam?0:last;refresh()}
 $('landToggle').onclick=()=>{lights.landing=!lights.landing;refresh()}
 for(const input of [flux,angle,tilt])input.oninput=()=>refresh()
 refresh(false)
 return lights
})()

// Decode command-specific coordinates. A raw object ID is never a location.
function describeEdit({op,at,mine},i){
 const [,x,y,z,k]=op
 let label,kind='Built',r=.5,pos=[x+.5,y+.5]
 if(k===19){kind='Graded';label='Till'}
 else if(k===43){
  pos=[x,y];kind='Dug';label=forge.drilled?.(op)?'Drill':'Trench'
  r=z>=1000000?forge.strokeSize(op)/2:2
 }else if(k>=44&&k<=49){
  pos=[x,y];r=Math.abs(Array.isArray(z)?z[0]:z)
  label=['Dig','Fill','Level','Clear','Scorch','River'][k-44]
  kind=['Dug','Raised','Graded','Removed','Removed','Dug'][k-44]
  if(forge.slipOn?.(op)>=0)label=k===44?'Slide track':'Slide debris'
 }else if(k>=20&&k<=39){
  pos=[x,y]
  r=k<=31?forge.strokeSize(op):k===37?10:k===39?13:[32,38].includes(k)?3:1
  label=k<=31?['Raise','Dig','Smooth','Level'][Math.floor((k-20)/3)]:
   ({32:z>0?'Fill':'Dig',33:'Shaft',34:'Tunnel',35:'Backfill',36:'Bank',37:'Refill',38:'Fill',39:'Excavate'})[k]
  kind=['Raise','Fill','Refill','Backfill','Bank'].includes(label)?'Raised':label==='Level'||label==='Smooth'?'Graded':'Dug'
 }else if(k===235){
  kind='Removed'
  label=['Wood removed','Animal removed','Tree removed','Fire removed','Torch removed','Block removed','Joint undone','Brush cleared','Ore removed'][z[0]]
  if([0,4,6].includes(z[0]))pos=at
  if(z[0]===1)pos=z.length===3?[z[1]/100,z[2]/100]:null
  if(z[0]===7)pos=forge.brushSpot(x,y,z[1])
 }else if(k===234){
  pos=at
  label=['Bind','Separate','Crosscut','Move','Place','Hinge','Rotate','Copy','Harvest','Wall set','Doorway','Roof','Point join','Detach','Anchor','Cut one','Mill','Mount torch','Fit rail','Fit beam','Copy one','Store log','Retrieve log','Fit wall','Bind all','Fit ends','Furniture','Cut section','Name sign'][z[0]]
  if(z[0]===31)label=z[1]?'Window':'Doorway'
  if([3,6,7,20,25].includes(z[0]))pos=[z[1]/1000,z[2]/1000]
  if(z[0]===4)pos=[z[5]/1000,z[6]/1000]
  if(z[0]===8){kind='Removed';pos=forge.brushSpot(x,y,z[1])}
 }else if(k===238){pos=[x+z[1]/1000,y+z[2]/1000];r=z[0]?1:12;label=z[0]?'Moved from a street':'Moved building'}
 else if(k===232){pos=at;label='Cut wood';kind='Removed'}
 else if(k===233){pos=[Math.floor(x/512)/100,Math.floor(y/256)/100];label='Place wood'}
 else if(k>=50&&k<=63){
  label=['Fell tree','Campfire','Put out fire','Clear stump','Torch','Mine ore','Garden','Trim stump','Mine ore','Mine ore','Torch','Fell tree','Limb tree','Place wood'][k-50]
  if(![51,54,56,60,63].includes(k))kind='Removed'
  if(k>=60)pos=[(k===61?Math.floor(x/512):x)/100,y/100]
 }else if(!k||k===8||k>=40&&k<50){kind='Removed';label=!k?'Block removed':k===8?'Blast':'Ship impact'}
 else label='Block placed'
 if(!pos?.every(Number.isFinite)||Math.abs(pos[0])>3e7||Math.abs(pos[1])>1.6e7)pos=null
 return {label:label||'Edit',kind,r,pos,mine,n:i+1}
}

// Derive places from the active, undo-filtered world journal. Never
// persist a second coordinate list that can survive a rollback or import.
// Keep the original local build radius for inspection and safety checks.
// Only the map groups distant locations, in discrete zoom bands.
function activitySpan(height){
 return height<2200?84:height<8500?360:height<32000?1600:height<150000?7200:30*1609.344
}
function activityAreas(history,beds=[],span=84){
 const grid=new Map(),groups=[]
 function add(x,y,r,type,n){
  if(!Number.isFinite(x+y+r)||Math.abs(x)>3e7||Math.abs(y)>1.6e7)return
  const i=Math.floor(x/span),j=Math.floor(y/span)
  let g,dist=span
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
   const row=grid.get(a+','+b)
   if(row)for(const t of row){
    const d=Math.hypot(t.x-x,t.y-y)
    if(d<dist){g=t;dist=d}
   }
  }
  if(!g){
   g={x,y,left:x,right:x,top:y,bottom:y,n:0,build:0,field:0}
   groups.push(g)
   const key=i+','+j
   if(!grid.has(key))grid.set(key,[])
   grid.get(key).push(g)
  }
  g.left=Math.min(g.left,x-r);g.right=Math.max(g.right,x+r)
  g.bottom=Math.min(g.bottom,y-r);g.top=Math.max(g.top,y+r)
  if(type==='Build')g.build++
  if(type==='Farm')g.field++
  g.n++;g.last=n
 }
 history.forEach((entry,i)=>{
  const {pos,kind,r}=describeEdit(entry,i)
  if(!pos)return // Old records can contain just an object ID.
  const k=entry.op[4]
  add(pos[0],pos[1],r,k===19||k===56?'Farm':kind==='Built'?'Build':'Terrain',i)
 })
 for(const p of beds)if(!p.picked)add(p.x,p.y,1,'Farm',history.length)
 const icons={
  Build:'M3 15 16 4l13 11M7 13v15h18V13M13 28V18h6v10',
  Farm:'M16 29V16Q2 18 3 5q13 0 13 11Q16 4 29 3q0 14-13 13M6 29h20',
  Terrain:'M2 26 13 7l6 10 4-5 7 14ZM9 14l4 3 4-3'
 }
 return groups.map((a,i)=>{
  const kind=a.build?'Build':a.field?'Farm':'Terrain'
  return {activity:true,id:'area-'+i,name:kind+' '+(i+1),place:'My areas',changes:a.n,
   x:(a.left+a.right)*.5,y:(a.bottom+a.top)*.5,icon:icons[kind],last:a.last,
   height:Math.max(22,1.55*Math.max(a.right-a.left,a.top-a.bottom))}
 }).sort((a,b)=>b.last-a.last)
}

const worldEdits=(()=>{
 const colors={Built:'#7cffee',Raised:'#ffce69',Dug:'#75baff',Graded:'#e1b2ff',Removed:'#ff8676'}
 const box=$('editMap'),g=box.getContext('2d'),per=6,w=box.width,h=box.height
 const swatch=document.createElement('canvas')
 swatch.width=192;swatch.height=126
 const base=swatch.getContext('2d')
 let all=[],items=[],idx=0,cx=0,cy=0,span=72,layer='overlay',mine=true,baseKey,markers,here
 function draw(){
  const k=w/span,u=x=>w/2+(x-cx)*k,v=y=>h/2-(y-cy)*k
  const key=[cx,cy,span].join()
  if(layer!=='edits'){
   if(baseKey!==key){
    const m=alpine.hydro(),original=m.mapOriginal||m.mapTerrain
    const W=swatch.width,H=swatch.height,grid=base.createImageData(W,H)
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){
     const col=original(cx+(i+.5-W/2)*span/W,cy-(j+.5-H/2)*span/W)
     const at=(j*W+i)*4
     grid.data[at]=col&255;grid.data[at+1]=(col>>>8)&255;grid.data[at+2]=(col>>>16)&255;grid.data[at+3]=255
    }
    base.putImageData(grid,0,0);baseKey=key
   }
   g.drawImage(swatch,0,0,w,h)
  }
  g.fillStyle=layer==='edits'?'#0a2030':layer==='base'?'#03141e11':'#03141e80'
  g.fillRect(0,0,w,h)
  g.strokeStyle='#dcfaff18';g.beginPath()
  for(let j=0;j<w;j+=40){g.moveTo(j,0);g.lineTo(j,h);g.moveTo(0,j);g.lineTo(w,j)}
  g.stroke()
  markers=[]
  if(layer!=='base'){
   for(let i=items.length-1;i>=0;i--){
    const t=items[i]
    if(!t.pos)continue
    const a=u(t.pos[0]),b=v(t.pos[1]),r=Math.max(4,t.r*k)
    if(a< -r||b< -r||a>w+r||b>h+r)continue
    g.fillStyle=colors[t.kind]+(i===idx?'fa':'98');g.beginPath();g.arc(a,b,r,0,2*Math.PI);g.fill()
    markers.push([a,b,i])
   }
   const pos=items[idx]?.pos
   if(pos)for(const [width,color] of [[7,'#112030'],[3,'white']]){
    g.lineWidth=width;g.strokeStyle=color;g.beginPath()
    g.arc(u(pos[0]),v(pos[1]),13,0,2*Math.PI);g.stroke()
   }
  }
  if(here){
   const a=u(here[0]),b=v(here[1])
   g.fillStyle='white';g.strokeStyle='#142638';g.lineWidth=3
   g.beginPath();g.arc(a,b,7,0,2*Math.PI);g.fill();g.stroke()
   g.font='bold 18px sans-serif';g.strokeText('You',a+11,b+6);g.fillText('You',a+11,b+6)
  }
  $('editScale').textContent=span>=1000?(span/1000).toFixed(1)+' km across':Math.round(span)+' m across'
  for(const el of $('editLayers').children)el.setAttribute('aria-pressed',el.dataset.layer===layer)
 }
 function choose(i,recenter=true){
  idx=i
  const t=items[idx],start=Math.floor(idx/per)*per,end=Math.min(start+per,items.length)
  if(recenter&&t?.pos)[cx,cy]=t.pos
  $('editCount').textContent=items.length.toLocaleString()+' active edits'
  $('editSlice').textContent=items.length?(start+1)+'–'+end:'—'
  $('editNewer').disabled=!start;$('editOlder').disabled=end===items.length
  $('visitEdit').disabled=!t?.pos||!!s.trip||!!s.homing||!earthChart.enabled
  $('editLocation').textContent=!t?'No changes to show yet.':!t.pos?'This record has no saved location.':
    '№ '+t.n+' · '+t.pos.map(v=>v.toFixed(1)).join(', ')+' m · '+(t.mine?'You':'Crew')
  const log=$('editLog')
  log.replaceChildren()
  for(let j=start;j<end;j++){
   const row=document.createElement('button'),a=items[j]
   row.style.setProperty('--type',colors[a.kind])
   row.setAttribute('aria-pressed',j===idx)
   row.textContent=a.label
   const n=document.createElement('small')
   n.textContent='#'+a.n;row.append(n)
   row.onclick=()=>{choose(j);log.children[j-start].focus({preventScroll:true})}
   log.append(row)
  }
  draw()
 }
 function filter(){
  items=mine?all.filter(t=>t.mine):all
  $('editScope').textContent=mine?'Mine':'Whole crew'
  choose(0)
 }
 $('editScope').onclick=()=>{mine=!mine;filter()}
 box.onclick=e=>{
  const b=box.getBoundingClientRect()
  const x=w*(e.clientX-b.left)/b.width,y=h*(e.clientY-b.top)/b.height
  let best=24,hit
  for(const [a,b,i] of markers){
   const d=Math.hypot(x-a,y-b)
   if(d<=best){best=d;hit=i}
  }
  if(hit!=null)choose(hit,false)
 }
 for(const btn of $('editLayers').children)btn.onclick=()=>{layer=btn.dataset.layer;draw()}
 $('editsIn').onclick=()=>{span=Math.max(12,span/2);draw()}
 $('editsOut').onclick=()=>{span=Math.min(8e7,span*2);draw()}
 $('editsHere').onclick=()=>{if(here){[cx,cy]=here;span=72;draw()}}
 $('editsFit').onclick=()=>{
  let lo=Infinity,hi=-Infinity,a=Infinity,b=-Infinity
  for(const {pos} of items)if(pos){lo=Math.min(lo,pos[0]);hi=Math.max(hi,pos[0]);a=Math.min(a,pos[1]);b=Math.max(b,pos[1])}
  if(Number.isFinite(lo)){
   cx=(lo+hi)*.5;cy=(a+b)*.5
   span=Math.max(24,1.2*(hi-lo),1.2*(b-a)*w/h);draw()
  }
 }
 $('editNewer').onclick=()=>choose(Math.max(0,(Math.floor(idx/per)-1)*per))
 $('editOlder').onclick=()=>choose((Math.floor(idx/per)+1)*per)
 $('visitEdit').onclick=()=>{
  const [x,y]=items[idx].pos
  menu(false);earthChart.visit(HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)))
 }
 for(const [name,color] of Object.entries(colors)){
  const el=document.createElement('span')
  el.style.setProperty('--type',color);el.textContent=name;$('editKey').append(el)
 }
 function open(){
  here=(s.body||0)===(globalThis.groundId||0)?alpine.local(s):null
  $('editsHere').disabled=!here
  ;[cx,cy]=here||[0,0]
  baseKey=null;span=72;mine=true;layer='overlay'
  all=forge.history().map(describeEdit).reverse()
  $('editScope').hidden=!all.some(t=>!t.mine)
  filter()
 }
 // Reuse the map's journal decoder. Rebuild this index only on a new
 // snapshot, append or undo. Camera motion only checks neighbouring tiles.
 let source,length,tail,local
 const tiles=new Map()
 function overlay(p,ops){
  const m=alpine.hydro(),[x,y]=alpine.local(p),z=alpine.height(p)+p.h
  const project=(a,b,h)=>pointInView(p,a-x,b-y,h-z)
  if(ops!==source||ops.length!==length||ops.at(-1)!==tail){
   source=ops;length=ops.length;tail=ops.at(-1);local=null;tiles.clear()
   for(const t of forge.history().map(describeEdit)){
    if(!t.pos)continue
    const [a,b]=t.pos,key=(a>>5)+','+(b>>5)
    if(!tiles.has(key))tiles.set(key,new Map())
    tiles.get(key).set(Math.floor(a)+','+Math.floor(b)+t.kind,t)
   }
  }
  const u=Math.round(x/5)*5,v=Math.round(y/5)*5
  const stride=p.h>24?3:1
  if(!local||u!==local.u||v!==local.v||stride!==local.stride||local.rev!==m.worldRevision()){
   const pins=[],grid=[]
   local={u,v,stride,pins,grid,rev:m.worldRevision()}
   for(let i=(u>>5)-4;i<=(u>>5)+4;i++)for(let j=(v>>5)-4;j<=(v>>5)+4;j++){
    const tile=tiles.get(i+','+j)
    if(tile)for(const t of tile.values()){
     const [a,b]=t.pos,d=Math.hypot(a-u,b-v)
     if(d<125)pins.push({t,a,b,d})
    }
   }
   pins.sort((a,b)=>a.d-b.d)
   // The white wire follows the unmodified generator. Cache just the
   // changed nodes around the player and never flatten or replay the world.
   if(pins.some(o=>o.d<stride*32+16&&['Raised','Dug','Graded'].includes(o.t.kind))){
    const span=22*stride
    for(let i=u-span;i<=u+span;i+=stride)for(let j=v-span;j<=v+span;j+=stride){
     const dz=m.soilChange(i,j)
     if(Math.abs(dz)<.01&&!m.shaftAt(i,j))continue
     const base=m.originalHeight(i,j)
     grid.push([i,j,base,m.originalHeight(i+stride,j),m.originalHeight(i,j+stride)])
    }
   }
  }
  ctx.save()
  ctx.beginPath()
  for(const [i,j,a,b,c] of local.grid){
   const start=project(i,j,a)
   if(!start||start[2]>H*1.6)continue
   const east=project(i+stride,j,b),north=project(i,j+stride,c)
   if(east){ctx.moveTo(start[0],start[1]);ctx.lineTo(east[0],east[1])}
   if(north){ctx.moveTo(start[0],start[1]);ctx.lineTo(north[0],north[1])}
  }
  ctx.lineWidth=dpr;ctx.strokeStyle='#effaff85';ctx.stroke()
  const occupied=new Set()
  let count=0,focus,dist=Infinity
  for(const {t,a,b} of local.pins){
   if(count===80)break
   const ground=m.drawHeight(a,b),pt=project(a,b,ground+.16)
   if(!pt||pt[0]<0||pt[0]>W||pt[1]<0||pt[1]>H)continue
   const [sx,sy]=pt,key=Math.floor(sx/(24*dpr))+','+Math.floor(sy/(24*dpr))
   if(occupied.has(key))continue
   occupied.add(key);count++
   const delta=m.soilChange(a,b)
   const shade=colors[t.kind],r=4.5*dpr
   ctx.fillStyle=shade;ctx.lineWidth=2*dpr;ctx.strokeStyle='#091826'
   ctx.beginPath();ctx.arc(sx,sy,r,0,2*Math.PI);ctx.fill();ctx.stroke()
   const d=Math.hypot(sx-W/2,sy-H/2)
   if(d<dist&&d<Math.min(W,H)*.32){
    dist=d
    focus={sx,sy,shade,text:t.label+(Math.abs(delta)>.005?' · '+(delta>0?'+':'')+delta.toFixed(2)+' m':'')+(t.mine?'':' · Crew')}
   }
  }
  ctx.font='600 '+12*dpr+'px Mono, monospace';ctx.textAlign='center'
  function tag(sx,sy,txt,col){
   const w=ctx.measureText(txt).width+18*dpr
   sx=Math.max(w/2,Math.min(W-w/2,sx))
   ctx.fillStyle='#071726eb';ctx.beginPath();ctx.roundRect(sx-w/2,sy-13*dpr,w,26*dpr,8*dpr);ctx.fill()
   ctx.fillStyle=col;ctx.fillText(txt,sx,sy+4*dpr)
  }
  if(focus)tag(focus.sx,focus.sy-24*dpr,focus.text,focus.shade)
  if(!local.pins.length)tag(W/2,H*.57,'No edits within 120 m','#effaff')
  ctx.restore()
 }
 return {open,overlay}
})()

// Leave room for long place names, translated labels and phone layouts.
if(typeof ResizeObserver!=='undefined'){
 const cluster=$('fieldStatus')
 new ResizeObserver(()=>{
  document.documentElement.style.setProperty('--instrumentTop',Math.ceil(cluster.getBoundingClientRect().bottom+10)+'px')
 }).observe(cluster)
}

// Controller entry for names and searches. Keep the field in its real
// dialog so its own validation, filtering and save actions still run.
const padText=(()=>{
 let input,box,keys,i=0,column=0,held='',again=0,erasing=0,browsing=0,browseAt=0,live=null,fresh=false
 // Laid out like the keyboard on a desk, so every letter is where the player
 // already looks for it. Ten columns wide; a wide key counts for all it covers.
 const wide={Space:3,Clear:5,Done:5}
 const layout=[],rows=[[...'1234567890'],[...'QWERTYUIOP'],[...'ASDFGHJKL','⌫'],[...'ZXCVBNM','Space'],['Clear','Done']]
 rows.forEach((names,row)=>{let left=0;for(const name of names){const span=wide[name]||1;layout.push({name,row,left,span});left+=span}})
 const home=layout.findIndex(k=>k.name==='G'),middle=k=>k.left+(k.span-1>>1)
 function close(accept){
  const el=input,value=box.firstChild.textContent,synced=live
  box.remove();box=input=live=null
  if(accept&&!synced){
   el.value=value
   el.dispatchEvent(new Event('input',{bubbles:true}))
   el.dispatchEvent(new Event('change',{bubbles:true}))
  }
  el.focus()
 }
 // A live search follows each letter, and greys out the ones that lead nowhere.
 function sync(){
  if(!live)return
  input.value=box.firstChild.textContent
  input.dispatchEvent(new Event('input',{bubbles:true}))
  mark()
 }
 function mark(){
  const next=!fresh&&live?.next?.()
  layout.forEach((k,j)=>{
   const letter=k.name==='Space'?' ':k.name.toLowerCase()
   keys[j].classList.toggle('nowhere',!!next&&letter.length===1&&k.name!=='⌫'&&!next.has(letter))
  })
 }
 function write(value){
  box.firstChild.textContent=value.slice(0,input.maxLength>0?input.maxLength:64)
  fresh=false;sync()
 }
 // Remembered text acts as if selected: a letter starts over, erase clears it,
 // and a space keeps it to add another word.
 const erase=()=>write(fresh?'':box.firstChild.textContent.slice(0,-1))
 const space=()=>write(box.firstChild.textContent+' ')
 function focus(j){i=j;keys[i].focus()}
 function pick(j){
  const {name}=layout[j]
  i=j;column=middle(layout[j])
  if(name==='Done')close(true)
  else if(name==='⌫')erase()
  else if(name==='Space')space()
  else if(name==='Clear')write('')
  else write((fresh?'':box.firstChild.textContent)+name)
 }
 // Each row wraps onto itself. Up and down keep the column, also across a
 // wide key, so going back returns to the same letter.
 function turn(dx,dy){
  const at=layout[i]
  if(dy){
   const row=(at.row+dy+rows.length)%rows.length
   return focus(layout.findIndex(k=>k.row===row&&column>=k.left&&column<k.left+k.span))
  }
  const left=dx>0?(at.left+at.span)%10:(at.left+9)%10
  focus(layout.findIndex(k=>k.row===at.row&&left>=k.left&&left<k.left+k.span))
  column=middle(layout[i])
 }
 // `options.live` lets a search follow along: next() names the characters that
 // still match, step(d) browses the results and choose() takes one.
 function open(el,options={}){
  input=el;held='';erasing=browsing=0;live=options.live||null;fresh=!!options.fresh&&!!el.value
  box=document.createElement('div');box.id='padText'
  const title=document.createElement('output')
  title.textContent=el.value
  box.append(title)
  keys=layout.map((k,j)=>{
   const key=document.createElement('button')
   key.type='button';key.textContent=k.name==='Done'&&live?'Results':k.name;key.onclick=()=>pick(j)
   if(k.name==='⌫')key.setAttribute('aria-label','Erase')
   if(k.span>1){key.className='wide';key.style.gridColumn='span '+k.span}
   box.append(key)
   return key
  })
  const cancel=document.createElement('button');cancel.type='button';cancel.className='padTextHelp'
  cancel.textContent=pad.legend('B Cancel   ·   X Erase   ·   RB Space   ·   Y Done');cancel.onclick=()=>close(false);box.append(cancel)
  el.closest('dialog, #drawer').append(box)
  column=middle(layout[home]);mark();focus(home)
 }
 function move(now,pressed,btn,x,y,pitch=0){
  if(!box)return false
  if(!input.getClientRects().length||pressed[1]||pressed[9]){close(false);return true}
  if(pressed[0]){pick(i);return true}
  if(pressed[3]){close(true);return true}
  if(pressed[5]){space();return true}
  if(live?.choose&&pressed[7]){live.choose();return true}
  // Only a press made here erases, never the hold that opened the keyboard.
  if(pressed[2]){erase();erasing=now+400;return true}
  if(!btn[2])erasing=0
  else if(erasing&&now>=erasing){erase();erasing=now+90}
  const browse=live?.step&&Math.abs(pitch)>.55?Math.sign(pitch):0
  if(browse&&(browsing!==browse||now>=browseAt)){live.step(browse);browseAt=now+(browsing===browse?125:360)}
  browsing=browse
  // A stick held off-axis goes the way it mostly points.
  const across=Math.abs(x)>Math.abs(y)
  const dy=btn[12]?-1:btn[13]?1:!across&&Math.abs(y)>.55?Math.sign(y):0
  const dx=dy?0:btn[14]?-1:btn[15]?1:across&&Math.abs(x)>.55?Math.sign(x):0
  const way=dx||dy?dx+','+dy:''
  if(way&&(held!==way||now>=again)){
   again=now+(held===way?105:290)
   turn(dx,dy)
  }
  held=way;return true
 }
 return {move,open,dismiss(){if(box)close(false)}}
})()
