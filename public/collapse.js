// Buildings in Juniper City that come down. Hits add up per building and are
// forgotten on reload. A fall is one ordinary edit, [id, x, y, 0, 236], so it
// replays, undoes and exports like any other. source/metro.h makes the heap.
//
// Solo worlds only. Nathan chose that: nobody flattens a shared city.
globalThis.collapse=(()=>{
 const code=236,limit=8
 let hits=new Map(),puffs=[],last=0,rammed=-9,told=-9
 const city=()=>globalThis.civic?.city
 const allowed=()=>typeof forge!=='undefined'&&!forge.shared&&(s.body||0)===(globalThis.groundId||0)
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 const random=(a,b)=>a+(b-a)*Math.random()
 // Pickaxe blows it takes. A house goes in five, the tallest tower in 26.
 const strength=b=>Math.round(clamp(4+b.levels*.55,5,26))
 // Follow a ray to the first wall, floor or roof of a standing building.
 function aim(from,dir,reach){
  const c=city(),m=c?.mesh
  if(!m||!allowed()||!c.inside(from[0],from[1],reach))return
  const start=m.metroLotAt(from[0],from[1])
  let roof=0,lot=-1
  for(let d=.1;d<=reach;d+=d<6?.1:.2){
   const x=from[0]+dir[0]*d,y=from[1]+dir[1]*d,z=from[2]+dir[2]*d
   if(z<c.grade-.2)return
   const k=m.metroLotAt(x,y)
   if(k<0){lot=-1;continue}
   if(k!==lot){lot=k;roof=m.metroLevelHeight(k,c.describe(k).levels)}
   if(z>roof+8)continue
   // From the street the glass counts as wall. Indoors, reach a real surface.
   if(k!==start&&z<roof||m.ceiling(x,y,z)<z)return {lot:k,point:[x,y,z],d}
  }
 }
 const share=lot=>clamp((hits.get(lot)||0)/strength(city().describe(lot)),0,1)
 function strike(hit,amount,quiet=false){
  const c=city()
  if(!hit||!allowed()||c.mesh.metroLost(hit.lot))return false
  const b=c.describe(hit.lot),full=strength(b),before=hits.get(hit.lot)||0,now=before+amount
  hits.set(hit.lot,now)
  blow(hit.point,Math.min(1.6,.5+amount*.12))
  if(now>=full-1e-6)return bring(hit.lot)
  const step=n=>Math.floor(n/full*4)
  if(!quiet||step(now)>step(before)||s.time-told>2){
   told=s.time
   notify(c.title(c.where(hit.lot,...hit.point))+' · '+Math.max(1,Math.round((1-now/full)*100))+'% left standing')
  }
  return true
 }
 function bring(lot){
  const c=city(),b=c.describe(lot)
  hits.delete(lot)
  return forge.raze(Math.floor(b.x),Math.floor(b.y),c.title(c.where(lot,b.x,b.y,c.grade+.2)))
 }
 function pick(from,dir){
  const hit=aim(from,dir,4.5)
  if(!hit)return false
  if(typeof trailSound==='function')trailSound('rock',.94)
  globalThis.instruments?.hit(hit.point,4)
  strike(hit,1)
  return true
 }
 // A suit dive onto a roof, by its speed.
 function slam(x,y,z,speed){
  const m=city()?.mesh,lot=m&&allowed()?m.metroLotAt(x,y):-1
  if(lot<0)return false
  if(typeof trailSound==='function')trailSound('shatter',.7)
  strike({lot,point:[x,y,z]},speed>=320?34:speed>=220?18:10)
  return true
 }
 // A vehicle has to mean it. Parking bumps and street corners do nothing.
 function ram(q,x,y,z,u,v,speed,mass){
  if(q!==s||speed<13||!allowed()||s.time-rammed<.6)return
  const m=city()?.mesh
  if(!m)return
  for(const d of [.3,.8,1.4]){
   const lot=m.metroLotAt(x+u*d,y+v*d)
   if(lot<0)continue
   rammed=s.time
   strike({lot,point:[x,y,z]},(speed-9)/5*clamp(mass/2000,.4,2))
   return
  }
 }
 // ---------------------------------------------------------------- the fall
 // Called after each live edit that can take a building away.
 function notice(){
  const c=city()
  if(!c?.mesh)return
  const list=c.losses()
  if(!list.length)return
  const [x,y]=alpine.local(s)
  for(const b of list)b.far=Math.hypot(b.x-x,b.y-y)
  list.sort((a,b)=>a.far-b.far)
  for(const b of list.slice(0,Math.max(0,limit-c.falls.length))){
   if(b.far>2500)break
   const lean=.00012+.0016/Math.max(8,b.height),a=random(0,2*Math.PI)
   c.falls.push({...b,start:s.time,sink:0,lean:[0,0],tilt:[Math.sin(a)*lean,Math.cos(a)*lean],time:1.1+Math.sqrt(b.height*.36)})
   cloud(b)
   sound(b,'rumble',.8)
  }
 }
 function sound(b,kind,pitch){
  if(typeof trailSound==='function')trailSound(kind,pitch,b.far,{power:clamp(b.height/25,1,4),small:true,pan:0})
 }
 function puff(at,x,y,z,vx,vy,rise,size,grow,life,tone=0){
  puffs.push({at,x,y,z,vx,vy,rise,size,grow,life,tone,seed:Math.random()*97})
 }
 function blow([x,y,z],k){
  for(let i=0;i<3;i++)puff(s.time+i*.03,x+random(-.2,.2),y+random(-.2,.2),z,random(-.5,.5),random(-.5,.5),random(-.1,.5),.18*k,.75*k,random(.9,1.7),.1)
 }
 // Dust leaves the foot of the walls, then rolls out along the streets when
 // the floors land. A taller building pushes it farther.
 function cloud(b){
  const small=(globalThis.earthBoot?.state?.level||0)>1,n=small?22:58,t=1.1+Math.sqrt(b.height*.36),far=5+Math.sqrt(b.height)*3.6
  const edge=()=>{
   const along=Math.random()*(b.w+b.d)*2;let a=along
   if(a<b.w)return [a-b.w/2,-b.d/2,0,-1]
   a-=b.w;if(a<b.d)return [b.w/2,a-b.d/2,1,0]
   a-=b.d;if(a<b.w)return [a-b.w/2,b.d/2,0,1]
   return [-b.w/2,a-b.w-b.d/2,-1,0]
  }
  const size=clamp(Math.sqrt(b.w*b.d)*.2,2,8.5)
  for(let i=0;i<n;i++){
   const [u,v,nx,ny]=edge(),late=i>n*.35,speed=late?far*random(.35,1):far*random(.1,.35),turn=random(-.5,.5)
   puff(b.start??s.time+(late?t*random(.62,1.02):t*random(.05,.8)),b.x+u,b.y+v,b.z+size*random(.2,.6),
    (nx-ny*turn)*speed,(ny+nx*turn)*speed,late?random(.2,1.1):random(.5,1.6),size*random(.6,1),size*random(1.2,2.4)+far*.1,random(9,19),random(-.08,.08))
  }
  // A column hangs over the heap itself.
  for(let i=0;i<n*.4;i++)puff(s.time+t*random(.5,1.15),b.x+random(-.4,.4)*b.w,b.y+random(-.4,.4)*b.d,b.z+random(1,3)+heapHeight(b)*.5,
   random(-1,1),random(-1,1),random(.8,2.4)*Math.sqrt(b.height)*.3,size*random(.8,1.3),size*random(1.4,2.6),random(12,22),random(-.08,.08))
  if(puffs.length>320)puffs=puffs.slice(-320)
 }
 const heapHeight=b=>Math.min(7.5,.6+b.height*.085)
 // Once per drawn frame, for every renderer.
 function frame(){
  const c=city(),t=s.time
  if(t<last-1)puffs=[]
  last=t
  if(!c?.mesh)return
  for(const q of c.falls){
   const k=clamp((t-q.start)/q.time,0,1),go=clamp((k-.12)/.88,0,1)
   // A shudder first. Then the floors give way and it gathers speed.
   q.sink=Math.max(.02,q.height*Math.pow(go,1.8))
   const shake=k<.2?Math.sin(t*61)*.0004*(1-q.height/160):0
   q.lean=[q.tilt[0]*go*go+shake/Math.max(1,q.height/12),q.tilt[1]*go*go]
   if(!q.landed&&k>.72){q.landed=true;sound(q,'rumble',.66);sound(q,'shatter',.6);shake_(q)}
   q.done=k>=1||!c.mesh.metroLost(q.lot)
   c.mesh.metroFall?.(q.lot,q.done?-1:q.sink)
  }
  for(let i=c.falls.length-1;i>=0;i--)if(c.falls[i].done)c.falls.splice(i,1)
  puffs=puffs.filter(p=>t<p.at+p.life)
 }
 function shake_(q){
  const force=clamp(1.2-q.far/(20+q.height*1.4),0,1)*clamp(q.height/40,.25,1)
  if(force>.05&&!globalThis.worldEvents?.soft)globalThis.instruments?.quake?.(force)
 }
 function clear(){hits.clear();puffs=[];const c=city();if(c?.mesh){for(const q of c.falls)c.mesh.metroFall?.(q.lot,-1);c.falls.length=0}}
 // ---------------------------------------------------------------- the dust
 function attach(gl,compile){
  const program=gl.createProgram()
  compile(gl.VERTEX_SHADER,`
   layout(location=0) in vec4 place;layout(location=1) in vec4 look; // radius; alpha, seed, tone, age
   uniform mat3 axes;uniform vec2 focal;uniform vec3 camera;uniform float eastRatio;
   out vec2 q;out vec3 world;flat out vec4 info;out float dist;
   void main(){
    q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;info=look;
    vec3 d=place.xyz-camera;d.x*=eastRatio;
    vec3 v=transpose(axes)*d;v.xy+=q*place.w;
    world=camera+axes*v;dist=length(v);
    gl_Position=vec4(v.xy*focal,.1-v.z,v.z);
   }`,program)
  compile(gl.FRAGMENT_SHADER,`
   in vec2 q;in vec3 world;flat in vec4 info;in float dist;
   uniform mat3 axes;uniform vec3 sun,ambient,haze;uniform vec4 air;uniform float grade,night;
   out vec4 pixel;
   float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
   void main(){
    float r=length(q);if(r>=1.)discard;
    vec2 p=q*2.1+info.y;p.y-=info.w*.12;
    float cloud=.6*n(p)+.28*n(p*2.3+7.)+.12*n(p*5.1);
    float a=info.x*smoothstep(1.,.25,r+.62*(.5-cloud))*smoothstep(-.1,.7,world.z-grade);
    if(a<.004)discard;
    vec3 face=axes*vec3(q+.9*(cloud-.5),-sqrt(max(0.,1.-r*r)));
    float lit=.62+.38*clamp(dot(face,sun)*.6+.45,0.,1.)*(1.-.6*night);
    vec3 col=vec3(.71,.665,.60)*(1.+info.z)*(.72+.5*cloud)*lit*ambient;
    col=mix(haze*ambient,col,exp(-dist*air.x));
    pixel=vec4(col*a,a);
   }`,program)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  const at={};for(const k of ['axes','focal','camera','eastRatio','sun','ambient','haze','air','grade','night'])at[k]=gl.getUniformLocation(program,k)
  const array=gl.createVertexArray(),buffer=gl.createBuffer(),data=new Float32Array(320*8)
  gl.bindVertexArray(array);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW)
  for(const k of [0,1]){gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,4,gl.FLOAT,false,32,k*16);gl.vertexAttribDivisor(k,1)}
  gl.bindVertexArray(null)
  // Returns whether anything was drawn, so the caller can restore its state.
  return u=>{
   if(!u||!puffs.length)return false
   const [cx,cy,cz]=u.camera,b=u.axes,t=s.time,list=[]
   for(const p of puffs){
    const age=t-p.at
    if(age<=0)continue
    // Air stops the rush within a few seconds.
    const run=(1-Math.exp(-age*.75))/.75,lift=(1-Math.exp(-age*.3))/.3,k=age/p.life
    const x=p.x+p.vx*run,y=p.y+p.vy*run,z=p.z+p.rise*lift,r=p.size+p.grow*(1-Math.exp(-age*.55))
    const dx=(x-cx)*u.east,dy=y-cy,dz=z-cz,depth=b[6]*dx+b[7]*dy+b[8]*dz,d=Math.hypot(dx,dy,dz)
    if(depth<-r)continue
    // Thin out whatever the eye is inside of. It would only fill the screen.
    const a=.86*Math.min(1,age*3)*Math.pow(1-k,1.1)*clamp((d/r-.45)/.8,0,1)
    if(a>.006)list.push([depth,x,y,z,r,a,p.seed,p.tone,age])
   }
   if(!list.length)return false
   list.sort((p,q)=>q[0]-p[0])
   list.forEach((p,i)=>data.set(p.slice(1),i*8))
   gl.useProgram(program);gl.bindVertexArray(array);gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
   gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,list.length*8)
   gl.uniformMatrix3fv(at.axes,false,u.axes);gl.uniform2fv(at.focal,u.focal);gl.uniform3fv(at.camera,u.camera);gl.uniform1f(at.eastRatio,u.east)
   gl.uniform3fv(at.sun,u.sun);gl.uniform3fv(at.ambient,u.ambient);gl.uniform3fv(at.haze,u.haze);gl.uniform4fv(at.air,u.air)
   gl.uniform1f(at.grade,city().grade);gl.uniform1f(at.night,u.night)
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)
   gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,list.length)
   gl.depthMask(true);gl.disable(gl.BLEND)
   return true
  }
 }
 return {code,aim,strike,pick,slam,ram,notice,frame,clear,attach,share,strength,get puffs(){return puffs}}
})()
