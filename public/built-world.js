// A planet made from settings instead of surveys: the World builder's worlds.
// One small record (docs/worlds.md) says what the planet is like. From it come
// the same maps the Earth is read from: coasts, heights, rain and sea floor. The
// engine, the globe and the ground renderer read those as they read the Earth's,
// so mountains, rivers, ponds, caves, snow, trees and animals all follow, and
// the planet looks the same from space, from the air and on foot.
// Loads before physics.js, and also runs in Node for source/test-built-world.mjs.
globalThis.planetMaker=(()=>{
 const TAU=2*Math.PI,RAD=Math.PI/180,sat=v=>Math.max(0,Math.min(1,v)),mix=(a,b,t)=>a+(b-a)*t
 const ramp=(a,b,v)=>{const t=sat((v-a)/(b-a));return t*t*(3-2*t)}
 const EARTH=6371000,HOME=[33.31,-111.7462]
 // ---- The record -------------------------------------------------------------
 // Lowest, highest, and `def`: what the Earth has. The check, the sliders and
 // the engine all read this one table.
 const dials={
  size:{lo:.1,hi:1.5,def:1,name:'Size',note:'How big the planet is, next to the Earth'},
  gravity:{lo:.1,hi:2,def:1,name:'Gravity',note:'How hard it pulls, next to the Earth'},
  land:{lo:.03,hi:1,def:.32,name:'Land',note:'The share of it that is land'},
  pieces:{lo:.4,hi:3,def:1,name:'Continents',note:'A few big ones, or many small islands'},
  mountains:{lo:0,hi:2,def:1,name:'Mountains',note:'From flat to twice as high as on the Earth'},
  warmth:{lo:-35,hi:35,def:0,name:'Warmth',note:'Degrees Celsius above or below the Earth'},
  rain:{lo:0,hi:2,def:1,name:'Rain',note:'From desert to dripping wet'},
  trees:{lo:0,hi:2,def:1,name:'Trees',note:'None, as on the Earth, or thick forest'},
  air:{lo:.2,hi:3,def:1,name:'Air',note:'How thick it is. Thick air pushes harder and slows a fall'},
  sea:{lo:.8,hi:1.4,def:1,name:'Sea',note:'How heavy its water is. Boats ride higher in heavy water'}}
 // Names of the kinds in public/trees.js, by number. `mixed` leaves it to the climate.
 const kinds={mixed:-1,redwood:16,pine:0,spruce:15,cedar:8,oak:12,maple:6,beech:14,birch:11,aspen:10,willow:13,acacia:3,palm:9,cactus:1}
 // These keep their green in autumn, so their forests do too when seen from space.
 const evergreen=['redwood','pine','spruce','cedar','acacia','palm','cactus']
 const kindNames={mixed:'What the climate grows',redwood:'Redwood',pine:'Pine',spruce:'Spruce',cedar:'Cedar',oak:'Oak',maple:'Maple',beech:'Beech',birch:'Birch',aspen:'Aspen',willow:'Willow',acacia:'Acacia',palm:'Coconut palm',cactus:'Cactus'}
 const plain=()=>({name:'New world',seed:1,...Object.fromEntries(Object.entries(dials).map(([k,d])=>[k,d.def])),tree:'mixed',everywhere:false})
 // Any record, from a link or a file, made safe: its name and its settings in one
 // plain object. Unknown settings are dropped.
 function clean(from){
  const v=plain(),a=from&&typeof from==='object'?from.world&&typeof from.world==='object'?{...from.world,name:from.name}:from:{}
  v.name=String(a.name??v.name).replace(/[\u0000-\u001f\u007f<>]/g,'').trim().slice(0,32)||v.name
  if(Number.isFinite(+a.seed))v.seed=Math.abs(Math.trunc(+a.seed))%1000000
  for(const [k,{lo,hi}] of Object.entries(dials))if(a[k]!=null&&Number.isFinite(+a[k]))v[k]=+Math.max(lo,Math.min(hi,+a[k])).toFixed(3)||0
  if(Object.hasOwn(kinds,a.tree))v.tree=a.tree
  v.everywhere=a.everywhere===true||a.everywhere===1||a.everywhere==='1'
  return v
 }
 // In a link: name and seed, then only what differs from the Earth.
 function pack(from){
  const v=clean(from),base=plain(),list=[['name',v.name],['seed',v.seed]]
  for(const k of [...Object.keys(dials),'tree'])if(v[k]!==base[k])list.push([k,v[k]])
  if(v.everywhere)list.push(['everywhere',1])
  return new URLSearchParams(list).toString()
 }
 // What it is and not what it is called: the same settings are the same planet.
 const idOf=from=>pack({...clean(from),name:'-'}).replace(/^name=-&/,'')
 // A record's own settings, for whoever has to say what is wrong with them.
 function check(world,at,bad){
  if(!world||typeof world!=='object'||Array.isArray(world))return bad(at,'must be an object')
  for(const [k,v] of Object.entries(world)){
   const d=Object.hasOwn(dials,k)?dials[k]:null
   if(d?!Number.isFinite(v)||v<d.lo||v>d.hi:false)bad(at+'.'+k,'must be a number from '+d.lo+' to '+d.hi)
   else if(k==='seed'){if(!Number.isInteger(v)||v<0||v>999999)bad(at+'.seed','must be a whole number from 0 to 999999')}
   else if(k==='tree'){if(!Object.hasOwn(kinds,v))bad(at+'.tree','must be one of '+Object.keys(kinds).join(', '))}
   else if(k==='everywhere'){if(typeof v!=='boolean')bad(at+'.everywhere','must be true or false')}
   else if(!d)bad(at,'unknown setting '+k+'. Known: '+['seed',...Object.keys(dials),'tree','everywhere'].join(', '))
  }
 }
 const unpack=code=>{try{return clean(Object.fromEntries(new URLSearchParams(String(code).slice(0,600))))}catch{return plain()}}

 // Ready-made worlds. A record names the world it starts from (`is`) and says
 // only what differs.
 const presets=[
  ['redwoods','Redwood world','Giant redwoods from pole to pole',{seed:41,land:.6,mountains:.8,rain:1.5,trees:1.7,tree:'redwood',everywhere:true,size:.6}],
  ['secondEarth','Second Earth','Like ours, with other continents',{seed:7}],
  ['islands','Ten thousand islands','Palms, beaches and open sea',{seed:12,land:.14,pieces:2.8,warmth:7,rain:1.3,tree:'palm',size:.7}],
  ['ice','Ice world','Snow down to the equator',{seed:5,land:.45,warmth:-32,mountains:1.4,rain:1.2,tree:'spruce'}],
  ['desert','Desert world','Hot, dry and almost without water',{seed:23,land:.97,rain:.08,warmth:12,mountains:.45,trees:.3,tree:'cactus',size:.5}],
  ['peaks','Giant peaks','Mountains twice as high, and lighter steps',{seed:31,land:.7,mountains:2,pieces:1.6,tree:'pine',gravity:.6}],
  ['pocket','Pocket planet','So small that you see it curve',{seed:19,size:.1,gravity:.35,land:.55,pieces:.7,trees:1.3}],
  ['autumn','Maple woods','Cool, wet and full of maples',{seed:28,land:.65,mountains:.5,rain:1.3,trees:1.6,tree:'maple',everywhere:true,warmth:-3,size:.8}]
 ].map(([id,name,about,world])=>({id,name,about,kind:'world',is:'earth',world}))
 // Any world at all. `roll` gives numbers from 0 to 1.
 function surprise(roll=Math.random){
  const pick=a=>a[Math.floor(roll()*a.length)],spread=k=>{const {lo:low,hi:high,def:mid}=dials[k],t=roll()*2-1;return t<0?mix(mid,low,t*t):mix(mid,high,t*t)}
  const v={seed:Math.floor(roll()*1e6)};for(const k in dials)v[k]=spread(k)
  v.land=.1+.85*roll();v.tree=pick(Object.keys(kinds));v.everywhere=roll()<.3
  v.name=pick(['Ar','Bel','Cor','Dun','El','Fen','Gal','Hol','Is','Jun','Kal','Lor','Mir','Nor','Or','Pel','Quor','Ren','Sol','Tav','Um','Vel','Wen','Yor','Zan'])+pick(['a','e','i','o','u'])+pick(['dor','lia','mar','nis','ra','ria','ros','th','tis','va','von','wyn'])
  return clean(v)
 }

 // ---- The shape --------------------------------------------------------------
 // Gradient noise on the sphere itself, so there is no seam and no pinched pole.
 function noises(seed){
  const p=new Uint8Array(512),list=Uint8Array.from({length:256},(_,i)=>i)
  let n=Math.imul(seed+1,0x9e3779b1)>>>0
  const next=()=>{n=Math.imul(n^n>>>15,0x7feb352d)>>>0;n=(n+0x6d2b79f5)>>>0;return (n^n>>>14)>>>0}
  for(let i=255;i;i--){const j=next()%(i+1);[list[i],list[j]]=[list[j],list[i]]}
  p.set(list);p.set(list,256)
  const g=(h,x,y,z)=>{h&=15;const u=h<8?x:y,v=h<4?y:h===12||h===14?x:z;return (h&1?-u:u)+(h&2?-v:v)}
  return (x,y,z)=>{
   const fx=Math.floor(x),fy=Math.floor(y),fz=Math.floor(z),i=fx&255,j=fy&255,k=fz&255
   x-=fx;y-=fy;z-=fz
   const u=x*x*x*(x*(x*6-15)+10),v=y*y*y*(y*(y*6-15)+10),w=z*z*z*(z*(z*6-15)+10)
   const a=p[i]+j,b=p[i+1]+j,aa=p[a]+k,ab=p[a+1]+k,ba=p[b]+k,bb=p[b+1]+k
   const l=g(p[aa],x,y,z),m=g(p[ab],x,y-1,z),n=g(p[aa+1],x,y,z-1),o=g(p[ab+1],x,y-1,z-1)
   const q=l+u*(g(p[ba],x-1,y,z)-l),r=m+u*(g(p[bb],x-1,y-1,z)-m),s=n+u*(g(p[ba+1],x-1,y,z-1)-n),t=o+u*(g(p[bb+1],x-1,y-1,z-1)-o)
   const c=q+v*(r-q),d=s+v*(t-s)
   return c+w*(d-c)
  }
 }
 // Height, mountains and rain on a grid of W by W/2, row 0 at the north pole.
 function shape(v,W){
  const H=W/2,noise=noises(v.seed),size=W*H,high=new Float32Array(size),peak=new Float32Array(size),wet=new Float32Array(size)
  const f=1.25*v.pieces**.8,octaves=W>=1024?6:W>=512?5:4
  for(let j=0;j<H;j++){
   const lat=(.5-(j+.5)/H)*Math.PI,cl=Math.cos(lat),y=Math.sin(lat),deg=lat/RAD
   const belt=.5+.3*Math.cos(deg/26*Math.PI)*ramp(88,40,Math.abs(deg))
   for(let i=0;i<W;i++){
    const lon=((i+.5)/W-.5)*TAU,x=cl*Math.cos(lon),z=cl*Math.sin(lon),k=j*W+i
    const wx=noise(x*1.7+31,y*1.7,z*1.7),wy=noise(x*1.7,y*1.7+57,z*1.7),wz=noise(x*1.7,y*1.7,z*1.7+83)
    const a=x*f+.55*wx,b=y*f+.55*wy,c=z*f+.55*wz
    let h=0,s=1,q=1
    for(let o=0;o<octaves;o++){h+=s*noise(a*q+17*o,b*q-9*o,c*q+5*o);s*=.52;q*=2.07}
    high[k]=h
    // Long folded chains, broken into ranges.
    const chain=1-Math.abs(noise(x*2.1+.5*wx+9,y*2.1+.5*wy,z*2.1+.5*wz))*3.4
    const range=1-Math.abs(noise(x*9.3+wz,y*9.3+4,z*9.3+wx))*2.1,crest=1-Math.abs(noise(x*31+2,y*31,z*31+wy))*1.9
    peak[k]=chain>0?chain*sat(.25+.75*range)*sat(.35+.65*crest):0
    wet[k]=belt+.42*noise(x*2.6+71,y*2.6,z*2.6+wx)+.16*noise(x*9+3,y*9,z*9)
   }
  }
  return {W,H,high,peak,wet}
 }
 // The height that leaves just the wanted share of the surface dry.
 function seaLevel({W,H,high},land){
  let low=Infinity,top=-Infinity
  for(const h of high){if(h<low)low=h;if(h>top)top=h}
  const bins=new Float64Array(4096),scale=4095/(top-low||1);let all=0
  for(let j=0;j<H;j++){const w=Math.cos((.5-(j+.5)/H)*Math.PI);all+=w*W
   for(let i=0;i<W;i++)bins[(high[j*W+i]-low)*scale|0]+=w}
  if(land>=1)return [low-1,top]
  let left=land*all,k=4095
  while(k>0&&(left-=bins[k])>0)k--
  return [low+k/scale,top]
 }
 // Metres on the scale of the maps, which the engine lowers the same way everywhere.
 const lifted=v=>v.mountains<1?.35+.65*v.mountains:1+1.4*(v.mountains-1)
 function heightAt(v,above,span,peak){
  const t=sat(above/span),coast=ramp(0,.1,t)
  return Math.min(8900,6+60*sat(t*12)+1150*t**1.35*(.35+.65*Math.min(1,v.mountains))+coast*5600*peak*Math.min(1.35,v.mountains))
 }
 function rainAt(v,wet,above,span){
  const w=sat(wet+.1*ramp(.3,0,above/span)),r=v.rain<1?w*v.rain:w+(1-w)*.85*(v.rain-1)
  return v.everywhere&&v.trees>0?Math.max(r,.62):r
 }
 // The colours of source/earth.cpp mapColor, with the woods as their share of a cell.
 const rgb=n=>[n>>16,n>>8&255,n&255],tones=[0x879755,0x235f43,0xb59862,0x877b6b,0xe1f2f8].map(rgb)
 function colour(v,metres,wet,degrees,out){
  const lat=Math.abs(degrees),cap=ramp(70,81,lat-1.4*v.warmth),frost=Math.max(0,4950+154*v.warmth-.87*lat*lat)
  const dry=ramp(.48,.14,wet)*ramp(2900,1300,metres)*(1-cap),line=Math.max(600,frost),belt=ramp(19,1,lat)
  let woods=(1-cap)*(1-.93*dry)*ramp(line,line-800,metres)*(.34+.75*wet)*ramp(.115,.48,wet)
  if(v.everywhere)woods=1
  woods=v.trees>1?mix(woods*(.55+.22*belt),Math.min(1,woods*1.6),v.trees-1):woods*v.trees*(.55+.22*belt)
  const rock=.8*ramp(8,415,.165*metres*lifted(v)),snow=Math.max(cap,ramp(frost-230,frost+420,metres))
  for(let c=0;c<3;c++){
   let t=mix(tones[0][c],tones[1][c],sat(woods));t=mix(t,tones[2][c],dry);t=mix(t,tones[3][c],rock);out[c]=mix(t,tones[4][c],snow)
  }
  return out
 }
 // Every input map of a built planet (what they are: docs/worlds.md).
 function maps(from){
  const v=clean(from),W=2048,H=1024,base=shape(v,1024),[sea,top]=seaLevel(base,v.land),span=Math.max(.05,top-sea),fine=noises(v.seed+7)
  const take=(a,x,y)=>{ // Between the points of the coarse grid; x wraps, y stops at the poles.
   x=x*base.W-.5;y=Math.max(0,Math.min(base.H-1.001,y*base.H-.5))
   const i=Math.floor(x),j=Math.floor(y),u=x-i,q=y-j,l=(i+base.W)%base.W,r=(i+1)%base.W,p=j*base.W,n=p+base.W
   return (a[p+l]*(1-u)+a[p+r]*u)*(1-q)+(a[n+l]*(1-u)+a[n+r]*u)*q
  }
  // Coast: height above the sea, with bays the coarse grid cannot hold.
  const above=new Float32Array(W*H)
  for(let j=0;j<H;j++){
   const y=(j+.5)/H,lat=(.5-y)*Math.PI,cl=Math.cos(lat),sl=Math.sin(lat)
   for(let i=0;i<W;i++){
    const x=(i+.5)/W,h=take(base.high,x,y)-sea
    let e=h
    if(Math.abs(h)<.22&&v.land<1){const o=(x-.5)*TAU,a=cl*Math.cos(o),b=cl*Math.sin(o);e+=.035*fine(a*58,sl*58,b*58)+.02*fine(a*121,sl*121,b*121)}
    above[j*W+i]=e
   }
  }
  // Distance to the shore from the slope there. The shore ramp has the
  // Earth's width, so beaches are as wide as on the Earth.
  const shore=new Float32Array(W*H)
  for(let j=0;j<H;j++){const up=Math.max(0,j-1)*W,down=Math.min(H-1,j+1)*W,row=j*W
   for(let i=0;i<W;i++){const h=above[row+i],dx=above[row+(i+1)%W]-above[row+(i+W-1)%W],dy=above[down+i]-above[up+i]
    shore[row+i]=Math.max(-3,Math.min(3,h/Math.max(.004,.5*Math.hypot(dx,dy))))}}
  const mask=d=>Math.max(0,Math.min(255,Math.round(130+115*d)))
  const coast=new Uint8Array(3584*1024),area=new Uint8Array(3584*1024),soil=b=>Math.round(255*ramp(80,181,b))
  for(let k=0;k<W*H;k++)coast[k]=mask(shore[k])
  const read=(x,y)=>{x=x*W-.5;y=Math.max(0,Math.min(H-1.001,y*H-.5));const i=Math.floor(x),j=Math.floor(y),u=x-i,q=y-j,l=(i+W)%W,r=(i+1)%W,p=j*W,n=p+W
   return (shore[p+l]*(1-u)+shore[p+r]*u)*(1-q)+(shore[n+l]*(1-u)+shore[n+r]*u)*q}
  for(let j=0,k=W*H;j<1024;j++)for(let i=0;i<1536;i++)coast[k++]=mask(read(148/360+(i+.5)/6144,.1+(j+.5)/3072))
  for(let j=0;j<1024;j++){for(let i=0;i<2048;i++)area[j*3584+i]=soil(coast[j*2048+i]);for(let i=0;i<1536;i++)area[j*3584+2048+i]=soil(coast[2048*1024+j*1536+i])}
  // Heights, rain and the ground's colour from far away.
  const world=new Uint8Array(2048*1536*4),climate=new Uint8Array(2048*1536*2),cover=new Uint8Array(2048*1536*4),tone=[0,0,0]
  for(let j=0;j<1536;j++){
   const y=(j+.5)/1536,deg=(.5-y)*180
   const jj=Math.min(H-1,j*H/1536|0)*W
   for(let i=0;i<2048;i++){
    const x=(i+.5)/2048,k=j*2048+i,h=above[jj+i],land=soil(coast[jj+i])/255
    const z=heightAt(v,Math.max(0,h),span,take(base.peak,x,y)),w=rainAt(v,take(base.wet,x,y),h,span)
    const e=Math.max(1,Math.round(Math.sqrt(7*z))),b=Math.round(255*w)
    world[4*k+1]=climate[2*k]=e;world[4*k+2]=climate[2*k+1]=b;world[4*k+3]=255
    if(land>0){colour(v,e*e/7,b/255,deg,tone);for(let c=0;c<3;c++)cover[4*k+c]=tone[c]*land;cover[4*k+3]=255*land}
   }
  }
  // Sea floor, half a degree a point, from the south pole up.
  const floor=new Uint8Array(720*360)
  for(let j=0;j<360;j++)for(let i=0;i<720;i++){
   const d=Math.max(0,sea-take(base.high,(i+.5)/720,1-(j+.5)/360)),metres=20+170*sat(d/.05)+3600*ramp(.04,.3,d)+4200*sat((d-.3)/1.1)
   floor[j*720+i]=Math.min(255,Math.sqrt(6*metres))
  }
  return {recipe:v,coast,area,islands:new Uint8Array(768*1024),climate,world,cover,floor}
 }
 // ---- Where to land ----------------------------------------------------------
 // Dry, level, not frozen if there is a choice, with a shore in reach. Close to
 // the middle of the chart, where numbers are finest, but clear of the ground
 // right around it, which the Earth keeps for its village.
 function spot(m){
  const v=m.recipe,W=2048,H=1024,reach=EARTH*v.size;let best=null,score=-Infinity
  const at=(i,j)=>m.coast[j*W+(i+W)%W],high=(i,j)=>m.climate[2*(Math.min(1535,j*1.5|0)*2048+(i+W)%W)]**2/7,wetAt=(i,j)=>m.climate[2*(Math.min(1535,j*1.5|0)*2048+(i+W)%W)+1]/255
  for(let j=90;j<H-90;j+=3)for(let i=0;i<W;i+=3){
   if(at(i,j)<250||at(i+2,j)<250||at(i-2,j)<250||at(i,j+2)<250||at(i,j-2)<250)continue
   const lat=(.5-(j+.5)/H)*180,lon=((i+.5)/W-.5)*360,far=Math.hypot(lat-HOME[0],(((lon-HOME[1]+540)%360)-180)*.836)
   if(far*RAD*reach<45000)continue
   const z=high(i,j),rough=Math.max(Math.abs(high(i+2,j)-z),Math.abs(high(i,j+2)-z),Math.abs(high(i-2,j)-z))
   const t=29+v.warmth-48*Math.sin(lat*RAD)**2-.0065*z
   let sea=0;for(const [a,b] of [[6,0],[-6,0],[0,6],[0,-6]])if(at(i+a,j+b)<60)sea=1
   const s=-far*.02-z*.0016-rough*.004+.6*sea+1.5*ramp(0,20,t)+.5*wetAt(i,j)*sat(v.trees)
   if(s>score){score=s;best=[lat,lon]}
  }
  return best||[HOME[0]+2,HOME[1]+2]
 }
 // ---- Pictures of it ---------------------------------------------------------
 // A flat map as RGBA, small enough to draw while a slider moves.
 function picture(from,W=512){
  const v=clean(from),base=shape(v,W),{H}=base,[sea,top]=seaLevel(base,v.land),span=Math.max(.05,top-sea),out=new Uint8ClampedArray(W*H*4),tone=[0,0,0]
  const z=new Float32Array(W*H)
  for(let k=0;k<z.length;k++)z[k]=base.high[k]>sea?heightAt(v,base.high[k]-sea,span,base.peak[k]):0
  for(let j=0;j<H;j++){const deg=(.5-(j+.5)/H)*180
   for(let i=0;i<W;i++){const k=j*W+i,h=base.high[k]-sea
    if(h<=0){const d=ramp(0,.35,-h);tone[0]=mix(34,8,d);tone[1]=mix(104,42,d);tone[2]=mix(138,86,d)}
    else{colour(v,z[k],rainAt(v,base.wet[k],h,span),deg,tone);const s=1+Math.max(-.32,Math.min(.32,(z[k]-z[Math.max(0,j-1)*W+(i+W-1)%W])*.0002));tone[0]*=s;tone[1]*=s;tone[2]*=s}
    out[4*k]=tone[0];out[4*k+1]=tone[1];out[4*k+2]=tone[2];out[4*k+3]=255}}
  return {data:out,width:W,height:H,recipe:v}
 }
 // The map on a ball, lit from the side, into RGBA of n by n.
 function globe(map,n,turn,tilt=.35,out=new Uint8ClampedArray(n*n*4)){
  const c=Math.cos(tilt),s=Math.sin(tilt),{data,width:W,height:H}=map,r=n/2-1.5
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=(i+.5-n/2)/r,y=(n/2-j-.5)/r,q=x*x+y*y,o=4*(j*n+i)
   if(q>=1.02){out[o+3]=0;continue}
   const z=Math.sqrt(Math.max(0,1-q)),yy=y*c+z*s,zz=z*c-y*s
   const u=((Math.atan2(x,zz)+turn)/TAU%1+1)%1,p=Math.max(0,Math.min(H-1,(.5-Math.asin(Math.max(-1,Math.min(1,yy)))/Math.PI)*H|0))
   const k=4*(p*W+Math.min(W-1,u*W|0)),light=.1+1.02*Math.max(0,-.5*x+.42*y+.76*z),rim=(1-z)**3*.55
   out[o]=data[k]*light*(1-rim)+110*rim*light;out[o+1]=data[k+1]*light*(1-rim)+165*rim*light;out[o+2]=data[k+2]*light*(1-rim)+230*rim*light
   out[o+3]=255*sat((1-Math.sqrt(q))*r+.5)
  }
  return out
 }
 // The average colour of its land and sea, for the dot in the sky.
 function tint(from){const m=picture(from,64);let a=[0,0,0];for(let k=0;k<m.data.length;k+=4)for(let c=0;c<3;c++)a[c]+=m.data[k+c];return a.map(n=>n/(m.data.length/4)/255)}
 // Its one kind of tree for the engine, or -1.
 const treeOf=v=>kinds[v.tree]
 const address=v=>'/?world=own&planet='+encodeURIComponent(pack(v))
 return {check,idOf,address,treeOf,dials,kinds,evergreen,kindNames,presets,plain,clean,pack,unpack,surprise,maps,spot,picture,globe,tint,lifted}
})()
// The planet this page stands on, when its address names one, and the one that
// hangs in the sky as a neighbour (body 10 in universe.js): a built world seen
// from the Earth, or the Earth seen from a built world.
if(typeof document!=='undefined'){
 const query=new URLSearchParams(location.search),code=query.get('planet')
 const built=code&&query.get('world')==='own'&&!query.get('sandbox')&&!query.get('sim')
 globalThis.builtWorld=built?planetMaker.unpack(code):null
 const put=(k,v)=>{try{v==null?sessionStorage.removeItem(k):sessionStorage.setItem(k,v)}catch{}}
 const get=k=>{try{return sessionStorage.getItem(k)}catch{return null}}
 let near=built?{name:'Earth',size:1,gravity:1,tint:[.33,.74,.93]}:get('nmc.neighbour')?planetMaker.unpack(get('nmc.neighbour')):null
 globalThis.neighbour={
  get world(){return near},
  // Hang another built world in the sky. Only from the Earth.
  choose(v){if(built)return;near=planetMaker.clean(v);put('nmc.neighbour',planetMaker.pack(near))},
  get tint(){return near.tint||(near.tint=planetMaker.tint(near))},
  // Where the page of body 10 opens. The way home is the page left behind.
  address(){
   if(built)return /^\/(?!\/)/.test(get('nmc.home')||'')?get('nmc.home'):'/'
   put('nmc.home',location.pathname+location.search)
   return planetMaker.address(near)
  }
 }
}
