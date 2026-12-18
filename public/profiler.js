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
  }else{stamp=0;last=0;frame=0}
 }
 handlers.F10=toggle;button.onclick=toggle
 for(const type of ['keydown','pointerdown','pointermove','touchmove']){
  window.addEventListener(type,e=>{
   if(on&&!paused&&!panel&&input==null&&(type!=='pointermove'||drag||e.buttons||document.pointerLockElement))input=e.timeStamp
  },{passive:true,capture:true})
 }
 function row(name){
  if(!rows.has(name))rows.set(name,{name,ms:0,gpu:null,tris:0})
  const r=rows.get(name);r.seen=frame;return r
 }
 function measure(name,ms,n=0){
  const r=row(name)
  r.ms=r.done?mix(r.ms,ms,.16):ms;r.done=true;r.tris=Math.round(n/3)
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
  frame++;frameStart=t;pick=t-stamp>165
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
     r.gpu=r.gpu==null?ms:mix(r.gpu,ms,.38)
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
   if(b>a||ms>.07){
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
  const r=row(name);r.tris=Math.round(n/3)
  timed(gl,name,()=>gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,0))
 }
 function draw(gl,start){
  for(let i=0;i<labels.length;i++){
   const n=range[i+1]-range[i]
   if(n>0)timed(gl,labels[i],()=>gl.drawArrays(gl.TRIANGLES,range[i]-range[0]+start,n))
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
  if(!pick)return
  const list=[...rows.values()].filter(r=>frame-r.seen<3)
  const gpu=mode==='WebGL'&&[...timers.values()].some(d=>d.ext)
  const score=r=>Math.max(r.ms,gpu?r.gpu||0:0)
  list.sort((a,b)=>score(b)-score(a))
  const hot=list.filter(r=>r.box&&r.seen===frame&&r.tris&&score(r)>=.005).slice(0,4)
  const top=list.slice(0,5)
  for(const r of list)if((hot.includes(r)||['Tornado','Haboob','Quake / debris'].includes(r.name))&&!top.includes(r))top.push(r)
  layer.innerHTML=hot.map(({box:[x,y,u,v],name},i)=>
   '<div style="color:'+hue[i]+';left:'+x*100+'%;top:'+y*100+'%;width:'+(u-x)*100+'%;height:'+(v-y)*100+'%"><span>'+name+'</span></div>').join('')
  const foot=gpu?'GPU queries · results delayed':mode==='Software'?'CPU includes software raster':'GPU timing unavailable'
  hud.innerHTML='<b>VISUAL COSTS · F10</b> <em>'+fmt(now-start)+' ms main</em>'+
   '<table><tr><th>Pass</th><th>CPU ms</th><th>GPU ms</th><th>Tris</th></tr>'+
   top.map(r=>'<tr style="color:'+(hue[hot.indexOf(r)]||'#e7f1fa')+'"><td>'+r.name+'</td><td>'+fmt(r.done?r.ms:null)+'</td><td>'+fmt(gpu?r.gpu:null)+'</td><td>'+(r.tris?r.tris.toLocaleString():'—')+'</td></tr>').join('')+'</table>'+
   '<small>'+foot+'<br>Last input → draw submitted '+fmt(latency)+' ms<br>Outlines estimate pass bounds</small>'
  last=now
 }
 return {get on(){return on},begin,end,render,staticDraw,draw,space}
})()
