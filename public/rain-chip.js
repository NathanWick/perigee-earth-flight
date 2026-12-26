// Rain, snow and hail placed by the graphics card. The processor sends two
// small pictures of the ground and roofs about the eye, whose pixels hold
// heights, and a handful of numbers. Every corner of every drop is then
// worked out here. The sums repeat falling, landing and impact in
// source/storms.h: change both together.
globalThis.rainChipPass=(gl,m)=>{
 const NEAR=12,FAR=14
 const {p,at}=globalThis.stormKit(gl).link(`precision highp int;
  uniform highp sampler2D nearRoofs,farRoofs;
  uniform mat3 axes;uniform vec2 focal;
  uniform int mode,corners,salt,kind;     // mode: 0 in the air, 1 near splashes, 2 far ones
  uniform float wet,force,time,ground,low,approach,day,share,fov,east,eyeZ,small;uniform vec2 ride,slant;
  uniform vec3 haze,box;uniform vec2 tail;
  uniform float shell[5];                 // side, height, from, to, size
  uniform vec4 nearAt,farAt;
  flat out vec3 ink;
  uint hash(uint n){n^=n>>16;n*=0x7feb352du;n^=n>>15;n*=0x846ca68bu;return n^(n>>16);}
  float rand(uint n){return float(hash(n)>>8)/16777216.;}
  float sm(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
  float wrapped(float v,float side){return v-side*floor(v/side+.5);}
  vec2 spot(uint id,vec2 at){
   uint n=hash(id+1u);
   vec2 q=shell[0]*vec2(float(n&65535u),float(n>>16))/65536.+at;
   return vec2(wrapped(q.x,shell[0]),wrapped(q.y,shell[0]));
  }
  // Height of what stands at a place, from the eye. Off the picture, or
  // before it is painted there, it is the ground under the eye.
  float top(vec2 d,out bool known){
   vec2 cell;float z;
   if(max(abs(d.x),abs(d.y))<11.2){
    cell=floor((d+nearAt.zw)*4.);
    z=texelFetch(nearRoofs,(ivec2(nearAt.xy)+ivec2(cell))&127,0).r;
    if(z>-9e5){known=true;return z-eyeZ;}
   }
   vec2 q=d+farAt.zw-.5;cell=floor(q);
   ivec2 k=ivec2(farAt.xy)+ivec2(cell);
   vec4 h=vec4(texelFetch(farRoofs,k&255,0).r,texelFetch(farRoofs,(k+ivec2(1,0))&255,0).r,
    texelFetch(farRoofs,(k+ivec2(0,1))&255,0).r,texelFetch(farRoofs,(k+1)&255,0).r);
   vec2 f=q-cell;
   float a=min(min(h.x,h.y),min(h.z,h.w)),b=max(max(h.x,h.y),max(h.z,h.w));
   // Slopes run on between pixels. Walls and eaves stay upright.
   z=b-a<1.3?mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y):h[int(f.x>=.5)+2*int(f.y>=.5)];
   known=z>-9e5;
   return known?z-eyeZ:ground;
  }
  vec3 look(vec3 d){return d*axes;}
  vec3 eye(vec3 d){return look(vec3((d.x-tail.x)*east,d.y-tail.y,d.z));}
  float seen(float r,float z){return max(r,.42*z/fov);}
  float within(float r){return (shell[2]>0.?sm(shell[2],shell[2]*1.35,r):1.)*sm(shell[3],shell[3]*.78,r);}
  vec3 tint(vec3 c){
   float light=day<0.?1.:day;
   return mix(c*(day<0.?1.:mix(.42,1.,light)),haze,shell[2]>0.?(shell[4]>3.?.52:.3)*light:0.)/255.;
  }
  const vec2 KITE[6]=vec2[6](vec2(1,0),vec2(0,1),vec2(-1,0),vec2(-1,0),vec2(0,-1),vec2(1,0));
  // A crown of three thin spikes, or a hailstone that bounces.
  vec3 splash(vec3 at,float t,float size,int corner){
   bool hail=kind==2;
   float bounce=4.*t*(1.-t);
   vec3 v=eye(at+vec3(0.,0.,.036+(hail?(.09+.34*force)*bounce:0.)));
   if(v.z<.34)return vec3(0.,0.,-1.);
   if(hail)return corner>5?v:v+vec3(KITE[corner]*seen((.012+.027*force)*size*sm(1.,.56,t),v.z),0.);
   float open=(.030+.055*force+.05*t)*size,k=seen(.010*size*sm(1.,.4,t),v.z),side=float(corner/3-1);
   int c=corner%3;
   return v+(c==2?vec3(side*open,(side!=0.?.05:.085)*size*bounce+k,0.):vec3(side*open*.35+(c==0?-k:k),0.,0.));
  }
  void main(){
   gl_Position=vec4(2.,2.,2.,1.);ink=vec3(0.);
   int i=gl_VertexID/corners,corner=gl_VertexID%corners;
   bool close=shell[2]==0.,flakes=kind==1,hail=kind==2,yellow=kind==3,known;
   vec3 tone=yellow?vec3(255,231,48):hail?vec3(229,249,255):vec3(172,187,209);
   vec3 v;
   if(mode==2){
    float beat=time*(3.4+rand(uint(i+51)))+rand(uint(i+977));
    int turn=int(floor(beat));
    uint id=hash(hash(uint(i+6151))+uint(turn));
    vec3 d=vec3(spot(id,-box.xy),low);
    float keep=within(length(d.xy));
    if(keep<=0.||rand(id+3u)>keep)return;
    d.z=top(d.xy,known);
    if(!known||abs(d.z)>shell[3])return;
    v=splash(d,beat-float(turn),(shell[2]>20.?2.6:1.2)*(.6+.7*rand(id+4u))*small,corner);
    ink=tint(tone);
   }else{
    uint id=hash(uint(i+salt));
    if(rand(id+5u)>wet)return;
    float speed=flakes?.77+.78*rand(id+7u):12.+6.*rand(id+7u);
    vec3 way=vec3(ride.x+.65*sin(1.7*time),ride.y+(flakes?.28*sin(float(i)+speed*time):0.),time*speed);
    vec3 d=vec3(spot(id,way.xy-box.xy),0.);
    d.z=wrapped(shell[1]*rand(id+3u)-way.z-box.z,shell[1]);
    float keep=within(length(vec3(d.xy,d.z*shell[0]/shell[1])));
    if(keep<=0.||(!close&&rand(id+17u)>keep))return;
    v=eye(d);
    if(v.z<.43)return;
    float floorAt=top(d.xy,known),t=(floorAt+.058-d.z)*.28;
    if(mode==1){
     if(flakes||!known||t<0.||t>1.||abs(floorAt)>8.)return;
     v=splash(vec3(d.xy,floorAt),t,(.7+.7*rand(id+4u))*small,corner);
     ink=tint(tone);
    }else{
     if(t>=0.)return;
     float fade=sm(.43,2.,v.z)*(close?keep:1.);
     if(flakes||hail){
      float size=flakes?(close?1.:.5+.5*shell[4]):(close?1.:.6+.4*shell[4]);
      float r=(flakes?.009+.015*rand(id+8u):(.011+.029*force))*fade*size*small;
      r=seen(r,v.z);
      vec2 q=KITE[corner%6];
      ink=tint(flakes?vec3(250,250,252):hail&&close&&corner>2?vec3(144,172,204):tone);
      v.xy+=q*vec2(r,r*1.13);
     }else{
      float r=(.0034+.0025*force)*fade*(yellow?1.85:1.)*(1.+.76*approach)*small;
      if(!close)r=seen(r,v.z);
      float streak=(.099+.095*force+rand(id)*.087)*(1.+approach*(1.2+.6*force))*shell[4];
      ink=tint(yellow?(i%3!=0?vec3(255,229,25):vec3(255,251,98)):approach>.25?vec3(213,235,255):vec3(181,205,226));
      if(corner==2||corner==3||corner==4)v+=look(vec3(-slant*streak,streak));
      v.x+=corner==1||corner==2||corner==3?r:-r;
     }
    }
   }
   if(v.z<.05)return;
   gl_Position=vec4(v.xy*focal,.1-v.z,v.z);
  }`,`flat in vec3 ink;out vec4 pixel;
  // Not quite 1: by this upscale.js knows a drop from all else.
  void main(){pixel=vec4(ink,254./255.);}`)
 // The same volumes as shells in source/storms.h.
 const shells=[[22,22,0,10.9,1,4500,0],[66,34,7.5,32,2.1,9000,2700],[200,100,24,98,4.6,11000,3600]]
 const view=new Float32Array(m.memory.buffer,m.rainChipView(),44)
 const blank=gl.createVertexArray()
 function picture(size,unit){
  const id=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,id)
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.R32F,size,size)
  for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST)
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,size,size,gl.RED,gl.FLOAT,new Float32Array(size*size).fill(-1e6))
  gl.bindTexture(gl.TEXTURE_2D,null)
  return {id,size,unit,fresh:true}
 }
 let roofs=null
 // Only rows that changed since the last frame travel to the card.
 function send(t,far,first,last){
  gl.activeTexture(gl.TEXTURE0+t.unit);gl.bindTexture(gl.TEXTURE_2D,t.id)
  if(t.fresh){t.fresh=false;first=0;last=t.size-1}
  if(last<first)return
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,first,t.size,last-first+1,gl.RED,gl.FLOAT,
   new Float32Array(m.memory.buffer,m.roofMap(+far)+4*first*t.size,(last-first+1)*t.size))
 }
 // more: how many times the drops of the processor's version.
 function draw({axes,focal,more=1}){
  const v=view
  if(!v[0])return false
  roofs??=[picture(128,NEAR),picture(256,FAR)]
  send(roofs[0],false,v[36],v[37]);send(roofs[1],true,v[38],v[39])
  const kind=v[1],wet=v[2],share=v[9]
  gl.useProgram(p);gl.bindVertexArray(blank)
  gl.uniform1i(at.nearRoofs,NEAR);gl.uniform1i(at.farRoofs,FAR)
  gl.uniformMatrix3fv(at.axes,false,axes);gl.uniform2fv(at.focal,focal)
  gl.uniform1i(at.kind,kind)
  ;['wet','force','time','ground','approach','','day'].forEach((n,i)=>{if(n)gl.uniform1f(at[n],v[2+i])})
  ;['fov','east','eyeZ','low'].forEach((n,i)=>gl.uniform1f(at[n],v[10+i]))
  gl.uniform3f(at.haze,v[14],v[15],v[16]);gl.uniform2f(at.tail,v[17],v[18])
  gl.uniform2fv(at.ride,v.subarray(40,42));gl.uniform2fv(at.slant,v.subarray(42,44))
  gl.uniform4fv(at.nearAt,v.subarray(28,32));gl.uniform4fv(at.farAt,v.subarray(32,36))
  // Many drops have to be finer, or they close up into a curtain.
  gl.uniform1f(at.small,more>1?.72:1)
  shells.forEach(([side,tall,from,to,size,air,ground],i)=>{
   const thin=(from?share:1)*more,run=(mode,corners,n)=>{
    gl.uniform1i(at.mode,mode);gl.uniform1i(at.corners,corners)
    if(n>0)gl.drawArrays(gl.TRIANGLES,0,corners*Math.floor(n))
   }
   gl.uniform1fv(at['shell[0]'],[side,tall,from,to,size]);gl.uniform3f(at.box,v[19+3*i],v[20+3*i],v[21+3*i])
   const all=(air+(from?0:Math.floor(1800*v[6])))*thin,crown=kind===2?6:9
   gl.uniform1i(at.salt,from?341+side*97:341)
   run(0,6,all)
   if(kind===1)return
   if(from)run(2,crown,ground*thin*wet)
   else run(1,crown,all)
  })
  for(const t of roofs){gl.activeTexture(gl.TEXTURE0+t.unit);gl.bindTexture(gl.TEXTURE_2D,null)}
  return true
 }
 return {draw}
}
