// Sun and lamp shadows for the WebGL surface. The engine hands over the
// silhouettes around the player once. Each map redraws only after those
// silhouettes, the sun or the player's position have changed enough to show.
// Phones and the fastest graphics setting use maps of half the width.
globalThis.shadowMaps=(gl,m,small)=>{
 const SUN=2,LAMPS=13,size=small?1024:2048,tile=small?128:256,slots=small?4:8
 // Metres across, how far the player may drift before a redraw, and the
 // height covered above and below the ground.
 const views=[{span:64,drift:6,tall:256},{span:232,drift:16,tall:256},{span:880,drift:70,tall:1600}]
 const program=(vertex,fragment)=>{
  const p=gl.createProgram()
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(type)
   gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+src);gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
   gl.attachShader(p,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(p)
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
  return new Proxy({program:p,at:{}},{get:(o,k)=>k in o?o[k]:o.at[k]??=gl.getUniformLocation(p,k)})
 }
 // Height is the depth, so the highest silhouette along each ray wins.
 const sun=program(`
  layout(location=0) in vec3 pos;
  layout(location=1) in vec4 color;
  uniform mat3 basis;uniform vec3 offset;uniform float east;
  uniform vec2 slope;uniform vec2 zoom;uniform bool cards,skipWater;
  out vec3 leaf;
  void main(){
   vec3 d=basis*pos;d.x*=east;d+=offset;
   gl_Position=vec4((d.xy-slope*d.z)*zoom.x,clamp(d.z*zoom.y,-1.,1.),1.);
   leaf=vec3(0.,0.,-1.);
   if(cards&&color.a>.31&&color.a<.816){
    int code=int(color.a*255.+.5)-80;
    leaf=vec3(float(code&1),float((code>>1)&1),float(code>>2));
   }
   if(skipWater&&color.a>.821&&color.a<.843)gl_Position=vec4(2.,2.,2.,1.);
  }`,`
  uniform highp sampler2DArray crowns;in vec3 leaf;
  void main(){if(leaf.z>-.5&&texture(crowns,leaf).r<.32)discard;}`)
 const bulb=program(`
  layout(location=0) in vec3 pos;uniform mat3 look;
  void main(){vec3 d=look*pos;gl_Position=vec4(d.xy*.98,.2-d.z,d.z);}`,'void main(){}')
 const depthTexture=(unit,target)=>{
  const t=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(target,t)
  if(target===gl.TEXTURE_2D_ARRAY)gl.texStorage3D(target,1,gl.DEPTH_COMPONENT16,size,size,views.length)
  else gl.texStorage2D(target,1,gl.DEPTH_COMPONENT16,tile*6,tile*slots)
  gl.texParameteri(target,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
  gl.texParameteri(target,gl.TEXTURE_COMPARE_FUNC,gl.LESS)
  for(const f of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(target,f,gl.LINEAR)
  for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(target,a,gl.CLAMP_TO_EDGE)
  return t
 }
 const sunTexture=depthTexture(SUN,gl.TEXTURE_2D_ARRAY),lampTexture=depthTexture(LAMPS,gl.TEXTURE_2D)
 const frames=views.map((v,i)=>{
  const fb=gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
  gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,sunTexture,0,i)
  gl.clear(gl.DEPTH_BUFFER_BIT)
  return fb
 })
 const lampFrame=gl.createFramebuffer()
 gl.bindFramebuffer(gl.FRAMEBUFFER,lampFrame)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,lampTexture,0)
 gl.clear(gl.DEPTH_BUFFER_BIT)
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 // One buffer for each part, so carried timber never uploads the forest.
 const table=new Int32Array(m.memory.buffer,m.casterParts(),21)
 const points=()=>new Uint8Array(m.memory.buffer,m.casters(),12*930000)
 const makeArray=()=>{
  const array=gl.createVertexArray(),buffer=gl.createBuffer()
  gl.bindVertexArray(array);gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,12,0)
  return {array,buffer,stamp:0,size:0}
 }
 const parts=Array.from({length:7},makeArray),near=makeArray()
 gl.bindVertexArray(null)
 const same=new Float32Array([1,0,0,0,1,0,0,0,1])
 const looks=[[0,1,0],[0,-1,0],[1,0,0],[1,0,0],[1,0,0],[1,0,0]].map((_,i)=>{
  const axis=i>>1,sign=i&1?-1:1
  const right=axis?[1,0,0]:[0,1,0],up=axis===2?[0,1,0]:[0,0,1],front=[0,0,0]
  front[axis]=sign
  return new Float32Array([0,1,2].flatMap(k=>[right[k],up[k],front[k]]))
 })
 const cameraRows=new Float32Array(12),slopes=new Float32Array(6)
 const lampSlots=new Int32Array(16),held=Array(slots).fill(null)
 let version=0,frame=0,scenery=0,lastFar=-99,view,casts=0,flash,folk=false,lately=0
 function sync(){
  let changed=0
  for(let i=0;i<7;i++){
   const [start,count,stamp]=table.subarray(3*i,3*i+3),p=parts[i]
   if(p.stamp===stamp)continue
   p.stamp=stamp;p.size=count;changed|=1<<i;casts++
   if(!count)continue
   gl.bindBuffer(gl.ARRAY_BUFFER,p.buffer)
   gl.bufferData(gl.ARRAY_BUFFER,points(),gl.DYNAMIC_DRAW,start*12,count*12)
  }
  return changed
 }
 function open(fb,use){
  view??=gl.getParameter(gl.VIEWPORT)
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.useProgram(use)
 }
 function drawSun(i,s,layers,v=views[i],fb=frames[i]){
  const span=v.span*(i===2?s.zoom:1),texel=span/size,z=Math.round(s.ground)
  // Snap to whole texels in the sun's own plane. Edges then stay put
  // when the map follows the player.
  const snap=n=>Math.round(n/texel)*texel
  v.x=(snap(s.x*s.east-s.slope[0]*z)+s.slope[0]*z)/s.east
  v.y=snap(s.y-s.slope[1]*z)+s.slope[1]*z
  v.z=z;v.slope=[...s.slope];v.wide=span;v.live=true
  open(fb,sun.program)
  gl.viewport(0,0,size,size);gl.clear(gl.DEPTH_BUFFER_BIT)
  gl.uniform2f(sun.slope,...v.slope);gl.uniform2f(sun.zoom,2/span,1/v.tall)
  gl.uniform1i(sun.crowns,9);gl.uniform1i(sun.cards,0);gl.uniform1i(sun.skipWater,0)
  gl.uniformMatrix3fv(sun.basis,false,same);gl.uniform1f(sun.east,s.east)
  gl.uniform3f(sun.offset,(m.casterX()-v.x)*s.east,m.casterY()-v.y,-z)
  for(let k=0;k<7;k++){
   if(!parts[k].size||k<6&&!s.close)continue
   gl.bindVertexArray(parts[k].array);gl.drawArrays(gl.TRIANGLES,0,parts[k].size)
  }
  // Layers from 8 on are further parts of the forest, then far timber.
  if(i===2)for(let k=2;k<layers.length;k++){
   const o=layers[k];if(k>4&&k<8||!o.size)continue
   gl.uniform1i(sun.cards,+(k>=4&&!o.timber));gl.uniform1i(sun.skipWater,+(k===2))
   gl.uniformMatrix3fv(sun.basis,false,o.basis);gl.uniform1f(sun.east,s.east/o.east)
   gl.uniform3f(sun.offset,(o.x-v.x)*s.east,o.y-v.y,o.z-z)
   gl.bindVertexArray(o.array);gl.drawElements(gl.TRIANGLES,o.size,gl.UNSIGNED_INT,0)
  }
  // The city keeps its own meshes, so it casts them here itself.
  s.city?.cast(i,v,s.east)
  v.city=s.city?.stamp
  s.trees?.cast(i,v,s.east)
  v.trees=s.trees?.stamp
  version++
 }
 function drawLamp(slot,l){
  const n=m.lampCasters(l.x,l.y,l.z)
  open(lampFrame,bulb.program)
  gl.enable(gl.SCISSOR_TEST);gl.scissor(0,slot*tile,6*tile,tile)
  gl.clear(gl.DEPTH_BUFFER_BIT)
  if(n){
   gl.bindVertexArray(near.array);gl.bindBuffer(gl.ARRAY_BUFFER,near.buffer)
   gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(m.memory.buffer,m.lampPoints(),n*12),gl.STREAM_DRAW)
   for(let i=0;i<6;i++){
    gl.viewport(i*tile,slot*tile,tile,tile);gl.scissor(i*tile,slot*tile,tile,tile)
    gl.uniformMatrix3fv(bulb.look,false,looks[i]);gl.drawArrays(gl.TRIANGLES,0,n)
   }
  }
  gl.disable(gl.SCISSOR_TEST)
  version++
 }
 function sunlight(s,layers,fresh){
  const changed=sync()
  if(fresh||changed)scenery++
  const lit=s.light>.001&&!s.rock
  for(let i=0;i<3;i++){
   const v=views[i]
   if(!lit||(i<2?!s.close:s.h>1700||!layers)){
    if(v.live){v.live=false;version++}
    continue
   }
   const shift=v.live?Math.hypot((s.x-v.x)*s.east-(s.ground-v.z)*v.slope[0],s.y-v.y-(s.ground-v.z)*v.slope[1]):1e9
   const turn=v.live?Math.hypot(s.slope[0]-v.slope[0],s.slope[1]-v.slope[1])/(1+s.slope[0]**2+s.slope[1]**2):1
   const wide=views[2].span*s.zoom
   let due=shift>v.drift*(i===2?s.zoom:1)||turn>(i===2?.004:.0015)||i===2&&v.wide!==wide
   // Moving cars only show in the sharp map around the player.
   due||=v.city!==s.city?.stamp||!i&&!!s.city?.moving
   if(v.trees!==s.trees?.stamp&&(i<2||frame-lastFar>12))due=true
   if(i<2)due||=!!(changed&63)
   // Distant scenery arrives in several batches. Fold them together.
   else if(scenery!==v.scenery&&frame-lastFar>12)due=true
   if(!due)continue
   if(i===2){lastFar=frame;v.scenery=scenery}
   drawSun(i,s,layers)
  }
  return changed
 }
 // The shadows of a flash, thrown by the same silhouettes as those of the sun,
 // so light that comes in at a window falls where the window lets it. The map
 // exists only once a flash has been near. `slope` is how far the light moves
 // sideways for each metre that it climbs.
 function flashlight(s){
  if(!s.close||s.slope.some(n=>!Number.isFinite(n))||Math.hypot(...s.slope)>9)return null
  lately=frame;if(!folk){folk=true;m.flashFolk?.(1)}
  if(!flash){
   const texture=gl.createTexture()
   gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D_ARRAY,texture)
   gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.DEPTH_COMPONENT16,size,size,1)
   gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
   gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_COMPARE_FUNC,gl.LESS)
   for(const f of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D_ARRAY,f,gl.LINEAR)
   for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D_ARRAY,a,gl.CLAMP_TO_EDGE)
   gl.bindTexture(gl.TEXTURE_2D_ARRAY,null)
   const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
   gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,texture,0,0)
   flash={texture,fb,v:{span:40,tall:128}}
  }
  const v=flash.v,z=s.ground
  const shift=v.live?Math.hypot((s.x-v.x)*s.east-(z-v.z)*v.slope[0],s.y-v.y-(z-v.z)*v.slope[1]):1e9
  const turn=v.live?Math.hypot(s.slope[0]-v.slope[0],s.slope[1]-v.slope[1])/(1+s.slope[0]**2+s.slope[1]**2):1
  if(shift>3||turn>.0012||flash.casts!==casts||flash.city!==s.city?.stamp||flash.trees!==s.trees?.stamp){
   const kept=view;view=null
   gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.GEQUAL);gl.disable(gl.BLEND);gl.disable(gl.SCISSOR_TEST)
   drawSun(0,s,null,v,flash.fb)
   gl.viewport(...view);view=kept
   Object.assign(flash,{casts,city:s.city?.stamp,trees:s.trees?.stamp})
  }
  return {texture:flash.texture,frame:[(s.x-v.x)*s.east,s.y-v.y,s.z-v.z,1/v.wide],tilt:v.slope,texel:v.wide/size,tall:1/(2*v.tall)}
 }
 function lamplight(list,changed){
  lampSlots.fill(-1)
  if(changed&63)for(const h of held)if(h)h.old=true
  const near=list.slice(0,slots),free=[]
  const key=l=>[l.x,l.y,l.z].map(n=>Math.round(n*16)).join()
  const wanted=new Set(near.map(key))
  held.forEach((h,i)=>{if(!h||!wanted.has(h.key))free.push(i)})
  let budget=2
  near.forEach((l,i)=>{
   const k=key(l)
   let slot=held.findIndex(h=>h?.key===k)
   if(slot<0){
    if(!budget)return
    slot=free.shift();held[slot]={key:k,old:true}
   }
   if(held[slot].old&&budget){drawLamp(slot,l);held[slot].old=false;budget--}
   lampSlots[i]=slot
  })
 }
 return {
  sunUnit:SUN,lampUnit:LAMPS,tile,slots,size,views,cameraRows,slopes,lampSlots,
  get version(){return version},flash:flashlight,
  // Returns to the caller's framebuffer state only when something drew.
  update(s,layers,fresh,lamps,program){
   frame++
   if(folk&&frame-lately>30){folk=false;m.flashFolk?.(0)}
   gl.activeTexture(gl.TEXTURE15)
   const changed=sunlight(s,layers,fresh)
   lamplight(lamps,changed|(s.rockStamp!==this.rockStamp?1:0))
   this.rockStamp=s.rockStamp
   if(view){
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(...view);gl.useProgram(program);view=null
   }
   views.forEach((v,i)=>{
    cameraRows.set(v.live?[(s.x-v.x)*s.east,s.y-v.y,s.z-v.z,1/v.wide]:[0,0,0,0],4*i)
    if(v.live)slopes.set(v.slope,2*i)
   })
  }
 }
}
// GLSL shared by the surface shader. "depth" is metres above the anchor.
shadowMaps.shader=`
   uniform highp sampler2DArrayShadow sunMaps;
   uniform highp sampler2DShadow lampMaps;
   uniform vec4 sunFrame[3];
   uniform vec2 sunTilt[3];
   uniform float sunStrength;
   uniform int lampSlot[16];
   float sunTap(int i,vec2 at,float z,vec2 lean,float radius){
    // Each tap compares with its own point on the lit face, so grazing
    // light cannot stripe a flat wall.
    float texel=1./float(textureSize(sunMaps,0).x),metre=texel/sunFrame[i].w;
    float tall=i==2?.0003125:.001953125,shade=0.;
    float slack=(i==0?.05:i==1?.12:.35)+min(.6,.8*metre*(abs(lean.x)+abs(lean.y)));
    for(int k=0;k<4;k++){
     vec2 o=radius*vec2(k==0||k==3?-.75:.75,k<2?-.75:.75);
     float ref=z+slack+clamp(dot(lean,o)*metre,-.5,.85);
     shade+=texture(sunMaps,vec4(at+o*texel,float(i),ref*tall+.5));
    }
    return shade*.25;
   }
   float sunShade(vec3 delta,vec2 lean){
    float shade=0.,left=1.;
    for(int i=0;i<3;i++){
     if(sunFrame[i].w<=0.)continue;
     vec3 p=delta+sunFrame[i].xyz;
     vec2 q=(p.xy-sunTilt[i]*p.z)*sunFrame[i].w;
     float edge=2.*max(abs(q.x),abs(q.y));
     if(edge>.985)continue;
     // Blend into the next map, and fade out at the edge of the last one.
     float inside=1.-smoothstep(i==2?.72:.86,.985,edge);
     shade+=left*inside*sunTap(i,q+.5,p.z,lean,i==0?1.6:1.1);
     left*=1.-inside;
     if(left<.01)break;
    }
    return shade;
   }
   float lampReach(int slot,vec3 d,vec3 normal,float slack){
    // Step off the surface by about one texel, more with distance.
    d+=normal*(.02+.018*length(d));
    vec3 a=abs(d);float m=max(a.x,max(a.y,a.z)),face;vec2 uv;
    if(a.x>=a.y&&a.x>=a.z){face=d.x>0.?0.:1.;uv=d.yz;}
    else if(a.y>=a.z){face=d.y>0.?2.:3.;uv=d.xz;}
    else{face=d.z>0.?4.:5.;uv=d.xy;}
    if(m<.25)return 1.;
    vec2 grid=vec2(textureSize(lampMaps,0));float tile=grid.x/6.,ref=.1/max(.1,m*.99-slack),shade=0.;
    uv=(uv/m*.49+.5)*tile;
    for(int k=0;k<4;k++){
     vec2 o=vec2(k==0||k==3?-.9:.9,k<2?-.9:.9);
     vec2 at=clamp(uv+o,vec2(.5),vec2(tile-.5))+vec2(face,float(slot))*tile;
     shade+=texture(lampMaps,vec3(at/grid,ref));
    }
    return 1.-.225*shade;
   }`
