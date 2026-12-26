'use strict'
// Blasts, fires and storms as the globe shows them. The ground renderer ends
// at 8.2 km and fades out below that. From there up to space this draws the
// same events over the globe, smaller and simpler the farther away they are.
globalThis.farEffects=(()=>{
 const R=6371000*(globalThis.builtWorld?.size||1),sat=v=>Math.max(0,Math.min(1,v)),ramp=(a,b,v)=>{v=sat((v-a)/(b-a));return v*v*(3-2*v)}
 const seen=p=>!p.body&&!globalThis.groundId&&!!p.basis&&!p.mapPose&&!p.diveView&&(p.godSurvey||p.film||!p.mirror&&!p.tune)
 const engine=()=>typeof alpine!=='undefined'?alpine.hydro?.():null
 // East, north and up at a place, as the eye sees them. Far around the globe
 // a cloud leans away with the ground it stands on.
 function frame(p,x,y){
  const [lat,lon]=atmosphere.geographic(x,y),d=lon-p.lon,near=ramp(6800,1000,Math.hypot((lat-p.lat)*R,Math.sin(d)*R*Math.cos(lat),p.h))
  const sp=Math.sin(p.lat),cp=Math.cos(p.lat),st=Math.sin(lat),ct=Math.cos(lat),sd=Math.sin(d),cd=Math.cos(d)
  const rows=[[cd,sd*sp,-sd*cp],[-st*sd,st*cd*sp+ct*cp,-st*cd*cp+ct*sp],[ct*sd,st*cp-ct*cd*sp,st*sp+ct*cd*cp]]
  return near?rows.map((r,i)=>r.map((v,j)=>v+((i===j)-v)*near)):rows
 }
 // Bombs and asteroids of God mode, the test at sea in the Pacific and
 // Titans that blew up.
 const blasts=()=>globalThis.blastModel?.all()||[]
 const reach=b=>b.sea?b.top:b.cap
 const turn=(m,v)=>m.map(r=>r[0]*v[0]+r[1]*v[1]+r[2]*v[2])
 const eyeOf=p=>p.h<8200&&typeof alpine!=='undefined'?(p.anchor??alpine.height(p))*ramp(8200,4750,p.h):0
 // Points of light: fireballs, asteroids on the way in and burning ground. `grain` is what
 // one pixel covers on the ground, in metres.
 // [x, y, z, radius in metres, red, green, blue, least size]
 function beacons(p,list){
  const out=[],soft=globalThis.worldEvents?.soft?.4:1
  for(const q of list){
   if(q.time<0){
    if(q.kind===1)out.push([q.x+q.direction[0]*q.range,q.y+q.direction[1]*q.range,q.z+q.direction[2]*q.range,q.r*2.2,1.3*soft,1.05*soft,.75*soft,3.5])
    continue
   }
   const b=blastModel.shape(q),power=soft*(Math.min(1.6,b.pulse)+.55*b.heat*b.heat)
   if(power>.01){const c=1-b.heat;out.push([q.x,q.y,q.z+b.rise,b.ball*2.6,power,power*(.93-.42*c),power*(.82-.66*c),4])}
  }
  return out
 }
 // Fires melt together with distance, so a forest glows the same from space
 // whether it holds ten flames or a thousand. The patches only ever double, so
 // they don't regroup with every metre climbed.
 function flames(p,grain=1){
  const night=ramp(.12,-.1,p.sun?.[2]??.5),cell=60*2**Math.max(0,Math.ceil(Math.log2(grain/12))),near=new Map()
  for(const [x,y,z,r,force] of globalThis.wildfire?.spots?.()||[]){
   const key=Math.floor(x/cell)+'/'+Math.floor(y/cell),q=near.get(key)||near.set(key,[0,0,0,0,0]).get(key)
   q[0]+=x*force;q[1]+=y*force;q[2]+=z*force;q[3]+=force;q[4]+=r*r
  }
  return [...near.values()].map(([x,y,z,f,area])=>{const v=Math.min(1,.45+.12*f)*(.5+.5*night);return [x/f,y/f,z/f,Math.sqrt(area),v,v*.46,v*.13,2.6]})
 }
 // Dust fronts and funnels as soft cards, handed to the cloud layer.
 function storms(add){
  if(typeof s==='undefined'||(s.body||0)||typeof stormKind!=='function')return
  const kind=stormKind(s),m=engine()
  if(kind!==5&&kind!==6||!m)return
  const now=s.eventStorm,cell=now||s.storm
  if(!cell||!now&&cell.kind!==kind)return
  const grade=now?.power||stormLevel(s,kind),x=now?now.u:cell.x,y=now?now.v:cell.y
  if(![x,y,grade].every(Number.isFinite))return
  const force=(grade-1)*.25
  if(kind===6){
   const z=m.terrainLevel(x,y),r=70+70*force
   for(let i=0;i<5;i++)add('tornado',x,y,z+r*(.3+i*.9),r*(.45+.32*i),.7,1,i)
   return
  }
  const dir=cell.dir||0,wall=cell.wall||0,fx=Math.sin(dir),fy=Math.cos(dir),fade=1-haboobPath.spent(wall)
  if(fade<=.01)return
  const ground=m.terrainLevel(x+fx*wall,y+fy*wall)
  for(let row=0;row<3;row++)for(let i=-7;i<=7;i++){
   const back=wall+130+row*190+40*Math.sin(i*2.7+row),side=i*230+90*Math.sin(row*2+i)
   add('dust',x+fx*back+fy*side,y+fy*back-fx*side,ground+70+50*force,240+60*Math.sin(i*1.9+row*3),(.55+.3*force)*fade*(1-Math.abs(i)/9),.7,row*15+i+7)
  }
 }
 // Without WebGL the globe is painted. The cloud is then a few soft cards.
 function mushrooms(add){
  for(const q of blasts()){
   if(q.time<0)continue
   const b=blastModel.shape(q),fade=b.fade*.8
   for(let i=0;i<5;i++)add('fallout',q.x,q.y,q.z+b.rise*i/5,b.cap*(.22+.05*i),fade*.7,1,i)
   for(let i=0;i<9;i++){const a=i*2.4,r=i?b.cap*.55:0;add('fallout',q.x+Math.sin(a)*r,q.y+Math.cos(a)*r,q.z+b.rise+b.cap*.1*Math.sin(i),b.cap*.62,fade,.8,i+5)}
  }
 }
 function glow(ctx,p,w,h){
  if(!seen(p)||!globalThis.atmosphere?.offset)return
  const eye=eyeOf(p)
  ctx.save();ctx.globalCompositeOperation='lighter'
  for(const [x,y,z,r,red,green,blue,least] of [...flames(p,p.h*p.fov/h),...beacons(p,blasts())]){
   const v=atmosphere.offset(p,x,y,z,eye)
   if(!v)continue
   const [a,b,d]=p.basis.map(k=>k[0]*v[0]+k[1]*v[1]+k[2]*v[2]),k=h/(p.fov*d),size=Math.min(2*h,Math.max(least,r*k)),u=w/2+a*k,t=h/2-b*k
   if(d<1||u<-size||t<-size||u>w+size||t>h+size)continue
   const c=[red,green,blue].map(v=>Math.round(255*Math.min(1,v))),g=ctx.createRadialGradient(u,t,0,u,t,size)
   g.addColorStop(0,`rgb(${c})`);g.addColorStop(.35,`rgba(${c},.35)`);g.addColorStop(1,`rgba(${c},0)`)
   ctx.fillStyle=g;ctx.fillRect(u-size,t-size,2*size,2*size)
  }
  ctx.restore()
 }
 function pass(gl,small){
  let volume=null,spark,failed=false
  const units=[10,12,14],kinds=[[gl.TEXTURE_2D,gl.TEXTURE_BINDING_2D],[gl.TEXTURE_3D,gl.TEXTURE_BINDING_3D],[gl.TEXTURE_2D_ARRAY,gl.TEXTURE_BINDING_2D_ARRAY]]
  function light(){
   const p=gl.createProgram()
   for(const [type,text] of [[gl.VERTEX_SHADER,`uniform vec4 box;out vec2 at;
    void main(){at=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;gl_Position=vec4(box.xy+at*box.zw,0.,1.);}`],
    [gl.FRAGMENT_SHADER,`uniform vec3 shine;in vec2 at;out vec4 colour;
    void main(){float d=length(at);if(d>=1.)discard;float g=exp(-d*d*9.)+.22*pow(1.-d,3.);colour=vec4(shine*g,0.);}`]]){
    const shader=gl.createShader(type);gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+text);gl.compileShader(shader);gl.attachShader(p,shader)
   }
   gl.linkProgram(p)
   if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error(gl.getProgramInfoLog(p))
   return {p,box:gl.getUniformLocation(p,'box'),shine:gl.getUniformLocation(p,'shine')}
  }
  // Compile while the event is still on its way and the ground still shows.
  function warm(){
   if(failed)return
   try{
    spark??=light()
    if(volume===null)volume=globalThis.blastPass?.(gl,small,true)||false
    if(volume)volume.warm(earthBoot.state.level,!!blasts()[0]?.sea)
   }catch(error){failed=true;console.warn('Far effects',error)}
  }
  function draw(p,w,h){
   if(failed||!seen(p)||typeof alpine==='undefined'||alpine.weight(p)===1||!globalThis.atmosphere?.offset)return
   const all=blasts(),m=engine(),fires=flames(p,p.h*p.fov/h)
   if(!m||!all.length&&!fires.length)return
   const saved=units.map(i=>{gl.activeTexture(gl.TEXTURE0+i);return kinds.map(([,name])=>gl.getParameter(name))})
   warm()
   if(failed)return
   const eye=eyeOf(p),lens=[p.fov*w/(2*h),p.fov/2],basis=p.basis
   shine(fires)
   const clouds=[]
   for(const q of all){
    if(q.time<0||!volume||volume.failed)continue
    const b=blastModel.shape(q),v=atmosphere.offset(p,q.x,q.y,q.z,eye,b.rise+reach(b))
    if(!v)continue
    const away=Math.hypot(...v),pixels=reach(b)*h/(p.fov*away)
    if(pixels<.8)continue
    const turned=frame(p,q.x,q.y),base=turn(turned,v)
    q.at=base
    clouds.push({q,away,show:ramp(.8,2.2,pixels),axes:basis.flatMap(a=>turn(turned,a)),sun:turn(turned,p.sun||[0,0,1])})
   }
   clouds.sort((a,b)=>b.away-a.away)
   for(const c of clouds){
    const day=ramp(-.14,.18,c.sun[2]),{dust}=alpine.blastEarth(c.q)
    volume.draw([c.q],{axes:new Float32Array(c.axes),lens,sun:c.sun,ambient:[.15+.85*day,.235+.765*day,.405+.595*day],
     w,h,target:null,level:earthBoot.state.level,soft:globalThis.worldEvents.soft,above:!!p.godSurvey,clock:p.time,
     dust,haze:[.62,.72,.84],air:1.5e-6,share:clouds.length,show:c.show,globe:R+c.q.z})
   }
   shine(beacons(p,all))
   units.forEach((i,n)=>{gl.activeTexture(gl.TEXTURE0+i);kinds.forEach(([target],k)=>gl.bindTexture(target,saved[n][k]))})
   function shine(points){
    if(!points.length)return
    gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE)
    gl.useProgram(spark.p)
    for(const [x,y,z,r,red,green,blue,least] of points){
     const v=atmosphere.offset(p,x,y,z,eye,z)
     if(!v)continue
     const a=basis.map(b=>b[0]*v[0]+b[1]*v[1]+b[2]*v[2])
     if(a[2]<1)continue
     const size=Math.max(least,r*h/(p.fov*a[2])),u=a[0]/(a[2]*lens[0]),t=a[1]/(a[2]*lens[1])
     if(Math.abs(u)>1+2*size/w||Math.abs(t)>1+2*size/h)continue
     gl.uniform4f(spark.box,u,t,2*size/w,2*size/h);gl.uniform3f(spark.shine,red,green,blue)
     gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
   }
   gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthMask(true)
   }
  }
  return {draw,warm}
 }
 return {pass,storms,mushrooms,glow,frame,beacons,flames,seen}
})()
