// Water inside a hull. A ship with `floats:{rooms:16}` has that many rooms one
// behind the other, with walls between them. A hole below the waterline lets the
// sea in, as fast as the pressure at that depth drives it (Torricelli). A room
// that fills carries nothing any more, so the hull settles and tips towards it.
// Water that rises above a wall runs over into the next room, and a deck that
// goes under lets the sea in from above. Whether a ship lives or goes down, how
// it leans and how long it takes all follow from that. Nothing here knows of
// games, waves or pictures: afloat.js asks where such a hull wants to lie.
// Metres, seconds, cubic metres. Forward and right from the middle, up from the keel.
globalThis.flooding=(()=>{
 const near=(n,a,b)=>Math.max(a,Math.min(b,n)),FLOW=.6
 // `long` and `wide` are the hull, `tall` how high its sides reach, `full` how
 // much of that box it fills, `line` how deep it lies while it is whole.
 function begin({long,wide,tall,full,line,rooms=1,walls=tall,halves=false}){
  const n=near(Math.round(rooms),1,24),dx=long/n
  return {n,dx,long,wide,tall,walls,halves,area:full*wide*dx,at:[...Array(n)].map((_,i)=>(i+.5)*dx-long/2),water:Array(n).fill(0),holes:[],line,whole:line,trim:0,list:0,share:0}
 }
 // A hole of so many square metres. One that is `long` opens several rooms.
 const leak=(w,{at=[0,0,0],size=1,long=0})=>w.holes.push({f:at[0],r:near(at[1]/(w.wide/2),-1,1),u:at[2],size,long})
 const outside=(w,i)=>w.line+w.at[i]*Math.tan(w.trim)
 function flow(w,dt,g){
  const {n,dx,area,tall,walls,at,water}=w,room=area*tall,level=i=>water[i]/area,add=(i,q)=>{water[i]=near(water[i]+q*dt,0,room)}
  for(const h of w.holes){
   const from=h.f-h.long/2,to=h.f+h.long/2,parts=at.map(x=>h.long?Math.max(0,Math.min(to,x+dx/2)-Math.max(from,x-dx/2)):+(Math.abs(h.f-x)<=dx/2+1e-6)),all=parts.reduce((a,b)=>a+b,0)||1
   parts.forEach((p,i)=>{
    const deep=outside(w,i)-Math.max(h.u,level(i))
    // It runs out again where the sea stands lower than the water inside.
    if(p&&(deep>0||level(i)>h.u))add(i,Math.sign(deep)*FLOW*h.size*p/all*Math.sqrt(2*g*Math.abs(deep)))
   })
  }
  for(let i=0;i<n;i++){
   const over=outside(w,i)-tall
   // Hatches, stairs and doors in the deck.
   if(over>0)add(i,FLOW*.03*w.wide*dx*Math.sqrt(2*g*over))
   if(i+1<n){
    const a=level(i)-outside(w,i),b=level(i+1)-outside(w,i+1),j=a>b?i:i+1,k=a>b?i+1:i,high=level(j)-walls
    if(high>0&&water[k]<room){const q=Math.min(1.7*.4*w.wide*high**1.5,high*area/dt/2);add(j,-q);add(k,q)}
   }
  }
 }
 // One step. `mass` is its own weight and its load, in tonnes of water.
 function step(w,dt,mass,g){
  flow(w,dt,g)
  const {n,area,tall,at,water}=w
  // It settles and tips until the water it pushes aside carries it, and the
  // more slowly the less of it still reaches out of the water.
  let up=-mass,tip=0,stiff=0,hold=0,all=0
  for(let i=0;i<n;i++){
   const d=outside(w,i),q=area*near(d,0,tall)-water[i];up+=q;tip+=q*at[i];all+=water[i]
   const edge=d>0&&d<tall?area:area*.12;stiff+=edge;hold+=edge*(at[i]*at[i]+w.dx*w.dx/12)
  }
  const pace=1-Math.exp(-dt/4)
  w.line=near(w.line-near(pace*up/stiff,-1.4*dt,1.4*dt),0,1e5)
  w.trim=near(w.trim-near(pace*tip/hold,-.008*dt,.008*dt),-.62,.62)
  w.share=all/(area*tall*n)
  let side=0,size=0;for(const h of w.holes){side+=h.r*h.size;size+=h.size}
  side/=size||1
  // With a wall along its middle the water stays on the side of the hole. Past
  // half a radian nothing holds the ship up any more, and it rolls over.
  const lean=w.halves?4.5*side*w.share:.1*side*Math.min(1,8*w.share)*Math.max(0,1-2.2*w.share)
  if(w.halves&&Math.abs(w.list)>.5)w.over=Math.sign(w.list)
  if(w.over)w.list=near(w.list+w.over*dt*(.01+.05*Math.abs(Math.sin(w.list))),-2.6,2.6)
  else w.list=w.halves?w.list+near(lean-w.list,-.03*dt,.03*dt):lean
  w.sunk=at.every((_,i)=>outside(w,i)>tall+4)
  return w
 }
 return {begin,leak,step,outside}
})()
