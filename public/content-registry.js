// A world pins a base and its imported definitions. Add-on data is never
// executable code. Resolution uses stable IDs rather than array offsets.
function contentRegistry(store,changed=()=>{}){
 const key='perigee.kits.v1'
 const packs=new Map(),byKind=new Map(),byType=new Map()
 const ok=(test,message)=>{if(!test)throw Error(message||'Invalid kit data')}
 const token=s=>typeof s==='string'&&/^[a-zA-Z0-9][\w.:-]{0,63}$/.test(s)
 const title=s=>typeof s==='string'&&s.trim()&&s.length<=72&&!/[<>\x00-\x1f]/.test(s)
 const num=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max
 const slot=(n,max)=>Number.isInteger(n)&&n>=0&&n<max
 const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
 const layers=['core','scenario','addon','community']
 const parse=text=>JSON.parse(text,(k,v)=>{
  ok(!['__proto__','constructor','prototype'].includes(k))
  if(typeof v==='string')ok(v.length<2048&&!/[<>\x00-\x08]/.test(v),'Use plain text for kit labels')
  if(typeof v==='number')ok(Number.isFinite(v))
  return v
 })
 function validate(raw){
  ok(typeof raw==='string'&&raw.length<=131072,'Kit limit is 128 KB')
  const p=parse(raw)
  ok(plain(p)&&token(p.id)&&p.id.startsWith('user.')&&title(p.name)&&Number.isSafeInteger(p.version)&&p.version>0,'Use a user.* kit ID, name and positive version number')
  ok(Array.isArray(p.records)&&p.records.length>0&&p.records.length<=256,'Add 1–256 records')
  const ids=new Set()
  for(const r of p.records){
   ok(plain(r)&&token(r.id)&&r.id.startsWith(p.id+'.')&&!ids.has(r.id)&&title(r.name),'Each record needs a unique ID and name')
   ids.add(r.id)
   ok(['animal','crop','gear','recipe','quest'].includes(r.kind),'Unknown record kind')
   const fields={animal:'type food response active group territorial hp speed radius armor dexterity lifeYears scale damage strength accuracy temperature water sun',
    crop:'type temperature water sun',gear:'shape color trim slots',recipe:'shape length radius cost',quest:'default x y'}
   const allowed=new Set(('id kind name description behavior icon consumes produces biomes traits '+fields[r.kind]).split(' '))
   for(const k of Object.keys(r))ok(allowed.has(k),'Unknown '+r.kind+' field '+k)
   for(const k of ['consumes','produces','biomes','traits'])if(k in r)ok(Array.isArray(r[k])&&r[k].length<=24&&r[k].every(title))
   for(const k of ['description','behavior','icon'])if(k in r)ok(typeof r[k]==='string'&&r[k].length<=240)
   if('temperature' in r)ok(Array.isArray(r.temperature)&&r.temperature.length===3&&r.temperature.every((v,i)=>num(v,-90,90)&&(!i||v>r.temperature[i-1])))
   for(const [k,min,max] of [['water',0,1],['sun',0,1],['hp',1,10000],['speed',.1,30],['radius',r.kind==='recipe'?.06:1,24],['armor',0,80],['dexterity',1,100],['lifeYears',.001,1000],['scale',.1,3],['damage',0,1000],['strength',0,1000],['accuracy',0,1]])
    if(k in r)ok(num(r[k],min,max),'Invalid '+k)
   if(r.kind==='animal'||r.kind==='crop'){
    if(r.kind==='animal')ok(![138,139].includes(r.type),'Mystical species use separate models')
    ok(p.base===true,'Species changes require a new base world')
    ok(slot(r.type,r.kind==='animal'?144:24),'Invalid model slot')
    if(r.kind==='animal'){
     if(r.food)ok(['graze','browse','hunt','forage','fish','nectar','filter','scavenge'].includes(r.food))
     if(r.response)ok(['shy','curious','bold'].includes(r.response))
     if(r.active)ok(['day','night','dawn','any'].includes(r.active))
     if('group' in r)ok(Array.isArray(r.group)&&r.group.length===2&&r.group.every(v=>slot(v-1,48))&&r.group[1]>=r.group[0])
     if(r.territorial!==undefined)ok(typeof r.territorial==='boolean')
    }
   }
   if(r.kind==='recipe'){
    ok(['beam','plank'].includes(r.shape)&&num(r.length,.4,12)&&num(r.radius,.06,.5)&&slot(r.cost-1,20),'Invalid timber dimensions or price')
   }
   if(r.kind==='gear'){
    ok(slot(r.shape,3)&&[r.color,r.trim].every(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c))&&Array.isArray(r.slots)&&r.slots.length&&r.slots.length<=20)
    for(const s of r.slots)ok(plain(s)&&token(s.id)&&title(s.name)&&['starter','quest','chest'].includes(s.source)&&plain(s.stats)&&Object.entries(s.stats).every(([k,v])=>token(k)&&num(v,0,100)))
   }
   if(r.kind==='quest'&&'default'in r)ok(typeof r.default==='boolean')
   if(r.kind==='quest')ok(num(r.x,-20000000,20000000)&&num(r.y,-10000000,10000000),'Quest needs world coordinates')
  }
  return {id:p.id,name:p.name,version:p.version,layer:'community',enabled:false,base:p.base===true,records:p.records}
 }
 function validateState(x){
  ok(plain(x)&&token(x.base)&&plain(x.toggles)&&Array.isArray(x.imports)&&x.imports.length<=16)
  ok(JSON.stringify(x).length<=524288&&Object.entries(x.toggles).every(([k,v])=>token(k)&&typeof v==='boolean'))
  const imports=x.imports.map(p=>validate(JSON.stringify(p)))
  ok(new Set(imports.map(p=>p.id)).size===imports.length,'Duplicate pack ID')
  ok(['earth','trails','trip'].includes(x.base)||imports.some(p=>p.base&&p.id===x.base),'Unknown base layer')
  return {base:x.base,toggles:x.toggles,imports}
 }
 let state={base:'earth',toggles:{},imports:[]},warning=''
 try{
  const saved=store?.getItem(key)
  if(saved){
   const x=JSON.parse(saved)
   state=validateState(x)
   for(const p of state.imports)packs.set(p.id,p)
  }
 }catch{warning='Could not load the saved kit selection.'}
 const active=p=>p.layer==='core'||(p.base?state.base===p.id:(state.toggles[p.id]??p.enabled)!==false)
 function rebuild(){
  byKind.clear();byType.clear()
  for(const layer of layers)for(const p of packs.values()){
   if(layer!==p.layer||!active(p))continue
   for(const r of p.records){
    const k=r.kind,t=r.type
    if(!byKind.has(k)){byKind.set(k,new Map());byType.set(k,new Map())}
    const index=byKind.get(k),types=byType.get(k)
    const before=p.base&&['animal','crop'].includes(k)?types.get(t):null
    const item={...before,...r,layer,pack:p.id,version:p.version}
    if(before)index.delete(before.id)
    if(layer==='community'&&!before&&index.has(r.id))continue
    index.set(item.id,item)
    if(Number.isInteger(t)&&(layer==='core'||p.id==='mythical'||before))types.set(t,item)
   }
  }
 }
 function register(p){
  ok(token(p.id)&&title(p.name)&&layers.includes(p.layer)&&Array.isArray(p.records)&&!p.id.startsWith('user.'),'Invalid built-in kit')
  if(packs.has(p.id))return
  packs.set(p.id,p);rebuild()
 }
 function save(next){
  const text=JSON.stringify(next)
  ok(text.length<=524288,'World kit budget is 512 KB')
  store?.setItem(key,text)
  state=next
  for(const p of state.imports)packs.set(p.id,p)
  rebuild();changed()
 }
 function add(raw){
  const p=validate(raw)
  ok(state.imports.length<16,'This world already has 16 kits')
  ok(!packs.has(p.id),'This kit ID is installed. Give a new version its own ID.')
  save({...state,imports:[...state.imports,p],toggles:{...state.toggles,[p.id]:!p.base}})
  return p
 }
 function toggle(id){
  const p=packs.get(id)
  ok(p&&p.layer!=='core'&&!p.base&&!p.creationOnly)
  save({...state,toggles:{...state.toggles,[id]:!active(p)}})
 }
 function initial(base,roads=state.toggles.roads===true){
  ok(packs.get(base)?.base,'Choose an available base world')
  return {[key]:JSON.stringify({...state,base,toggles:{...state.toggles,roads:!!roads,...(base==='trip'?{market:true}:{})}})}
 }
 return {register,validate,validateState,add,toggle,initial,active,warning,
  get roads(){return state.toggles.roads===true},get base(){return state.base},packs:()=>[...packs.values()],
  list:kind=>[...byKind.get(kind)?.values()||[]],
  get:(kind,id)=>byKind.get(kind)?.get(id),profile:(kind,type)=>byType.get(kind)?.get(type)}
}
globalThis.worldContent=contentRegistry(globalThis.worldVault,()=>globalThis.dispatchEvent?.(new Event('contentchange')))
