// Pilot snapshots expire. Edits are replayed in server order within the room.
const key=/^[a-f0-9]{32}$/
// The full-size city went live in build 241. Older edits decide where it
// stands in an older room.
const cityOpened=Date.UTC(2026,11,23,10,45)
// The five towns, build 296. Older edits decide whether they take their first
// site in the public world.
const townsOpened=Date.UTC(2026,11,24,0,2)
// Tamarack Hollow. Must match the time its build went live.
const hollowOpened=Date.UTC(2026,11,24,6,35)
const response=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
export async function sync(req,db,now=Date.now(),preview=false){
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return response({},405)
 if(!preview&&req.headers.get('sec-fetch-site')==='cross-site')return response({},403)
 const raw=await req.text()
 if(raw.length>565536)return response({},413)
 let msg
 try{msg=JSON.parse(raw)}catch{return response({},400)}
 if(!msg||!key.test(msg.room)||!key.test(msg.pilot))return response({},400)
 const flow=msg.flow,frame=flow?.frame
 if(raw.length-(typeof frame?.payload==='string'?frame.payload.length:0)>65536)return response({},413)
 if(flow&&((flow.tag!==''&&!key.test(flow.tag))||frame&&(!key.test(frame.tag)||typeof frame.payload!=='string'||
    frame.payload.length>500000||!/^[A-Za-z0-9+/]+={0,2}$/.test(frame.payload)||frame.after!==msg.after||frame.events!==msg.eventCursor)))return response({},400)
 const {room,pilot,state,leave}=msg
 const sql=(q,...values)=>db.prepare(q).bind(...values)
 if(leave){
  await sql('DELETE FROM pilots WHERE room=? AND pilot=?',room,pilot).run()
  await sql("DELETE FROM pilots WHERE room=? AND pilot='owner' AND state=?",room+':flow',pilot).run()
  return response({left:true})
 }
 if(!Array.isArray(state)||state.length!==17||state.some(n=>!Number.isFinite(n)||Math.abs(n)>1e13))return response({},400)
 // Keep the 17-value flight packet compatible with earlier clients.
 const pets=msg.pets??[]
 if(!Array.isArray(pets)||pets.length>256)return response({},400)
 for(const row of pets){
  if(!Array.isArray(row)||(row.length!==9&&row.length!==10))return response({},400)
  if(row.length===10&&(!Number.isInteger(row[9])||row[9]<0||row[9]>=56))return response({},400)
  const [id,type,k,name,color,x,y,a,motion]=row
  if(!Number.isInteger(id)||id<=0||id>4294967295||!Number.isInteger(type)||type<0||type>143||
     !Number.isInteger(color)||color<0||color>5||typeof name!=='string'||name.length>24||
     ![k,x,y,a,motion].every(Number.isFinite)||k<=0||k>4||Math.abs(x)>20000000||Math.abs(y)>20000000||
     Math.abs(a)>1e7||motion<0||motion>1)return response({},400)
 }
 const herd=msg.herd??[]
 if(!Array.isArray(herd)||![0,2,101,301,501].includes(herd.length)||(herd.length===2&&![100,300,500].includes(herd[1]))||
    herd.some((v,i)=>!Number.isInteger(v)||(i?v<0||v>4294967295:v< -1||v>143)))return response({},400)
 // The optional close-range stream follows the legacy pilot snapshot.
 const kit=msg.kit,poses=msg.poses||[]
 if(kit&&(!Array.isArray(kit)||kit.length!==6||kit.some(v=>!Number.isFinite(v)||Math.abs(v)>100)))return response({},400)
 if(!Array.isArray(poses)||poses.length>72||poses.some(p=>!Array.isArray(p)||p.length!==8||
     !Number.isInteger(p[0])||p[0]<1||p[0]>4294967295||p.some(v=>!Number.isFinite(v))||
     Math.max(Math.abs(p[1]),Math.abs(p[2]))>30000000||p.slice(3).some(v=>Math.abs(v)>1e7)))return response({},400)
 const motion=msg.motion
 if(motion!==undefined&&(!Array.isArray(motion)||motion.length!==5||
    motion.some(n=>!Number.isFinite(n)||Math.abs(n)>4000000)||
    ![0,1,2].includes(motion[3])||motion[4]<0||motion[4]>1))return response({},400)
 const snapshot=kit?[...state,pets,herd,kit,poses]:herd.length?[...state,pets,herd]:pets.length?[...state,pets]:state
 const rover=msg.rover
 // 2 is a road or water vehicle, 5 the submarine. The propeller and wheel
 // angle (9) of an older page grows with the distance travelled.
 const vehicle=(v,place)=>Array.isArray(v)&&v.length===27&&v.every((n,i)=>Number.isFinite(n)&&
  Math.abs(n)<=(place&&(i===1||i===2)?3e7:place&&i===3?2e4:i===5||i===9?1e7:i===14?1000:100))
 if(rover!==undefined&&(!kit||state[5]!==2||!vehicle(rover)||![2,5].includes(rover[0])||rover[4]!==1))return response({},400)
 // Vehicles this pilot left standing: an id, their state and the pose.
 const cars=msg.cars??[]
 if(!Array.isArray(cars)||cars.length>8||cars.some(c=>!Array.isArray(c)||c.length!==3||
    !Number.isInteger(c[0])||c[0]<1||c[0]>4294967295||!Number.isInteger(c[1])||c[1]<0||c[1]>15||
    !vehicle(c[2],true)||c[2][0]!==2||c[2][4]!==-1))return response({},400)
 // How the body is held: crouching, swimming, in the saddle (with the animal
 // and its size), flying, seated or climbing.
 const stance=msg.stance
 if(stance!==undefined&&(!Array.isArray(stance)||stance.length!==6||!Number.isInteger(stance[0])||stance[0]<1||stance[0]>6||
    !Number.isInteger(stance[5])||stance[5]<0||stance[5]>4294967295||
    stance[0]===3&&(!Number.isInteger(stance[3])||stance[3]<0||stance[3]>143)||
    stance.some((n,i)=>!Number.isFinite(n)||i<5&&Math.abs(n)>143)))return response({},400)
 // The way since the last few requests, for an even walk on other screens: the
 // pilot's own clock, then rows of age, place in mm, height, lift, heading,
 // speed, kind, and pairs of slot and value for the body (public/crew-motion.js).
 const path=msg.path
 let size=0
 if(path!==undefined&&(!Array.isArray(path)||path.length<2||path.length>21||!Number.isFinite(path[0])||path[0]<0||path[0]>1e13||
    path.slice(1).some(r=>!Array.isArray(r)||r.length<8||(size+=r.length)>2600||r.some(v=>!Number.isFinite(v)||Math.abs(v)>1e11)||
     r[0]<0||r[0]>4000||![0,1,2,3].includes(r[7])||r.length>8&&(r.length%2===0||r[8]!==1||
      r.some((v,i)=>i>8&&(i%2?!Number.isInteger(v)||v<0||v>119:Math.abs(v)>1e7))))))return response({},400)
 // Wood in the hands: which pieces of the world it is, then the pieces as they
 // lie in the arms, measured from the feet.
 const load=msg.load
 if(load!==undefined&&(!Array.isArray(load)||load.length!==2||!Array.isArray(load[0])||load[0].length>12||
    load[0].some(id=>!Array.isArray(id)||id.length!==2||id.some(n=>!Number.isSafeInteger(n)||Math.abs(n)>2400000000))||
    !Array.isArray(load[1])||!load[1].length||load[1].length>12||
    load[1].some(r=>!Array.isArray(r)||r.length!==16||r.some((v,i)=>!Number.isFinite(v)||Math.abs(v)>(i<6?60:1e8)))))return response({},400)
 // What this pilot has marked: a number, the world, the place, the kind of thing
 // and which animal. Kinds are single words, so nobody can write to others here.
 const marks=msg.marks
 if(marks!==undefined&&(!Array.isArray(marks)||!marks.length||marks.length>5||marks.some(r=>!Array.isArray(r)||r.length!==7||
    !Number.isInteger(r[0])||r[0]<1||r[0]>60000||!Number.isSafeInteger(r[1])||r[1]<0||
    r.slice(2,5).some(v=>!Number.isFinite(v)||Math.abs(v)>3e7)||typeof r[5]!=='string'||!/^[a-z]{2,12}$/.test(r[5])||
    !Number.isInteger(r[6])||r[6]<-1||r[6]>143)))return response({},400)
 // What a character made in the creator looks like: ten colours, then sizes and
 // the numbers of haircuts, hats and so on (`pack` in public/characters.js).
 const toon=msg.toon
 if(toon!==undefined&&(!Array.isArray(toon)||toon.length!==29||
    toon.some((v,i)=>i<10?!Number.isInteger(v)||v<0||v>0xffffff:!Number.isFinite(v)||v<0||v>20)))return response({},400)
 const more=kit?[motion,rover,cars.length?cars:undefined,stance,path,load,marks,toon]:[]
 while(more.length&&more.at(-1)===undefined)more.pop()
 snapshot.push(...more.map(v=>v??null))
 const seen=Number(msg.seen)&0x7ffffff
 const actions=[
  sql('INSERT INTO pilots(room,pilot,stamp,state) VALUES(?,?,?,?) ON CONFLICT(room,pilot) DO UPDATE SET stamp=excluded.stamp,state=excluded.state',room,pilot,now,JSON.stringify(snapshot)),
  sql('SELECT pilot,stamp,state FROM pilots WHERE room=? AND stamp>? ORDER BY stamp DESC LIMIT 12',room,now-7500)
 ]
 // Keep clock and forecast independent. A weather edit must never
 // rewind a friend's clock. Room seeds cannot overwrite a live room.
 let conditions=-1
 if(msg.environment){
  const e=msg.environment
  if(!Array.isArray(e.clock)||e.clock.length!==3||!Array.isArray(e.sky)||e.sky.length!==5)return response({},400)
  const [utc,speed,live]=e.clock,[kind,level,x,y,bearing]=e.sky
  if(!Number.isFinite(utc)||utc<Date.UTC(1900,0,1)||utc>=Date.UTC(2101,0,1)||![0,1,2,4,60,600,3600].includes(speed)||typeof live!=='boolean'||
     !Number.isInteger(kind)||kind<0||kind>8||!Number.isInteger(level)||level<1||level>5||
     ![x,y,bearing].every(Number.isFinite)||Math.max(Math.abs(x),Math.abs(y))>30000000||Math.abs(bearing)>10)return response({},400)
  // One namespaced row per setting, using the existing room snapshot store.
  // Refresh the expiry timestamp, retaining the original reference instant.
  // Every player polls several times a second, so only write when it is due.
  // Creatures live by a clock that runs up to 4 times as fast. The room keeps
  // how far it is ahead, so everyone's Titans agree. A room that starts, or
  // starts again after a break, goes on from the pilot who opens it.
  const pace=v=>v>1?Math.min(v,4):1
  let lead=Number.isFinite(e.lead)&&e.lead>0&&e.lead<1e9?e.lead:0
  if(e.clockEdit===true){
   const row=(await db.batch([sql('SELECT state FROM pilots WHERE room=? AND pilot=? AND stamp>=?',room+':environment','clock',now-60000)]))[0].results[0]
   const old=row&&JSON.parse(row.state)
   if(old)lead=(old[4]||0)+Math.max(0,now-old[3])/1000*(pace(old[1])-1)
  }
  for(const k of ['clock','sky']){
   // Nobody leaves the others behind: a shared clock goes up to 4 times.
   const v=k==='clock'?live?[now,1,true]:[utc,Math.min(speed,4),live]:e[k]
   actions.push(sql('INSERT INTO pilots(room,pilot,stamp,state) VALUES(?,?,?,?) ON CONFLICT(room,pilot) DO UPDATE SET stamp=excluded.stamp,state=CASE WHEN ? OR pilots.stamp<? THEN excluded.state ELSE pilots.state END WHERE ? OR pilots.stamp<?',room+':environment',k,now,JSON.stringify(k==='clock'?[...v,now,lead]:[...v,now]),e[k+'Edit']===true?1:0,now-60000,e[k+'Edit']===true?1:0,now-15000))
  }
  for(const k of ['calm','dayLock'])if(typeof e[k]==='boolean'){
   actions.push(sql('INSERT INTO pilots(room,pilot,stamp,state) VALUES(?,?,?,?) ON CONFLICT(room,pilot) DO UPDATE SET stamp=excluded.stamp,state=CASE WHEN ? OR pilots.stamp<? THEN excluded.state ELSE pilots.state END WHERE ? OR pilots.stamp<?',room+':environment',k,now,JSON.stringify(e[k]),e[k+'Edit']===true?1:0,now-60000,e[k+'Edit']===true?1:0,now-15000))
  }
  if(typeof e.festive==='boolean'){
   actions.push(sql('INSERT INTO pilots(room,pilot,stamp,state) VALUES(?,?,?,?) ON CONFLICT(room,pilot) DO UPDATE SET stamp=excluded.stamp,state=CASE WHEN ? OR pilots.stamp<? THEN excluded.state ELSE pilots.state END WHERE ? OR pilots.stamp<?',room+':environment','festive',now,JSON.stringify(e.festive),e.seasonEdit===true?1:0,now-60000,e.seasonEdit===true?1:0,now-15000))
  }
  conditions=actions.length
  actions.push(sql('SELECT pilot,state FROM pilots WHERE room=?',room+':environment'))
 }
 if(seen)actions.push(sql('INSERT INTO surveys(room,sightings,stamp) VALUES(?,?,?) ON CONFLICT(room) DO UPDATE SET sightings=surveys.sightings|excluded.sightings,stamp=excluded.stamp',room,seen,now))
 actions.push(sql('SELECT sightings FROM surveys WHERE room=? AND stamp>?',room,now-86400000))
 const baseSurvey=actions.length-1
 // Use additional 27-bit pages so previous room inventories stay valid.
 const wild=msg.wild??[]
 if(!Array.isArray(wild)||wild.length>117||wild.some(n=>!Number.isInteger(n)||n<27||n>143))return response({},400)
 for(let page=1;page<=5;page++){
  let flags=0
  for(const n of wild)if(Math.floor(n/27)===page)flags|=1<<(n%27)
  if(flags)actions.push(sql('INSERT INTO surveys(room,sightings,stamp) VALUES(?,?,?) ON CONFLICT(room) DO UPDATE SET sightings=surveys.sightings|excluded.sightings,stamp=excluded.stamp',room+':'+page,flags,now))
 }
 actions.push(sql('SELECT room,sightings FROM surveys WHERE room IN (?,?,?,?,?) AND stamp>?',...[1,2,3,4,5].map(p=>room+':'+p),now-86400000))
 const survey=actions.length-1
 const {after,author,edits=[]}=msg
 if(after!==undefined){
  if(!Number.isSafeInteger(after)||after<0||!key.test(author)||!Array.isArray(edits)||edits.length>24)return response({},400)
  for(const edit of edits){
   if(!Array.isArray(edit)||!key.test(edit[0]))return response({},400)
   const [id,x,y,z,m]=edit
   if(edit.length===2&&key.test(x)){
    actions.push(sql("INSERT OR IGNORE INTO terrain(room,author,token,op,cost) SELECT ?,?,?,?,0 WHERE EXISTS(SELECT 1 FROM terrain WHERE room=? AND author=? AND token=?)",room,author,id,JSON.stringify(edit),room,author,x))
   }else{
    const plow=m===19&&[x,y,z].every(Number.isSafeInteger)&&Math.abs(x)<=30000000&&Math.abs(y)<=16000000&&z>=-51200001&&z<=230400255
    const brush=Number.isInteger(m)&&m>=20&&m<=31
    const timber=m===61||m===62||m===63||m===232||m===233
    const torch=m===60
    const laser=[29,33,34,43].includes(m)&&z>=1000000&&z<31000000
    const tunnel=m===33||m===34||m===35||m===39
    const scoop=m===38&&(z===35||z===50)||m===37&&z===0||m===36&&z>=0&&z<=3||m===32&&(Math.abs(z)===35||Math.abs(z)===50)
    const cut=Number.isInteger(m)&&m>=64&&m<232&&(m-64)%12!==11&&(m<124||m>=160)
    const remove=m===235&&[x,y].every(Number.isSafeInteger)&&Array.isArray(z)&&z.every(Number.isSafeInteger)&&(
     z.length===1&&([0,4].includes(z[0])&&Math.max(Math.abs(x),Math.abs(y))<=2400000000||
      z[0]===1&&x>=0&&x<=65535&&y>=0&&y<=65535||[2,3,8].includes(z[0])&&Math.abs(x)<=30000000&&Math.abs(y)<=16000000)||
   z.length===2&&z[0]===7&&(z[1]===0||z[1]===1)&&Math.max(Math.abs(x),Math.abs(y))<=10000000||
     z.length===3&&z[0]===1&&x>=0&&x<=65535&&y>=0&&y<=65535&&Math.abs(z[1])<=2400000000&&Math.abs(z[2])<=1600000000||
    z.length===3&&z[0]===6&&[x,y,z[1],z[2]].every(n=>Math.abs(n)<=2400000000)||
   z.length===2&&z[0]===5&&z[1]>=-1500&&z[1]<=4000&&Math.abs(x)<=30000000&&Math.abs(y)<=16000000)
    const join=m===234&&Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&Math.abs(x)<=2400000000&&Math.abs(y)<=2400000000&&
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
    if(edit.length!==5||!remove&&!join&&!plow&&(![x,y,z].every(Number.isSafeInteger)||(timber?(Math.abs(x)>(m===61||m===233?1230000000000:2400000000)||Math.abs(y)>(m===233?615000000000:2400000000)||
      (m===232?(z< -1||z>2046):m===61?(z<0||x-Math.floor(x/512)*512<18):m===62?(z<1||z>5):Math.abs(z)>15000000000000)):torch?(Math.abs(x)>2400000000||Math.abs(y)>2400000000||Math.abs(z)>42000000000000):Math.abs(x)>30000000||Math.abs(y)>(m===39?15000000:16000000)||(!laser&&tunnel?(z< -637100000||z>900000):laser?false:brush?(z< -200000||z>400000):(z< -1500||z>4000||!scoop&&!cut&&![0,1,2,3,4,5,8,9,10,11,12,13,14,40,41,42,50,51,52,53,54,55,56,57,58,59].includes(m))))))return response({},400)
    const cost=m===8?69:m>=40&&m<=42?8:1
    actions.push(sql("INSERT OR IGNORE INTO terrain(room,author,token,op,cost,stamp) VALUES(?,?,?,?,?,?)",room,author,id,JSON.stringify(edit),cost,now))
   }
  }
  actions.push(sql("SELECT seq,op,stamp FROM terrain WHERE room=? AND seq>? ORDER BY seq LIMIT 512",room,after))
  if(edits.length)actions.push(sql("SELECT token FROM terrain WHERE room=? AND token IN ("+edits.map(()=>"?").join(",")+")",room,...edits.map(e=>e[0])))
 }
 // A separate, short-lived ordered room stream. Replaying a request after
 // losing a response cannot duplicate a hit, a reward or a throw.
 const editAck=actions.length-1
 let eventRead=-1
 if(msg.eventCursor!==undefined){
  const {eventCursor,events}=msg
  if(!Number.isSafeInteger(eventCursor)||eventCursor<0||!Array.isArray(events)||events.length>12)return response({},400)
  const stream=room+':action'
  for(const record of events){
   if(!Array.isArray(record)||record.length!==2||!key.test(record[0]))return response({},400)
   const [id,a]=record
   if(!Array.isArray(a)||!Number.isInteger(a[0])||(a.length!==[7,11,6,4,7,7,4,2,5,6,15,2,3,2,7][a[0]]&&!(a[0]===0&&a.length===8&&Number.isInteger(a[7])&&a[7]>=0&&a[7]<=5)&&!(a[0]===2&&(a.length===14||a.length===16&&Math.abs(a[14])<=Math.PI&&Number.isInteger(a[15])&&a[15]>=0&&a[15]<=8)&&a[6]===0&&(a[7]===0||a[7]===3||a[7]===2&&a[1]===0)&&a.slice(8,14).every(v=>Math.abs(v)<=3))&&!(a[0]===2&&a.length===8&&Number.isInteger(a[6])&&a[6]>=0&&a[6]<=6&&a[7]===1)&&!(a[0]===1&&(a.length===12||a.length===13&&a[12]===1||a.length===14&&a[13]===1&&[0,1].includes(a[12]))&&a[11]>=.18&&a[11]<=3.6))||a.some(v=>!Number.isFinite(v)||Math.abs(v)>4294967295))return response({},400)
   if(a[0]===0&&(!Number.isInteger(a[1])||Math.abs(a[1])>110000000||![0,1,2,3,4,5,6].includes(a[2])||Math.max(Math.abs(a[3]),Math.abs(a[4]))>30000000||Math.abs(a[5])>20000||Math.abs(a[6])>1))return response({},400)
   if(a[0]===4&&(!Number.isSafeInteger(a[1])||a[1]<70000000||a[1]>=100000000||Math.max(Math.abs(a[2]),Math.abs(a[3]))>30000000||a[4]<.8||a[4]>1.3||Math.abs(a[5])>1000||![0,1,2,3,4,5].includes(a[6])))return response({},400)
   if(a[0]===10&&(![0,3,4,5,6].includes(a[1])||!Number.isInteger(a[2])||a[2]<(a[1]?0:1)||
      !Number.isInteger(a[3])||a[3]<0||a[3]>143||Math.max(Math.abs(a[4]),Math.abs(a[5]))>30000000||
      Math.abs(a[6])>20000||a[7]<=0||a[7]>12||Math.abs(a[8])>10000||Math.hypot(a[9],a[10])>23||
      a[11]<0||a[11]>11||![0,1].includes(a[12])))return response({},400)
   // Taking a standing vehicle, turning a village door and picking a crop.
   if(a[0]===11&&(!Number.isInteger(a[1])||a[1]<1))return response({},400)
   if(a[0]===12&&(!Number.isInteger(a[1])||a[1]<0||a[1]>4095||![-1,0,1].includes(a[2])))return response({},400)
   if(a[0]===13&&(!Number.isInteger(a[1])||a[1]<0))return response({},400)
   // A Titan's errand: which one, what it does, where and against whom.
   if(a[0]===14&&(!Number.isInteger(a[1])||a[1]<0||a[1]>110000000||!Number.isInteger(a[2])||a[2]<0||a[2]>13||
     Math.max(Math.abs(a[3]),Math.abs(a[4]))>30000000||Math.abs(a[5])>20000||
     !Number.isInteger(a[6])||a[6]<0||a[6]>110000000))return response({},400)
   if(a[0]===9&&(!Number.isInteger(a[1])||a[1]<0||a[1]>6||!Number.isInteger(a[2])||!Number.isInteger(a[3])||
     Math.abs(a[2])>30000000||Math.abs(a[3])>11000000||Math.abs(a[4])>7000000||!Number.isInteger(a[5])||
     ([1,2].includes(a[1])?a[5]<1||a[5]>3000:a[5]!==0)))return response({},400)
   if(a[0]===8&&(Math.max(Math.abs(a[1]),Math.abs(a[2]))>30000000||Math.abs(a[3])>50000000||![0,1].includes(a[4])))return response({},400)
   if(a[0]===7&&(!Number.isSafeInteger(a[1])||a[1]<0||a[1]>110000000))return response({},400)
   if(a[0]===6&&(!Number.isInteger(a[1])||a[1]<0||a[1]>5||Math.max(Math.abs(a[2]),Math.abs(a[3]))>30000000))return response({},400)
   if(a[0]===5&&(!Number.isInteger(a[1])||a[1]<-1||a[1]>143||Math.max(Math.abs(a[2]),Math.abs(a[3]))>30000000||Math.abs(a[4])>20000||Math.abs(a[5])>7||!Number.isInteger(a[6])||a[6]<1))return response({},400)
   if(a[0]===1&&(a[3]<1||a[3]>99||a[4]<0||a[4]>65535||a[5]<0||a[5]>65535||Math.abs(a[1])>30000000||Math.abs(a[2])>16000000||Math.hypot(a[1]-a[8],a[2]-a[9])>(a[3]>21?9:3.6)))return response({},400)
   if(a[0]===2&&(![0,3,4,5,6].includes(a[1])||!Number.isInteger(a[2])||a[2]<0||a[3]<0||a[3]>143))return response({},400)
   if(a[0]===3&&![0,1,2,3,4,5,6,7,8].includes(a[1]))return response({},400)
   actions.push(sql('INSERT OR IGNORE INTO terrain(room,author,token,op,cost,stamp) VALUES(?,?,?,?,0,?)',stream,pilot,id,JSON.stringify(a),now))
  }
  eventRead=actions.length
  actions.push(sql('SELECT seq,token,author,op,stamp FROM terrain WHERE room=? AND seq>? AND stamp>? ORDER BY seq LIMIT 128',stream,eventCursor,now-600000))
  if(events.length&&(eventCursor%7===0||Math.random()<.05))actions.push(sql('DELETE FROM terrain WHERE room=? AND stamp<?',stream,now-600000))
 }
 // Keep a single publisher while a pilot is present. Readers never
 // publish stale copies over the active host, even after tab suspension.
 let lease=-1
 if(flow){
  const scope=room+':flow'
  actions.push(sql("INSERT INTO pilots(room,pilot,stamp,state) VALUES(?,'owner',?,?) ON CONFLICT(room,pilot) DO UPDATE SET state=excluded.state,stamp=excluded.stamp WHERE pilots.state=excluded.state AND pilots.stamp<? OR pilots.stamp<?",scope,now,pilot,now-2000,now-7500))
  if(frame)actions.push(sql("INSERT OR REPLACE INTO pilots(room,pilot,stamp,state) SELECT ?,'water',?,? WHERE EXISTS(SELECT 1 FROM pilots WHERE room=? AND pilot='owner' AND state=?)",scope,now,JSON.stringify(frame),scope,pilot))
  lease=actions.length
  actions.push(sql("SELECT state FROM pilots WHERE room=? AND pilot='owner'",scope))
  actions.push(sql("SELECT state FROM pilots WHERE room=? AND pilot='water' AND stamp>? AND json_extract(state,'$.tag')<>? AND NOT EXISTS(SELECT 1 FROM pilots WHERE room=? AND pilot='owner' AND state=?)",scope,now-60000,flow.tag,scope,pilot))
 }
 const result=await db.batch(actions)
 const patch={}
 if(lease>=0){
  const data=result[lease+1].results[0]
  patch.flow={owner:result[lease].results[0].state,frame:data?JSON.parse(data.state):undefined}
 }
 if(eventRead>=0){
  const rows=result[eventRead].results
  patch.events=rows.map(e=>[e.token,e.author,e.stamp,JSON.parse(e.op)])
  patch.eventCursor=rows.at(-1)?.seq??msg.eventCursor
 }
 if(conditions>=0)patch.environment=Object.fromEntries(result[conditions].results.map(v=>[v.pilot,JSON.parse(v.state)]))
 if(after!==undefined){
  const events=result[survey+1+edits.length].results
  patch.edits=events.map(e=>JSON.parse(e.op));patch.cursor=events.at(-1)?.seq??after
  // Seen in stream order, so these are the first of the page.
  patch.early=events.filter(e=>e.stamp<cityOpened).length
  patch.prior=events.filter(e=>e.stamp<townsOpened).length
  patch.before=events.filter(e=>e.stamp<hollowOpened).length
  patch.recent=events.filter(e=>e.stamp>=now-1800).map(e=>JSON.parse(e.op)[0])
  patch.reject=edits.length?edits.map(e=>e[0]).filter(id=>!result[editAck].results.some(e=>e.token===id)):[]
 }
 if(Math.random()<.01)await db.batch([sql('DELETE FROM pilots WHERE stamp<?',now-60000),sql('DELETE FROM surveys WHERE stamp<?',now-86400000)])
 const all=[]
 for(const row of result[survey].results){
  const base=+row.room.slice(-1)*27
  for(let i=0;i<27;i++)if(row.sightings&(1<<i))all.push(base+i)
 }
 return response({now,wild:all,peers:result[1].results.filter(p=>p.pilot!==pilot).map(p=>({id:p.pilot,age:now-p.stamp,state:JSON.parse(p.state)})),seen:result[baseSurvey].results[0]?.sightings||0,...patch})
}
