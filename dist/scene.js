// Local positions are measured in metres from the sub-camera point. Keeping
// the planet centre out of the projection matrix preserves near-ground detail.
const shaders = {
 common:`#version 300 es
 precision highp float;
 precision highp int;
 const float R=6371000., PI=3.14159265359;
 uniform vec4 state; // altitude, lat, lon, simulation time
 uniform vec4 lens; // aspect, full sensor height at unit distance, near, far
 uniform mat3 basis, sky;
 uniform vec3 sun;
 uniform highp sampler2D worldMap, basin, rockMap, noiseMap, milky;
 uniform vec2 tile;
 vec2 mapUV(vec2 geo){
   return vec2(fract(geo.x/(2.*PI)+.5),clamp(.5-geo.y/PI,0.0001,.9999));
 }
 vec3 sampleGlobe(vec2 geo,float lod){
   vec2 uv=mapUV(geo);
   vec2 reg=(uv-vec2(148./360.,18./180.))*vec2(4.,3.);
   vec2 edge=min(reg,1.-reg)*vec2(90.,60.);
   float w=smoothstep(0.,3.,min(edge.x,edge.y));
   return mix(textureLod(worldMap,uv,max(0.,lod-2.)).rgb,textureLod(basin,clamp(reg,.001,.999),lod).rgb,w);
 }
 vec4 project(vec3 p){
   return vec4(p.xy*vec2(2./lens.x,2.)/lens.y,
     ((lens.w+lens.z)*p.z-2.*lens.w*lens.z)/(lens.w-lens.z),p.z);
 }
 `,
 skyVS:`
 out vec3 ray;
 void main(){
  vec2 pos=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;
  ray=vec3(pos*vec2(lens.x,1.)*lens.y*.5,1.);
  gl_Position=vec4(pos,1.,1.);
 }`,
 skyFS:`
 in vec3 ray; out vec4 frag;
 void main(){
  vec3 d=normalize(basis*ray),st=normalize(sky*ray);
  float h=state.x;
  float limb=sqrt(h*(2.*R+h))/(R+h);
  float above=d.z+limb;
  float air=1.-smoothstep(5500.,72000.,h);
  vec2 uv=vec2(atan(st.x,st.y)/(2.*PI)+.5,.5-(asin(st.z)+.39)/2.79253);
  // Fade the seam and the poles where right ascension is undefined.
  float border=smoothstep(0.,.075,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
  vec3 stars=mix(vec3(.014,.022,.052),textureLod(milky,uv,0.).rgb,border);
  float elev=clamp(above,0.,1.);
  vec3 skyTint=mix(vec3(.76,.855,.953),vec3(.046,.24,.51),pow(elev,.51));
  float rim=exp(-max(0.,above)*95.);
  vec3 c=mix(stars,skyTint,air);
  c+=(1.-air)*vec3(.16,.52,1.)*(rim+.25*exp(-elev*23.));
  c+=(1.-air)*vec3(.66,.52,.33)*rim*rim;
  frag=vec4(c,1.);
 }`,
 earthVS:`
 layout(location=0)in vec3 disk; // azimuth unit vector, normalized ring
 out vec3 local;
 out vec2 coord;
 out vec2 offset;
 out vec3 radial;
 // The difference of two geodetic coordinates, evaluated in the tangent
 // frame to retain the fractional texel when the camera is metres away.
 vec2 deltaGeo(vec3 n){
  float sl=sin(state.y),cl=cos(state.y);
  float x=n.z*cl-n.y*sl,y=n.z*sl+n.y*cl;
  float a=length(vec2(x,n.x));
  float dl=atan(n.x,x);
  float dp=atan(y*cl-a*sl,a*cl+y*sl);
  vec2 close=vec2(n.x/max(.0001,cl),n.y);
  return mix(close,vec2(dl,dp),smoothstep(.00002,.0004,length(n.xy)));
 }
 float elevation(vec2 point){
  vec2 q=point/80.-.5,t=fract(q);ivec2 i=ivec2(floor(q));
  float a=texelFetch(rockMap,i&2047,0).r,b=texelFetch(rockMap,(i+ivec2(1,0))&2047,0).r;
  float c=texelFetch(rockMap,(i+ivec2(0,1))&2047,0).r,d=texelFetch(rockMap,(i+1)&2047,0).r;
  return mix(mix(a,b,t.x),mix(c,d,t.x),t.y);
 }
 float heightAt(vec2 at,vec2 uv,float land,float lod){
  float m=textureLod(rockMap,at/163840.,max(0.,lod)).r;
  if(lod<1.)m=mix(elevation(at),m,smoothstep(0.,1.,lod));
  m*=945.;
  m+=textureLod(noiseMap,at*(.45/2048.),max(0.,lod+1.)).r*7.;
  return m*land;
 }
 void main(){
  float h=state.x;
  float extent=R*(acos(R/(R+h))+.039);
  float start=max(28.,.54*h);
  float arc=start*(exp(disk.z*log(1.+extent/start))-1.);
  float angle=arc/R;
  radial=vec3(disk.xy*sin(angle),cos(angle));
  vec2 dg=deltaGeo(radial);
  coord=state.zy+dg;
  offset=tile+dg*R;
  float ht=0.,ground=0.;
  if(state.x<550000.){
  float shore=smoothstep(.355,.557,sampleGlobe(coord,0.).g);
  float lod=max(0.,log2(max(1.,arc/4400.)));
  ht=heightAt(offset,coord,shore,lod);
  ground=heightAt(tile,state.zy,smoothstep(.355,.557,sampleGlobe(state.zy,0.).g),0.);
  float amplitude=1.-smoothstep(120000.,550000.,h);
  ht*=amplitude;ground*=amplitude;
  ht=mix(ground,ht,max(smoothstep(25.,106.,h),smoothstep(34.,112.,arc)));
  }
  float drop=sin(.5*angle);
  local=vec3(radial.xy*(R+ht),ht-h-ground-2.*(R+ht)*drop*drop);
  gl_Position=project(transpose(basis)*local);
 }`,
 earthFS:`
 uniform float footprint;
 in vec3 local;
 in vec2 coord,offset;
 in vec3 radial;
 out vec4 frag;
 void main(){
  vec3 n=normalize(radial),v=normalize(-local);
  float facing=max(0.,dot(n,v));
  float distanceM=length(local);
  float mapScale=max(length(dFdx(coord)),length(dFdy(coord)));
  vec3 map=sampleGlobe(coord,max(0.,log2(max(.000001,mapScale)*3500.)));
  float land=smoothstep(.355,.557,map.g);
  float day=smoothstep(-.25,.23,dot(n,sun));
  float haze=exp(-facing*4.7);
  float cloud=map.r;
  float light=max(0.,map.b-.033)*(1.-.8*cloud)*(1.-day*.9);
  vec3 sea=mix(vec3(.01,.05,.133),vec3(.022,.25,.396),day);
  vec3 base=mix(sea,mix(vec3(.044,.092,.17),vec3(.235,.317,.247),day)*(.78+map.g*.46),land);
  base+=vec3(1.58,.97,.42)*light;
  float fine=1.-smoothstep(19000.,102000.,state.x);
  if(fine>0.){
  vec3 rock=texture(rockMap,offset/163840.).rgb;
  vec3 grain=texture(noiseMap,offset*(.45/2048.)).rgb;
  vec3 closeGrain=texture(noiseMap,offset*(18./2048.)).rgb;
  vec3 norm=normalize(cross(dFdx(local),dFdy(local)));
  if(dot(norm,n)<0.)norm=-norm;
  float bright=.49+rock.g*.57+dot(norm,vec3(-.21,.13,.11));
  float stony=smoothstep(.12,.57,rock.b+.12*(grain.r-.5));
  vec3 hill=mix(vec3(.235,.323,.176),vec3(.495,.47,.43),stony);
  hill=mix(hill,vec3(.90,.94,1.),smoothstep(.70,.89,rock.r+grain.g*.055));
  hill=hill*bright+vec3(.039,.064,.097)+.18*(grain.r-.45)+.15*(closeGrain.g-.5);
  vec2 waterUV=offset*(92./163840.)+state.w*vec2(.003,-.002);
  vec3 wave=texture(noiseMap,waterUV).rgb+texture(noiseMap,waterUV*2.5-state.w*.009).rgb-1.;
  vec3 ocean=mix(vec3(.018,.138,.252),vec3(.085,.38,.45),.5+.26*wave.r+.22*wave.g);
  ocean+=vec3(.32,.39,.45)*pow(1.-max(0.,dot(v,normalize(n+.073*wave))),4.);
  vec3 canyon=mix(ocean,hill,land);
  float air=1.-exp(-distanceM*(.000023+.00009*(1.-smoothstep(20.,5600.,state.x))));
  canyon=mix(canyon,vec3(.676,.785,.91),air);
  base=mix(base,canyon,fine);
  }
  vec3 cloudColor=mix(vec3(.47,.59,.76),vec3(.95,.96,.99),day);
  base+=cloudColor*cloud*(.66+.28*haze)*(1.-fine);
  float scatter=exp(-facing*3.35)*(1.-fine);
  base=mix(base,vec3(.076,.365,.79),scatter);
  base+=vec3(.76,.57,.34)*exp(-facing*facing*135.)*(1.-fine);
  if(footprint>0.&&state.x<38.){
   vec2 plane=vec2(dot(local.xy,basis[0].xy),dot(local.xy,normalize(basis[2].xy))-footprint);
   float dist=state.x-6.;
   vec2 f=plane/(vec2(6.,4.)+dist*.3);
   vec2 pad=(abs(plane)-vec2(2.52,2.2))*vec2(1.6,.95);
   float shade=.74*exp(-1.3*dot(f,f))/(1.+dist*.22);
   if(plane.y<0.)shade+=.58*exp(-dot(pad,pad)*2.-dist*3.);
   base*=1.-min(.94,shade*(1.-smoothstep(15.,32.,dist)));
  }
  frag=vec4(base,1.);
 }`,
 hullVS:`
 layout(location=0)in vec3 pos;layout(location=1)in vec3 normal;
 layout(location=2)in vec4 albedo;layout(location=3)in float gear;
 uniform mat3 body;
 uniform vec3 center;
 out vec3 N,P;out vec4 material;
 void main(){
  vec3 pt=pos*.00025;
  if(gear>.5){
   float extend=1.-smoothstep(35.,136.,state.x);
   if(extend==0.){gl_Position=vec4(2.,2.,2.,1.);return;}
   pt.z*=extend;
   pt.x*=mix(.72,1.,extend);
  }
  N=body*normal;P=body*pt+center;material=albedo;
  if(albedo.b>albedo.r&&albedo.a>.01){
   float hot=smoothstep(6.,16.,state.x);
   material.rgb*=.11+.89*hot;material.a*=hot;
  }
  gl_Position=project(P);
 }`,
 hullFS:`
 in vec3 N,P;in vec4 material;out vec4 frag;
 void main(){
  vec3 n=normalize(N),v=normalize(-P);
  vec3 key=normalize(transpose(basis)*sun+vec3(-.2,.64,-.33));
  float beam=max(0.,dot(n,key));
  vec3 env=vec3(.19,.265,.42)+vec3(.41,.45,.54)*max(n.y,0.)+vec3(.14,.23,.38)*max(n.x,0.);
  vec3 lighting=env+vec3(.74,.51,.28)*beam;
  vec3 c=material.rgb*lighting;
  c+=vec3(.6,.8,1.)*(.29*pow(1.-max(dot(n,v),0.),4.)+.4*pow(max(0.,dot(reflect(-key,n),v)),28.));
  c+=material.rgb*material.a*2.4;
  frag=vec4(c,1.);
 }`
}
shaders.cloudVS=shaders.skyVS
shaders.cloudFS=`
 in vec3 ray;out vec4 frag;
 void main(){
  vec3 v=normalize(basis*ray);
  float dh=state.x-5500.,b=(R+state.x)*v.z,c=dh*(2.*R+state.x+5500.);
  float det=b*b-c;
  if(det<=0.)discard;
  float t=dh>0.?c/(-b+sqrt(det)):sqrt(det)-b;
  if(t<=0.||t>400000.)discard;
  vec2 xy=tile+t*v.xy/vec2(max(.15,cos(state.y)),1.)+vec2(state.w*10.,0.);
  vec2 uv=xy/163840.;
  float detail=texture(noiseMap,uv).r*.58+texture(noiseMap,uv*5.).r*.30+texture(noiseMap,uv*23.).r*.12;
  float a=smoothstep(.51,.72,detail)*.85*(1.-smoothstep(94000.,400000.,t));
  float inside=1.-smoothstep(0.,550.,abs(dh));
  frag=vec4(vec3(.81,.87,.94)+detail*.1,mix(a,.48,inside)*(1.-smoothstep(31000.,100000.,state.x)));
  gl_FragDepth=project(t*normalize(ray)).z/(t/length(ray))*.5+.5;
 }`
function globeGrid(count=384,rings=160){
 const vs=new Float32Array(count*(rings+1)*3),ix=new Uint16Array(rings*count*6)
 let j=0
 for(let k=0;k<=rings;k++)for(let i=0;i<count;i++){
  let a=i*Math.PI*2/count,b=k*count+i,c=k*count+(i+1)%count
  vs.set([Math.cos(a),Math.sin(a),k/rings],3*b)
  if(k<rings){ix.set([b,b+count,c+count,b,c+count,c],j);j+=6}
 }
 return {vs,ix}
}
function hullPose(p,aspect){
 // Model coordinates are right, forward, up. Camera coordinates are
 // right, up, forward. A chase boom lags a turn and tracks pitch.
 let ground=smooth(72,15,p.h)
 let a=mix(.23+.13*p.pilot,p.pitch,ground),b=.43*p.bank*(1-ground),c=-p.bank*.105*(1-ground)
 let cx=Math.cos(c),sx=Math.sin(c),r=[cx,0,-sx],f=[sx*Math.cos(a),Math.sin(a),cx*Math.cos(a)]
 let u=cross(f,r),body=[add(mul(r,Math.cos(b)),u,-Math.sin(b)),f,add(mul(u,Math.cos(b)),r,Math.sin(b))]
 let z=Math.max(25,22/aspect)*(1+.13*Math.max(0,p.thrust)),center=[0,-z*.173,z]
 // The camera sits six metres above the gear. Keep the soles on the
 // same plane as the terrain under the chase camera at zero clearance.
 center[1]=mix(center[1],(-4.2+z*Math.sin(p.pitch))/Math.cos(p.pitch),ground)
 return {center,body}
}
async function buildRenderer(gl){
 function program(name){
  let prog=gl.createProgram()
  for(const [type,ext] of [[gl.VERTEX_SHADER,'VS'],[gl.FRAGMENT_SHADER,'FS']]){
   let sh=gl.createShader(type)
   gl.shaderSource(sh,shaders.common+shaders[name+ext]);gl.compileShader(sh)
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(name+ext+' '+gl.getShaderInfoLog(sh))
   gl.attachShader(prog,sh);gl.deleteShader(sh)
  }
  gl.linkProgram(prog)
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
  gl.useProgram(prog)
  let loc={}
  for(let key of ['basis','sun','sky','lens','tile','state','body','center','footprint'])loc[key]=gl.getUniformLocation(prog,key)
  ;['worldMap','basin','rockMap','noiseMap','milky'].forEach((key,i)=>gl.uniform1i(gl.getUniformLocation(prog,key),i))
  return {prog,loc}
 }
 const earth=program('earth'),stars=program('sky'),cloud=program('cloud'),hull=program('hull')
 const grid=globeGrid()
 function geometry(data,attrs,index){
  let vao=gl.createVertexArray();gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
  attrs.forEach((args,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,...args)})
  if(index){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW)}
  gl.bindVertexArray(null)
  return vao
 }
 let globeVAO=geometry(grid.vs,[[3,gl.FLOAT,false,0,0]],grid.ix)
 let max=gl.getParameter(gl.MAX_TEXTURE_SIZE)
 const files=['earth','basin','range','relief','galaxy']
 let assets=await Promise.all([...files.map(async(name,i)=>{
   let blob=await (await fetch(name+'.webp')).blob(),bmp=await createImageBitmap(blob)
   let limit=Math.min(max,i===0?4096:i===1&&innerWidth<850?4096:8192)
   if(bmp.width>limit){
    let small=await createImageBitmap(bmp,{resizeWidth:limit,resizeHeight:Math.round(bmp.height*limit/bmp.width),resizeQuality:'high'})
    bmp.close();bmp=small
   }
   gl.activeTexture(gl.TEXTURE0+i)
   gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,i===4?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
   if(i!==2&&i!==3)gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bmp);bmp.close()
   if(i!==4)gl.generateMipmap(gl.TEXTURE_2D)
  }),fetch('hull.bin').then(r=>r.arrayBuffer())])
 const mesh=assets[5],shipVAO=geometry(mesh,[[3,gl.SHORT,false,16,0],[3,gl.BYTE,true,16,6],[4,gl.UNSIGNED_BYTE,true,16,12],[1,gl.UNSIGNED_BYTE,false,16,9]])
 if(gl.getError()!==gl.NO_ERROR)throw Error('GPU initialization failed')
 let scale=1,last=0,cost=16,index=0
 return function render(p,w,h,showHull){
  let now=performance.now()
  if(last&&now-last<160)cost=mix(cost,now-last,.1)
  last=now
  if(++index%45===0){
   if(cost>22)scale=Math.max(.62,scale-.08)
   else if(cost<17.3)scale=Math.min(1,scale+.04)
  }
  const target=Math.min(1,Math.sqrt(2220000/(w*h)))*scale
  const width=Math.round(target*w),height=Math.round(target*h)
  if(gl.canvas.width!==width||gl.canvas.height!==height){gl.canvas.width=width;gl.canvas.height=height}
  gl.viewport(0,0,width,height)
  let aspect=w/h,basis=p.basis.flat(),sky=p.sky.flat()
  const set=({prog,loc},solid=false)=>{
   gl.useProgram(prog)
   gl.uniformMatrix3fv(loc.basis,false,basis);gl.uniformMatrix3fv(loc.sky,false,sky)
   gl.uniform3fv(loc.sun,p.sun);gl.uniform4f(loc.state,p.h,p.lat,p.lon,p.time)
   gl.uniform4f(loc.lens,aspect,p.fov,solid?1:Math.max(.2,p.h*.025),solid?500:16000000+p.h)
   gl.uniform2f(loc.tile,((p.lon+Math.PI)*R)%163840,((p.lat+Math.PI*.5)*R)%163840)
  }
  gl.clear(gl.DEPTH_BUFFER_BIT)
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE)
  set(earth)
  const pose=hullPose(p,aspect)
  gl.uniform1f(earth.loc.footprint,showHull?pose.center[2]*Math.cos(p.pitch)+pose.center[1]*Math.sin(p.pitch):0)
  gl.bindVertexArray(globeVAO);gl.drawElements(gl.TRIANGLES,grid.ix.length,gl.UNSIGNED_SHORT,0)
  gl.bindVertexArray(null);gl.disable(gl.CULL_FACE)
  // Sky fragments behind terrain are rejected before sampling the stars.
  gl.depthFunc(gl.LEQUAL);set(stars);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthFunc(gl.LESS)
  if(p.h<100000){
   set(cloud);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
   gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND)
  }
  if(showHull){
   gl.clear(gl.DEPTH_BUFFER_BIT);set(hull,true)
   gl.uniformMatrix3fv(hull.loc.body,false,pose.body.flat());gl.uniform3fv(hull.loc.center,pose.center)
   gl.bindVertexArray(shipVAO);gl.drawArrays(gl.TRIANGLES,0,mesh.byteLength/16);gl.bindVertexArray(null)
  }
 }
}
