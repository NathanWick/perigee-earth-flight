// Keeps notices and panels from covering each other. The style sheets decide
// where each one normally sits. When that spot is taken, the less urgent one
// slides to the nearest free space, and waits out of sight if there is none.
// Nothing here knows about pairs: a new panel only needs a line in `movers`.
const hudPlan=(anchors,movers,width,height,gap=8,edge=6)=>{
 // Rectangles are [left, top, right, bottom]. Movers come most urgent first.
 const placed=anchors.filter(a=>a.firm).map(a=>a.rect),covers=anchors.filter(a=>a.cover).map(a=>a.rect)
 const near=(a,b,g)=>a[0]<b[2]+g&&a[2]>b[0]-g&&a[1]<b[3]+g&&a[3]>b[1]-g
 const rx=Math.min(90,width*.1),ry=Math.min(70,height*.12)
 const view=[width/2-rx,height/2-ry,width/2+rx,height/2+ry]
 const moved=([l,t,r,b],[x,y])=>[l+x,t+y,r+x,b+y]
 function place({rect,last,reach=Infinity},others=[]){
  const [l,t,r,b]=rect,w=r-l,h=b-t
  const inside=l>=-1&&t>=-1&&r<=width+1&&b<=height+1
  if(inside&&!placed.some(p=>near(rect,p,0)))return [0,0]
  // Leave the middle of the view clear unless the panel belongs there.
  const taken=[...placed,...others,...near(rect,view,0)?[]:[view]]
  const clamp=(v,size,room)=>Math.max(edge,Math.min(v,room-edge-size))
  const xs=new Set([clamp(l,w,width)]),ys=new Set([clamp(t,h,height)])
  for(const p of taken){
   xs.add(p[0]-gap-w).add(p[2]+gap)
   ys.add(p[1]-gap-h).add(p[3]+gap)
  }
  let best=null,least=Infinity
  for(const x of xs)if(x>=edge&&x+w<=width-edge)for(const y of ys)if(y>=edge&&y+h<=height-edge){
   const dx=x-l,dy=y-t,far=Math.abs(dx)+Math.abs(dy)
   if(far>reach)continue
   // Prefer up or down, and prefer to stay put once moved.
   let cost=far+.5*Math.abs(dx)
   if(last&&Math.abs(dx-last[0])+Math.abs(dy-last[1])<30)cost-=40
   if(cost>=least)continue
   const spot=[x,y,x+w,y+h]
   if(taken.some(p=>near(spot,p,gap-1)))continue
   least=cost;best=[Math.round(dx),Math.round(dy)]
  }
  return best
 }
 const settled=placed.slice()
 // Buttons and maps give way only to something the player opened on top.
 const still=anchors.map(a=>a.firm?[0,0]:place({rect:a.rect,last:a.last,reach:140},
  anchors.filter(b=>b!==a&&!b.firm&&!near(a.rect,b.rect,0)).map(b=>b.rect)))
 still.forEach((shift,i)=>{if(shift&&!anchors[i].firm)placed.push(moved(anchors[i].rect,shift))})
 const shifts=movers.map(m=>{
  // The quick wheel owns the screen while it is open.
  if(covers.some(c=>near(m.rect,c,0)))return null
  let shift=place(m)
  if(!shift&&m.asked){
   // The player asked for this one, so what is under it waits instead.
   const [l,t,r,b]=m.rect
   shift=[Math.max(edge-l,Math.min(0,width-edge-r)),Math.max(edge-t,Math.min(0,height-edge-b))]
   const spot=moved(m.rect,shift)
   // Two panels the player opened can't share a spot. The first one stays.
   if(settled.some(p=>near(spot,p,0)))return null
   anchors.forEach((a,i)=>{
    if(a.firm||!still[i]||!near(spot,moved(a.rect,still[i]),0))return
    const at=moved(a.rect,still[i]).join()
    placed.splice(placed.findIndex(p=>p.join()===at),1);still[i]=null
   })
  }
  if(shift){
   placed.push(moved(m.rect,shift))
   if(m.asked)settled.push(moved(m.rect,shift))
  }
  return shift
 })
 return {still,shifts,placed}
}
globalThis.hudRoom=(()=>{
 // Panels the player opened, and the map editor's own frame. These stay put.
 const firm=['#drawer','#seedKit','#tableActions','#waterAdvance','#godHeading','#godBar','#godScale','#godSites','#eventAtlas','#speedCard','#fpsCounter','#pilotHud'].join()
 // Tools, maps and buttons that are always in the same place.
 const usual=['#pause','#hud header button','#miniMap','#belt','#controlDock','#controlDock > *','#toolRack > *','#walkControls > *','#touch > *',
  '#useItem','#handTool','#pilot > *','#bondButton','#travelButton','#condition','#hud > .meter','#course','#optics > *','#cannon'].join()
 // Most urgent first.
 const movers=['liveControls','landingSpeed','fieldPhone','eventViewer','fieldStatus','incoming','hunt','eventLive','godMessage','station','lapHud','fieldCompass','questArrow',
  'lineMeter','gameCard','marketTask','tripCard','levelCard','toolBadge','lessonCard','pinCard','fieldCard','loreCard','hoseAction','diveSwitches','vitals','basinMeter','titanName','timePace',
  'updateNotice','whaleCall','lensValue','eventStrip','rainResult','pacing','note']
 const asked=new Set(['liveControls','landingSpeed','fieldPhone','eventViewer'])
 if(typeof document==='undefined'||!document.body?.getBoundingClientRect||typeof MutationObserver==='undefined')return {arrange(){},free:(w,h,x,y)=>[x,y],movers}
 const shifts=new Map(),touched=new Set(),find=id=>document.getElementById(id)
 let stamp='',due=0,placed=[],known=null
 const box=(e,shift)=>{
  const r=e.getBoundingClientRect()
  if(r.width<2||r.height<2)return null
  if(getComputedStyle(e).visibility==='hidden')return null
  const [x,y]=shift||[0,0]
  return [r.left-x,r.top-y,r.right-x,r.bottom-y].map(Math.round)
 }
 function set(e,shift){
  const crowded=!shift,[x,y]=shift||[0,0]
  if(e.hasAttribute('data-crowded')!==crowded)e.toggleAttribute('data-crowded',crowded)
  const old=shifts.get(e)||[0,0]
  if(x!==old[0]||y!==old[1]){
   if(x||y){e.style.translate=x+'px '+y+'px';shifts.set(e,[x,y])}
   else{e.style.translate='';shifts.delete(e)}
  }
  if(crowded||x||y)touched.add(e);else touched.delete(e)
 }
 function arrange(){
  due=performance.now()+160
  const anchors=[],list=[]
  // These are part of the page from the start, bar a few added while loading.
  if(!known||due>known.until)known={until:due+5000,firm:[...document.querySelectorAll(firm)],usual:[...document.querySelectorAll(usual)]}
  for(const e of known.firm)if(!e.hidden){const rect=box(e);if(rect)anchors.push({e,rect,firm:true})}
  // The dock is only a frame around its contents when it has a border.
  const dock=find('controlDock'),framed=dock&&getComputedStyle(dock).borderTopStyle!=='none'
  for(const e of known.usual){
   if(e.hidden)continue
   if(e===dock?!framed:framed&&dock.contains(e))continue
   const last=shifts.get(e),rect=box(e,last)
   if(rect)anchors.push({e,rect,last})
  }
  const wheel=find('padWheel'),open=wheel&&!wheel.hidden&&box(wheel)
  if(open)anchors.push({e:wheel,rect:open,firm:true,cover:true})
  for(const id of movers){
   const e=find(id)
   // The diagnostics tool carries the frame rate inside its own case.
   // The small notice only floats on the simple phone screen.
   if(!e||e.hidden||id==='pacing'&&e.closest('#fieldPhone')||id==='note'&&e.parentElement.id!=='hud')continue
   const last=shifts.get(e),rect=box(e,last)
   if(rect)list.push({e,rect,last,asked:asked.has(id),reach:id==='fieldStatus'?160:Infinity})
  }
  const now=[innerWidth,innerHeight,...anchors.map(a=>(a.e.id||a.e.className)+a.rect),'',...list.map(m=>m.e.id+m.rect)].join('|')
  if(now===stamp)return
  stamp=now
  const plan=hudPlan(anchors,list,innerWidth,innerHeight)
  placed=plan.placed
  const seen=new Set()
  anchors.forEach((a,i)=>{seen.add(a.e);if(!a.firm)set(a.e,plan.still[i])})
  list.forEach((m,i)=>{seen.add(m.e);set(m.e,plan.shifts[i])})
  for(const e of [...touched])if(!seen.has(e))set(e,[0,0])
 }
 // For something drawn on the canvas: the nearest clear spot of this size
 // in page pixels, or nothing.
 const free=(w,h,x,y)=>{
  const at=hudPlan(placed.map(rect=>({rect,firm:true})),[{rect:[x,y,x+w,y+h]}],innerWidth,innerHeight).shifts[0]
  return at&&[x+at[0],y+at[1]]
 }
 // A panel that opens is placed before it is first drawn. The slower pass
 // follows text that grows and anything the page itself has moved.
 const watched=new Set([...movers,'drawer','seedKit','tableActions','padWheel','godView','godBar','belt'])
 // The game sets `hidden` every frame, mostly to what it already was.
 const showing=new Map(),opened=({target:e})=>watched.has(e.id)&&showing.get(e.id)!==e.hidden&&!!showing.set(e.id,e.hidden)
 new MutationObserver(list=>{if(list.filter(opened).length)arrange()}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden']})
 addEventListener('resize',arrange)
 const tick=now=>{if(now>=due&&!document.hidden)arrange();requestAnimationFrame(tick)}
 requestAnimationFrame(tick)
 return {arrange,free,movers}
})()
