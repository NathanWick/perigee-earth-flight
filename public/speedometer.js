// How fast the player really moves, beside the frame rate: the speed, and how
// many times real life it is. The world has the size of the real one, so the
// same trip at a natural pace would take that many times longer.
// One line per way of moving: the first that fits names the comparison. A new
// way to move only needs a line here. Speeds are m/s.
globalThis.speedometer=(()=>{
 const low=3000,space=100000
 const air=(height,near,name)=>height<low?[near,name]:height<space?[250,'a real airliner']:[7660,'the Space Station']
 const vehicles=[['sub',10,'a real submarine'],['ski',22,'a real jet ski'],['tractor',11,'a real tractor']]
 function compare(q){
  if(q.trip)return [11000,'a real Moon rocket']
  if(q.rover){
   const [,v,name]=vehicles.find(([k])=>q.rover[k])||[0,29,'real highway driving']
   return [v,name]
  }
  if(!q.walk)return air(q.h,65,'a real helicopter')
  if(q.skydive)return q.skydive.opened?[10,'a real parachute']:[54,'a real skydive']
  if(q.riding)return q.swim?[3,'a real dolphin']:q.wings?[13.5,'a real eagle']:q.v>7?[12,'a real gallop']:[3.6,'a real trot']
  if(q.swim)return [1,'real swimming']
  if(q.wings)return air(q.jump||0,38,'the jet suit record')
  if(falling(q))return [54,'a real skydive']
  // Anything faster than the walking pace here is a run.
  return q.v>4?[3.6,'real running']:[1.4,'real walking']
 }
 const falling=q=>q.jv<-15&&!q.wings
 // Fast-forward covers more ground each second, and that is what counts.
 const speedOf=q=>(q.walk?q.skydive||falling(q)?Math.hypot(q.v,q.jv):q.v:q.v*(q.trip||typeof rate==='undefined'?1:rate(q)))
 const short=n=>n<9.95?String(+n.toFixed(1)):n<1e6?Math.round(n).toLocaleString('en-US'):n<1e9?+(n/1e6).toFixed(1)+'M':+(n/1e9).toFixed(1)+'B'
 function words(q){
  const v=speedOf(q)
  if(!(v>.3)||q.landed&&!q.walk)return ''
  const [real,name]=compare(q),times=v/real
  return short(v*2.236936)+' mph · '+(times<.1?'under 0.1':short(times))+'× '+name
 }
 const label=document.createElement('div'),value=document.createElement('span')
 label.id='speedometer';label.setAttribute('aria-hidden','true');label.append(value);$('hud').append(label)
 let shown='',due=0
 function update(q,now=performance.now()){
  if(now<due)return
  due=now+300
  const text=words(q)
  if(text!==shown)value.textContent=shown=text
 }
 return {update,words}
})()
