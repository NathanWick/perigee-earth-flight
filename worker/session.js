// Ephemeral rooms. Only a random room identifier and a bounded game snapshot
// are exchanged. No device, account, or profile data goes into multiplayer.
const key=/^[a-f0-9]{32}$/
const response=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
export async function sync(req,db,now=Date.now()){
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return response({},405)
 if(req.headers.get('sec-fetch-site')==='cross-site')return response({},403)
 const raw=await req.text()
 if(raw.length>1600)return response({},413)
 let msg
 try{msg=JSON.parse(raw)}catch{return response({},400)}
 if(!msg||!key.test(msg.room)||!key.test(msg.pilot))return response({},400)
 const {room,pilot,state,leave}=msg
 const sql=(q,...values)=>db.prepare(q).bind(...values)
 if(leave){
  await sql('DELETE FROM pilots WHERE room=? AND pilot=?',room,pilot).run()
  return response({left:true})
 }
 if(!Array.isArray(state)||state.length!==17||state.some(n=>!Number.isFinite(n)||Math.abs(n)>1e13))return response({},400)
 const seen=Number(msg.seen)&65535
 const actions=[
  sql('INSERT INTO pilots(room,pilot,stamp,state) VALUES(?,?,?,?) ON CONFLICT(room,pilot) DO UPDATE SET stamp=excluded.stamp,state=excluded.state',room,pilot,now,JSON.stringify(state)),
  sql('SELECT pilot,stamp,state FROM pilots WHERE room=? AND stamp>? ORDER BY stamp DESC LIMIT 12',room,now-7500)
 ]
 if(seen)actions.push(sql('INSERT INTO surveys(room,sightings,stamp) VALUES(?,?,?) ON CONFLICT(room) DO UPDATE SET sightings=surveys.sightings|excluded.sightings,stamp=excluded.stamp',room,seen,now))
 actions.push(sql('SELECT sightings FROM surveys WHERE room=? AND stamp>?',room,now-86400000))
 const result=await db.batch(actions)
 if(Math.random()<.01)await db.batch([sql('DELETE FROM pilots WHERE stamp<?',now-60000),sql('DELETE FROM surveys WHERE stamp<?',now-86400000)])
 return response({now,peers:result[1].results.filter(p=>p.pilot!==pilot).map(p=>({id:p.pilot,age:now-p.stamp,state:JSON.parse(p.state)})),seen:result.at(-1).results[0]?.sightings||0})
}
