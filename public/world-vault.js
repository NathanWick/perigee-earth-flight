// Select the journal before any of the game systems read their preferences.
// Room queues and the multiplayer author identity are never portable.
function openWorldVault(env){
 const names=['perigee.plumbing.v1','perigee.cargo.v1','perigee.trip.v1','perigee.kits.v1','perigee.gear.v1','perigee.guide.v1','perigee.atmosphere.v1','pg10:solo','pg.fps','perigee.quality1','perigee.surface','perigee.herd.v1','perigee.nudge.v1','perigee.bonds.v1','perigee.zoo.settled.v1','perigee.winter','perigee.raftMotion.v1','perigee.fairClouds','perigee.sky.v1','perigee.rangers.1','perigee.steady','perigee.flight13','perigee.crests.v1','perigee.renderDistance','perigee.detailDistance','perigee.treeDetailDistance','perigee.shipLights','perigee.pack.v1','perigee.axe.v1','perigee.trials.v1','perigee.loose.v1','perigee.raceway','perigee.rivers','perigee.land','perigee.built','perigee.civicLots','perigee.cityLot','perigee.farmLot','perigee.farmCrops','perigee.townLot','perigee.hollowLot','perigee.ponds','perigee.wayside','perigee.scenes','perigee.known']
 const keys=new Set(names),pointer='perigee.currentWorld',prefix='perigee.file.',limits=[1,131072,6144,65536,6144,32768,131072,131072]
 const uuid=()=>env.crypto.randomUUID()
 const check=ok=>{if(!ok)throw Error('Invalid or incompatible world file. Your world is unchanged.')}
 const clean=name=>String(name||'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,48)
 const parse=str=>JSON.parse(str,(k,v)=>{
  check(!['__proto__','constructor','prototype'].includes(k)&&!(typeof v==='number'&&!Number.isFinite(v)))
  return v
 })
 function encode(a){
  let s=''
  for(let i=0;i<a.length;i+=16384)s+=String.fromCharCode(...a.subarray(i,i+16384))
  return btoa(s)
 }
 function decode(s,k){
  check(typeof s==='string'&&s.length<=Math.ceil(limits[k]*32/3)*4)
  const bytes=Uint8Array.from(atob(s),c=>c.charCodeAt(0))
  check(!(bytes.length%32)&&bytes.length<=limits[k]*32&&(k!==0||bytes.length===32))
  const floats=new Float32Array(bytes.buffer),ints=new Int32Array(bytes.buffer)
  let emitters=0,origins=0
  for(let j=0;j<ints.length;j+=8){
   check(Math.abs(ints[j])<=30000000&&Math.abs(ints[j+1])<=16000000)
   for(let p=j+2;p<j+8;p++)check(Math.abs(floats[p])<5e8)
   // Block 7 also stores a soil clock and compressed source tags. Only
   // positive-radius rows occupy one of the twelve live release slots.
   if(k===7){
    const radius=floats[j+2],id=floats[j+3],run=floats[j+4]
    if(radius===-1)check(++origins<=64&&Number.isInteger(id)&&id>=1&&id<=6&&run>=0&&run<=30)
    else if(radius===-2)check(Number.isInteger(id)&&id>=1&&id<=origins&&Number.isInteger(run)&&run>=1&&run<=8)
    else if(!radius)check(!j)
    else check(radius>=1&&radius<=9&&++emitters<=12)
   }
  }
  if(!k)check(ints[0]>=0&&ints[0]<=31&&(ints[1]===0||ints[1]===1))
  return bytes
 }
 // Only one planet is resident in the renderer. Park each other
 // surface's edits and simulation state alongside the player's save.
 const regional=['perigee.plumbing.v1','perigee.cargo.v1','perigee.trip.v1','perigee.atmosphere.v1','perigee.guide.v1','pg10:solo','perigee.bonds.v1','perigee.herd.v1','perigee.loose.v1','perigee.raftMotion.v1','perigee.civicLots','perigee.cityLot','perigee.farmLot','perigee.townLot','perigee.hollowLot','perigee.raceway','perigee.rivers','perigee.land','perigee.built','perigee.zoo.settled.v1']
 const surfaceId=id=>Number.isInteger(id)&&((id>=0&&id<9)||(id>=100&&id<100+4608*2048*4&&id%4!==0))
 // The Moon got its craters after some worlds had already dug or built on
 // it, and a new mix of sizes later. On the Moon, streams tells which ground
 // is under a save: 2 today's, 1 the craters of build 273, 0 the one
 // before. Anything placed on an older ground keeps that ground under it.
 function marked(site){
  if(!site)return false
  const list=(key,pick)=>{try{return pick(JSON.parse(site.entries?.[key]||'null'))?.length>0}catch{return true}}
  return list('pg10:solo',a=>a)||list('perigee.loose.v1',a=>a?.items)||list('perigee.pack.v1',a=>a?.drops)||
   list('perigee.bonds.v1',a=>a?.homes)||list('perigee.plumbing.v1',a=>a?.sites)||
   site.runtime?.garden?.plots?.length>0||site.runtime?.garden?.more?.plots?.length>0||site.runtime?.vehicles?.length>0
 }
 const survey=n=>n===1||n===2?n:0
 const cratered=row=>{
  const site=row.groundId===1?row:row.sites?.[1]
  return marked(site)?survey(site.streams):2
 }
 function mount(row,id){
  const before=row.groundId||0
  if(!surfaceId(id)||id===before)return row
  const {garden,vehicles,driving,flood,...traveller}=row.runtime||{}
  const entries={...row.entries},sites={...row.sites}
  const next=sites[id]||{},here={entries:{},water:row.water?.map(encode)||null,streams:row.streams,runtime:{garden,vehicles,flood}}
  for(const key of regional){
   if(key in entries)here.entries[key]=entries[key]
   delete entries[key]
  }
  // Keep inventory with its owner but leave dropped materials behind.
  const packKey='perigee.pack.v1',bag=entries[packKey]&&parse(entries[packKey])
  if(bag){
   here.entries[packKey]=JSON.stringify({goods:{},logs:0,drops:bag.drops||[]})
   bag.drops=[]
  }
  for(const key of regional)if(next.entries?.[key]!=null)entries[key]=next.entries[key]
  if(bag){
   if(next.entries?.[packKey])bag.drops=parse(next.entries[packKey]).drops
   entries[packKey]=JSON.stringify(bag)
  }
  sites[before]=here;delete sites[id]
  const runtime={...traveller,...next.runtime,driving:false}
  delete runtime.player?.feet
  return {...row,entries,runtime,water:next.water?.map(decode)||null,streams:id===1?cratered(row):next.streams||0,groundId:id,sites}
 }
 function portable(w){
  return JSON.stringify({format:'Perigee',version:1,base:73,groundId:w.groundId,sites:w.sites,streams:survey(w.streams),name:w.name,entries:w.entries,runtime:w.runtime,water:w.water?.map(encode)||null})
 }
 const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)
 function validEdit(op){
  if(!Array.isArray(op)||op.length!==5||!/^[a-f\d]{32}$/.test(op[0]))return false
  const [,x,y,z,m]=op
  if(m===235)return [x,y].every(Number.isSafeInteger)&&Array.isArray(z)&&z.every(Number.isSafeInteger)&&(
   z.length===1&&([0,4].includes(z[0])&&Math.max(Math.abs(x),Math.abs(y))<=2400000000||
    z[0]===1&&x>=0&&x<=65535&&y>=0&&y<=65535||[2,3,8].includes(z[0])&&Math.abs(x)<=30000000&&Math.abs(y)<=16000000)||
   z.length===2&&z[0]===7&&(z[1]===0||z[1]===1)&&Math.max(Math.abs(x),Math.abs(y))<=10000000||
   z.length===3&&z[0]===1&&x>=0&&x<=65535&&y>=0&&y<=65535&&Math.abs(z[1])<=2400000000&&Math.abs(z[2])<=1600000000||
    z.length===3&&z[0]===6&&[x,y,z[1],z[2]].every(n=>Math.abs(n)<=2400000000)||
   z.length===2&&z[0]===5&&z[1]>=-1500&&z[1]<=4000&&Math.max(Math.abs(x),Math.abs(y))<=16000000)
  if(m===234)return Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&Math.abs(x)<=2400000000&&Math.abs(y)<=2400000000&&
   Array.isArray(z)&&(z[0]===28&&z.length<=33&&z.slice(1).every(n=>n>=32&&n<=0x10ffff&&(n<0xd800||n>0xdfff))||
     z[0]===26&&z.length===2&&[0,1].includes(z[1])||
     z[0]===25&&z.length===11&&Math.abs(z[3])<=30000000&&z.slice(7,9).every(n=>Math.abs(n)<=2400000000)&&
     z[9]>=2&&z[9]<192&&z[10]>=2&&z[10]<=z[9]||
     z[0]===24&&z.length>=4&&z.length<=384&&z.length%2===0&&z[1]>=z.length/2&&z[1]<=192&&z.slice(2).every(n=>Math.abs(n)<=2400000000)||
     z[0]===23&&z.slice(1,5).every(n=>Math.abs(n)<=2400000000)&&Math.abs(z[5])<=30000000&&(
      z.length===8&&z[6]>=2&&z[6]<=190&&[0,1,3,4].includes(z[7])||
      z.length===9&&z[6]===7&&[2,5].includes(z[7])&&z[8]>=0&&z[8]<=0xffffff)||
     z[0]===21&&z[1]>=0&&z[1]<48&&(
      z.length===4&&z.slice(2).every(n=>Math.abs(n)<=2400000000)||
      z[2]>=0&&z[2]<=0xffffff&&(z.length===3||z.length===5&&z[3]>=1&&z[3]<=2047&&z[4]>0&&z[4]<=640000))||
     z[0]===22&&z.length===3&&z.slice(1).every(n=>Math.abs(n)<=2400000000)||
     z[0]===31&&z.length>=6&&z.length<=388&&z.length%2===0&&[0,1].includes(z[1])&&Math.abs(z[2])<=1024&&
      Math.abs(z[3])<=(z[1]?192:0)&&z.slice(4).every(n=>Math.abs(n)<=2400000000)||
     z[0]===10&&z.length===4&&z[1]>=5&&Math.abs(z[2])<=1024&&z[3]>=1&&z[1]+z[3]<=192||
     [18,19].includes(z[0])&&z.length===10&&z.slice(1,5).every(n=>Math.abs(n)<=2400000000)&&Math.abs(z[5])<=30000000&&
      [-1,0,1].includes(z[6])&&z[7]>=10&&z[7]<=2047&&z[8]>=1&&z[8]<=64&&z[9]>=0&&z[9]<=0xffffff||
     z[0]===17&&z.length===7&&z.slice(1,4).every(n=>Math.abs(n)<=20000)&&z.slice(4).every(n=>Math.abs(n)<=861)||
     z[0]===30&&z.length===7&&z.slice(1,3).every(n=>Math.abs(n)<=2400000000)&&
      z[3]>0&&z[4]>0&&z[3]+z[4]<=192&&[0,1].includes(z[5])&&[0,1].includes(z[6])||
     z[0]===29&&z.length===5&&z[2]>0&&z[2]<z[4]&&z[4]<=2047&&(
      z[1]===4&&Math.abs(z[3])>=1&&Math.abs(z[3])<=3||z[1]===2&&[10,20,30,40].includes(z[3]))||
     z[0]===29&&z.length===4&&z[3]>=1&&z[3]<=2047&&(
      (z[1]===0||z[1]===1)&&Math.abs(z[2])>=1&&Math.abs(z[2])<=3||
      z[1]===2&&z[2]>0&&z[2]<z[3]||z[1]===3&&z[2]===0)||
     z[0]===16&&z.length===4&&[0,1,2].includes(z[1])&&[0,1].includes(z[2])&&z[3]>=10&&z[3]<=2047||
     [15,27].includes(z[0])&&[4,7].includes(z.length)&&z[1]>0&&z[1]<=2046&&[0,1].includes(z[2])&&z[3]>=2&&z[3]<192||
     z[0]===13&&z.length===2&&z[1]>0&&z[1]<=192||z[0]===14&&z.length===4||
     z[0]===12&&z.length===11&&z[3]>0&&z[4]>0&&z[3]+z[4]<=192&&z.slice(5).every(n=>Math.abs(n)<=11000)||
     z[0]===11&&z.length===3&&z[1]>=8&&z[2]>0&&z[1]+z[2]<=192||
     z[0]===9&&z.length===5&&z[1]>=2&&[1,3].includes(z[2])&&z[1]*(z[2]+1)<=192||z[0]===32&&z.length===4&&z[3]>=0&&z[3]<62832||z[0]===8&&z.length===3&&[0,1].includes(z[1])&&[0,1].includes(z[2])&&Math.max(Math.abs(x),Math.abs(y))<=10000000||[9,1,2,7,11,1,7][z[0]]===z.length||z[0]===20&&z.length===8&&z[7]===1||z[0]===7&&z.length===8&&z[7]>0&&z[7]<=192||z.at(-1)===1000&&(z[0]===3&&z.length===8||z[0]===4&&z.length===12)||[1,5].includes(z[0])&&z.length===4||z[0]===2&&(z.length===5||[3,6].includes(z.length)&&[1,2].includes(z[2])&&z[1]>0&&z[1]<=2046))&&z.every(n=>Number.isSafeInteger(n)&&Math.abs(n)<=30000000000)
  if(m===48&&Array.isArray(z))return z.length===2&&[x,y,...z].every(Number.isSafeInteger)&&
   Math.abs(x)<=30000000&&Math.abs(y)<=16000000&&z[0]>=3&&z[0]<=1500000&&z[1]>=0&&z[1]<=102632
  if(m===46&&Array.isArray(z))return z.length===2&&[x,y,...z].every(Number.isSafeInteger)&&
   Math.abs(x)<=30000000&&Math.abs(y)<=16000000&&z[0]>=3&&z[0]<=1500000&&Math.abs(z[1])<=1500000
  if(m===49){
   if(!Array.isArray(z)||z.length<5||z.length>257||!(z.length%2)||!z.every(Number.isSafeInteger))return false
   const [r,head,end,...points]=z
   return r>=3&&r<=12000&&head>end&&head<=1500000&&end>=-1500000&&
    [x,y,...points].every((n,i)=>Number.isSafeInteger(n)&&Math.abs(n)<=(i%2?16000000:30000000))
  }
  if(m===238)return Array.isArray(z)&&z.length===4&&[x,y,...z].every(Number.isSafeInteger)&&(z[0]===0||z[0]===1)&&
   Math.abs(x)<=30000000&&Math.abs(y)<=16000000&&Math.abs(z[1])<=6e10&&Math.abs(z[2])<=3.2e10&&Math.abs(z[3])<=1e8
  if(!op.slice(1).every(Number.isSafeInteger))return false
  if(m===237)return z>=0&&z<=4&&Number.isInteger(z)&&Math.abs(x)<=30000000&&Math.abs(y)<=16000000
  if(m===236)return z===0&&Math.abs(x)<=30000000&&Math.abs(y)<=16000000
  if(m===19)return Math.abs(x)<=30000000&&Math.abs(y)<=16000000&&z>=-51200001&&z<=230400255
  if(m===45&&z<0)return Math.abs(x)<=30000000&&Math.abs(y)<=16000000&&z<=-3&&z>=-1500000
  if([29,43].includes(m)&&z>=1000000&&z<31000000)return Math.abs(x)<=16000000&&Math.abs(y)<=16000000
  if(m>=44&&m<=48)return Math.abs(x)<=30000000&&Math.abs(y)<=16000000&&z>=3&&z<=1500000
  if(m===39)return Math.abs(x)<=30000000&&Math.abs(y)<=15000000&&z>=-637100000&&z<=900000
  if(m===233)return Math.abs(x)<=1230000000000&&Math.abs(y)<=615000000000&&Math.abs(z)<=15000000000000
  if([60,61,62,63,232].includes(m))return Math.abs(x)<=(m===61?1230000000000:2400000000)&&Math.abs(y)<=2400000000&&
   // A felled tree carries all 32 bits of its identity.
   (m===61?Number.isSafeInteger(z):Math.abs(z)<=42000000000000)&&
   (m!==61||z>=0&&x-Math.floor(x/512)*512>=18)&&(m!==62||z>=1&&z<=5)&&(m!==232||z>=-1&&z<=2046)
  return Math.abs(x)<=16000000&&Math.abs(y)<=16000000&&m>=0&&m<232&&Math.abs(z)<=(m>=33&&m<=35?637100000:m>=20&&m<32?400000:4000)
 }
 function unpack(str){
  const f=parse(str)
  const row=unpackSurface(f)
  if(f.groundId!=null){check(surfaceId(f.groundId));row.groundId=f.groundId}
  if(f.sites){
   check(obj(f.sites))
   for(const [id,site] of Object.entries(f.sites)){
    check(String(+id)===id&&surfaceId(+id)&&+id!==(f.groundId||0)&&obj(site))
    unpackSurface({...site,format:'Perigee',version:1,base:73,name:f.name})
    check(Object.keys(site.runtime||{}).every(k=>['garden','vehicles','flood'].includes(k)))
   }
   row.sites=f.sites
  }
  return row
 }
 function unpackSurface(f){
  check(f?.format==='Perigee'&&f.version===1&&f.base===73&&clean(f.name)&&obj(f.entries)&&(!f.runtime||obj(f.runtime)))
  for(const [k,v] of Object.entries(f.entries)){
   check(keys.has(k)&&typeof v==='string')
   if(['pg.fps','perigee.quality1','perigee.surface','perigee.renderDistance','perigee.detailDistance','perigee.treeDetailDistance','perigee.steady','perigee.winter','perigee.fairClouds','perigee.nudge.v1','perigee.zoo.settled.v1'].includes(k)){check(v.length<50);continue}
   if(k==='perigee.farmLot'||k==='perigee.townLot'||k==='perigee.hollowLot'){check(/^[0-2]$/.test(v));continue}
   if(k==='perigee.civicLots'){check(/^[0-3]$/.test(v));continue}
   if(k==='perigee.cityLot'){check(/^[01]$/.test(v));continue}
   if(k==='perigee.built'){
    const marks=parse(v)?.marks
    check(Array.isArray(marks)&&marks.length<=8192&&marks.every(a=>Array.isArray(a)&&a.length===2&&/^[a-f\d]{32}$/.test(a[0])&&Number.isSafeInteger(a[1])&&a[1]>=0&&a[1]<=102632))
    continue
   }
   if(k==='perigee.rivers'||k==='perigee.land'){check(v==='1');continue}
   // Earth's own, whichever planet the traveller is on (ponds.js).
   if(k==='perigee.ponds'){
    const {skip,old=[]}=parse(v)||{}
    for(const list of [skip,old])check(Array.isArray(list)&&list.length<=24576&&!(list.length%3)&&list.every((n,i)=>Number.isSafeInteger(n)&&(i%3===2?n>=0&&n<=8192:Math.abs(n)<200000)))
    continue
   }
   if(k==='perigee.wayside'){
    const list=parse(v)
    check(Array.isArray(list)&&list.length<=6&&list.every(p=>Array.isArray(p)&&p.length===4&&/^[a-z]{1,16}$/.test(p[0])&&p.slice(1).every(n=>Number.isFinite(n)&&Math.abs(n)<3e7)))
    continue
   }
   // Families that live in one place and what they have built (scenes.js).
   if(k==='perigee.scenes'){
    check(v.length<=400000)
    const data=parse(v);check(obj(data)&&(!globalThis.scenes||scenes.valid(data)))
    continue
   }
   // What characters of games have learnt and become (remember.js).
   if(k==='perigee.known'){
    check(v.length<=200000)
    const data=parse(v);check(obj(data)&&(!globalThis.remember||remember.valid(data)))
    continue
   }
   if(k==='perigee.raceway'){check(v==='1'||v==='0');continue}
   const data=parse(v)
   if(k==='perigee.shipLights'){check(Array.isArray(data)&&data.length===4&&data.every(Number.isFinite));continue}
   if(k==='pg10:solo')check(Array.isArray(data)&&data.every(validEdit))
   else if(['perigee.crests.v1','perigee.axe.v1'].includes(k))check(Array.isArray(data))
   else check(obj(data))
   if(k==='perigee.plumbing.v1'&&globalThis.plumbing)check(plumbing.valid(data))
   if(k==='perigee.cargo.v1'&&globalThis.cargo?.valid)check(cargo.valid(data))
   if(k==='perigee.kits.v1'&&globalThis.worldContent)worldContent.validateState(data)
   if(k==='perigee.atmosphere.v1'&&globalThis.atmosphere)check(atmosphere.valid(data))
   if(k==='perigee.rangers.1'){
    check(Number.isInteger(data.hand)&&data.hand>=-1&&data.hand<=10&&Array.isArray(data.done)&&data.done.length===3&&data.done.every(Number.isSafeInteger)&&Array.isArray(data.crowns))
    if(data.quest)check([0,1,2].includes(data.quest.job)&&Number.isInteger(data.quest.goal)&&data.quest.goal>=0&&data.quest.goal<=8)
   }
   if(k==='perigee.bonds.v1')check(Array.isArray(data.pets)&&data.pets.length<=4096&&data.pets.every(p=>Array.isArray(p)&&typeof p[3]==='string'&&p[3].length<=128))
   if(k==='perigee.farmCrops')check(obj(data.basket)&&Object.values(data.basket).every(n=>Number.isSafeInteger(n)&&n>=0)&&Array.isArray(data.picked)&&data.picked.length<=4096&&data.picked.every(n=>Number.isSafeInteger(n)&&n>=0))
   if(k==='perigee.loose.v1')check(Array.isArray(data.items)&&data.items.every(v=>obj(v)&&[v.x,v.y,v.z,v.kind].every(Number.isFinite)))
   if(k==='perigee.pack.v1')check(obj(data.goods)&&Number.isSafeInteger(data.logs)&&data.logs>=0&&(!data.drops||Array.isArray(data.drops)))
   if(k==='perigee.raftMotion.v1')check(Object.values(data).every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)))
  }
  check(!f.water||Array.isArray(f.water)&&f.water.length===8)
  return {streams:survey(f.streams),name:clean(f.name),entries:f.entries,runtime:f.runtime,water:f.water?.map(decode)||null}
 }
 // Materialize the text overlay at snapshot boundaries, not on every
 // swing. Freeze the string before an asynchronous IndexedDB write.
 let journal
 // Edits are only ever added to the end, or the list is replaced. Extend
 // the previous text by the new edits instead of writing every edit again.
 let text=null,list,size=0,tail
 function flushJournal(){
  if(!journal)return
  const n=journal.length
  if(text!=null&&journal===list&&n>=size&&size&&journal[size-1]===tail&&entries['pg10:solo']===text){
   if(n>size)text=text.slice(0,-1)+','+JSON.stringify(journal.slice(size)).slice(1)
  }else text=JSON.stringify(journal)
  entries['pg10:solo']=text
  list=journal;size=n;tail=journal[n-1];journal=null
 }
 // The world list shows how many edits and pets a world holds. Read each
 // text once, not on every save.
 const counted=new Map()
 function tally(key,value,count){
  const known=counted.get(key)
  if(known&&known.value===value)return known.n
  const n=key==='pg10:solo'&&value===text?size:count(JSON.parse(value))
  counted.set(key,{value,n});return n
 }
 let db,current,change,entries,queue,active=true
 // The player's own settings (settings.js) outlive the world they were made in.
 const choices=env.choices||env.playerSettings?.forWorld()
 const read=(type,key)=>{try{return env[type].getItem(key)}catch{return null}}
 function select(id){
  let linked=false
  for(const t of ['sessionStorage','localStorage'])try{env[t].setItem(pointer,id);linked=true}catch{}
  if(!linked)throw Error('Browser storage is blocked. Allow site data to switch worlds.')
 }
 // The planets of the World builder lie on a shelf of their own (`env.apart`),
 // so a page that knows nothing of them never meets one. Each has one place on
 // it, `apart.id`, named by its settings.
 const first=env.apart?.id||'first'
 const summary=w=>({id:w.id,name:w.name,updated:w.updated,revision:w.revision,edits:tally('pg10:solo',w.entries['pg10:solo']||'[]',a=>a.length),pets:tally('perigee.bonds.v1',w.entries['perigee.bonds.v1']||'{}',a=>a?.pets?.length||0)})
 const markId=id=>'checkpoint:'+id
 const storageKey=id=>id.startsWith('checkpoint:')?'perigee.lastSave.'+id.slice(11):prefix+id
 function local(id){
  const row=read('localStorage',storageKey(id))
  if(!row)return null
  const w=JSON.parse(row)
  if(w.water)w.water=w.water.map(decode)
  return w
 }
 function get(store,id){
  if(!db){
   if(id)return local(id)
   const list=[],ls=env.localStorage
   for(let i=0;i<ls.length;i++){
    const k=ls.key(i)
    if(k.startsWith(prefix))list.push(summary(local(k.slice(prefix.length))))
   }
   return list
  }
  return new Promise((resolve,reject)=>{
   const data=db.transaction(store).objectStore(store),q=id?data.get(id):data.getAll()
   q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)
  })
 }
 const conflict=()=>Error('Another tab saved this world. Use Save as to keep your version.')
 function write(row,mark=false){
  const w={...row,revision:row.revision+1,updated:Date.now()}
  if(mark)w.checkpointAt=w.updated
  const info=summary(w)
  if(!db){
   if((local(w.id)?.revision||0)!==row.revision)throw conflict()
   const packed=JSON.stringify({...w,water:w.water?.map(encode)||null})
   const ls=env.localStorage,backup=storageKey(markId(w.id)),last=mark?ls.getItem(backup):null
   if(mark)ls.setItem(backup,packed)
   try{ls.setItem(prefix+w.id,packed)}catch(e){
    if(mark){if(last==null)ls.removeItem(backup);else ls.setItem(backup,last)}
    throw e
   }
   return w
  }
  return new Promise((resolve,reject)=>{
   const tx=db.transaction(['data','list'],'readwrite'),store=tx.objectStore('data'),list=tx.objectStore('list')
   let error
   const q=list.get(w.id)
   q.onsuccess=()=>{
    if((q.result?.revision||0)!==row.revision){error=conflict();tx.abort();return}
    store.put(w);list.put(info)
    if(mark)store.put({...w,id:markId(w.id)})
   }
   tx.oncomplete=()=>resolve(w)
   tx.onabort=()=>reject(error||tx.error||Error('Storage unavailable'))
  })
 }
 async function connect(){
  if(env.indexedDB&&!db){
   db=await new Promise((resolve,reject)=>{
    const req=env.indexedDB.open(env.apart?.shelf||'Perigee.worlds',1)
    req.onupgradeneeded=()=>{for(const s of ['data','list'])req.result.createObjectStore(s,{keyPath:'id'})}
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)
   }).catch(()=>null)
  }
 }
 async function open(){
  await connect()
  const id=read('sessionStorage',pointer)||read('localStorage',pointer)
  current=await get('data',id||first)||await get('data',first)
  if(!current){
   const legacy={}
   for(const k of names){const v=read('localStorage',k);if(v!=null)legacy[k]=v}
   const initial={id:first,revision:0,name:env.apart?.name||'Pinecrest',entries:legacy,streams:legacy['pg10:solo']||legacy['perigee.flight13']||legacy['perigee.raftMotion.v1']?0:1,runtime:null,water:null}
   // Rivers move with the years only in worlds that start out that way.
   if(initial.streams)initial.entries['perigee.rivers']=initial.entries['perigee.land']='1'
   try{current=await write(initial)}catch{current=await get('data',first)||initial}
  }
  settle()
 }
 function settle(){
  const pilot=current.runtime?.player
  if(pilot&&!pilot.trip)current=mount(current,pilot.body)
  if(current.groundId===1&&current.streams!==cratered(current)){
   current={...current,streams:cratered(current)}
   // The remembered height belongs to the older ground.
   if(current.runtime?.player){current.runtime={...current.runtime,player:{...current.runtime.player}};delete current.runtime.player.feet}
  }
  entries={...current.entries}
  choices?.fill(entries,env.place||current.id)
  try{select(current.id)}catch{}
 }
 // Open a newer copy of this world from another device. Progress here that
 // was never sent (its revision moved past `sent`) is kept as its own world.
 async function adopt(id,data,sent){
  const row=await get('data',id)
  if(row&&row.revision!==sent){
   const spare=id+'-device',old=await get('data',spare)
   await write({...row,id:spare,name:clean(row.name).slice(0,34)+' (this device)',revision:old?.revision||0})
  }
  current=await write({runtime:null,water:null,...data,id,revision:row?.revision||0,checkpointAt:row?.checkpointAt})
  settle()
 }
 // Serialize writes per tab. The revision guard also protects against a
 // stale autosave from a second tab or a page restored from browser history.
 function enqueue(task){
  const run=queue?queue.then(task,task):Promise.resolve().then(task)
  queue=run
  run.then(clear,clear)
  function clear(){if(queue===run)queue=null}
  return run
 }
 function commit(snapshot,name,mark=false){
  // A restore point is written out in full.
  if(mark&&text!=null&&entries['pg10:solo']===text){journal??=list;text=null}
  flushJournal()
  const data={...snapshot,entries:{...entries}}
  return enqueue(async()=>current=await write({...current,...data,name:clean(name)||current.name},mark))
 }
 async function create(name,data){
  name=clean(name)
  if(!name)throw Error('Enter a world name.')
  const names=(await get('list')).map(w=>w.name.toLowerCase())
  let unique=name
  for(let n=2;names.includes(unique.toLowerCase());n++)unique=name.slice(0,42)+' ('+n+')'
  return write({id:uuid(),revision:0,name:unique,streams:data?0:1,entries:{},runtime:null,water:null,...data})
 }
 // Restore is followed by a full reload. Do not merge a newer in-memory
 // journal or the currently mounted planet into a checkpoint.
 function revert(){
  return enqueue(async()=>{
   const old=await get('data',markId(current.id))
   if(!old)throw Error('Use Save now to set a restore point first.')
   return current=await write({...old,id:current.id,name:current.name,revision:current.revision})
  })
 }
 function remove(id,revision){
  return enqueue(async()=>{
   if(!id||id===current?.id||id.startsWith('checkpoint:')||!revision)throw Error('Switch to another world first.')
   if(!db){
    if(local(id)?.revision!==revision)throw conflict()
    env.localStorage.removeItem(prefix+id);env.localStorage.removeItem(storageKey(markId(id)))
    return
   }
   await new Promise((resolve,reject)=>{
    const tx=db.transaction(['data','list'],'readwrite'),store=tx.objectStore('data'),list=tx.objectStore('list'),q=list.get(id)
    q.onsuccess=()=>{
     if(q.result?.revision!==revision){tx.abort();return}
     store.delete(id);store.delete(markId(id));list.delete(id)
    }
    tx.oncomplete=()=>resolve()
    tx.onabort=()=>reject(tx.error||conflict())
   })
  })
 }
 return {open,connect,get lasting(){return !!db},carry:()=>env.carry?.(),stays:key=>regional.includes(key),adopt,select,commit,create,revert,remove,portable,unpack,list:()=>get('list'),get current(){return current},get cratered(){return current?cratered(current):2},
  set onChange(fn){change=fn},set active(v){active=v},
  setJournal(list){if(active){journal=list;change?.()}},
  getItem(k){if(k==='pg10:solo')flushJournal();return keys.has(k)?entries[k]??null:read('localStorage',k)},
  setItem(k,v){
   if(!keys.has(k)){env.localStorage.setItem(k,v);return}
   choices?.wrote(k,v,env.place||current?.id)
   if(k==='pg10:solo')flushJournal()
   if(!active||entries[k]===String(v))return
   entries[k]=String(v);change?.()
  },snapshot(){flushJournal();return {...entries}}}
}

// A field session gets a new, memory-only world before the first engine
// script reads the edit journal. It never selects or migrates a save slot.
const planetShelf='Perigee.planets'
// The planets somebody has been to, for the World builder to list and forget.
async function openPlanets(env){
 const shelf=openWorldVault({crypto:env.crypto,localStorage:new Map(),indexedDB:env.indexedDB,apart:{shelf:planetShelf}})
 await shelf.connect()
 return shelf.lasting?{list:async()=>(await shelf.list()).filter(w=>!w.id.startsWith('checkpoint:')).sort((a,b)=>b.updated-a.updated),forget:w=>shelf.remove(w.id,w.revision)}:null
}
function fieldStorage(env){
 const data=new Map()
 for(const k of ['perigee.surface','perigee.quality1','perigee.steady']){
  try{const value=env.localStorage.getItem(k);if(value!=null)data.set(k,value)}catch{}
 }
 data.set('perigee.winter','off')
 data.set('pg.fps','off')
 // Landing on another world reloads the page. That one reload brings the
 // temporary world along, any other reload still starts it afresh.
 const luggage='perigee.carried'
 try{
  // A built world starts empty and leaves the luggage for the way home.
  const held=env.builtWorld?null:JSON.parse(env.sessionStorage.getItem(luggage))
  if(!env.builtWorld)env.sessionStorage.removeItem(luggage)
  if(held?.[0]===env.devWorld)for(const [k,v] of held[1])data.set(k,v)
 }catch{}
 function carry(){
  if(env.builtWorld)return
  const rows=[...data],put=()=>env.sessionStorage.setItem(luggage,JSON.stringify([env.devWorld,rows]))
  try{put()}catch(e){
   // Too much for this tab. Leave the water behind rather than the player.
   for(const row of rows)if(row[0].startsWith('perigee.file.'))row[1]=JSON.stringify({...JSON.parse(row[1]),water:null})
   put()
  }
 }
 const localStorage={getItem:k=>data.get(k)??null,removeItem:k=>data.delete(k),setItem:(k,v)=>data.set(k,String(v)),
  key:i=>Array.from(data.keys())[i],get length(){return data.size}}
 // A test world sets its own rules, but the picture is still this player's.
 const choices=env.playerSettings?.forWorld(['perigee.winter','pg.fps',...env.playerSettings.rules])
 // A planet from the World builder is kept, on its own shelf. One that a game
 // plays on starts afresh like any world of a game.
 const kept=env.builtWorld&&!new URLSearchParams(env.location?.search).get('game')
 return {localStorage,crypto:env.crypto,carry,choices,...kept&&{indexedDB:env.indexedDB,apart:{shelf:planetShelf,id:planetMaker.idOf(env.builtWorld),name:env.builtWorld.name}}}
}
if(typeof document!=='undefined'){
 globalThis.fieldSession=new URLSearchParams(location.search).get('sandbox')||''
 // A simulation of a real event has a world of its own too. What a storm
 // tears down there never touches a save.
 globalThis.simWorld=!globalThis.fieldSession&&new URLSearchParams(location.search).get('sim')||''
 // So does a game that calls forces of nature (game-check.js, ownWorld).
 globalThis.ownWorld=!!globalThis.simWorld||!globalThis.fieldSession&&new URLSearchParams(location.search).get('world')==='own'
 // Such a game may ask for an empty land in place of the Earth (source/blank.h).
 globalThis.blankLand=globalThis.ownWorld&&!globalThis.simWorld?Math.max(0,['','grass','sand','snow','rock','sea'].indexOf(new URLSearchParams(location.search).get('blank')||'')):0
 // Its middle, in degrees: the point midX, midY there.
 globalThis.blankMiddle=[33.31+144000/6371000*180/Math.PI,-111.7462+208000/(6371000*Math.cos(33.31*Math.PI/180))*180/Math.PI]
 globalThis.devWorld=!globalThis.fieldSession&&(new URLSearchParams(location.search).get('dev')==='1'||globalThis.ownWorld)
 globalThis.worldVault=openWorldVault(globalThis.fieldSession||globalThis.devWorld?fieldStorage(globalThis):globalThis)
 ;(async()=>{
  let slow,failed=false
  try{
   await (globalThis.account?.open()??worldVault.open())
   // A simulation can stand on the Moon. Its ground is there from the start.
   if(globalThis.simWorld&&new URLSearchParams(location.search).get('on')==='moon')worldVault.current.groundId=1
   globalThis.groundId=worldVault.current.groundId||0
   if(globalThis.builtWorld){
    document.getElementById('phase').textContent='Shaping '+builtWorld.name
    await new Promise(ok=>setTimeout(ok,30))
    builtWorld.maps=planetMaker.maps(builtWorld);builtWorld.spot=planetMaker.spot(builtWorld.maps)
   }
   const files=document.getElementById('gameFiles').content.querySelectorAll('script')
   const detail=document.getElementById('stepInfo'),retry=document.getElementById('retry')
   let loaded=0
   function progress(){
    clearTimeout(slow)
    if(failed||typeof earthBoot!=='undefined'&&earthBoot.stopped)return
    retry.hidden=true
    detail.textContent='Loading game scripts · '+loaded+' / '+files.length
    // A slow script can still finish. Offer a retry without cancelling startup.
    if(loaded===files.length)return
    slow=setTimeout(()=>{
     detail.textContent+=' · Waiting for '+files[loaded].getAttribute('src').split('?')[0]
     retry.hidden=false
     retry.onclick=()=>location.reload()
    },22000)
   }
   progress()
   await Promise.all([...files].map(file=>new Promise((ok,fail)=>{
    const tag=document.createElement('script')
    tag.async=false;tag.src=file.getAttribute('src')
    tag.onload=()=>{loaded++;progress();ok()}
    tag.onerror=()=>fail(Error('Could not load '+tag.getAttribute('src')))
    document.head.append(tag)
   })))
   document.dispatchEvent(new Event('perigeeready'))
  }catch(e){
   failed=true
   clearTimeout(slow)
   // Right after a release a file can be missing for a moment.
   if(/^Could not load/.test(e.message)&&globalThis.lateFiles?.())return
   document.getElementById('phase').textContent='Could not open your world'
   document.getElementById('stepInfo').textContent=e.message
   const button=document.getElementById('retry');button.hidden=false;button.onclick=()=>location.reload()
  }
 })()
}
