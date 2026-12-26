// A course is a line of points in time that something of a game follows: an
// aircraft, a lander, a train, a ship, a bird on a string. `scene.courses`
// holds them (docs/games.md, "Courses") and a wish {along:'name'} in a mind
// takes one. This file only knows where such a thing is after so many seconds
// and how it holds itself there. game-cast.js moves it.
//
// How it leans follows from its motion alone. What has wings turns by leaning
// until its weight and the turn pull straight down through the floor. What is
// held up by thrust leans the way it has to push. Nobody writes an angle.
globalThis.courses=(()=>{
 const size=v=>Math.hypot(...v),unit=v=>{const l=size(v);return l>1e-9?v.map(n=>n/l):null}
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 // `points` are [east, north, height] in the chart. `when` says when it is at
 // each, or `speed` how fast it goes. `rest` lets it start or end standing.
 function make(points,{when,speed=10,loop=false,rest=''}={}){
  const p=points.map(q=>q.slice(0,3)),n=p.length,t=[0]
  for(let i=1;i<n;i++)t.push(when?when[i]-when[0]:t[i-1]+Math.max(.05,size(p[i].map((v,k)=>v-p[i-1][k]))/speed))
  const slope=(i,j,k)=>(p[j][k]-p[i][k])/(t[j]-t[i])
  // The speed at each point is that of the parabola through its neighbours.
  const v=p.map((_,i)=>[0,1,2].map(k=>{
   const a=i>0?i-1:loop?n-2:-1,b=i<n-1?i+1:loop?1:-1
   if(rest&&(i===0&&rest!=='end'||i===n-1&&rest!=='start')&&!loop)return 0
   if(a<0&&b<0)return 0
   if(a<0||b<0){const s=a<0?slope(i,b,k):slope(a,i,k);return s}
   const h0=i>0?t[i]-t[i-1]:t[n-1]-t[n-2],h1=i<n-1?t[i+1]-t[i]:t[1],s0=i>0?slope(i-1,i,k):slope(n-2,n-1,k),s1=i<n-1?slope(i,i+1,k):slope(0,1,k)
   const m=(s0*h1+s1*h0)/(h0+h1)
   // Height never swings past a point, or a landing would dip into the ground.
   return k<2?m:s0*s1<=0?0:Math.sign(m)*Math.min(Math.abs(m),3*Math.abs(s0),3*Math.abs(s1))
  }))
  const whole=t[n-1]
  function at(s){
   s=loop?((s%whole)+whole)%whole:Math.max(0,Math.min(whole,s))
   let i=0;while(i<n-2&&s>t[i+1])i++
   const h=t[i+1]-t[i],u=(s-t[i])/h,u2=u*u,u3=u2*u,out={p:[0,0,0],v:[0,0,0],a:[0,0,0]}
   for(let k=0;k<3;k++){
    const a=p[i][k],b=p[i+1][k],c=h*v[i][k],d=h*v[i+1][k]
    out.p[k]=(2*u3-3*u2+1)*a+(u3-2*u2+u)*c+(3*u2-2*u3)*b+(u3-u2)*d
    out.v[k]=((6*u2-6*u)*a+(3*u2-4*u+1)*c+(6*u-6*u2)*b+(3*u2-2*u)*d)/h
    out.a[k]=((12*u-6)*a+(6*u-4)*c+(6-12*u)*b+(6*u-2)*d)/(h*h)
   }
   return out
  }
  return {at,whole,loop}
 }
 // The axes it wants: forward, right, up. `before` are those it has, which
 // answer whatever the motion leaves open.
 function pose(flies,v,a,g,before){
  const level=Math.hypot(v[0],v[1]),nose=level>.3?[v[0]/level,v[1]/level,0]:unit([before[0][0],before[0][1],0])||[0,1,0]
  let f=nose,u=[0,0,1]
  if(flies==='thrust')u=unit([a[0],a[1],a[2]+Math.max(.5,g)])||u
  else if(size(v)>.3){f=unit(v);if(flies==='wings')u=unit([a[0],a[1],a[2]+g])||u}
  if(flies==='thrust'){if(u[2]<.2)u=unit([u[0],u[1],.2]);const r=unit(cross(f,u));return [cross(u,r),r,u]}
  // Straight up or down there is no level side to go by.
  let r=cross(f,u);if(size(r)<.05)r=before[1]
  r=unit(r);return [f,r,cross(r,f)]
 }
 // Nothing swings round in one frame.
 function ease(from,to,k){
  const f=unit(from[0].map((n,i)=>n+(to[0][i]-n)*k))||to[0],w=from[2].map((n,i)=>n+(to[2][i]-n)*k),r=unit(cross(f,w))||to[1]
  return [f,r,cross(r,f)]
 }
 return {make,pose,ease}
})()
