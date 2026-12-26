// Surface and orbital resources have independent lifetimes. Only the first
// group blocks walking. Each active request has its own inactivity deadline.
const earthBoot=(()=>{
 const el=id=>document.getElementById(id),start=performance.now()
 let statusLine='',phaseStart=0
 let pulse=null,done=false,stopped=false,stage='Loading the surface engine',hull,level=0
 const lab=!!el('preview')
 try{level=Number((globalThis.worldVault||localStorage).getItem('perigee.quality1'))||0}catch{}
 const state={model:null,reason:'Checking weights',prep:'Pending',started:0,level:[0,1,2].includes(level)?level:0}
 // Pick the presentation path once. Rotation and expanding browser bars
 // must never switch the rendering pipeline during play.
 state.mobile=!lab&&!!(window.matchMedia?.('(pointer: coarse)').matches ||
  window.navigator?.maxTouchPoints>0 || window.innerWidth<=850)
 state.surface='auto'
 try{
  const mode=(globalThis.worldVault||localStorage).getItem('perigee.surface')
  if(mode==='gpu'||mode==='cpu')state.surface=mode
 }catch{}
 // What this computer can draw stays with it, not with a world file.
 if(typeof autoGraphics!=='undefined')try{state.graphics=autoGraphics(localStorage)}catch{}
 const show=(value,title,detail='')=>{
  if(stopped||done)return
  pulse=performance.now()
  if(stage!==title)phaseStart=pulse
  stage=title
  if(lab){el('run').textContent=title+'   '+Math.floor(value)+'%';return}
  el('phase').textContent=title
  el('progress').value=value
  const percent=value>=87&&value<89?value.toFixed(1):Math.floor(value)
  statusLine=percent+'%   ·   '+detail
  el('stepInfo').textContent=statusLine
 }
 function fail(error){
  if(stopped)return
  console.error(error)
  if(lab){el('run').textContent='Benchmark failed • '+error.message;return}
  if(done){
   el('mapFault').hidden=false
   el('mapReason').textContent='Flight maps unavailable. Earth exploration is still available.'
   return
  }
  stopped=true;clearInterval(watch)
  el('phase').textContent='Earth could not start'
  el('stepInfo').textContent=stage+(statusLine?' · '+statusLine:'')+' · '+error.message
  el('retry').hidden=false;el('retry').focus()
 }
 const watch=setInterval(()=>{
  // The ordered script loader can still be waiting for perigeeready.
  if(done||stopped||pulse===null)return
  // A slow download should be identifiable even while no packets arrive.
  // This clock is display only. It must never reset the inactivity timeout.
  const seconds=Math.floor((performance.now()-phaseStart)/1000)
  if(!lab&&seconds>=2)el('stepInfo').textContent=statusLine+' · '+seconds+' s'
  if(performance.now()-pulse>22000)fail(Error('No progress for 22 seconds'))
 },1000)
 if(!lab){
  el('retry').onclick=el('retryMaps').onclick=()=>(globalThis.voyage?.page||globalThis).location.reload()
  el('dismissMaps').onclick=()=>el('mapFault').hidden=true
  // The host adds its own analytics script. An ad blocker stopping that
  // one must not stop the game, so only our own files count.
  const ours=tag=>tag instanceof HTMLScriptElement&&new URL(tag.src,location.href).origin===location.origin
  window.addEventListener('error',e=>{
   if(!done&&(ours(e.target)||e.error))fail(Error('A game script failed to load'))
  },true)
 }
 // Which land a world stands on (source/landform.h). A world keeps the one
 // it started with. A room says it in its key, like its rivers. The page of
 // the shared world has no key in its address, so account.js names its room.
 const landOf=room=>!globalThis.groundId&&(room?'bcef'.includes(room[12]):globalThis.worldVault?.getItem?.('perigee.land')==='1')
 const land=!!globalThis.builtWorld||landOf(((globalThis.voyage?.page||globalThis).location?.hash||'').match(/crew=([a-f0-9]{32})/i)?.[1]?.toLowerCase()||globalThis.account?.room)
 async function download(path,update){
  const controller=new AbortController()
  let deadline,bytes=0
  // Six short waits, not one long one: a page that froze while a slow computer
  // prepared its pictures uses up one of them, and the file that arrived
  // meanwhile is still read.
  const kick=(left=6)=>{clearTimeout(deadline);deadline=setTimeout(()=>left>1?kick(left-1):controller.abort(),3000)}
  try{
   kick()
   const r=await fetch(path,{signal:controller.signal})
   if(!r.ok)throw Error(path.split('?')[0]+' returned HTTP '+r.status)
   if(!r.body)return await r.arrayBuffer()
   const size=Number(r.headers.get('content-length')),reader=r.body.getReader(),chunks=[]
   while(true){
    const {done,value}=await reader.read()
    if(done)break
    kick();chunks.push(value);bytes+=value.byteLength
    if(!stopped)pulse=performance.now()
    update?.(bytes,size)
   }
   if(!bytes)throw Error('Empty download for '+path)
   return await new Blob(chunks).arrayBuffer()
  }catch(e){
   if(controller.signal.aborted)throw Error(path.split('?')[0]+' stalled for 18 seconds')
   throw e
  }finally{clearTimeout(deadline)}
 }
 const delay=()=>new Promise(r=>setTimeout(r,0))
 function geometry(module,m){
  return new Promise((resolve,reject)=>{
   const worker=new Worker('./earth-prepare.js?v=20')
   const quit=e=>{clearTimeout(timer);worker.terminate();e?reject(e):resolve()}
   let timer
   const reset=()=>{clearTimeout(timer);timer=setTimeout(()=>quit(Error('Terrain worker stopped responding')),12000)}
   reset()
   worker.onerror=e=>{e.preventDefault();quit(Error('Worker unavailable'))}
   worker.onmessage=e=>{
    const {pass,row,buf,error}=e.data
    if(error)return quit(Error(error))
    if(pass===2)return quit()
    const ptr=pass?m.rock():m.reliefData()
    new Uint8Array(m.memory.buffer,ptr+row*8192,buf.byteLength).set(new Uint8Array(buf))
    reset();report(pass,e.data.progress)
   }
   worker.postMessage({module,land:+land})
  })
 }
 function report(pass,row){
  show(36+25*(pass+row/2048),pass?'Baking mountain light':'Building terrain',row+' / 2048 rows')
 }
 async function trainData(m){
  try{
   const [raw,buf]=await Promise.all([download('deer-walk.json?v=19'),download('deer-walk.f32?v=19')])
   const meta=JSON.parse(new TextDecoder().decode(raw))
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),x=>x.toString(16).padStart(2,'0')).join('')
   if(hash!=='bd6c453f0f55f54e7f7fd8a37de149ba719e58b01296cd8f0ee1aa75a20c883b'||hash!==meta.sha256||buf.byteLength!==204||!new Float32Array(buf).every(Number.isFinite))throw Error('Weight verification failed')
   new Uint8Array(m.memory.buffer,m.gaitPtr(),204).set(new Uint8Array(buf))
   if(!m.gaitEnable(1))throw Error('Pose limits failed')
   state.model=meta;state.reason='Loaded and verified';state.count=()=>m.gaitCount()
  }catch(e){state.reason='Procedural fallback · '+e.message}
 }
 async function setup(){
  show(2,'Loading the surface engine','Requesting Earth files')
  let got=[0,0,0,0]
  // The live site puts some files in a folder named after their content.
  const plain=path=>path.split('?')[0].split('/').pop()
  const atlasFiles=new Map(),names={'drainage.bin':'River network','district.png':'Lake shores','watershed.png':'Watersheds','slopes.webp':'Slopes'}
  let atlasStep='',waitingForChart=false
  function atlasProgress(label){
   if(label)atlasStep=label
   if(!waitingForChart)return
   const pending=[...atlasFiles].filter(([,v])=>!v.done),n=atlasFiles.size-pending.length
   const [name,file]=pending[0]||[]
   const text=file?name+' · '+Math.ceil(file.bytes/1024)+' KiB'+(file.size?' / '+Math.ceil(file.size/1024)+' KiB':''):atlasStep||'Preparing waterways'
   show(88+n*.25,'Loading geography · '+n+' / 4',text)
  }
  async function layer(path){
   const file={bytes:0,done:false}
   atlasFiles.set(names[plain(path)]||path,file)
   try{return await download(path,(bytes,size)=>{Object.assign(file,{bytes,size});atlasProgress()})}
   finally{file.done=true;atlasProgress()}
  }
  const chart=globalThis.groundId||globalThis.blankLand||typeof earthChart==='undefined'?null:earthChart.load(layer,atlasProgress).catch(e=>{console.warn('Regional geography unavailable',e);return null})
  const files=['earth3d.wasm?v=472','hull.bin?v=117','sward.webp','weather-field.bin?v=418']
  const load=files.map((name,i)=>download(name,(b,size)=>{
   got[i]=Math.min(1,b/(size||[600000,2045568,740000,425984][i]))
   show(2+got.reduce((a,b)=>a+b,0)*7.5,'Downloading Earth',plain(name)+' · '+Math.ceil(b/1024)+' KiB')
  }))
  const [code,model,grass,clouds]=await Promise.all(load)
  await globalThis.scenes?.ready
  if(model.byteLength!==2045568)throw Error('Incomplete ship mesh')
  hull=model
  show(33,'Compiling the surface engine','WebAssembly')
  const {module,instance}=await WebAssembly.instantiate(code,{})
  const m=instance.exports
  m.worldStreams(+(!!globalThis.builtWorld||globalThis.worldVault?.current?.streams===1))
  state.wasm=m.memory.buffer.byteLength
  // Before the relief is built, and long before any edit is replayed.
  m.worldLand?.(+land)
  if(globalThis.blankLand)m.blankLand(globalThis.blankLand)
  if(globalThis.builtWorld){ // source/planet-recipe.h
   const v=builtWorld
   m.blankLand(6);m.worldRecipe(6371000*v.size,planetMaker.lifted(v),v.warmth,planetMaker.treeOf(v),v.trees,+v.everywhere)
   new Uint8Array(m.memory.buffer,m.worldFloor(),720*360).set(v.maps.floor)
  }
  void trainData(m)
  try{await geometry(module,m);state.prep='Worker'}
  catch(e){
   state.prep='Cooperative main thread'
   for(let i=0;i<2;i++)for(let j=0;j<2048;j+=32){
    ;(i?m.bakeRows:m.prepareRows)(j,j+32)
    report(i,j+32);await delay()
   }
  }
  globalThis.worldContent?.applyWildlife?.(m)
  // Expose actual work during the old 87% pause. Let the browser paint
  // between synchronous table copies, indexing and texture generation.
  const stagePaint=async(n,title,detail)=>{show(n,title,detail);await new Promise(resolve=>setTimeout(resolve,17))}
  habitat.watchCoast?.((n,pending)=>show(87+n*.2,'Reading coastlines · '+n+' / 4',pending.join(' · ')||'Land and water masks ready'))
  try{await habitat.load}finally{habitat.watchCoast?.(null)}
  await stagePaint(88,'Mapping coastlines','Continents · Islands · Waterways')
  if(!habitat.copyCoast(new Uint8Array(m.memory.buffer,m.coast(),3584*1024)))throw Error('Coast data unavailable')
  new Uint8Array(m.memory.buffer,m.islands(),768*1024).set(habitat.islands())
  m.moonGround?.(globalThis.regolith?.moon??2)
  globalThis.regolith?.place?.(m)
  if(globalThis.groundId){
   const id=globalThis.groundId
   m.surfaceWorld(id,kind(id),...worldRGB(id).map(v=>255*v))
  }else m.enableCoast()
  waitingForChart=true;if(chart)atlasProgress()
  const bytes=await chart
  waitingForChart=false
  if(bytes){
   const [count]=new Uint32Array(bytes,0,1)
   await stagePaint(89,'Indexing rivers and lakes',count.toLocaleString()+' channel segments')
   earthChart.attach(m,bytes)
  }
  await stagePaint(90,'Preparing the sky','Weather and spacecraft')
  if(clouds.byteLength!==425984)throw Error('Incomplete atmospheric field')
  new Uint8Array(m.memory.buffer,m.weatherField(),clouds.byteLength).set(new Uint8Array(clouds))
  m.weatherReady()
  new Uint8Array(m.memory.buffer,m.hull(),model.byteLength).set(new Uint8Array(model))
  await stagePaint(91,'Decoding terrain','Ground texture · 1,024 × 1,024')
  const bmp=await createImageBitmap(new Blob([grass],{type:'image/webp'}))
  if(bmp.width!==1024||bmp.height!==1024)throw Error('Invalid ground texture')
  const temp=document.createElement('canvas');temp.width=temp.height=2048
  const g=temp.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(bmp,0,0,2048,2048);bmp.close()
  new Uint8Array(m.memory.buffer,m.grass(),16777216).set(g.getImageData(0,0,2048,2048).data)
  await stagePaint(92,'Weaving grass','Surface detail · 2,048 × 2,048')
  m.weaveGrass()
  temp.width=0;temp.height=0
  show(93,'Restoring Pinecrest','Buildings and companions')
  await delay()
  return {m,nHull:model.byteLength/16}
 }
 return {show,setup,state,land,landOf,download,fail,delay,get hull(){return hull},get stopped(){return stopped},
  finish(){if(stopped)return;show(100,'Earth ready','Pinecrest Green');done=true;state.started=performance.now()-start;clearInterval(watch)}}
})()
