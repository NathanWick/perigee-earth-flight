// One surface model feeds the CPU and GPU. The on-foot camera and all
// characters use the same height queries, even across a network rendezvous.
const alpine=(()=>{
 let m,config,nHull,screen,renderer,image,pen,previous,wasMoving=0
 let indoors=false,severe=false,sampleAt=0,slowFrames=0,samples=0
 // Some browsers emulate WebGL in software. Observe actual presentation
 // intervals. One shader compile, paused tab or time jump cannot trigger this.
 function slowSurface(now,visible,automatic){
  const dt=now-sampleAt
  if(!automatic||!visible||!sampleAt||dt>1800){
   sampleAt=visible&&automatic?now:0
   samples=slowFrames=0
   return false
  }
  sampleAt=now
  if(dt>180)slowFrames++
  if(++samples<12)return false
  const switchOver=slowFrames>=9
  samples=slowFrames=0
  return switchOver
 }
 const local=p=>[(p.lon-HOME_LON)*R*Math.cos(HOME_LAT),(p.lat-HOME_LAT)*R]
 function height(p,e=0,n=0){
  if(!m||p.body!==0)return 0
  const [x,y]=local(p)
  if(!e&&!n&&Number.isFinite(p.anchor))return p.anchor
  if(!e&&!n&&p.walk&&Number.isFinite(p.feet))return p.feet
  if(!e&&!n&&p.walk===false)return m.terrainLevel(x,y)
  return m.elevation(x+e,y+n)
 }
 const weight=p=>m&&p.body===0?smooth(5600,3150,p.h):0
 // Inflate the landscape by the span of the hull, with a gradual
 // approach to slopes. Buildings are handled separately as breakable voxels.
 function clearance(q,ground){
  if(!m)return 0
  const [x,y]=local(q)
  let limit=0
  const ox=Math.floor(x/2)*2,oy=Math.floor(y/2)*2
  for(let j=oy-20;j<=oy+20;j+=2)for(let i=ox-20;i<=ox+20;i+=2){
   const r=(i+.5-x)**2+(j+.5-y)**2
   if(r>400)continue
   const h=m.terrainLevel(i+.5,j+.5)-ground
   if(h>0)limit=Math.max(limit,(h+1.35)*smooth(20,7.5,Math.sqrt(r)))
  }
  return limit
 }
 function boom(q,heading,length,ray,z){
  if(!m)return ray
  const [x,y]=local(q),a=Math.sin(heading),b=Math.cos(heading)
  let low=-1.48
  for(let i=1;i<=Math.ceil(length);i++){
   const h=m.terrainLevel(x-i*a,y-i*b)+1.15-z
   if(i*i+h*h>length*length&&h<0)continue
   if(h>0&&i<5)continue
   low=Math.max(low,Math.atan2(h,i))
  }
  return Math.max(ray,low)
 }
 function setupGPU(canvas){
  const mobile=earthBoot.state.mobile
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:!mobile&&earthBoot.state.level===1,
   preserveDrawingBuffer:mobile,powerPreference:mobile?'default':'high-performance'})
  if(!gl)return null
  const program=gl.createProgram()
  function attach(type,src){
   const shader=gl.createShader(type)
   gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+src)
   gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
   gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  attach(gl.VERTEX_SHADER,`
   layout(location=0) in vec3 pos;
   layout(location=1) in vec4 color;
   uniform vec2 focal;
   out vec3 paint,point;
   out float receiveSun;
   void main(){
    paint=color.rgb;receiveSun=color.a;
    point=pos;
    gl_Position=vec4(pos.xy*focal,.1-pos.z,pos.z);
   }`)
  attach(gl.FRAGMENT_SHADER,`
   in vec3 paint,point;
   in float receiveSun;
   uniform vec3 camera;
   uniform mat3 axes;
   uniform int terrain;
   uniform vec2 shadowOrigin;
   uniform float wet;
   uniform vec2 sunSlope;
   uniform vec3 ambient;
   uniform vec3 held;
   uniform vec4 hearth[4];
   uniform int fireCount;
   uniform sampler2D grass,rock,shadow,cuts;
   out vec4 outColor;
   void main(){
    vec3 col=paint;
    if(terrain!=0){
     vec3 delta=axes*point;
     vec3 world=camera+delta;
     float dist=length(point);
     if(terrain==1){
     vec2 index=floor(world.xy)-floor(camera.xy)+256.;
     if(all(greaterThanEqual(index,vec2(0)))&&all(lessThan(index,vec2(512)))&&texelFetch(cuts,ivec2(index),0).r>.5)discard;
     float t=dist*(.000237+.0005*wet);
     float fog=1.-(1.-smoothstep(3600.,9000.,dist))/(1.+t+t*t);
     vec3 haze=mix(vec3(.7569,.851,.918),vec3(.475,.545,.608),wet);
     if(world.x< -1800.&&world.x> -5400.&&abs(world.y)<1800.&&world.z>28.&&dist<1100.){
      float b=world.z+.031*world.x+1.6*sin(.047*world.y)+.24*sin(.31*world.x+.16*world.y);
      float layer=.10*sin(b*1.4)+.055*sin(b*4.)+.25*smoothstep(.81,.98,sin(b*.62));
      float w=(1.-smoothstep(410.,1100.,dist))*smoothstep(29.,46.,world.z)*(1.-smoothstep(1200.,1800.,max(abs(world.x+3600.),abs(world.y))));
      col=col*(1.+w*layer)+vec3(.125,.047,.008)*w;
     }
     vec3 stone=texture(rock,(world.xy+2.)/8192.).rgb;
     float zone=max(abs(world.x),abs(world.y));
     float wild=max(smoothstep(1840.,2290.,abs(world.x-7200.)),smoothstep(1830.,2210.,abs(world.y)));
     float zoneMix=max(1.-smoothstep(1220.,1800.,zone),min(wild,smoothstep(5400.,5950.,zone)));
     float rockWeight=smoothstep(210.,455.,world.z)*(.42+.46*smoothstep(8.,88.,dist))*zoneMix;
     col*=1.+smoothstep(85.,180.,world.z)*zoneMix*(1.-rockWeight)*.38*(dot(stone,vec3(.607))-.79);
     col=mix(col,mix(stone,haze,fog),rockWeight);
     float grain=texture(grass,world.xy/1970.).r+.51*texture(grass,world.xy/5760.).r-.65;
     col*=1.+.37*grain*smoothstep(65.,225.,dist)*(1.-smoothstep(1800.,6200.,dist));
     float detail=texture(grass,world.xy*(107./1024.)).r-.43;
     col*=1.+detail*.92*(1.-smoothstep(7.,76.,dist));
     }
     vec2 uv=(world.xy-sunSlope*world.z)*6.-shadowOrigin-.5;
     float edge=max(abs(uv.x-256.),abs(uv.y-256.))/6.;
     if(edge<41.&&dist<64.&&receiveSun>.6){
      ivec2 st=ivec2(floor(uv));
      vec2 f=fract(uv);
      vec4 depth=vec4(texelFetch(shadow,st,0).r,texelFetch(shadow,st+ivec2(1,0),0).r,texelFetch(shadow,st+ivec2(0,1),0).r,texelFetch(shadow,st+ivec2(1),0).r);
      vec4 occ=step(vec4(world.z+.115),depth);
      float shade=mix(mix(occ.x,occ.y,f.x),mix(occ.z,occ.w,f.x),f.y)*(1.-smoothstep(31.,41.,edge))*(1.-smoothstep(33.,64.,dist))*(1.-.68*wet);
      col*=1.-vec3(.59,.49,.32)*shade*(terrain==2?.68:1.);
     }
    }
    if(point.z<25000.){
     float energy=0.;
     if(point.z<14.&&(held.x>0.||fireCount>0)){
      vec3 rel=axes*point;
      if(held.x>0.){
       vec3 delta=point-vec3(-.36,0.,.5);
       float amp=max(0.,1.-dot(delta,delta)/88.);
       energy=held.x*amp*amp;
      }
      for(int k=0;k<4;k++){
       if(k>=fireCount)break;
       vec3 delta=rel-hearth[k].xyz;
       float amp=max(0.,1.-dot(delta,delta)/55.);
       energy+=hearth[k].w*amp*amp*1.77;
      }
     }
     float light=min(energy,1.85)*(1.-.72*ambient.r);
     if(receiveSun<.245||receiveSun>.255){
      col=col*ambient+(col+.065)*vec3(.70,.39,.143)*light;
      // Soft highlight rolloff keeps snow and pale clothing legible.
      vec3 shoulder=max(col-.76,vec3(0.));
      col=min(col,vec3(.76))+.24*shoulder/(.24+shoulder);
     }
    }
    outColor=vec4(col,1.);
   }`)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const loc=k=>gl.getUniformLocation(program,k)
  const terrain=loc('terrain'),focal=loc('focal'),camera=loc('camera'),axes=loc('axes'),rain=loc('wet')
  const slope=loc('sunSlope'),ambient=loc('ambient'),held=loc('held'),hearth=loc('hearth[0]'),nFire=loc('fireCount'),lights=new Float32Array(16)
  const vao=gl.createVertexArray();gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1)
  gl.vertexAttribPointer(0,3,gl.FLOAT,false,16,0)
  gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,true,16,12)
  function texture(id,key,size,ptr,mask=false){
   gl.activeTexture(gl.TEXTURE0+id)
   gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
   const data=new (id===2?Float32Array:Uint8Array)(m.memory.buffer,ptr,size*size*(mask?1:4))
   gl.texImage2D(gl.TEXTURE_2D,0,id===2?gl.R32F:mask?gl.R8:gl.RGBA,size,size,0,mask?gl.RED:gl.RGBA,id===2?gl.FLOAT:gl.UNSIGNED_BYTE,data)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mask?gl.NEAREST:gl.LINEAR_MIPMAP_LINEAR)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,mask?gl.NEAREST:gl.LINEAR)
   if(!mask)gl.generateMipmap(gl.TEXTURE_2D)
   gl.uniform1i(loc(key),id)
   return data
  }
  texture(0,'grass',1024,m.grass());texture(1,'rock',2048,m.rock())
  const depths=texture(2,'shadow',512,m.shadows(),true)
  const cut=texture(3,'cuts',512,m.maskData(),true),origin=loc('shadowOrigin')
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.GEQUAL);gl.clearDepth(0)
  // Keep static color and depth together. The exact camera, light and edit
  // generation must match before this frame can reuse the previous drawing.
  let stored=null,valid=false,allocated=0,lastShadow=-1
  // Mobile tile renderers can discard default framebuffer attachments
  // between presents. Keep geometry reuse but draw the entire color pass.
  let cache=!mobile&&gl.getParameter(gl.SAMPLES)===0&&gl.getParameter(gl.DEPTH_BITS)===24
  function target(w,h){
   if(stored&&stored.w===w&&stored.h===h)return
   if(stored){gl.deleteFramebuffer(stored.fb);gl.deleteRenderbuffer(stored.color);gl.deleteRenderbuffer(stored.depth)}
   valid=false
   const fb=gl.createFramebuffer()
   gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
   const layer=(format,at)=>{
    const obj=gl.createRenderbuffer()
    gl.bindRenderbuffer(gl.RENDERBUFFER,obj)
    gl.renderbufferStorage(gl.RENDERBUFFER,format,w,h)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,at,gl.RENDERBUFFER,obj)
    return obj
   }
   stored={fb,w,h,color:layer(gl.RGBA8,gl.COLOR_ATTACHMENT0),depth:layer(gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT)}
   cache=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
   gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  }
  return (w,h,p,x,y)=>{
   if(gl.isContextLost())return false
   m.render(w,h,1,nHull)
   const count=m.triangles()*3,first=m.first(),end=m.last()
   if(cache)target(w,h)
   gl.viewport(0,0,w,h)
   if(lastShadow!==m.shadowVersion()){
    gl.activeTexture(gl.TEXTURE2)
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,512,512,gl.RED,gl.FLOAT,depths)
    lastShadow=m.shadowVersion()
   }
   if(!m.reused()){
    gl.activeTexture(gl.TEXTURE3)
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,512,512,gl.RED,gl.UNSIGNED_BYTE,cut)
   }
   gl.uniform2f(origin,config[125],config[126])
   gl.uniformMatrix3fv(axes,false,p.basis.flat())
   gl.uniform3f(camera,x,y,config[123])
   gl.uniform1f(rain,p.weather[1])
   const day=config[174]+.42*config[245],dusk=config[179]
   gl.uniform2f(slope,config[209],config[210])
   gl.uniform3f(ambient,.15+.85*day+.23*dusk,.235+.765*day+.05*dusk,.405+.595*day-.06*dusk)
   gl.uniform3f(held,config[180],0,0)
   gl.uniform1i(nFire,config[192])
   for(let i=0;i<config[192];i++){
    const k=i*4
    lights[k]=config[193+k]-x;lights[k+1]=config[194+k]-y
    lights[k+2]=config[195+k]+.67-config[123];lights[k+3]=config[196+k]
   }
   if(config[192])gl.uniform4fv(hearth,lights)
   gl.uniform2f(focal,2*h/(p.fov*w),2/p.fov)
   const saved=m.reused(),split=m.stillEnd(),blocks=m.blockEnd()
   if(count*16>allocated){
    allocated=Math.ceil(count*16/1048576)*1048576
    gl.bufferData(gl.ARRAY_BUFFER,allocated,gl.DYNAMIC_DRAW)
    gl.bufferSubData(gl.ARRAY_BUFFER,0,new Uint8Array(m.memory.buffer,m.geometry(),count*16))
   }else gl.bufferSubData(gl.ARRAY_BUFFER,saved*16,new Uint8Array(m.memory.buffer,m.geometry()+saved*16,(count-saved)*16))
   const paint=()=>{
    gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT)
    gl.uniform1i(terrain,0);gl.drawArrays(gl.TRIANGLES,0,first)
    gl.uniform1i(terrain,1);gl.drawArrays(gl.TRIANGLES,first,end-first)
    gl.uniform1i(terrain,2);gl.drawArrays(gl.TRIANGLES,end,blocks-end)
    gl.uniform1i(terrain,0);gl.drawArrays(gl.TRIANGLES,blocks,split-blocks)
   }
   if(cache&&p.walk&&p.speed<.01){
    if(!saved||!valid){
     gl.bindFramebuffer(gl.FRAMEBUFFER,stored.fb);paint();valid=true
    }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,stored.fb)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null)
    gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    if(!stored.tested){
     stored.tested=true
     if(gl.getError()!==gl.NO_ERROR){cache=false;paint()}
    }
   }else{valid=false;paint()}
   gl.uniform1i(terrain,0);gl.drawArrays(gl.TRIANGLES,split,count-split)
   return !gl.isContextLost()&&gl.drawingBufferWidth===w&&gl.drawingBufferHeight===h
  }
 }
 function createScreen(){
  screen=document.createElement('canvas');screen.id='alpine';canvas.before(screen)
  screen.hidden=true
 }
 function fallback(){
  const old=screen
  old.remove();createScreen()
  old.width=old.height=1
  image=null
  pen=screen.getContext('2d',{alpha:false});renderer=null
 }
 async function init(){
  const bundle=await earthBoot.setup()
  m=bundle.m;nHull=bundle.nHull
  config=new Float32Array(m.memory.buffer,m.config(),256)
  companions.attach(m)
  if(typeof trail!=='undefined')trail.attach(m,config)
  if(typeof fieldcraft!=='undefined')fieldcraft.attach(m,config)
  forge.attach(m)
  if(typeof liveWorld!=='undefined')liveWorld.attach(m)
  if(typeof giants!=='undefined')giants.attach(m,config)
  earthBoot.show(97,'Starting the renderer','Preparing the first view')
  await earthBoot.delay()
  createScreen()
  try{if(earthBoot.state.surface!=='cpu')renderer=setupGPU(screen)}catch(error){console.warn('Surface renderer',error)}
  if(!renderer)fallback()
  else screen.addEventListener('webglcontextlost',e=>{
   e.preventDefault()
   if(screen!==e.target)return
   fallback();earthBoot.state.switched=true
   if(typeof started!=='undefined'&&started&&paused)draw()
  })
  earthBoot.finish()
 }
 function present(p,alpha){
  if(!alpha){
   if(typeof fieldcraft!=='undefined')fieldcraft.hide()
   if(typeof trail!=='undefined')trail.hide()
   if(typeof giants!=='undefined')giants.hide()
   sampleAt=0;screen.hidden=true;return
  }
  const mobile=earthBoot.state.mobile
  if(!mobile){screen.hidden=false;screen.style.opacity=alpha}
  const [x,y]=local(p),shift=p.ship?surfaceDelta(p,p.ship.lat,p.ship.lon):[0,0]
  const now=performance.now(),moving=p.speed>.3||!previous||previous.yaw!==p.yaw||previous.pitch!==p.pitch||p.h!==previous.h
  if(renderer&&slowSurface(now,!document.hidden&&!!p.walk,earthBoot.state.surface==='auto')){
   fallback()
   if(!mobile){screen.hidden=false;screen.style.opacity=alpha}
   earthBoot.state.switched=true
   notify('Slow graphics detected · Switched Earth to software 3D · F8 settings')
  }
  if(moving)wasMoving=now
  const active=now-wasMoving<350
  const level=earthBoot.state.level
  document.body.classList.toggle('lite',mobile||!renderer||level===2)
  // Keep one allocation while alternating between walking and resting.
  const budget=mobile?(renderer?[700000,1000000,430000]:[240000,380000,160000])[level]:
   renderer?[1550000,2550000,720000][level]:active?[p.walk?280000:225000,480000,180000][level]:[490000,1250000,280000][level]
  const scale=Math.min(1,Math.sqrt(budget/(W*H)),renderer?1:1540/W,renderer?1:990/H)
  const w=Math.max(1,Math.round(W*scale)),h=Math.max(1,Math.round(H*scale))
  if(screen.width!==w||screen.height!==h||(!renderer&&!image)){
   if(screen.width!==w)screen.width=w
   if(screen.height!==h)screen.height=h
   if(!renderer)image=new ImageData(new Uint8ClampedArray(m.memory.buffer,m.framebuffer(),w*h*4),w,h)
  }
  previous=p
  config[144]=earthBoot.state.level
  config.set([x,y,p.h,p.time,p.weather[1],p.weather[0],p.fov,...p.basis.flat(),+!!p.ship,shift[0],shift[1],p.ship?.yaw||0])
  const dx=x-config[0],dy=y-config[1]
  config[243]=+(config[241]!==Math.fround(dx)||config[242]!==Math.fround(dy))
  config[241]=dx;config[242]=dy
  config[20]=+!!(p.walk||Number.isFinite(p.anchor));config[21]=height(p);config[22]=p.clearance??p.h
  if(!p.walk&&!firstPerson){
   const pose=hullPose(p,w/h)
   config[16]=2
   config.set([...pose.center,...pose.body.flat()],100)
  }
  let count=0
  const companionsNearby=[]
  if(joined)for(const peer of peers.values()){
   const {a,from,at}=peer
   const t=from[0]===a[0]?sat((now-at)/300):1
   if(a[0]!==0||a[11]>=0||count>=11)continue
   const [e,n,d]=crewVector(p,peer)
   if(d>1600)continue
   if(typeof liveWorld!=='undefined')liveWorld.guest(peer,count)
   if(a[5]===2)companionsNearby.push([peer,count,t])
   config.set([e,n,mix(from[3],a[3],t)+a[14],a[4],a[6],+(a[5]===2)],26+count++*6)
  }
  indoors=!!m.covered(x,y,config[21]+p.h)
  // Record the origin and direction once. Turning or walking cannot drag
  // an active funnel or dust front around the horizon.
  const climate=stormKind(s),grade=stormLevel(s,climate),force=(grade-1)*.25
  config[244]=grade;config[245]=p.weather[3]
  const wt=weatherTime(s)
  config[246]=Math.floor((wt+3.03)/flashPeriod(s))
  config[251]=sharedWeather?wt:0
  severe=climate===5||climate===6
  if(!s.storm||s.storm.kind!==climate){
   const dir=sharedWeather?.dir??p.yaw
   s.storm={kind:climate,start:wt,dir,x:sharedWeather?.x??x,y:sharedWeather?.y??y,wall:174,last:wt}
  }
  const cell=s.storm,age=sharedWeather?(s.climate?wt:Math.max(0,wt%440-(climate===6?322:160))):wt-cell.start
  const range=climate===6?97+26*Math.sin(age*.078):0
  const shiftSide=climate===6?36*Math.sin(age*.14):0
  cell.wall-=(wt-cell.last)*(4+7*force);cell.last=wt
  if(cell.wall< -310)cell.wall=295
  const wall=sharedWeather?174-((age*(4+7*force))%484):cell.wall
  config.set([climate,wall,cell.x+Math.sin(cell.dir)*range+Math.cos(cell.dir)*shiftSide,cell.y+Math.cos(cell.dir)*range-Math.sin(cell.dir)*shiftSide,cell.dir],134)
  if(climate===6)config[4]=Math.max(.2+.45*force,config[4])
  if(climate===5)config[4]=0
  config[131]=+!festive;config[132]=+(s.climate===1);config[128]=+!!p.walk;config[129]=p.speed;config[127]=joined?(roomSky.now()/1000)%86400:0;config[25]=count;config[122]=forge.fragments(p)
  config[147]=s.tracking?s.tracking.i+1:0
  // Keep a positive projection height even at the horizon. At night
  // the opposite, dimmer key stands in for the moon.
  const sun=p.sun,sign=sun[2]<0?-1:1
  const lamp=unit([sun[0]*sign,sun[1]*sign,Math.max(.24,Math.abs(sun[2]))])
  config.set([1,...sun,smooth(-.155,.235,sun[2]),(p.solar.days%1)*TAU,...lamp,1-smooth(0,.225,Math.abs(sun[2]))],170)
  if(p.mirror){
   config[180]=config[182]=config[188]=config[192]=config[247]=config[248]=config[252]=config[253]=config[255]=config[130]=0
  }else{
  if(typeof fieldcraft!=='undefined')fieldcraft.frame(p,x,y)
  companions.prepare(p,config,companionsNearby)
  if(typeof trail!=='undefined')trail.frame(p,x,y)
  if(typeof liveWorld!=='undefined')liveWorld.animals()
  if(typeof giants!=='undefined')giants.frame(p,x,y)
  }
  let bits
  if(renderer){
   let rendered=false
   try{rendered=renderer(w,h,p,x,y)}catch(error){console.warn('Switching surface renderer',error)}
   if(!rendered){
    fallback();earthBoot.state.switched=true
    return present(p,alpha)
   }
   bits=m.survey()
  }else{bits=m.render(w,h,0,nHull);pen.putImageData(image,0,0)}
  const extra=new Uint32Array(m.memory.buffer,m.discoveries(),5)
  for(let i=0;i<species.length;i++)if((i<27?bits:extra[i>>5])&(1<<(i%32)))sight(i)
  if(mobile)return screen
  screen.style.filter=p.weather[1]>.02?'brightness('+(1-.42*p.weather[1])+') saturate('+(1-.54*p.weather[1])+')':'none'
 }
 // Sample a boot-width neighbourhood on sculpted terrain. Buildings and
 // stairs have their own floor/ceiling collision rules in forge.move.
 function gradient(q){
  if(!m)return null
  const [x,y]=local(q)
  if(m.modified(Math.floor(x),Math.floor(y)))return null
  const span=.58
  return [(m.terrainLevel(x+span,y)-m.terrainLevel(x-span,y))/(span*2),
          (m.terrainLevel(x,y+span)-m.terrainLevel(x,y-span))/(span*2)]
 }
 function deflect(q,dx,dy){
  const [x,y]=local(q)
  m.slide(x,y,dx,dy)
  return [config[120],config[121]]
 }
 return {scout(i,time){if(!m)return;m.scout(i,time);return config.slice(150,162)},
  gradient,wildlifeStats:()=>config?.slice(220,235),
  ground:(x,y)=>m.elevation(x,y),sighting:()=>[config[148],config[149],config[156],config[157],config[158]],
  get indoors(){return indoors},get severe(){return severe},height,local,shore:q=>m?.shoreDistance(...local(q))??9999,region:q=>m?.region(...local(q))||0,weight,boom,clearance,init,present,deflect,get accelerated(){return !!renderer}}
})()
