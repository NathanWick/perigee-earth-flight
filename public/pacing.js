// Measure completed game frames, including stalls. Ignore time spent in menus
// and background tabs. The dashed trace lags the solid one by 20 play seconds.
const pacing=(()=>{
 const pane=document.createElement('aside'),toggle=$('perfToggle')
 pane.id='pacing'
 pane.innerHTML='<div><strong>—</strong> FPS <span>—</span></div><canvas width="372" height="110" aria-label="FPS over the last twenty seconds in turquoise and the preceding twenty seconds in gold"></canvas><div class="fpsKey"><b>Last 20s</b><b>Prev 20s</b><em>F3</em></div><small></small>'
 $('hud').append(pane)
 const ctx=pane.querySelector('canvas').getContext('2d'),n=pane.querySelector('strong'),v=pane.querySelector('span'),stats=pane.querySelector('small')
 const span=20000,bins=[],frames=[]
 let prev,clock=0,start=0,countInBin=0
 function show(on){
  pane.hidden=!on;prev=undefined;toggle.setAttribute('aria-pressed',String(on))
  toggle.firstChild.nodeValue=on?'Hide graph':'Frame graph'
 }
 try{show((localStorage.getItem('pg.fps')??(innerWidth<760?'off':'on'))==='on')}catch{show(true)}
 handlers.F3=toggle.onclick=()=>{show(pane.hidden);try{localStorage.setItem('pg.fps',pane.hidden?'off':'on')}catch{}}
 document.addEventListener('visibilitychange',()=>{prev=undefined})
 const invalidate=()=>{prev=undefined}
 function sample(t,cpu){
  if(pane.hidden||document.hidden){prev=undefined;return}
  const dt=t-prev;prev=t
  if(!(dt>0))return
  clock+=dt;countInBin++;frames.push({at:clock,dt,cpu})
  if(clock-start<500)return
  // Time-weighted intervals include stalls, even across a window edge.
  const windowStats=end=>{
   let duration=0,work=0,count=0,periods=[]
   for(let j=frames.length-1;j>=0;j--){
    const f=frames[j]
    if(f.at<=end-span)break
    const overlap=Math.min(f.at,end)-Math.max(f.at-f.dt,end-span)
    if(overlap<=0)continue
    duration+=overlap;count+=overlap/f.dt;work+=f.cpu*overlap/f.dt
    periods.push(f.dt)
   }
   return {fps:1000*count/duration,work:work/count,periods}
  }
  while(frames.length&&frames[0].at<=clock-2*span)frames.shift()
  const {fps,work,periods}=windowStats(clock)
  const old=clock>span?windowStats(clock-span).fps:0
  const sorted=periods.sort((a,b)=>a-b)
  n.textContent=fps.toFixed(fps<10?1:0)
  v.textContent=old?'Prev '+old.toFixed(old<10?1:0):'Prev —'
  const fmt=x=>x<99?x.toFixed(1):Math.round(x)
  stats.textContent='p95 '+fmt(sorted[Math.floor(sorted.length*.95)])+' ms  ·  Main '+fmt(work)+' ms'
  // Graph points use short, non-overlapping intervals so spikes stay visible.
  bins.push({t:clock,fps:1000*countInBin/(clock-start)})
  while(bins[0].t<clock-2*span-1000)bins.shift()
  countInBin=0;start=clock
  const top=Math.max(10,Math.ceil(Math.max(...bins.map(b=>b.fps))/10)*10)
  ctx.clearRect(0,0,372,110);ctx.lineWidth=1;ctx.strokeStyle='#bad9e337'
  for(let i=0;i<=4;i++){ctx.beginPath();ctx.moveTo(0,5+25*i);ctx.lineTo(372,5+25*i);ctx.stroke()}
  for(let i=1;i>=0;i--){
   ctx.strokeStyle=i?'#f8c27c':'#74f6dd';ctx.lineWidth=i?3:4;ctx.setLineDash(i?[8,6]:[])
   ctx.beginPath()
   for(const b of bins){
    const x=372*(1+i+(b.t-clock)/span),y=105-100*b.fps/top
    if(x<=372)ctx.lineTo(x,y)
   }
   ctx.stroke()
  }
 }
 return {sample,invalidate}
})()
