// The land of the Earth, for anyone who wants to look before a game is made:
// what a spot is like, where a river goes, where to find a gorge or a plain,
// and pictures of it from above and from the ground. The same code answers on
// the server (worker/scout.js) and in the page at /games/scout. The land comes
// from source/scout.cpp, which is the game's own survey, so a height here is
// the height a player stands at. What players build or dig is not in it.
export const R=6371000,rad=Math.PI/180,homeLat=33.31*rad,homeLon=-111.7462*rad
const unit=R*Math.cos(homeLat),turn=2*Math.PI
const wrap=a=>a-turn*Math.round(a/turn)
// The world counts in metres east and north of the village, on a flat chart
// that ends at the date line. The survey of the rivers does not wrap there.
export const local=(lat,lon)=>[(wrap(lon*rad)-homeLon)*unit,(lat*rad-homeLat)*R]
export const geo=(x,y)=>[(homeLat+y/R)/rad,wrap(homeLon+x/unit)/rad]
export const kinds=['peak','cliff','plain','forest','desert','snow','beach','island']
export const bearings=Array.from({length:8},(_,i)=>[Math.sin(i*Math.PI/4),Math.cos(i*Math.PI/4)])
export const sizes={mark:0x31544353,coast:3584*1024,islands:768*1024,city:1024*1024,climate:2048*1536*2}

const sat=v=>Math.max(0,Math.min(1,v)),smooth=(a,b,x)=>{x=sat((x-a)/(b-a));return x*x*(3-2*x)}
export const metres=k=>k<0?-k/3:k/16
// Lakes in the survey are rows of wet strips and no river.
const lakeRow=c=>c===70||c===186||c===418||c===835
// The course the engine draws, as in survey() in district.h: x, y, share.
export function course(lines,k){
 const o=5*k,x=lines[o],y=lines[o+1],u=lines[o+2]-x,v=lines[o+3]-y,c=lines[o+4],r=c&2047
 if(c<2048)return [[x,y,0],[x+u,y+v,1]]
 const len=Math.hypot(u,v),n=Math.max(8,Math.min(160,Math.ceil(len/60))),path=[]
 const pins=[0,11,17,23,0].map((s,i)=>s?(((c>>s)&63)-32)*32:0)
 for(let i=0;i<=n;i++){
  const t=i/n,m=t*(1-t);let route
  if(c>>30){
   const f=t*4,j=Math.floor(f+.5),at=q=>q<0?-pins[1]:q>4?-pins[3]:pins[q],g=f-j,b=at(j)
   route=b+.5*((at(j-1)-b)*(.5-g)**2+(at(j+1)-b)*(.5+g)**2)
   if(f<.5)route=pins[1]*f;else if(f>=3.5)route=pins[3]*(4-f)
  }else route=r*m*.016*(((c>>11)&255)*(1-t)+(c>>19)*t-127)
  let wave=Math.sin(.0033*t*len+(x&255)*.061)
  const phase=t*len/Math.max(325,r*5)+(x&255)*.13
  wave+=smooth(3600,7900,len)*(1-smooth(600,850,Math.abs(route)))*(2.2*Math.sin(phase+.62*Math.sin(phase*.47))+.56*Math.sin(phase*2.32))
  let d=route+r*4.25*m*m*wave
  if(len>18*r&&r<=165){
   const w=t*len/Math.max(58,2.35*r)+(x&127)*.17
   const f=smooth(18*r,34*r,len)*smooth(0,4*r,Math.min(t,1-t)*len)*(1-smooth(570,795,Math.abs(d)))
   d+=Math.min(92,1.44*r)*f*(Math.sin(w+.68*Math.sin(.37*w))+.21*Math.sin(2.16*w))
  }
  path.push([x+t*u-d*v/len,y+t*v+d*u/len,t])
 }
 return path
}
const compass=['north','north-east','east','south-east','south','south-west','west','north-west']
const heading=(e,n)=>Math.round((Math.atan2(e,n)/rad+360)%360)
const word=deg=>compass[Math.round(deg/45)%8]
const round=(v,n=0)=>+v.toFixed(n)
export const spotted=(x,y)=>geo(x,y).map(v=>round(v,6))
// Along the great circle, in kilometres.
export function apart([a,b],[c,d]){
 const h=Math.sin((c-a)*rad/2)**2+Math.cos(a*rad)*Math.cos(c*rad)*Math.sin((d-b)*rad/2)**2
 return 2*R/1000*Math.asin(Math.min(1,Math.sqrt(h)))
}
// What can be asked for, and what it means. The guide and the page show this.
export const searches={
 gorge:'a river between high walls. `walls` is how high the lower side stands above the water',
 river:'a river, the widest first',
 mouth:'where a river runs into the sea',
 lake:'the shore of a lake',
 beach:'a flat shore by the sea',
 island:'the shore of an island up to 15 km wide',
 peak:'a mountain top. `rise` is how far it stands above the land 2.5 km around it',
 cliff:'steep rock. `rise` is how much it climbs within 60 m',
 plain:'dry land that is level for 450 m',forest:'thick woods',desert:'dry open land',snow:'land under snow all year'
}
export const views={map:[384,288],view:[480,300]}

// Reads a stream straight into where its parts belong, one after the other, so
// that 30 MB never have to be held twice. `parts` hands out the next place.
async function pour(stream,parts){
 const reader=stream.getReader();let into=parts.next().value,n=0,total=0
 for(;;){
  let {done,value}=await reader.read();if(done)break
  total+=value.length
  while(value.length){
   if(!into)throw Error('The file is longer than expected')
   const k=Math.min(value.length,into.length-n);into.set(value.subarray(0,k),n);n+=k;value=value.subarray(k)
   if(n===into.length){into=parts.next().value;n=0}
  }
 }
 return total
}
// `data` is public/scout.bin and `net` public/drainage.bin, as unpacked streams.
export async function createScout(wasm,data,net){
 const e=wasm.exports,room=(p,n)=>new Uint8Array(e.memory.buffer,p,n),rest={}
 let count,nSites
 await pour(data,function*(){
  const head=new Uint32Array(4);yield new Uint8Array(head.buffer)
  if(head[0]!==sizes.mark)throw Error('This is not a scout file')
  ;[,count,nSites]=head
  yield room(e.coast(),sizes.coast);yield room(e.islands(),sizes.islands);yield room(e.cityDEM(),sizes.city);yield room(e.climateGrid(),sizes.climate)
  for(const [name,type,n] of [['next',Int32Array,count],['sea',Uint16Array,count],['wall',Uint16Array,count],['back',Uint8Array,count+(4-count%4)%4],['sites',Float32Array,5*nSites]]){
   rest[name]=new type(n);yield new Uint8Array(rest[name].buffer)
  }
 }())
 const {next,sea,wall,back,sites}=rest
 const size=await pour(net,function*(){yield room(e.lineIndex(),14800000)}())
 if(!e.open(size))throw Error('The river survey does not fit')
 const lines=()=>new Int32Array(e.memory.buffer,e.lineIndex()+16,5*count)
 const [total,slots,refs]=new Uint32Array(e.memory.buffer,e.lineIndex(),3)
 const levels=()=>new Int16Array(e.memory.buffer,e.lineIndex()+16+20*total+12*slots+4*refs,2*count)
 const lake=(l,k)=>lakeRow(l[5*k+4])&&l[5*k+1]===l[5*k+3]
 const waters=['','river','pond','sea','lake']

 function spot(x,y){
  e.look(x,y,1,1,1)
  const [z,depth,water,shore,trees,dry,snow]=new Float32Array(e.memory.buffer,e.spots(),8)
  return {z,depth,water,shore,trees,dry,snow}
 }
 const cover=s=>s.water?waters[s.water]:s.snow>.6?'snow':s.trees>.45?'forest':s.dry>.6?'desert':s.trees>.2?'open woods':'grass'
 // The reach nearest to a point: its number, and the share along it.
 function nearestReach(x,y,range=6000){
  const l=lines();let best=null
  for(let k=0;k<count;k++){
   const o=5*k,reach=range+2000
   if(Math.min(l[o],l[o+2])>x+reach||Math.max(l[o],l[o+2])<x-reach||Math.min(l[o+1],l[o+3])>y+reach||Math.max(l[o+1],l[o+3])<y-reach||lake(l,k))continue
   for(const [a,b,t] of course(l,k)){const d=Math.hypot(a-x,b-y)-(l[o+4]&2047);if(d<range&&(!best||d<best.d))best={k,t,d,x:a,y:b}}
  }
  return best
 }
 // One point of a river: level, width, and the land on both sides.
 function station(k,t){
  const l=lines(),p=course(l,k),i=Math.max(1,Math.min(p.length-1,Math.round(t*(p.length-1)))),a=p[i-1],b=p[i]
  const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,sign=back[k]?-1:1,u=sign*(b[0]-a[0])/L,v=sign*(b[1]-a[1])/L
  const n=levels(),x=t*(p.length-1)>=i-.5?b[0]:a[0],y=t*(p.length-1)>=i-.5?b[1]:a[1]
  const q=new Float32Array(e.memory.buffer,e.across(x,y,v,-u,600),7),[cx,cy,,,left,right,soil]=q
  return {x:cx,y:cy,level:metres(n[2*k])*(1-t)+metres(n[2*k+1])*t,width:2*(l[5*k+4]&2047),flows:heading(u,v),left,right,soil}
 }
 const describe=q=>({at:spotted(q.x,q.y),level:round(q.level,1),width:q.width,flows:q.flows,walls:{right:round(q.left),left:round(q.right)}})

 function look(lat,lon,wide=1200,facing=0){
  const [x,y]=local(lat,lon),s=spot(x,y),n=15,step=wide/(n-1)
  e.look(x-wide/2,y-wide/2,step,n,n)
  const g=new Float32Array(e.memory.buffer,e.spots(),8*n*n).slice(),heights=[],land=[]
  const at=(i,j,f)=>g[8*(j*n+i)+f]
  for(let j=n-1;j>=0;j--){
   heights.push(Array.from({length:n},(_,i)=>round(at(i,j,0))))
   land.push(Array.from({length:n},(_,i)=>{
    const w=at(i,j,2);if(w)return ' ~o=~'[w]
    const steep=Math.max(...[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>i+a<0||i+a>=n||j+b<0||j+b>=n?0:Math.abs(at(i+a,j+b,0)-at(i,j,0))/step))
    return steep>.7?'^':at(i,j,6)>.6?'*':at(i,j,4)>.45?'#':at(i,j,5)>.6?':':'.'
   }).join(''))
  }
  const slope=Math.hypot(spot(x+8,y).z-spot(x-8,y).z,spot(x,y+8).z-spot(x,y-8).z)/16
  const near=nearestReach(x,y),q=near&&station(near.k,near.t)
  return {at:[round(lat,6),round(lon,6)],height:round(s.z,1),land:cover(s),...s.water?{depth:round(s.depth,1)}:{steep:round(Math.atan(slope)/rad)},
   river:q?{...describe(q),metres:round(Math.max(0,near.d)),direction:word(heading(q.x-x,q.y-y)),sea:sea[near.k]?{km:sea[near.k]}:null}:null,
   around:{metres:wide,step:round(step,1),northFirst:true,land,heights},
   place:{at:[round(lat,6),round(lon,6)],facing}}
 }

 // Follows the water down, or against it, from the river nearest to a point.
 function river(lat,lon,km=15,up=false){
  const [x,y]=local(lat,lon),near=nearestReach(x,y);if(!near)return null
  const l=lines(),points=[],every=Math.max(.15,km/16)
  let k=near.k,t=near.t,gone=0,last=-1e9,ends='goes on',limit=400,first=null
  const seen=new Set()
  while(limit--){
   seen.add(k)
   const path=course(l,k),forward=back[k]?up:!up,n=path.length-1
   let i=Math.round(t*n)
   for(;i>=0&&i<=n;i+=forward?1:-1){
    if(first){gone+=Math.hypot(path[i][0]-first[0],path[i][1]-first[1])/1000}
    first=path[i]
    if(gone>km)break
    if(gone-last>=every){points.push({km:round(gone,2),...describe(station(k,path[i][2]))});last=gone}
   }
   if(gone>km)break
   let to=-1
   if(up){for(let j=0;j<count;j++)if(next[j]===k&&!seen.has(j)&&(to<0||(l[5*j+4]&2047)>(l[5*to+4]&2047)))to=j}
   else to=next[k]
   if(to<0||seen.has(to)){ends=up?'springs here':sea[k]?'runs into the sea':'ends here';break}
   if(lake(l,to)){ends=up?'comes out of a lake':'runs into a lake';break}
   // It may join in the middle of the next one.
   const c=course(l,to);let best=[1e18,0]
   for(const [a,b,s] of c){const d=(a-first[0])**2+(b-first[1])**2;if(d<best[0])best=[d,s]}
   k=to;t=best[1]
  }
  return {points,ends,at:first&&spotted(first[0],first[1]),sea:sea[near.k]?{km:sea[near.k]}:null}
 }

 // `near` and `within` (km) limit the search, `sea` keeps rivers that reach the
 // sea, `width` is the narrowest river that will do.
 function find(kind,{near,within=20000,width=0,sea:toSea=false,most=8}={}){
  if(!searches[kind])return null
  const l=lines(),found=[],keep=[]
  const far=(x,y)=>near?apart(near,geo(x,y)):0
  const add=(x,y,score,more)=>{const d=far(x,y);if(d<=within)found.push({x,y,d,score:near?score*(1-.7*d/within):score,...more})}
  const n=kinds.indexOf(kind)
  if(n>=0){let top=-1e9,low=1e9;for(let i=0;i<nSites;i++)if(sites[5*i]===n){top=Math.max(top,sites[5*i+4]);low=Math.min(low,sites[5*i+4])}
   for(let i=0;i<nSites;i++)if(sites[5*i]===n)add(sites[5*i+1],sites[5*i+2],.05+(sites[5*i+4]-low)/(top-low||1),{rise:kind==='peak'||kind==='cliff'?round(sites[5*i+4]):undefined})
  }else for(let k=0;k<count;k++){
   const r=l[5*k+4]&2047,o=5*k,x=(l[o]+l[o+2])/2,y=(l[o+1]+l[o+3])/2
   if((kind==='lake')!==lake(l,k)||kind!=='lake'&&2*r<width||toSea&&!sea[k])continue
   if(Math.max(Math.abs(x),Math.abs(y))<30000)continue
   if(kind==='gorge'){
    // The best ones go on for a while, are wide enough for a boat and, when the
    // sea was asked for, are not a continent away from it.
    const on=next[k]>=0?wall[next[k]]:0
    if(wall[k]>=60)add(x,y,Math.min(300,wall[k],60+2*on)*Math.min(1,.3+r/40)*(toSea?1-.7*Math.min(1,sea[k]/1500):1),{k})
   }
   else if(kind==='mouth'){if(next[k]<0&&sea[k])add(x,y,r,{k,t:back[k]?.06:.94})}
   else if(kind==='river'||kind==='lake')add(x,y,Math.min(kind==='lake'?1e9:200,r),{k})
  }
  found.sort((a,b)=>b.score-a.score)
  for(const f of found){
   if(keep.length>=most)break
   const p=geo(f.x,f.y);if(keep.some(q=>apart(p,q.at)<Math.min(kind==='lake'?200:40,within/8)))continue
   let row
   if(kind==='lake'){
    // From the middle of the water to its shore.
    let x=f.x,y=f.y,i=0;while(i++<400&&spot(x,y).water)x+=60
    if(i>400)continue
    row={at:spotted(x+10,y),height:round(spot(x+10,y).z,1)}
   }else if(f.k>=0){
    const q=station(f.k,f.t??.5);if(kind==='gorge'&&Math.min(q.left,q.right)<50)continue
    row={...describe(q),sea:sea[f.k]?{km:sea[f.k]}:null}
   }else{const s=spot(f.x,f.y);if(s.water)continue;row={at:spotted(f.x,f.y),height:round(s.z,1),...f.rise?{rise:f.rise}:{}}}
   keep.push({...row,...near?{away:round(apart(near,row.at))}:{}})
  }
  return keep
 }

 // ---- Pictures. Bytes of a PNG, with nothing to decode them with here.
 const pixels=(w,h)=>new Uint8Array(e.memory.buffer,e.picture(),4*w*h).slice()
 function dot(px,w,h,i,j,[r,g,b],size=3){
  for(let v=-size-1;v<=size+1;v++)for(let u=-size-1;u<=size+1;u++){
   const x=Math.round(i)+u,y=Math.round(j)+v;if(x<0||y<0||x>=w||y>=h)continue
   px.set(Math.max(Math.abs(u),Math.abs(v))>size?[20,20,20,255]:[r,g,b,255],4*(y*w+x))
  }
 }
 function map(lat,lon,wide=3000,marks=[],[w,h]=views.map,centre=[lat,lon]){
  const [x,y]=local(lat,lon),step=wide/w
  // From very far up the brooks are smaller than a pixel.
  e.coarse(step>150?1:0);e.chart(x,y,step,w,h);e.coarse(0)
  const px=pixels(w,h)
  // A bar a quarter as long as the picture is wide.
  for(let i=0;i<w/4;i++)for(let j=0;j<4;j++)px.set(j===3?[20,20,20,255]:[255,255,255,255],4*((h-12+j)*w+10+i))
  const put=([a,b],ink)=>{const [u,v]=local(a,b);dot(px,w,h,w/2+(u-x)/step,h/2-(v-y)/step,ink)}
  for(const p of marks)put(p,[255,220,60])
  put(centre,[255,70,60])
  return {px,w,h}
 }
 function view(lat,lon,facing=0,up=2,tilt=-3,[w,h]=views.view){
  const [x,y]=local(lat,lon);e.view(x,y,spot(x,y).z+Math.max(1,up),facing*rad,tilt*rad,70*rad,w,h,14000)
  return {px:pixels(w,h),w,h}
 }
 return {spot,look,river,find,map,view}
}
export async function png({px,w,h}){
 const table=png.table||=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?n>>>1^0xedb88320:n>>>1;return n})
 const raw=new Uint8Array(h*(1+3*w))
 for(let j=0;j<h;j++){
  // Each byte is stored as the difference from the pixel before.
  const o=j*(1+3*w);raw[o]=1
  for(let i=0;i<w;i++)for(let c=0;c<3;c++)raw[o+1+3*i+c]=px[4*(j*w+i)+c]-(i?px[4*(j*w+i-1)+c]:0)
 }
 const body=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer())
 const chunk=(name,data)=>{
  const out=new Uint8Array(12+data.length),v=new DataView(out.buffer);v.setUint32(0,data.length)
  out.set([...name].map(c=>c.charCodeAt()),4);out.set(data,8)
  let c=~0;for(let i=4;i<8+data.length;i++)c=table[(c^out[i])&255]^c>>>8
  v.setUint32(8+data.length,~c>>>0);return out
 }
 const size=new Uint8Array(13),v=new DataView(size.buffer);v.setUint32(0,w);v.setUint32(4,h);size.set([8,2,0,0,0],8)
 return new Blob([Uint8Array.of(137,80,78,71,13,10,26,10),chunk('IHDR',size),chunk('IDAT',body),chunk('IEND',new Uint8Array(0))],{type:'image/png'})
}
