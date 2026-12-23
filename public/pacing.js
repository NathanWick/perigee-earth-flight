// Measure fresh world draws at the end of a display tick. The simulation can
// advance several times per frame, and a worker image can be reused for many
// display ticks. Neither is evidence of a new scene. Browser compositor and
// panel scanout happen later and aren't observable from a canvas.
function frameMeter(){
 const LIVE=250,PEAK=2000,HISTORY=20000
 // Allocate once. A very high refresh display can grow the history ring.
 let at=new Float64Array(8192),gap=new Float64Array(at.length),scratch=new Float64Array(at.length),head=0,size=0
 let prev,clock=0,scene=0,restart=0,lastRead=-Infinity,lastChart=0
 let nextPeak=0,main=0,ticks=0,binStart=0,binPeak=0
 const bins=[],result={fps:null,peak:0,avg:null,old:null,p95:0,median:0,main:0,bins,chart:false}
 function invalidate(){
  prev=undefined
  scene=restart=clock
  lastRead=-Infinity;nextPeak=0
  result.peak=0;result.fps=null
 }
 function append(dt){
  if(size===at.length){
   function grow(a){
    const b=new Float64Array(size*2)
    b.set(a.subarray(head));b.set(a.subarray(0,head),size-head)
    return b
   }
   at=grow(at);gap=grow(gap);scratch=new Float64Array(at.length);head=0
  }
  const i=(head+size++)%at.length
  at[i]=clock;gap[i]=dt
 }
 // Count the fraction of the first/last frame inside the window to avoid
 // rounding 59.94 Hz to alternating 56/60/64 samples. Unfinished time
 // stays in the denominator even if the worker has stopped entirely.
 function rate(start,end){
  if(end<=start)return null
  let count=0
  for(let j=size-1;j>=0;j--){
   const i=(head+j)%at.length,t=at[i]
   if(t<=start)break
   const overlap=Math.min(end,t)-Math.max(start,t-gap[i])
   if(overlap>0)count+=overlap/gap[i]
  }
  return 1000*count/(end-start)
 }
 function sample(t,cpu,fresh=true){
  if(prev===undefined){prev=t;return}
  const dt=t-prev
  if(!(dt>0))return
  prev=t;clock+=dt;main+=cpu;ticks++
  while(size&&at[head]<=clock-2*HISTORY){head=(head+1)%at.length;size--}
  const span=clock-scene
  if(fresh){append(span);scene=clock}
  binPeak=Math.max(binPeak,span)
  // A hitch forces the next possible paint, even between normal HUD updates.
  // A stopped worker still causes updates, and live FPS reaches zero.
  const threshold=Math.max(16,1.75*result.median)
  const urgent=span>=threshold&&(fresh||nextPeak<threshold)
  if(clock-lastRead<80&&!urgent)return
  lastRead=clock
  // Waiting a normal fraction of a worker interval is not a missed
  // frame. Anchor at its most recent completion until it actually falls
  // behind. Then include the open gap, so a frozen scene reads zero.
  const end=!fresh&&clock-scene<threshold&&scene>restart?scene:clock
  result.fps=rate(Math.max(restart,end-LIVE),end)
  let peak=clock-scene
  for(let j=size-1;j>=0;j--){
   const i=(head+j)%at.length
   if(at[i]<=Math.max(restart,clock-PEAK))break
   peak=Math.max(peak,gap[i])
  }
  nextPeak=result.peak=peak
  result.chart=clock-lastChart>=LIVE||urgent&&clock-lastChart>=80
  if(!result.chart)return result
  lastChart=clock
  const start=Math.max(0,clock-HISTORY)
  result.avg=rate(start,clock)
  result.old=clock>HISTORY?rate(Math.max(0,clock-2*HISTORY),clock-HISTORY):null
  bins.push({t:clock,fps:rate(binStart,clock),peak:binPeak,work:main,ticks})
  while(bins[0].t<clock-2*HISTORY-LIVE)bins.shift()
  let work=0,n=0
  for(const b of bins)if(b.t>start){work+=b.work;n+=b.ticks}
  result.main=work/n
  binStart=clock;binPeak=main=ticks=0
  let periods=0
  for(let j=size-1;j>=0;j--){
   const i=(head+j)%at.length
   if(at[i]<=start)break
   scratch[periods++]=gap[i]
  }
  const times=scratch.subarray(0,periods).sort()
  result.median=times[times.length>>1]||0
  result.p95=times[Math.max(0,Math.ceil(times.length*.95)-1)]||0
  return result
 }
 return {sample,invalidate,result}
}

// Gate only new, optional encounters. Two slow windows to engage,
// five good ones to recover. A single slow frame or menu pause is inert.
function encounterBudget(){
 let last,frames=0,elapsed=0,slow=0,healthy=0,level=0
 function reset(){last=undefined;frames=elapsed=slow=healthy=level=0}
 function sample(now){
  const gap=now-last
  last=now
  if(!(gap>0))return
  if(gap>750){reset();return}
  elapsed+=gap;frames++
  if(elapsed<340)return
  const avg=elapsed/frames
  frames=elapsed=0
  if(avg>20){
   healthy=0
   if(++slow>=2)level=Math.max(level,avg>29?2:1)
  }else{
   slow=0
   healthy=avg<18.6?healthy+1:0
   if(healthy>=5)level=0
  }
 }
 return {sample,reset,get level(){return level}}
}
const ambientLoad=encounterBudget()
const pacing=(()=>{
 const meter=frameMeter(),pane=document.createElement('aside'),toggle=$('perfToggle')
 pane.id='pacing'
 pane.setAttribute('aria-label','Scene frame rate and recent stalls')
 pane.innerHTML='<div class="fpsLive"><strong>—</strong> FPS <span>LIVE · 250 ms</span></div><canvas width="372" height="110" aria-label="Current and previous 20 seconds of scene FPS. Coral marks show slow frames."></canvas><div class="fpsKey"><b>20s —</b><b>Prev —</b><em>F3</em></div><div class="fpsPeak">Worst 2s <b>—</b></div><small>Measuring frame time…</small>'
 const sampleLabel=document.createElement('div')
 sampleLabel.id='groundSample';pane.append(sampleLabel)
 $('hud').append(pane)
 const ctx=pane.querySelector('canvas').getContext('2d'),n=pane.querySelector('strong'),avg=pane.querySelector('.fpsKey b'),old=pane.querySelector('.fpsKey b+b'),low=pane.querySelector('.fpsPeak b'),stats=pane.querySelector('small')
 const fps=x=>x==null?'—':x.toFixed(1),ms=x=>x>=100?Math.round(x):x.toFixed(1)
 let mode='',previousLabel=''
 function invalidate(){
  globalThis.waterGauge?.reset()
  meter.invalidate();ambientLoad.reset()
  n.textContent=low.textContent='—'
  pane.classList.remove('hitch')
 }
 function show(on){
  globalThis.waterGauge?.reset()
  pane.hidden=!on;toggle.setAttribute('aria-pressed',String(on))
  toggle.firstChild.nodeValue=on?'Hide graph':'Frame graph'
 }
 try{show(((globalThis.worldVault||localStorage).getItem('pg.fps')??'off')==='on')}catch{show(true)}
 handlers.F3=toggle.onclick=()=>{show(pane.hidden);try{(globalThis.worldVault||localStorage).setItem('pg.fps',pane.hidden?'off':'on')}catch{}}
 document.addEventListener('visibilitychange',invalidate)
 function graph(r){
  const bins=r.bins,end=bins[bins.length-1].t
  let top=30
  for(const b of bins)top=Math.max(top,Math.ceil((b.fps-.01)/30)*30)
  ctx.clearRect(0,0,372,110);ctx.setLineDash([]);ctx.lineWidth=1;ctx.strokeStyle='#bad9e337'
  for(let i=0;i<=4;i++){ctx.beginPath();ctx.moveTo(0,5+25*i);ctx.lineTo(372,5+25*i);ctx.stroke()}
  for(let i=1;i>=0;i--){
   ctx.strokeStyle=i?'#f8c27c':'#74f6dd';ctx.lineWidth=i?3:4;ctx.setLineDash(i?[8,6]:[])
   ctx.beginPath()
   for(const b of bins){
    const x=370*(1+i+(b.t-end)/20000),y=105-100*b.fps/top
    if(x<=370)ctx.lineTo(x,y)
   }
   ctx.stroke()
  }
  ctx.fillStyle='#ff846c'
  for(const b of bins){
   if(b.t<=end-20000||b.peak<Math.max(16,1.75*r.median))continue
   const x=370*(1+(b.t-end)/20000),h=Math.min(30,5+b.peak*.16)
   ctx.fillRect(x-2,108-h,4,h)
  }
 }
 function sample(t,cpu,scene){
  if(document.hidden)return
  globalThis.eventWatch?.sample(t,cpu)
  if(scene){
   mode=scene
   if(typeof panel!=='undefined'&&panel)ambientLoad.reset()
   else ambientLoad.sample(t)
  }
  const r=meter.sample(t,cpu,!!scene)
  if(!r)return
  const hitch=r.peak>=Math.max(16,1.75*r.median)
  const value=fps(r.fps),worst=ms(r.peak)+' ms'
  const diagnostic=typeof costScope!=='undefined'&&costScope.on
  if(diagnostic)costScope.pace(value,worst,hitch)
  if(!pane.hidden&&!diagnostic){
   const gauge=globalThis.waterGauge
   if(gauge)gauge.target=null
   sampleLabel.textContent=globalThis.fieldPhone?.active?'':typeof fieldcraft!=='undefined'?fieldcraft.inspectText?.(30,gauge)||'':''
   if(!globalThis.fieldPhone?.active)gauge?.sample(t)
   n.textContent=value
   low.textContent=worst+' · '+fps(1000/r.peak)+' fps'
   pane.classList.toggle('hitch',hitch)
   if(r.chart){
    avg.textContent='20s '+fps(r.avg);old.textContent='Prev '+fps(r.old)
    stats.textContent='p95 '+(r.p95?ms(r.p95):'—')+' ms · Main '+ms(r.main)+' ms'
    graph(r)
   }
  }
  if(r.chart){
   const state=earthBoot.state
   state.mainMs=r.main
   state.pacing=r.median?ms(r.median)+' / '+ms(r.p95)+' ms':'Measuring…'
  }
  const label=(mode||'Waiting for scene')+' · '+value+' fps (250 ms) · '+worst+' worst (2s)'
  if(previousLabel!==label){$('renderer').textContent=label;previousLabel=label}
 }
 return {sample,invalidate,show}
})()
