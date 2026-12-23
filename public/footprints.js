'use strict'
// Boot prints in snow, sand and bare soil. A print is one texel: where it
// lies in its cell, which way it points, how deep it is and which foot made
// it. The ground shader draws the boot from those numbers, so prints stay
// sharp up close and cost one small upload per step. They live for this
// session only and are never saved.
const footprints=(()=>{
 // 256 cells of 0.4 m repeat every 102.4 m, a whole fraction of the 1024 m
 // ground phase. A boot always fits in the four cells nearest to a pixel.
 const n=256,cell=.4,span=n*cell,reach=44,life=720,most=2400
 // Depth by geology::Material. Grass springs back and rock never gives.
 const give=[0,0,0,0,0,0,.62,.8,1,.55,0,0]
 const shader=`
   uniform highp sampler2D boots;
   uniform vec4 bootMarks; // any prints, metres per pixel at 1 m, sunlight, reach
   float sole(vec2 q){
    vec2 a=(q-vec2(.005,.062))/vec2(.066,.106),b=(q-vec2(0.,-.106))/vec2(.053,.066);
    float d=(length(a)-1.)*.066,e=(length(b)-1.)*.053;
    float k=max(.03-abs(d-e),0.)/.03;
    // The arch joins the ball of the foot to the heel.
    float arch=length(vec2(q.x,q.y-clamp(q.y,-.1,.04)))-.045;
    return min(min(d,e)-k*k*.0075,arch);
   }
   // Height of the pressed ground, with the rim it pushes up.
   float pressed(vec2 q,float blur){
    float d=sole(q),soft=.007+blur;
    float bed=smoothstep(soft*.5,-soft*1.6,d);
    float bars=.0055*bed*sin(q.y*175.+18.*abs(q.x))*(1.-smoothstep(.002,.007,blur));
    return bars-.05*bed+.011*smoothstep(-.004,.014,d)*(1.-smoothstep(.014,.05+blur,d));
   }
   vec3 bootPrints(vec3 col,vec2 ground,vec3 ray,float dist){
    float blur=dist*bootMarks.y/sqrt(max(.03,abs(ray.z)/max(.01,dist)));
    float shown=(1.-smoothstep(bootMarks.w*.7,bootMarks.w,dist))*min(1.,.16/(.06+blur));
    vec2 at=ground/${cell.toFixed(1)},base=floor(at-.5),slope=vec2(0.);
    float pit=0.;
    for(int i=0;i<4;i++){
     vec2 id=base+vec2(i&1,i>>1);
     vec4 mark=texelFetch(boots,ivec2(mod(id,${n}.)),0);
     if(mark.a==0.)continue;
     vec2 d=(at-id-mark.xy)*${cell.toFixed(1)};
     if(dot(d,d)>.05)continue;
     float turn=mark.z*6.2831853*255./256.,c=cos(turn),s=sin(turn);
     float code=floor(mark.a*255.+.5),side=code>127.5?1.:-1.;
     float deep=(code-(side>0.?128.:0.))/127.;
     vec2 q=vec2((d.x*c-d.y*s)*side,d.x*s+d.y*c);
     float e=max(.004,blur*.5),h=pressed(q,blur);
     vec2 g=vec2(pressed(q+vec2(e,0.),blur)-h,pressed(q+vec2(0.,e),blur)-h)/e*deep;
     g.x*=side;
     slope+=vec2(g.x*c+g.y*s,g.y*c-g.x*s);
     pit=max(pit,deep*smoothstep(.004,-.05,h));
    }
    if(pit==0.&&slope==vec2(0.))return col;
    float light=clamp((1.-dot(slope,sunSlope))/sqrt(1.+dot(slope,slope)),.25,1.45);
    float pale=smoothstep(.42,.8,min(col.r,min(col.g,col.b)));
    vec3 tint=mix(vec3(.58,.54,.52),vec3(.56,.67,.82),pale);
    vec3 made=col*mix(vec3(1.),tint,pit)*mix(1.,light,.6*bootMarks.z);
    return mix(col,made,shown);
   }`
 const wrap=(v,m)=>((v%m)+m)%m
 const slot=(x,y)=>wrap(Math.floor(x/cell),n)+wrap(Math.floor(y/cell),n)*n
 const data=new Uint8Array(n*n*4),owner=new Array(n*n).fill(null)
 let marks=[],dirty=new Set(),place=null,centre=null,clock=0,cursor=0,last=null,crew=new Map()
 const near=(p,x,y)=>Math.max(Math.abs(p.x-x),Math.abs(p.y-y))<span/2-1
 function encode(p){
  const age=(clock-p.born)/life,deep=p.deep*Math.max(0,Math.min(1,(1-age)*3))
  const i=p.slot*4,strength=Math.round(127*Math.min(1,deep))
  const a=strength?strength+(p.side>0?128:0):0
  if(data[i+3]===a&&owner[p.slot]===p)return
  owner[p.slot]=p
  data[i]=Math.min(255,wrap(p.x/cell,1)*255);data[i+1]=Math.min(255,wrap(p.y/cell,1)*255)
  data[i+2]=Math.round(wrap(p.yaw/(2*Math.PI),1)*256)&255;data[i+3]=a
  dirty.add(p.slot)
 }
 function wipe(p){
  if(owner[p.slot]!==p)return
  owner[p.slot]=null;data[p.slot*4+3]=0;dirty.add(p.slot)
 }
 function reset(){
  for(const p of marks)wipe(p)
  marks=[];last=null;centre=null;cursor=0;crew.clear()
 }
 // Far from the village a single-precision address is metres wide. Use the
 // engine's exact height there, as walking does.
 const far=(m,x,y)=>!!m.walkHeight&&Math.max(Math.abs(x),Math.abs(y))>=524288
 const ground=(m,x,y)=>far(m,x,y)?m.walkHeight(x,y):m.elevation(x,y)
 // How far a boot sinks here. Zero on floors, rock, grass and under water.
 function depth(m,x,y,z,barren){
  if(Math.abs(ground(m,x,y)-z)>.12||m.waterDepth(x,y)>.02)return 0
  const kind=m.surfaceMaterial(x,y,(far(m,x,y)?m.elevation(x,y):z)-.055)
  // Airless ground is dust over rock.
  return barren&&kind>0&&kind<10?.8:give[kind]||0
 }
 function press(m,x,y,z,yaw,side,barren){
  const deep=depth(m,x,y,z,barren)
  if(!deep)return false
  const p={x,y,z:ground(m,x,y),yaw,side,deep,barren,born:clock,slot:slot(x,y)}
  const old=owner[p.slot]
  if(old&&Math.hypot(old.x-x,old.y-y)<cell*1.5){wipe(old);marks.splice(marks.indexOf(old),1)}
  marks.push(p)
  if(marks.length>most)wipe(marks.shift())
  if(!centre||near(p,...centre))encode(p)
  return true
 }
 // Match footwork() in alpine.js: the planted boot passes under the hips
 // at each whole half-turn of the stride, when the step is heard.
 function walk(m,q,x,y,z,barren){
  const on=q.walk&&!q.rover&&!q.riding&&!q.swim&&!q.climb&&!q.falling&&!q.wings&&!q.gliding&&!q.skydive&&!q.trip&&!q.exitHop&&!q.skid&&!(q.jump>0)
  const now={x,y,stride:q.stride||0,on,jump:q.jump>0,fall:q.jv}
  const was=last;last=now
  if(!on||!was||Math.hypot(x-was.x,y-was.y)>12)return
  const yaw=q.yaw-(q.third?q.walkOrbit||0:0),r=[Math.cos(yaw),-Math.sin(yaw)],wide=q.third?.125:.169
  const plant=(u,v,k,landing=false)=>{
   const a=u+r[0]*k*wide,b=v+r[1]*k*wide,floor=ground(m,a,b)
   if(!press(m,a,b,floor+(z-ground(m,x,y)),yaw,k,barren)||!barren)return
   globalThis.bootDust?.press(a,b,floor,yaw,landing?Math.max(1.5,-(was.fall||0)):q.v||0,landing,q.time)
  }
  if(was.jump){plant(x,y,-1,true);plant(x,y,1,true);return}
  if(!was.on||q.v<.3)return
  const a=was.stride/Math.PI,b=now.stride/Math.PI
  for(let i=Math.floor(a)+1;i<=Math.floor(b)&&i<a+8;i++){
   const t=(i-a)/(b-a)
   plant(was.x+(x-was.x)*t,was.y+(y-was.y)*t,i%2?1:-1)
  }
 }
 // Other players send a place and a heading, so pace their steps by distance.
 function friends(m,x,y,list,barren){
  const seen=new Set()
  for(const f of list){
   seen.add(f.id)
   const old=crew.get(f.id),d=old?Math.hypot(f.x-old.x,f.y-old.y):0
   if(!old||d>12||!f.foot||Math.hypot(f.x-x,f.y-y)>reach){crew.set(f.id,{...f,k:1});continue}
   const pace=Math.min(2.6,Math.max(.8,f.v*.23))
   if(d<pace)continue
   const k=-old.k,u=f.x+Math.cos(f.yaw)*k*.125,v=f.y-Math.sin(f.yaw)*k*.125
   if(f.lift<.12)press(m,u,v,ground(m,u,v),f.yaw,k,barren)
   crew.set(f.id,{...f,k})
  }
  for(const id of crew.keys())if(!seen.has(id))crew.delete(id)
 }
 // Once per game step. `where` names the world, so prints never follow the
 // player into another save, room or planet.
 function step(m,q,x,y,z,dt,where,rain=0,list=[]){
  if(where!==place){reset();place=where}
  const barren=!!q.body
  // Falling snow and rain fill prints in sooner.
  clock+=dt*(1+3*rain)
  walk(m,q,x,y,z,barren)
  friends(m,x,y,list,barren)
  if(!marks.length)return
  if(!centre||Math.hypot(x-centre[0],y-centre[1])>3){
   centre=[x,y]
   for(const p of marks)if(!near(p,x,y))wipe(p)
   for(const p of marks)if(near(p,x,y))encode(p)
  }
  // Look at one print per frame. It goes when it is old, or when digging,
  // building, water or a thaw has changed the ground under it.
  cursor=(cursor+1)%marks.length
  const p=marks[cursor]
  if(clock-p.born>life||near(p,x,y)&&!depth(m,p.x,p.y,p.z,p.barren)){wipe(p);marks.splice(cursor,1)}
  else if(near(p,x,y)&&owner[p.slot]===p)encode(p)
 }
 function attach(gl,loc,unit){
  const texture=gl.createTexture(),at=loc('bootMarks')
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,data)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
  gl.uniform1i(loc('boots'),unit)
  dirty.clear()
  // Every shown print is drawn from the same uniforms, so none costs more.
  return (p,pixels,sun)=>{
   const show=marks.length&&p.walk&&!p.mirror&&!p.tune&&p.h<60&&(p.body||0)===(globalThis.groundId||0)
   gl.uniform4f(at,show?1:0,p.fov/pixels,Math.max(0,Math.min(1,(sun+.03)/.13)),reach)
   if(!dirty.size)return
   gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture)
   if(dirty.size>48)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,n,n,gl.RGBA,gl.UNSIGNED_BYTE,data)
   else for(const k of dirty)gl.texSubImage2D(gl.TEXTURE_2D,0,k%n,Math.floor(k/n),1,1,gl.RGBA,gl.UNSIGNED_BYTE,data.subarray(k*4,k*4+4))
   dirty.clear()
  }
 }
 return {shader,attach,step,reset,get count(){return marks.length},get marks(){return marks},data,n,cell,life,reach}
})()
if(typeof globalThis!=='undefined')globalThis.footprints=footprints
