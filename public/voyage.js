// The approach that hides the loading of another world. A surface can only
// be built while the page opens, so the arrival reloads it. Two pictures of
// the approach, one through a longer lens, keep growing on the compositor
// across that reload. The flight then goes on at the size they reached.
// Loads right after <body>, before the game, so the pictures come first.
globalThis.voyage=(()=>{
 const KEY='perigee.voyage',FROM=.58,LAST=.69,LENS=3.9
 const byId=id=>document.getElementById(id)
 // Growth starts at the speed of the flight and settles while loading.
 const growth=t=>Math.exp(.5*(1-Math.exp(-t/.9))+(Math.log(LENS)-.5)*(1-Math.exp(-t/5)))
 let curtain=null,born=0,flight=null,pace=1,watch=0,shown=0,steady=0
 function build(near,far,crew,centre,time){
  drop();born=time
  const box=document.createElement('div'),zoom=document.createElement('div')
  box.id='voyage';box.setAttribute('role','status');box.setAttribute('aria-label','Approaching')
  box.style.cssText='position:fixed;inset:0;z-index:90;overflow:hidden;background:#020511;pointer-events:none'
  zoom.style.cssText='position:absolute;inset:0;will-change:transform;transform-origin:50% '+centre*100+'%'
  for(const [n,picture] of [near,far].entries()){
   picture.style.cssText='position:absolute;inset:0;width:100%;height:100%'
   // Feather the rim of the long lens into the wide picture around it.
   if(n)picture.style.cssText+=';transform:scale('+1/LENS+');-webkit-mask:radial-gradient(closest-side,#000 82%,#0000);mask:radial-gradient(closest-side,#000 82%,#0000)'
   zoom.append(picture)
  }
  crew.style.cssText='position:absolute;inset:0;width:100%;height:100%;will-change:transform'
  box.append(zoom);rush(box);box.append(crew)
  document.body.append(box);curtain=box
  const age=Date.now()-born,run=(el,frames,options)=>{const a=el.animate?.(frames,{fill:'both',...options});if(a)a.currentTime=age}
  run(zoom,Array.from({length:61},(_,i)=>({transform:'scale('+growth(i/2)+')'})),{duration:30000})
  run(crew,[{transform:'none'},{transform:'translate(.25%,-.5%)'},{transform:'none'}],{duration:4600,iterations:Infinity,easing:'ease-in-out'})
  // Never leave the pictures over a page that cannot start.
  watch=setInterval(()=>{
   const again=byId('retry')
   if(Date.now()-born>45000||again&&!again.hidden)drop()
  },400)
 }
 // The same starlight as the live flight, in three layers that take turns.
 function rush(box){
  for(let n=0;n<3;n++){
   const c=document.createElement('canvas'),w=c.width=960,h=c.height=Math.round(960*innerHeight/innerWidth),g=c.getContext('2d')
   g.lineCap='round'
   for(let i=0;i<34;i++){
    const a=(i*3+n)*2.39996,r=.16+.84*((i*.618034+n*.29)%1),reach=Math.hypot(w,h)*.5
    const x=Math.cos(a)*reach,y=Math.sin(a)*reach,tail=r*.86
    const ink=g.createLinearGradient(w/2+x*tail,h/2+y*tail,w/2+x*r,h/2+y*r)
    ink.addColorStop(0,'#dfe9ff00');ink.addColorStop(1,i%4?'#dfe9ff':'#9fc6ff')
    g.strokeStyle=ink;g.lineWidth=.5+r;g.beginPath();g.moveTo(w/2+x*tail,h/2+y*tail);g.lineTo(w/2+x*r,h/2+y*r);g.stroke()
   }
   c.style.cssText='position:absolute;inset:0;width:100%;height:100%;mix-blend-mode:screen;will-change:transform,opacity'
   box.append(c)
   const a=c.animate?.([{transform:'scale(.45)',opacity:0},{opacity:.5,offset:.4},{transform:'scale(1.9)',opacity:0}],{duration:2400,iterations:Infinity,easing:'cubic-bezier(.4,0,.8,.7)'})
   if(a)a.currentTime=Date.now()-born+n*800
  }
 }
 function drop(){
  clearInterval(watch);curtain?.remove();curtain=null;flight=null;pace=1;steady=0
 }
 const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}
 function photo(p,craft,limit){
  const k=Math.min(1,limit/W),c=sheet(Math.round(W*k),Math.round(H*k))
  gpuRender(p,W,H,craft)
  c.getContext('2d').drawImage(byId('gpu'),0,0,c.width,c.height)
  return c
 }
 // Lift the ship off its background. Space is black, so what is lost where
 // the two match is black as well.
 function lift(p){
  const back=photo(p,false,1280),c=photo(p,true,1280),g=c.getContext('2d')
  const a=g.getImageData(0,0,c.width,c.height),b=back.getContext('2d').getImageData(0,0,c.width,c.height).data,d=a.data
  for(let i=0;i<d.length;i+=4)d[i+3]=Math.min(255,14*Math.max(Math.abs(d[i]-b[i]),Math.abs(d[i+1]-b[i+1]),Math.abs(d[i+2]-b[i+2])))
  g.putImageData(a,0,0)
  return c
 }
 // Relative size of the world ahead, at a moment of the arriving half.
 function size(q,u){
  const x=2*(1-u),k=x*x*(3-2*x)
  const h=(START+3500)*Math.exp(Math.log((farRange+3500)/(START+3500))*k)-3500
  return 1/Math.sqrt(h*(2*R+h))
 }
 function moment(q,scale){
  let a=FROM,b=.8
  const goal=size(q,flight.at)*scale
  for(let i=0;i<30;i++){const m=(a+b)/2;if(size(q,m)<goal)a=m;else b=m}
  return a
 }
 function begin(q,p){
  const b=q.trip,at=b.time/b.duration
  // About one minute of arc from straight down, as routePitch looks.
  const centre=.5+Math.tan(Math.PI/2-1.56)/p.fov
  const near=photo(p,false,1920),far=photo({...p,fov:p.fov/LENS},false,1920)
  let crew
  if(q.walk){
   crew=sheet(W,H)
   alpine.suitLayer(p,0,crew.getContext('2d'),W,H)
  }else crew=firstPerson?sheet(8,8):lift(p)
  const {suit,from,to,duration,lat,lon,yaw,h}=b
  const plan={at,centre,trip:{suit,from,to,duration,lat,lon,yaw,h,pitch:0,bank:0,v:0,time:at*duration,dest:b.dest,arriving:b.arriving},full:!!document.fullscreenElement}
  build(near,far,crew,centre,Date.now())
  // Save exactly what an ordinary arrival saves.
  b.time=b.duration;travel(q,1e-6)
  const encode=(c,type)=>new Promise((ok,fail)=>c.toBlob(blob=>{
   if(!blob)return fail(Error('No picture'))
   const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>fail(r.error);r.readAsDataURL(blob)
  },type,.86))
  pictures=Promise.all([encode(near,'image/jpeg'),encode(far,'image/jpeg'),encode(crew,'image/webp')])
   .then(images=>({...plan,images}))
  pictures.catch(()=>{})
  globalThis.worlds.changeBody()
 }
 let pictures=null
 // Called by the arrival after the world is safely stored. Without room for
 // the pictures the ordinary loading screen does the job.
 async function pack(){
  if(!pictures)return
  try{sessionStorage.setItem(KEY,JSON.stringify({...await pictures,born}))}catch{drop()}
 }
 function resume(q){
  if(q.body!==flight.trip.to||(globalThis.groundId||0)!==q.body||globalThis.room){drop();return}
  if(!q.trip){
   q.trip={...flight.trip};pace=0
   if(q.trip.suit){q.walk=q.wings=true;q.landed=false}
  }
  const now=Date.now(),ready=gpuRender||typeof scene!=='undefined'&&scene
  shown||=now
  if(steady<4){
   // Let the globe, the suit and the new surface settle behind the pictures.
   q.trip.time=moment(q,growth((now-born)/1000))*q.trip.duration
   if(ready)steady++
   else if(now-shown>16000)steady=4
   if(steady<4)return
   shown=now
   const box=curtain
   curtain.animate?.([{opacity:1},{opacity:0}],{duration:650,fill:'forwards',easing:'ease-in-out'})
   setTimeout(()=>{if(curtain===box){clearInterval(watch);box.remove();curtain=null}},660)
  }
  // Pick the speed of the flight up again from the slow drift.
  const k=Math.min(1,(now-shown)/1700)
  pace=.08+.92*k*k*(3-2*k)
  if(k===1){pace=1;flight=null}
 }
 // A frame can span many steps of flight. Hold at the moment the pictures
 // are taken, so a slow computer cannot fly past it.
 const plain=new WeakSet()
 function limit(b,dt){
  const next=b.time+dt*pace,hold=LAST*b.duration
  return b.time<=hold&&next>hold&&!plain.has(b)&&awaits(b)?hold:next
 }
 const awaits=b=>b.to!==(globalThis.groundId||0)&&!curtain&&!flight&&!!gpuRender&&!mobileDisplay&&solid(b.to)&&!!b.dest&&!!globalThis.worlds?.solo&&!document.hidden
 function step(q,p){
  if(flight?.trip){resume(q);return}
  const b=q.trip,u=b?b.time/b.duration:0
  if(!(u>=FROM)||!b||plain.has(b))return
  // One try. A view from elsewhere has nothing to show of the approach.
  plain.add(b)
  if(u>LAST||!p?.transit||p.mirror||!awaits(b))return
  try{begin(q,p)}catch(e){console.warn('Plain arrival',e);drop()}
 }
 try{
  const kept=JSON.parse(sessionStorage.getItem(KEY));sessionStorage.removeItem(KEY)
  if(kept&&Date.now()-kept.born<20000&&kept.images.length===3){
   build(...kept.images.map(src=>{const i=new Image();i.decoding='sync';i.src=src;return i}),kept.centre,kept.born)
   flight=kept
   // Full screen ends with the page. Only a real press may ask for it again.
   if(kept.full)addEventListener('keydown',()=>document.documentElement.requestFullscreen?.().catch(()=>{}),{once:true})
  }
 }catch{}
 return {step,limit,pack,drop,growth,get pace(){return pace},get active(){return !!curtain}}
})()
