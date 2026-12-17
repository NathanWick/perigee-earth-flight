{
 const verify=(x,m)=>{if(!x)throw new Error(m)}
 for(const fps of [12,30,60,144]){
  const q=home()
  verify(q.walk&&q.landed&&q.body===0&&q.h===0&&surfaceDelta(q,q.ship.lat,q.ship.lon)[2]<17,'spawn')
  board(q);takeoff(q)
  let h=0
  while(q.launch&&q.time<35){
   fly(q,1/fps,{})
   verify(q.h>=h&&q.v>=0&&Number.isFinite(q.v+q.h+q.pitch+q.yaw),'ascent')
   h=q.h
  }
  verify(!q.launch&&!q.landed&&Math.abs(q.h-START)<1,'assist')
  fly(q,12,{})
  verify(Math.abs(q.h-START)<1,'hold')
  const yaw=q.yaw
  fly(q,1,{turn:1,lift:1})
  verify(q.h>START+1000&&q.yaw>yaw+.25,'climb and turn')
  q.hold=true;fly(q,3,{})
  verify(q.v<1,'hover')
  const start=q.h
  fly(q,2,{lift:-1})
  verify(q.h<start-2000,'descend')
  q.auto=q.fast=true;fly(q,45,{})
  verify(q.landed&&q.h===0,'return')
  console.log('Earth, launch, orbit, manual, hover, land at',fps)
 }
}
