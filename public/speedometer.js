// The numbers of the flight display under the tool belt: how high the player is,
// how fast they really move, and how many times real life that is. The world has the size of the real one, so the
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
 const speedOf=q=>(globalThis.mounts?.speed?.()??(q.walk?q.skydive||falling(q)?Math.hypot(q.v,q.jv):q.v:q.v*(q.trip||typeof rate==='undefined'?1:rate(q))))
 const short=n=>n<9.95?String(+n.toFixed(1)):n<1e6?Math.round(n).toLocaleString('en-US'):n<1e9?+(n/1e6).toFixed(1)+'M':+(n/1e9).toFixed(1)+'B'
 // The digits of the flight display have no thousands mark, so very large
 // numbers move their size into the unit.
 const scaled=(n,unit)=>n<1e6?[String(Math.round(n)),unit]:n<1e9?[(n/1e6).toFixed(1),'M '+unit]:[(n/1e9).toFixed(1),'B '+unit]
 function speed(q){
  const v=speedOf(q),still=!(v>.3)||q.landed&&!q.walk
  if(still)return {value:'0',unit:'mph',pace:''}
  const [value,unit]=scaled(v*2.236936,'mph'),[real,name]=compare(q),times=v/real
  return {value,unit,pace:(times<.1?'under 0.1':short(times))+'× '+name.replace(/^(a|the) /,'')}
 }
 // One number for how high or how deep, named for what it is measured from.
 // `ground` gives the height of the land under the player, in metres.
 function height(q,ground=()=>0){
  const metres=(label,n)=>Math.abs(n)<1e5?{label,value:String(Math.round(n)||0),unit:'m'}:{label,value:scaled(n/1000,'')[0],unit:scaled(n/1000,'km')[1]}
  if(q.trip)return {label:'Alt',value:'----',unit:'km'}
  if(!q.walk)return metres('Alt',q.h)
  if(q.swim||q.rover?.sub){const n=Math.max(0,q.rover?.sub?q.rover.depth:q.dive||0);return {label:'Depth',value:n.toFixed(1),unit:'m'}}
  if(q.wings||q.skydive||q.jump>3)return metres('Alt',q.jump)
  return metres('Elev',ground(q))
 }
 const frame=$('pilotHud'),dials=['hudHeight','hudSpeed'].map(id=>[...$(id).children]),pace=$('hudPace'),shown=new Map()
 // Only a changed word touches the page.
 const write=(e,text)=>{if(shown.get(e)!==text){shown.set(e,text);e.textContent=text}}
 let due=0
 function update(q,now=performance.now()){
  if(now<due)return
  due=now+150
  const h=height(q,q=>alpine.height(q)),v=speed(q)
  frame.classList.toggle('aloft',!!q.wings)
  dials[0].forEach((e,i)=>write(e,[h.label,h.value,h.unit][i]))
  write(dials[1][1],v.value);write(dials[1][2],v.unit);write(pace,v.pace)
 }
 return {update,speed,height}
})()
