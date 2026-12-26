// Which natural ponds a world has (source/ponds.h). The engine works out where
// they lie. A world only remembers the squares that stay as they were, because
// something had been built, dug or planted there before the ponds came. That is
// settled once, the first time a world opens with ponds, and travels with it.
// The first ponds were all round. When they got their natural shapes, a world
// that already had them kept the old land (`old`) in the squares where somebody
// had worked since. That is settled once too.
// Rooms and the shared world keep the land they began with.
globalThis.ponds=(()=>{
 const key='perigee.ponds',most=8192,edge=3e7
 let mesh,laid
 const fine=n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<edge
 function collect(log,row,step){
  const squares=new Set(),wide=[]
  const mark=(x,y,r=0)=>{
   if(!fine(x)||!fine(y))return
   // A few metres on, a build still leans on this ground.
   const n=Math.ceil((r+8)/step)
   if(n>1){wide.push([Math.floor(x/step),Math.floor(y/step),Math.min(most,n)]);return}
   for(const u of [-r-8,r+8])for(const v of [-r-8,r+8])squares.add(Math.floor((x+u)/step)+','+Math.floor((y+v)/step))
  }
  // An edit names its place in metres, or in centimetres or millimetres when
  // it names a post, a trunk or a lamp by where it stood. Try them all: a wrong
  // guess only leaves out one more pond.
  for(const op of log){
   if(!Array.isArray(op)||op.length!==5)continue
   const [,a,b,z,m]=op
   if(m===238){mark(a+z[1]/1000,b+z[2]/1000,24);continue}
   mark(a,b,m>=44&&m<=48?Math.abs(Array.isArray(z)?z[0]:z):m===49?z[0]:0)
   if(m===49){for(let i=3;i+1<z.length;i+=2)mark(z[i],z[i+1],z[0]);continue}
   if(m<50)continue
   if(m===61)mark(Math.floor(a/512)/100,b/100)
   const list=[a,b,...Array.isArray(z)?z:[]]
   for(let i=0;i+1<list.length;i++)for(const k of [100,1000])mark(list[i]/k,list[i+1]/k)
  }
  // Water that was let out, beds, vehicles, dropped goods, pets and pipes.
  for(const block of row?.water||[]){
   if(!block?.length)continue
   const ints=new Int32Array(block.buffer,block.byteOffset,block.byteLength>>2)
   for(let i=0;i<ints.length;i+=8)mark(ints[i],ints[i+1])
  }
  const walk=v=>{
   if(!v||typeof v!=='object')return
   if(Array.isArray(v)){
    for(let i=0;i<v.length;i++){
     if(fine(v[i])&&fine(v[i+1]))mark(v[i],v[i+1])
     else walk(v[i])
    }
    return
   }
   if(fine(v.x)&&fine(v.y))mark(v.x,v.y)
   if(fine(v.lat)&&fine(v.lon)&&typeof HOME_LAT==='number')mark((v.lon-HOME_LON)*R*Math.cos(HOME_LAT),(v.lat-HOME_LAT)*R)
   for(const k in v)walk(v[k])
  }
  const run=row?.runtime
  walk(run?.garden);walk(run?.player)
  if(typeof HOME_LAT==='number')for(const v of run?.vehicles||[])if(Array.isArray(v))mark((v[2]-HOME_LON)*R*Math.cos(HOME_LAT),(v[1]-HOME_LAT)*R)
  for(const name of ['perigee.loose.v1','perigee.pack.v1','perigee.bonds.v1','perigee.plumbing.v1','perigee.cargo.v1','perigee.raftMotion.v1'])
   try{walk(JSON.parse(row?.entries?.[name]||'null'))}catch{}
  let rows=[...squares].map(s=>[...s.split(',').map(Number),0])
  // A world worked all over names larger blocks instead of a longer list.
  for(let n=1;rows.length+wide.length>most;n*=2){
   const blocks=new Set(rows.map(([i,j])=>Math.floor(i/(2*n))+','+Math.floor(j/(2*n))))
   rows=[...blocks].map(s=>[...s.split(',').map(v=>(2*v+1)*n),n])
  }
  return [...wide.slice(0,most),...rows].slice(0,most).flat()
 }
 const valid=a=>Array.isArray(a)&&a.length<=3*most&&!(a.length%3)&&
  a.every((n,i)=>Number.isSafeInteger(n)&&(i%3===2?n>=0&&n<=most:Math.abs(n)<200000))
 function choose(m,log){
  const vault=globalThis.worldVault
  if(!vault)return {skip:[],old:[]}
  let saved
  try{saved=JSON.parse(vault.getItem(key)||'null')}catch{}
  if(!valid(saved?.skip))saved=null
  if(saved?.form===2&&valid(saved.old))return saved
  const worked=collect(log,vault.current,m.pondStep())
  const next={form:2,skip:saved?saved.skip:worked,old:saved?worked:[]}
  vault.setItem(key,JSON.stringify(next))
  return next
 }
 // Give the engine this world's ponds. Says whether the land changed.
 function lay(m,{shared,log}){
  if(!m?.pondsOn)return false
  const on=!shared&&!globalThis.groundId&&!globalThis.fieldSession
  const {skip,old}=on?choose(m,log):{skip:[],old:[]},next=on?skip.join()+'/'+old.join():null
  if(mesh===m&&laid===next)return false
  mesh=m;laid=next
  m.pondsReset()
  for(let i=0;i<skip.length;i+=3)m.pondSkip(skip[i],skip[i+1],skip[i+2])
  for(let i=0;i<old.length;i+=3)m.pondOld(old[i],old[i+1],old[i+2])
  m.pondsOn(+on)
  return true
 }
 // The nearest natural pond within `range` metres, or null.
 function near(x,y,range=600){
  const at=mesh?.pondNear?.(x,y,range)
  if(!at)return null
  const [px,py,level,radius,distance,kind]=new Float32Array(mesh.memory.buffer,at,6)
  return {x:px,y:py,level,radius,distance,kind}
 }
 return {lay,near,collect,valid}
})()
