{
 const ok=(v,m)=>{if(!v)throw new Error(m)}
 let q=initial()
 q.auto=true;step(q,396,{})
 ok(q.landed,'landing')
 exitShip(q)
 const station=surfaceDelta(q,q.ship.lat,q.ship.lon)
 ok(station[2]>4.6&&station[2]<7&&facingShip(q),'ship position')
 q.yaw+=Math.PI;ok(!facingShip(q),'leave the ship behind')
 const start={lat:q.lat,lon:q.lon}
 step(q,2,{forward:1,boost:true})
 const d=surfaceDelta(q,start.lat,start.lon)[2]
 ok(Math.abs(q.v-11)<.01&&d>20&&d<22.1,'run')
 step(q,1,{forward:1,boost:true,quick:true})
 ok(Math.abs(q.v-16)<.01,'sprint')
 q.jv=9.3;step(q,.5,{});ok(Math.abs(q.jump-(9.3*.5-localGravity(0)*.125))<.001,'jump')
 step(q,1,{});ok(q.jump>2&&q.jv<0,'descending')
 step(q,.5,{});ok(q.jump===0,'feet')
 board(q)
 for(const id of [2,5,9,3551512,3551513,1,0]){
  ok(depart(q,id),'depart '+id)
  let p=driveView(q,view(q)),t=q.time
  while(q.trip&&q.time-t<26){
   step(q,1/60,{})
   let n=driveView(q,view(q))
   ok(n.sky.flat().every(Number.isFinite)&&dot(n.sky[2],p.sky[2])>.998,'sky discontinuity '+id+' '+(q.time-t))
   p=n
  }
  ok(q.body===id&&!q.trip&&Math.abs(q.h-START)<1,'arrive')
  if(id===2){q.auto=true;step(q,400,{});exitShip(q);ok(q.walk,'mars surface');board(q)}
  console.log('Verified arrival at',titleOf(id))
 }
}
