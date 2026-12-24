// The player's phone: a camera and an album held in the hand. The engine
// draws the body and reports where the glass is. This file draws the screen.
// Photos live in their own database on this computer, never in a world save.
globalThis.pocketPhone=(()=>{
 const WIDTH=300,HEIGHT=616,VIEW={x:0,y:58,w:300,h:400},LIMIT=200
 const glass=document.createElement('canvas'),pen=glass.getContext('2d')
 glass.id='pocketGlass';glass.width=WIDTH;glass.height=HEIGHT;glass.hidden=true
 glass.setAttribute('role','img');glass.setAttribute('aria-label','Phone camera')
 $('shade').before(glass)
 const zooms=[1,1.5,2,3]
 let mode='camera',zoom=0,raise=0,pressed=-9,flash=-9,last=0,next=0,active=false,shooting=false,saving=0,gap=.016,shownAt=0,docked=false
 let pose,ids=[],at=0,photo=null,ask=-9,db,opening,dirty=true,loading=0,message='',messageAt=-9
 const clock=()=>performance.now()/1000
 const using=()=>typeof pad!=='undefined'&&pad.using
 const say=text=>{message=text;messageAt=clock();dirty=true}

 // Album. A failure leaves the camera working for this visit.
 function open(){
  return opening??=new Promise((resolve,reject)=>{
   const req=indexedDB.open('Perigee.photos',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('photos',{keyPath:'id',autoIncrement:true})
   req.onsuccess=()=>resolve(db=req.result);req.onerror=()=>reject(req.error)
  }).then(()=>run('readonly',o=>o.getAllKeys())).then(keys=>{ids=keys;dirty=true}).catch(e=>{opening=null;throw e})
 }
 function run(kind,job){
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('photos',kind),q=job(tx.objectStore('photos'))
   tx.oncomplete=()=>resolve(q.result);tx.onerror=tx.onabort=()=>reject(tx.error||q.error)
  })
 }
 function drop(){photo?.image?.close?.();photo=null}
 async function show(i){
  at=Math.max(0,Math.min(ids.length-1,i));ask=-9;dirty=true
  if(!ids.length){loading++;drop();return}
  const id=ids[at],turn=++loading
  if(photo?.id===id)return
  try{
   const row=await run('readonly',o=>o.get(id))
   const image=await createImageBitmap(row.blob)
   if(turn!==loading){image.close();return}
   drop();photo={...row,image};dirty=true
  }catch{if(turn===loading){drop();say('Photo could not be opened')}}
 }

 // Only the scene goes in a photo. Every caller runs inside the frame that
 // drew it, because the WebGL canvases are cleared once it is shown.
 function layers(alpha){
  if(mobileDisplay)return [[canvas,1]]
  const list=[]
  if(alpha<1&&gpuRender)list.push([$('gpu'),1])
  else if(alpha<1&&buffer)list.push([buffer,1])
  if(alpha>0)list.push([$('alpine'),alpha])
  return list
 }
 function crop(to,list,x,y,w,h,scale){
  for(const [from,weight] of list){
   if(!from?.width||!from.height)continue
   const k=Math.min(from.width/w,from.height/h)/scale
   to.globalAlpha=weight
   to.drawImage(from,(from.width-w*k)/2,(from.height-h*k)/2,w*k,h*k,x,y,w,h)
  }
  to.globalAlpha=1
 }
 function where(){
  const [x,y]=alpine.local(s),info=globalThis.worldClimate?.current?.()
  const near=(s.body||0)===(globalThis.groundId||0)&&(globalThis.civic?.name(x,y)||(typeof park!=='undefined'&&park.name(park.near(x,y))))
  const high=s.jump||0,name=near||info?.region||'Somewhere'
  return {place:high>80000?'Space':high>300?'Above '+name:name,when:info?info.date+' · '+info.time:''}
 }
 function click(){
  if(!audio||!ac||!fxBus||!soundLive)return
  const t=ac.currentTime
  for(const [delay,hz,level] of [[0,2600,.10],[.055,1700,.075]]){
   const o=ac.createOscillator(),g=ac.createGain()
   o.type='square';o.frequency.setValueAtTime(hz,t+delay);o.frequency.exponentialRampToValueAtTime(hz*.3,t+delay+.018)
   g.gain.setValueAtTime(level,t+delay);g.gain.exponentialRampToValueAtTime(.0001,t+delay+.026)
   o.connect(g);g.connect(fxBus);o.start(t+delay);o.stop(t+delay+.03)
  }
 }
 async function shoot(){
  // Photos save in the background, so the next one never waits for a slow disk.
  if(clock()-pressed<.3||saving>4)return
  pressed=clock()
  if(ids.length+saving>=LIMIT){say('Album full · Delete a photo');notify('Album full · '+LIMIT+' photos · Delete one to make room');return}
  const sheet=document.createElement('canvas'),lens=s.lens,first=!walkingThird()
  let subject='',spot
  // One clean frame without the hand or the HUD, taken through a longer lens
  // instead of enlarging pixels. The normal frame follows before display.
  shooting=true
  try{
   if(first)s.lens=(lens||1)/zooms[zoom]
   draw()
   const list=layers(alpine.weight(flightView()))
   if(!mobileDisplay)list.push([canvas,1])
   const tall=Math.min(1200,Math.max(...list.map(([v])=>v.height||0)))
   sheet.width=Math.round(tall*.75);sheet.height=tall
   const ink=sheet.getContext('2d');ink.fillStyle='#071019';ink.fillRect(0,0,sheet.width,tall)
   crop(ink,list,0,0,sheet.width,tall,first?1:zooms[zoom])
   subject=trail.scanAnimal?.(flightView())?.title||''
   spot=where()
  }finally{shooting=false;s.lens=lens;draw()}
  pressed=flash=clock();dirty=true;click()
  saving++
  try{
   const blob=await new Promise(done=>sheet.toBlob(done,'image/jpeg',.88))
   if(!blob)throw Error('empty')
   await open()
   const row={blob,subject,...spot,taken:Date.now(),w:sheet.width,h:sheet.height}
   const id=await run('readwrite',o=>o.add(row))
   ids.push(id)
   globalThis.lessons?.mark('photo')
   if(mode==='camera'||at>=ids.length-2)await show(ids.length-1)
   if(docked)notify('Photo saved'+(subject?' · '+subject:''))
  }catch{say('Photo not saved');notify('Photo could not be saved on this computer')}
  saving--;dirty=true
 }
 function flip(){
  mode=mode==='camera'?'photos':'camera';ask=-9;dirty=true
  if(mode==='photos')open().then(()=>show(ids.length-1)).catch(()=>say('Album unavailable'))
  trail.refresh()
 }
 function browse(step){if(mode==='photos')show(at+step);else{zoom=Math.max(0,Math.min(zooms.length-1,zoom+step));dirty=true}}
 function erase(){
  if(mode!=='photos'||!ids.length||!photo)return
  if(clock()-ask>4){ask=clock();dirty=true;return}
  const id=photo.id
  run('readwrite',o=>o.delete(id)).then(()=>{
   const i=ids.indexOf(id);if(i>=0)ids.splice(i,1)
   drop();show(Math.min(i,ids.length-1));say('Deleted')
  }).catch(()=>say('Could not delete'))
 }
 function download(){
  if(mode!=='photos'||!photo)return
  const a=document.createElement('a'),url=URL.createObjectURL(photo.blob)
  a.href=url;a.download=('photo '+(photo.subject||photo.place)+' '+photo.id).replace(/[^\w ]+/g,'').replace(/ +/g,'-').toLowerCase()+'.jpg'
  a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);say('Saved to downloads')
 }
 // The trigger, click and touch button share this.
 function use(){if(mode==='camera')shoot();else browse(-1);return true}
 function key(k){
  if(k==='Escape'){trail.select(16);return true}
  if(k==='KeyC')flip()
  else if(k==='BracketLeft'||k==='BracketRight')browse(k==='BracketLeft'?-1:1)
  else if(k==='Backspace'||k==='Delete')erase()
  else if(k==='Enter'){if(mode==='photos')download();else shoot()}
  else return false
  return true
 }
 function button(hit){
  if(hit[7])use()
  else if(hit[6])flip()
  else if(hit[14]||hit[15])browse(hit[14]?-1:1)
  else if(hit[1])trail.select(16)
  else if(hit[2]&&mode==='photos')erase()
  else if(hit[11]&&mode==='photos')download()
  else return false
  return true
 }

 // Screen.
 const face='Space,Inter,system-ui,sans-serif'
 function text(t,x,y,size,color='#eaf7fb',align='center',weight=600){
  pen.font=weight+' '+size+'px '+face;pen.textAlign=align;pen.fillStyle=color;pen.fillText(t,x,y,WIDTH-24)
 }
 function disc(x,y,r,color){pen.beginPath();pen.arc(x,y,r,0,7);pen.fillStyle=color;pen.fill()}
 function fit(image,x,y,w,h){
  const k=Math.max(w/image.width,h/image.height),u=w/k,v=h/k
  pen.drawImage(image,(image.width-u)/2,(image.height-v)/2,u,v,x,y,w,h)
 }
 function tabs(){
  for(const [name,label,x] of [['camera','CAMERA',84],['photos','PHOTOS',216]]){
   const on=mode===name
   text(label,x,594,15,on?'#ffd166':'#9fb6c0','center',on?700:600)
   if(on)disc(x,604,2.5,'#ffd166')
  }
 }
 function paint(alpha){
  const now=clock(),{x,y,w,h}=VIEW
  pen.setTransform(1,0,0,1,0,0);pen.textBaseline='alphabetic'
  pen.fillStyle='#07111b';pen.fillRect(0,0,WIDTH,HEIGHT)
  const time=globalThis.worldClimate?.calendar?.().time||''
  text(time,22,30,17,'#eaf7fb','left',700)
  pen.strokeStyle='#eaf7fb';pen.lineWidth=1.5;pen.strokeRect(250,18,24,12);pen.fillStyle='#7ee0a6';pen.fillRect(252,20,17,8);pen.fillStyle='#eaf7fb';pen.fillRect(275,21,2,6)
  if(mode==='camera'){
   crop(pen,layers(alpha),x,y,w,h,zooms[zoom])
   pen.strokeStyle='#ffffff30';pen.lineWidth=1;pen.beginPath()
   for(const t of [1/3,2/3]){pen.moveTo(x+w*t,y);pen.lineTo(x+w*t,y+h);pen.moveTo(x,y+h*t);pen.lineTo(x+w,y+h*t)}
   pen.stroke()
   pen.strokeStyle='#ffd166';pen.lineWidth=2;pen.strokeRect(x+w/2-26,y+h/2-26,52,52)
   disc(150,y+h-22,17,'#07111bb8');text(zooms[zoom]+'×',150,y+h-17,13,'#ffd166')
   disc(150,515,34,'#ffffff');disc(150,515,30,'#07111b');disc(150,515,now-pressed<.16?22:27,saving?'#dfe8ec':'#ffffff')
   pen.save();pen.beginPath();pen.roundRect(28,489,52,52,10);pen.clip();pen.fillStyle='#1b2e3b';pen.fillRect(28,489,52,52)
   if(photo)fit(photo.image,28,489,52,52)
   pen.restore()
   const age=now-flash
   if(age<.32){pen.fillStyle='rgba(255,255,255,'+(.95*(1-age/.32))+')';pen.fillRect(x,y,w,h)}
  }else{
   if(!ids.length){text('No photos yet',150,250,20);text('Press '+(using()?pad.legend('LT'):globalThis.canSink?.()?'Right-click':'C')+' for the camera',150,278,14,'#9fb6c0')}
   else if(photo){
    fit(photo.image,x,y,w,h)
    text(photo.subject||photo.place,150,484,19)
    text(photo.subject?photo.place+' · '+photo.when:photo.when,150,506,13,'#9fb6c0')
   }
   if(ids.length){
    text((at+1)+' of '+ids.length,150,48,13,'#9fb6c0')
    if(at>0)text('‹',18,265,38,'#ffffff');if(at<ids.length-1)text('›',282,265,38,'#ffffff')
    if(now-ask<4)text('Delete? Press '+(using()?pad.legend('X'):'Backspace')+' again',150,540,14,'#ff9d8a')
    else{text('Delete',84,540,14,'#c8dae1');text('Save',216,540,14,'#c8dae1')}
   }
  }
  tabs()
  if(now-messageAt<2.2){pen.fillStyle='#07111be0';pen.fillRect(0,y+8,w,34);text(message,150,y+30,14,'#ffd166')}
 }
 // Touch and free cursor. offsetX is in screen pixels of the phone itself.
 glass.onpointerdown=e=>{
  e.preventDefault();e.stopPropagation()
  const x=e.offsetX/glass.clientWidth*WIDTH,y=e.offsetY/glass.clientHeight*HEIGHT
  if(y>566){if((x<150)!==(mode==='camera'))flip()}
  else if(mode==='camera'){if(y>470&&x<100)flip();else if(y>470)shoot();else if(y>400&&Math.abs(x-150)<50)zoom=(zoom+1)%zooms.length}
  else if(y>518)x<150?erase():download()
  else browse(x<150?-1:1)
  dirty=true
 }
 // The projective map from the canvas rectangle to the four glass corners.
 function place(c){
  const w=glass.clientWidth||WIDTH,h=glass.clientHeight||HEIGHT
  const [x0,y0,x1,y1,x2,y2,x3,y3]=c
  const dx1=x1-x2,dx2=x3-x2,sx=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,sy=y0-y1+y2-y3
  const det=dx1*dy2-dx2*dy1
  if(!(Math.abs(det)>1e-6))return false
  const g=(sx*dy2-dx2*sy)/det,k=(dx1*sy-sx*dy1)/det
  glass.style.transform='matrix3d('+[(x1-x0+g*x1)/w,(y1-y0+g*y1)/w,0,g/w,(x3-x0+k*x3)/h,(y3-y0+k*y3)/h,0,k/h,0,0,1,0,x0,y0,0,1].map(v=>v.toFixed(9)).join(',')+')'
  return true
 }
 // Called by the tool pass just before the engine draws the hand.
 function frame(m){
  if(!m?.pocketPose)return
  if(!pose||pose.buffer!==m.memory.buffer)pose=new Float32Array(m.memory.buffer,m.pocketPose(),13)
  const now=clock(),dt=Math.min(.1,Math.max(0,now-last));last=now
  if(!shooting)raise+=((mode==='photos'?1:0)-raise)*(1-Math.exp(-9*dt))
  pose[0]=Math.max(0,1-Math.abs(now-pressed-.05)*9);pose[1]=raise;pose[2]=+shooting
  pose[12]=innerHeight<520?.34-.12*raise:0
 }
 // Called at the end of each displayed frame.
 function display(alpha){
  const show=!!trail.pocket&&!paused&&!panel&&!hidden&&!s.trip&&!globalThis.godMode?.active&&!s.scoped
  if(show!==active){
   active=show;glass.hidden=!show;dirty=true
   if(!show)document.body.classList.remove('album')
   if(show){next=0;open().then(()=>{if(!photo)show&&showLatest()}).catch(()=>{})}
  }
  if(!show)return
  document.body.classList.toggle('album',mode==='photos')
  const now=clock(),out=!walkingThird()&&pose?.[3]>0
  if(docked!==!out){docked=!out;glass.classList.toggle('docked',docked);glass.style.transform='';dirty=true}
  if(out){
   const c=Array.from(pose.subarray(4,12),(v,i)=>v*(i%2?innerHeight:innerWidth))
   if(!place(c))glass.style.transform=''
  }
  // Copying the view costs time on a slow computer, more than this thread
  // can measure. Refresh the viewfinder less often as frames get longer.
  gap+=(Math.min(.5,now-shownAt)-gap)*.1;shownAt=now
  if(now<next&&!dirty)return
  if(mode==='photos'&&!dirty&&now-messageAt>2.4&&now-ask>4.2&&now<next+1)return
  dirty=false
  paint(alpha)
  next=now+(mode==='camera'?gap<.02?.045:Math.min(.6,gap*4):.25)
 }
 const showLatest=()=>show(ids.length-1)
 return {use,key,button,flip,browse,erase,shoot,frame,display,select(){mode='camera';dirty=true},
  get shooting(){return shooting},get active(){return active},get mode(){return mode},get zoom(){return zooms[zoom]},
  get count(){return ids.length},get photo(){return photo},get busy(){return saving>0}}
})()
