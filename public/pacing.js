// Measure completed game frames, including stalls. Ignore time spent in menus
// and background tabs. The dashed trace lags the solid one by 12 play seconds.
const pacing=(()=>{
 const pane=document.createElement('aside'),toggle=$('perfToggle')
 pane.id='pacing'
 pane.innerHTML='<div><strong>—</strong> FPS <span>—</span></div><canvas width="372" height="110" aria-label="FPS over the last twelve seconds in turquoise and the preceding twelve seconds in gold"></canvas><div class="fpsKey"><b>Now</b><b>Prev 12s</b><em>F3</em></div><small></small>'
 $('hud').append(pane)
 const ctx=pane.querySelector('canvas').getContext('2d'),n=pane.querySelector('strong'),v=pane.querySelector('span'),stats=pane.querySelector('small')
 const span=12000,bins=[],frames=[]
 let prev,clock=0,start=0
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
  clock+=dt;frames.push({dt,cpu})
  if(clock-start<350)return
  const ms=clock-start,fps=1000*frames.length/ms
  bins.push({t:clock,fps})
  while(bins[0].t<clock-2*span-1000)bins.shift()
  const work=frames.reduce((s,f)=>s+f.cpu,0)/frames.length
  const sorted=frames.map(f=>f.dt).sort((a,b)=>a-b)
  n.textContent=fps.toFixed(fps<10?1:0)
  const old=bins.find(b=>b.t>=clock-span)
  v.textContent=clock>=span?'Prev '+old.fps.toFixed(old.fps<10?1:0):'Prev —'
  const fmt=x=>x<99?x.toFixed(1):Math.round(x)
  stats.textContent='p95 '+fmt(sorted[Math.floor(sorted.length*.95)])+' ms  ·  Main '+fmt(work)+' ms'
  frames.length=0;start=clock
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
