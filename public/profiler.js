// Live costs of real passes. No synchronous GPU readbacks, no second render.
// Boxes bound a sparse sample of submitted camera-space vertices, including
// hidden surfaces. They identify passes, not exact per-pixel timings.
const costScope=(()=>{
 const labels=['Companions','Wildlife','People','Giants','Quake / debris','Tornado','Haboob','Precipitation','Wood / fire','Hands']
 const terrain=['Sky','Terrain','Buildings','Village','Trees','Grass']
 const hue=['#ff745f','#ffcd60','#70e2e1','#b6b1ff']
 const hud=document.createElement('aside'),layer=document.createElement('div')
 const button=$('costToggle')
 hud.id='liveCosts';layer.id='costRects';hud.hidden=layer.hidden=true
 document.body.append(layer,hud)
 const rows=new Map(),range=new Int32Array(11),timers=new Map()
 let on=false,frame=0,stamp=0,pick=false,last=0,input,latency,mode,frameStart
 function toggle(){
  on=!on;button.setAttribute('aria-pressed',on)
  document.body.classList.toggle('profiling',on)
  hud.hidden=layer.hidden=!on
  if(!on){
   for(const [gl,data] of timers)for(const q of data.pending)gl.deleteQuery(q.id)
   timers.clear();rows.clear();latency=null;input=null
  }else{stamp=0;last=0;frame=0;clock=0;bin=null;samples.length=0;prev=null;lastCode='';history=[];trace.replaceChildren();table.replaceChildren()}
 }
 handlers.F10=toggle;button.onclick=toggle
 for(const type of ['keydown','pointerdown','pointermove','touchmove']){
  window.addEventListener(type,e=>{
   if(on&&!paused&&!panel&&input==null&&(type!=='pointermove'||drag||e.buttons||document.pointerLockElement))input=e.timeStamp
  },{passive:true,capture:true})
 }
 // 20 seconds of active play in 200ms buckets. Passes that did not
 // run contribute zero to the average, including cached scenery.
 const samples=[]
 let clock=0,prev,bin,history=[],lastCode='',lastStage=-1e9
 const trace=document.createElement('section'),table=document.createElement('div')
 const live=document.createElement('div')
 hud.append(trace,live,table);trace.id='layerTrace';live.id='livePace'
 function pace(value,worst,hitch){
  live.textContent=value+' fps · 250 ms     Worst 2s  '+worst
  if(typeof s!=='undefined'&&!s.walk&&!s.trip&&s.tip){
   live.textContent+='\nEst. nose '+Math.round(s.tip)+' K · L '+Math.round(s.port)+' / R '+Math.round(s.starboard)+' K\nStagnation '+(s.flux*.001).toFixed(1)+' kW/m²'
  }
  live.classList.toggle('hitch',hitch)
 }
 function invalidate(){prev=undefined;input=null;live.textContent=''}
 document.addEventListener('visibilitychange',invalidate)
 function bucket(t){
  if(prev!=null)clock+=Math.max(0,t-prev)
  prev=t
  if(!bin||clock-bin.at>=200){
   bin={at:clock,frames:0,main:0,passes:new Map()};samples.push(bin)
   while(samples[0].at<=clock-20000)samples.shift()
  }
 }
 function row(name){
  if(!rows.has(name))rows.set(name,{name,tris:0})
  const r=rows.get(name);r.seen=frame;return r
 }
 function point(name){
  let p=bin.passes.get(name)
  if(!p)bin.passes.set(name,p={ms:0,gpu:0,n:0})
  return p
 }
 function measure(name,ms,n){
  if(!bin)return
  const r=row(name)
  point(name).ms+=ms
  if(n!=null)r.tris=Math.round(n/3)
 }
 function summary(){
  let main=0,frames=0
  const result=new Map()
  for(const b of samples){
   frames+=b.frames;main+=b.main
   for(const [name,p] of b.passes){
    let tot=result.get(name)
    if(!tot)result.set(name,tot={...rows.get(name),ms:0,gpu:0,n:0})
    tot.ms+=p.ms;tot.gpu+=p.gpu;tot.n+=p.n
   }
  }
  let other=main
  for(const r of result.values()){
   other-=r.ms;r.percent=100*r.ms/Math.max(.001,main);r.ms/=frames;r.gpu=r.n?r.gpu/r.n:null
  }
  if(other>.001)result.set('Other',{name:'Other game work',percent:100*other/main,ms:other/frames})
  return {list:[...result.values()],ms:main/frames}
 }
 // Stable reporting bands follow the shader breakpoints. These are
 // identifiers for overlapping layers, not steps in the flight physics.
 const bands=[[550000,'Orbital globe'],[380000,'Relief begins'],[345000,'Cloud shell'],[285000,'Orbital clouds'],[173000,'Regional detail'],[120000,'Relief blend'],[98000,'Air column'],[40000,'High atmosphere'],[34000,'Cloud blend'],[14000,'Atmospheric haze'],[10500,'High terrain'],[7400,'Cirrus'],[5700,'Cloud approach'],[3500,'Upper cloud deck'],[1800,'Lower deck / surface'],[1280,'Below clouds'],[210,'Local terrain'],[36,'Trees & buildings'],[-Infinity,'Ground detail']]
 function classify(h){
  const index=bands.findIndex(([z])=>h>=z)
  return ['L'+String(index).padStart(2,'0'),bands[index][1]]
 }
 function landing(p,alpha,backend,orbitalH){
  if(p.walk||p.body!==0||p.mirror||s.trip){
   if(lastCode){lastCode='';history=[];trace.replaceChildren()}
   return
  }
  const [code,title]=classify(p.h)
  const changed=code!==lastCode
  if(changed){lastCode=code;history.push(code);if(history.length>5)history.shift()}
  if(!changed&&frameStart-lastStage<115)return
  lastStage=frameStart
  const local=alpine.accelerated?'GL':'CPU'
  const route=[alpha<1?'Globe '+backend+' '+Math.round(100*(1-alpha))+'%':'',alpha>0?'Surface '+local+' '+Math.round(100*alpha)+'%':''].filter(Boolean).join(' · ')
  const m=h=>h>=10000?(h/1000).toFixed(1)+' km':Math.round(h)+' m'
  const older=alpha<1&&orbitalH!=null&&Math.abs(orbitalH-p.h)>1?' · map '+classify(orbitalH)[0]+' '+m(orbitalH):''
  const position=Number.isFinite(p.lat+p.lon)?(p.lat/RAD).toFixed(5)+'°  '+(p.lon/RAD).toFixed(5)+'°':''
  const weather=p.noClouds?'No clouds · Dev Lab':p.fairClouds?'Weather off · Clouds on':p.weather[0]<-.95?'Weather off':'Cloud layers on'
  const grids=alpha<1&&p.h<=22000&&alpine.refinement
  const detail=grids?.length?'<br>Survey ready · '+grids.join(' / ')+' m':''
  trace.innerHTML='<strong>'+code+'</strong> '+title+' · '+m(p.h)+' eye<br>'+route+detail+'<br>'+weather+older+'<br>'+position+'<br><small>Recent  '+history.join(' → ')+'</small>'
 }
 function bounds(name,verts,a,b,w,h,config){
  const r=rows.get(name)
  let l=1,t=1,u=0,v=0
  const scale=1/config[6]
  const step=4*Math.max(1,Math.floor((b-a)/720))
  for(let i=a*4;i<b*4;i+=step){
   const z=verts[i+2];if(z<.055)continue
   const x=.5+h/w*scale*verts[i]/z,y=.5-scale*verts[i+1]/z
   if(x<-.1||y<-.1||x>1.1||y>1.1)continue
   l=Math.min(l,x);t=Math.min(t,y);u=Math.max(u,x);v=Math.max(v,y)
  }
  r.box=u>l&&v>t?[sat(l-.01),sat(t-.01),sat(u+.01),sat(v+.01)]:null
 }
 function begin(t){
  frame++;frameStart=t;bucket(t);pick=t-stamp>360||frame===1
  if(pick)stamp=t
  for(const [gl,data] of timers){
   if(!data.pending.length)continue
   const bad=gl.getParameter(data.ext.GPU_DISJOINT_EXT)
   while(data.pending.length){
    const q=data.pending[0]
    if(!bad&&!gl.getQueryParameter(q.id,gl.QUERY_RESULT_AVAILABLE))break
    data.pending.shift()
    const r=rows.get(q.name)
    if(!bad&&r){
     const ms=gl.getQueryParameter(q.id,gl.QUERY_RESULT)/1e6
     const sample=point(q.name);sample.gpu+=ms;sample.n++
    }
    gl.deleteQuery(q.id)
   }
  }
 }
 function render(m,w,h,hw,hull,config){
  mode=hw?'WebGL':'Software'
  let now=performance.now()
  range[0]=m.prepareFrame(w,h,hw,hull)
  measure('World / cache',performance.now()-now,range[0])
  const verts=pick?new Float32Array(m.memory.buffer,m.geometry()):null
  for(let i=0;i<labels.length;i++){
   const a=range[i],name=labels[i]
   now=performance.now()
   const b=range[i+1]=m.visualPass(i)
   if(!hw)m.rasterPass(a,b)
   const ms=performance.now()-now
   if(b>a||ms>0){
    measure(name,ms,b-a)
    if(pick)bounds(name,verts,a,b,w,h,config)
   }
  }
  now=performance.now()
  const survey=m.finishFrame()
  if(!hw)measure('Light / finish',performance.now()-now)
  return survey
 }
 function timed(gl,name,draw){
  if(!timers.has(gl))timers.set(gl,{pending:[],ext:gl.getExtension('EXT_disjoint_timer_query_webgl2')})
  const data=timers.get(gl),ext=data.ext
  if(!ext||frame%6||data.pending.length>36){draw();return}
  const id=gl.createQuery()
  if(!id){draw();return}
  gl.beginQuery(ext.TIME_ELAPSED_EXT,id)
  draw()
  gl.endQuery(ext.TIME_ELAPSED_EXT)
  data.pending.push({name,id})
 }
 function staticDraw(gl,i,n){
  const name=terrain[i]
  const a=performance.now()
  timed(gl,name,()=>gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,0))
  measure(name,performance.now()-a,n)
 }
 function draw(gl,start,length){
  // The retained path emits articulated landing gear before pass zero.
  if(length){
   const gear=length-(range[labels.length]-range[0])
   if(gear>0){gl.drawArrays(gl.TRIANGLES,start,gear);start+=gear}
  }
  for(let i=0;i<labels.length;i++){
   const n=range[i+1]-range[i]
   if(n>0){const t=performance.now();timed(gl,labels[i],()=>gl.drawArrays(gl.TRIANGLES,range[i]-range[0]+start,n));measure(labels[i],performance.now()-t)}
  }
 }
 function space(gl,name,fn){
  mode='WebGL';const a=performance.now()
  timed(gl,name,fn)
  measure(name,performance.now()-a)
 }
 const fmt=n=>n==null?'—':n<.01?'<.01':n.toFixed(2)
 function end(start){
  const now=performance.now()
  if(input!=null){latency=now-input;input=null}
  bin.frames++;bin.main+=now-start
  if(!pick)return
  const {list,ms}=summary()
  const gpu=mode==='WebGL'&&[...timers.values()].some(d=>d.ext)
  const score=r=>r.percent
  list.sort((a,b)=>score(b)-score(a))
  const hot=list.filter(r=>r.box&&r.seen===frame&&r.tris&&score(r)>=.005).slice(0,4)
  const top=list.slice(0,6)
  for(const r of list)if((hot.includes(r)||r.seen===frame&&r.tris&&['Tornado','Haboob','Quake / debris'].includes(r.name))&&!top.includes(r))top.push(r)
  layer.innerHTML=hot.map(({box:[x,y,u,v],name},i)=>
   '<div style="color:'+hue[i]+';left:'+x*100+'%;top:'+y*100+'%;width:'+(u-x)*100+'%;height:'+(v-y)*100+'%"><span>'+name+'</span></div>').join('')
  const foot=gpu?'GPU queries · results delayed':mode==='Software'?'CPU includes software raster':'GPU timing unavailable'
  table.innerHTML='<b>F10 · '+Math.min(20,clock/1000).toFixed(1)+' s AVG</b> <em>'+fmt(ms)+' ms main</em>'+
   '<table><tr><th>Pass</th><th>Main %</th><th>CPU ms</th><th>GPU ms</th><th>Tris</th></tr>'+
   top.map(r=>'<tr style="color:'+(hue[hot.indexOf(r)]||'#e7f1fa')+'"><td>'+r.name+'</td><td>'+r.percent.toFixed(1)+'%</td><td>'+fmt(r.ms)+'</td><td>'+fmt(gpu?r.gpu:null)+'</td><td>'+(r.seen===frame&&r.tris?r.tris.toLocaleString():'—')+'</td></tr>').join('')+'</table>'+
   '<small>Share of measured game main-thread time<br>'+foot+'<br>Last input → draw submitted '+fmt(latency)+' ms<br>Outlines estimate pass bounds</small>'
  last=now
 }
 return {get on(){return on},bands,classify,begin,end,measure,pace,landing,invalidate,render,staticDraw,draw,space}
})()
