// Shared by the tornado, the dust front (haboob.js) and the hurricane.
globalThis.stormKit=gl=>{
 if(gl.stormKit)return gl.stormKit
 const link=(vertex,fragment)=>{
  const p=gl.createProgram()
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(type)
   gl.shaderSource(shader,'#version 300 es\nprecision highp float;precision highp sampler3D;precision highp sampler2DArray;\n'+src)
   gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
   gl.attachShader(p,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(p)
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
  const at={}
  for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i--;){const n=gl.getActiveUniform(p,i).name;at[n]=gl.getUniformLocation(p,n)}
  return {p,at}
 }
 // One repeating block of layered value noise, made once on first use.
 let noise
 function block(unit){
  if(noise)return noise
  const N=32,data=new Uint8Array(N*N*N)
  let seed=9241
  const rand=()=>(seed=seed*16807%2147483647)/2147483647
  for(const [cells,gain] of [[4,.5],[8,.32],[16,.18]]){
   const g=Float32Array.from({length:cells**3},rand),k=cells/N
   const ease=t=>t*t*(3-2*t),at=(x,y,z)=>g[(x%cells)+cells*((y%cells)+cells*(z%cells))]
   for(let z=0,i=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++,i++){
    const a=x*k|0,b=y*k|0,c=z*k|0,u=ease(x*k-a),v=ease(y*k-b),w=ease(z*k-c)
    const row=(b,c)=>at(a,b,c)*(1-u)+at(a+1,b,c)*u
    data[i]+=255*gain*((row(b,c)*(1-v)+row(b+1,c)*v)*(1-w)+(row(b,c+1)*(1-v)+row(b+1,c+1)*v)*w)
   }
  }
  // Spread the middle values so folds and gaps both appear.
  for(let i=0;i<data.length;i++)data[i]=Math.max(0,Math.min(255,(data[i]-127)*1.9+127))
  noise=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_3D,noise)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1)
  gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,N,N,N,0,gl.RED,gl.UNSIGNED_BYTE,data)
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  return noise
 }
 // How far away every pixel of the finished scene is. The visible buffer is
 // only read here, never written. It has to share the format of the copy.
 let scene,copy,sw=0,sh=0
 function depthOf(unit,w,h,target){
  if(w!==sw||h!==sh){
   sw=w;sh=h
   if(scene)gl.deleteTexture(scene)
   copy??=gl.createFramebuffer()
   scene=gl.createTexture()
   gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,scene)
   gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH24_STENCIL8,w,h)
   for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST)
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
   gl.bindFramebuffer(gl.FRAMEBUFFER,copy)
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_STENCIL_ATTACHMENT,gl.TEXTURE_2D,scene,0)
  }
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,target);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,copy)
  gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.DEPTH_BUFFER_BIT,gl.NEAREST)
  return scene
 }
 return gl.stormKit={link,noise:block,depthOf}
}
// The tornado funnel as a lit volume. The engine supplies where the storm
// stands, how strong it is, what it has picked up and the haze in front of
// it (weather::twister in source/storms.h). Every view ray gathers the
// density of the funnel, the dust at its foot and the cloud it hangs from.
//
// The gathering runs in a small picture of its own, so the cost stays the
// same on a large screen. It is kept in three depths: dust in front of the
// funnel, the near half and the far half. Each is then laid over the scene
// against the real depth buffer, so trees and hills can stand in front of
// the funnel, inside its dust or behind it.
globalThis.twisterPass=(gl,small)=>{
 const NOISE=12,LAYERS=14
 const {link,noise:makeNoise}=globalThis.stormKit(gl)
 const march=link(`out vec2 uv;
  void main(){uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.)*2.-1.;gl_Position=vec4(uv,0.,1.);}`,`
  in vec2 uv;
  layout(location=0) out vec4 front;
  layout(location=1) out vec4 near;
  layout(location=2) out vec4 far;
  uniform sampler3D noise;
  uniform mat3 back; // from the view to the land
  uniform vec2 lens;
  uniform vec3 base,sun,ambient,dust,haze;
  uniform vec4 shape;   // height, span, force, flash
  uniform vec4 load;    // spray, leaf, soot, ash share of the soot
  uniform vec4 phase;   // sway one, sway two, turn, climb
  uniform vec3 cut;     // depth of the axis, funnel radius, haze share
  uniform float steps;
  uniform float breadth; // everything below is measured in breadths
  const float TAU=6.2831853;
  vec2 axis(float u){
   return vec2(u*(13.+8.*sin(u*6.+phase.x)),u*8.*cos(phase.y+u*4.));
  }
  // Same profile as the wind and the mesh: a rope when weak, a wedge when
  // strong. It opens into the cloud base instead of ending in a flat disc.
  float girth(float u){
   float v=clamp(u,0.,1.1),open=smoothstep(.62,1.08,v);
   return shape.y*(1.5+6.*shape.z*shape.z+8.*v+25.*v*v*v)+(24.+60.*shape.z)*open*open;
  }
  void main(){
   vec3 ray=normalize(back*vec3(uv*lens,1.));
   float facing=1./length(vec3(uv*lens,1.));
   float H=shape.x,f=shape.z,foot=girth(0.);
   float skirt=foot*1.9+7.+15.*f,lift=9.+17.*f;
   float deck=95.+125.*f,top=H*1.75;
   // Clip to the cylinder that holds the whole storm.
   vec3 eye=-base/breadth;
   float reach=deck*1.08+18.;
   float a=dot(ray.xy,ray.xy),b=dot(eye.xy,ray.xy),c=dot(eye.xy,eye.xy)-reach*reach;
   float disc=b*b-a*c;
   front=near=far=vec4(0.);
   if(disc<=0.)discard;
   disc=sqrt(disc);a=max(a,1e-6);
   float t0=(-b-disc)/a,t1=(-b+disc)/a;
   float z0=(-5.-eye.z)/ray.z,z1=(top-eye.z)/ray.z;
   if(abs(ray.z)>1e-5){t0=max(t0,min(z0,z1));t1=min(t1,max(z0,z1));}
   t0=max(t0,1./breadth);
   if(t1<=t0)discard;
   float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   // Seen from above, the cloud thins out so the turning funnel shows.
   float lid=1.-.88*smoothstep(H*.9,H*1.7,eye.z);
   vec3 light=normalize(vec3(sun.xy,max(sun.z,.12)));
   vec3 soot=mix(vec3(.17,.155,.15),vec3(.44,.43,.43),load.w);
   float t=t0,clear=1.;
   int slot=0;
   vec4 sum=vec4(0.);
   for(float i=0.;i<steps&&t<t1&&clear>.02;i++){
    vec3 p=eye+ray*t;
    float u=p.z/H;
    vec2 q=p.xy-axis(clamp(u,0.,1.2));
    float r=length(q),R=girth(u);
    float ground=smoothstep(-4.,1.,p.z);
    // Distance to whichever part is closest sets the stride.
    float toCore=r-R*1.22;
    float toSkirt=max(r-skirt*1.75,p.z-lift*2.1);
    float toDeck=max(r-reach,H*.84-p.z);
    float gap=min(toCore,min(toSkirt,toDeck));
    // Fine steps belong to the wall. Dust and cloud take longer ones,
    // but never step across the funnel standing inside them.
    float fold=max(.5/breadth+.0024*t,R*.21);
    float stride=gap>0.?max(gap*.62,.9+R*.05):toCore<0.?min(fold,9.):
     clamp(toCore*.62,fold,p.z>H*.8?deck*.17:skirt*.2);
    float at=t+stride*(i<1.?mix(.5,jitter,1./breadth):.5);
    if(gap<stride){
     float metres=at*breadth;
     float around=atan(q.y,q.x)/TAU;
     // Coordinates turn with the wind and wind upward around the axis.
     float turn=2.*around-phase.z;
     float broad=textureLod(noise,vec3(turn+u*1.7,p.z*.0125-phase.w,r*.013),0.).r;
     float fine=textureLod(noise,vec3(2.*turn+u*7.,p.z*.036-2.*phase.w,r*.05+.37),0.).r;
     // Torn shreds, only where they are large enough to see.
     float shred=at<420.&&u<1.1?mix(textureLod(noise,vec3(5.*turn+u*19.,p.z*.10-5.*phase.w,r*.13+.71),0.).r,.5,smoothstep(60.,420.,at)):.5;
     float puff=broad*.52+fine*.28+shred*.2;
     float edge=R*(.66+.86*(puff-.2));
     float core=smoothstep(edge,edge*.72,r)*(.35+.8*fine+.6*shred);
     // Bands of condensation spiral up the wall.
     float band=.5+.5*sin(TAU*(2.*turn+u*5.5)+5.*broad);
     core*=.76+.42*band;
     core*=mix(.5+.5*f,1.,smoothstep(0.,.35,u))*smoothstep(1.25,.98,u);
     // Dust is thrown outward and rolls back over itself at the foot.
     float ring=r/skirt,hump=lift*(.45+.95*smoothstep(1.3,.55,ring))*(.36+1.25*puff);
     float cloud=smoothstep(hump,hump*.22,p.z)*smoothstep(1.72,.72,ring+.75*(fine-.5))*(.2+1.7*puff*puff);
     // The rotating cloud base above. Ragged below, soft at its rim.
     float wide=r/deck;
     float rim=wide+.95*(broad-.5)+.4*(fine-.5)-.28*smoothstep(1.,1.4,u);
     float roof=smoothstep(H*(.97+.16*wide-.22*(puff-.45)),H*(1.14+.1*wide),p.z)*smoothstep(1.72,1.12,u)*smoothstep(1.,.12,rim);
     float sigma=(core*5./(R+2.)+cloud*(4.6+2.*f)/skirt+roof*.03*lid)*ground;
     // Leave a few metres of sight to anyone standing in it.
     sigma*=.12+.88*smoothstep(2.,34.,metres);
     if(sigma>.0002){
      // Sun on the outside of the wall, dark in its folds and underneath.
      vec3 n=vec3(q/max(r,.01),.18);
      float depth=clamp(r/max(edge,.1),0.,1.);
      float lit=clamp(.5+.5*dot(n,light),0.,1.)*mix(.35,1.,depth);
      lit*=.3+.65*puff+.6*shred;
      // From above, sunlit arms wind into a dark eye.
      float over=(1.-lid)*smoothstep(.45,.85,u);
      float arms=.5+.5*sin(TAU*turn+6.5*log(r+4.)+3.*(broad-.5));
      lit=mix(lit,(.12+1.05*arms*(.6+.8*fine))*smoothstep(0.,R*.75,r),over);
      sigma*=1.-over*.75*(1.-arms)*smoothstep(R*.35,R*.9,r);
      float dusty=max(cloud/(cloud+core+.001),smoothstep(.52,.02,u+.25*(broad-.5)));
      vec3 wet=mix(vec3(.36,.40,.45),vec3(.80,.84,.88),lit);
      vec3 loose=mix(dust*.46,min(dust*1.22+.05,vec3(1.)),lit);
      vec3 col=mix(wet,loose,dusty);
      col=mix(col,mix(vec3(.33,.52,.62),vec3(.90,.97,1.),lit),load.x*smoothstep(.8,.02,u));
      col=mix(col,mix(vec3(.20,.17,.11),vec3(.44,.47,.26),lit),.62*load.y*smoothstep(.62,.04,u)*(.45+.55*band));
      col=mix(col,soot*(.55+.8*lit),load.z*(.42+.5*band)*smoothstep(1.05,.5,u));
      col=mix(col,mix(vec3(.23,.26,.31)+.26*lit,haze*.8,.35+.4*smoothstep(.2,1.,wide)),smoothstep(.74,1.04,u)*(1.-over));
      // A wide one is so thick with earth that little light comes through.
      col*=1.-.5*smoothstep(1.,8.,breadth)*smoothstep(1.1,.6,u);
      // Far off, a funnel is a dark shape against a paler sky.
      col*=1.-.52*smoothstep(110.,560.,metres)*(1.-.45*smoothstep(.75,1.15,u));
      col=mix(col,haze,cut.z)*ambient+vec3(.38,.5,.69)*shape.w*(.25+.75*smoothstep(.1,.95,u));
      // Hand over to the next depth once the ray passes its border.
      float z=metres*facing;
      int next=z<cut.x-cut.y?0:z<cut.x?1:2;
      if(next>slot){
       if(slot==0)front=sum;else near=sum;
       sum=vec4(0.);clear=1.;slot=next;
      }
      float alpha=1.-exp(-sigma*stride);
      sum+=vec4(col*alpha,alpha)*clear;clear*=1.-alpha;
     }
    }
    t+=stride;
   }
   if(slot==0)front=sum;else if(slot==1)near=sum;else far=sum;
  }`)
 const lay=link(`uniform float depth;out vec2 uv;
  void main(){uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(uv*2.-1.,.1/depth-1.,1.);}`,`
  in vec2 uv;uniform sampler2DArray layers;uniform float layer;uniform vec2 texel,used;out vec4 pixel;
  void main(){
   // Two soft taps even out the stride jitter of the small picture.
   vec2 at=uv*used;
   pixel=.5*(texture(layers,vec3(min(at+texel*vec2(.5,.25),used-.5*texel),layer))+texture(layers,vec3(min(at-texel*vec2(.5,.25),used-.5*texel),layer)));
   if(pixel.a<.003)discard;
  }`)
 let noise,layers,fb,W=0,H=0
 function resize(w,h){
  if(w===W&&h===H)return
  W=w;H=h
  if(layers)gl.deleteTexture(layers)
  fb??=gl.createFramebuffer()
  layers=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+LAYERS);gl.bindTexture(gl.TEXTURE_2D_ARRAY,layers)
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA8,w,h,3)
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D_ARRAY,k,v)
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
  for(let i=0;i<3;i++)gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,layers,0,i)
  gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1,gl.COLOR_ATTACHMENT2])
 }
 // Screen rectangle of the storm, in the -1..1 range, or null when it is
 // out of view. A corner behind the eye means it can fill the screen.
 function bounds(v,axes,lens,wide,top){
  let a=1,b=1,c=-1,d=-1,behind=0,past=15
  for(let i=0;i<8;i++){
   const x=v[1]+(i&1?wide:-wide),y=v[2]+(i&2?wide:-wide),z=v[3]+(i&4?top:-6)
   const at=k=>axes[k]*x+axes[k+1]*y+axes[k+2]*z,depth=at(6),right=at(0),above=at(3)
   past&=(right<-lens[0]*depth?1:0)|(right>lens[0]*depth?2:0)|(above<-lens[1]*depth?4:0)|(above>lens[1]*depth?8:0)
   if(depth<1){behind++;continue}
   const sx=right/(depth*lens[0]),sy=above/(depth*lens[1])
   a=Math.min(a,sx);c=Math.max(c,sx);b=Math.min(b,sy);d=Math.max(d,sy)
  }
  // With a corner behind the eye the rest may still lie wholly past one edge
  // of the view. Then it is out of sight and costs nothing.
  if(behind===8||past)return null
  if(behind)return [-1,-1,1,1]
  a=Math.max(-1,a);b=Math.max(-1,b);c=Math.min(1,c);d=Math.min(1,d)
  return c>a&&d>b?[a,b,c,d]:null
 }
 const wrap=(t,rate)=>{const v=t*rate;return v-Math.floor(v)}
 function draw(v,{axes,back=axes,lens,sun,ambient,w,h,target,level}){
  const [,bx,by,bz,height,span,force,time]=v,wide=v[21]||1
  const girth=wide*span*(1.5+6*force*force),mid=wide*span*(1.5+6*force*force+4+3.2)
  const box=bounds(v,axes,lens,(95+125*force+45)*wide,height*1.75*wide)
  if(!box)return false
  noise??=makeNoise(NOISE)
  // About a third of the size, and never more than a fixed number of
  // pixels. A storm that fills the view is close and blurred, so it takes
  // a smaller corner of the same picture instead of costing more.
  const low=small||level===2,most=Math.min(low?.25:.36,Math.sqrt((low?40000:90000)/(w*h)))
  const cover=(box[2]-box[0])*(box[3]-box[1])*.25*w*h
  const scale=Math.min(most,Math.sqrt((low?14000:28000)/cover))
  resize(Math.max(8,Math.round(w*most)),Math.max(8,Math.round(h*most)))
  const cw=Math.min(W,Math.max(8,Math.round(w*scale))),ch=Math.min(H,Math.max(8,Math.round(h*scale)))
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
  gl.viewport(0,0,cw,ch);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.disable(gl.BLEND)
  gl.bindVertexArray(null)
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.clearColor(0,0,0,1)
  const clip=(W,H,pad)=>{
   const x=Math.max(0,Math.floor((box[0]*.5+.5)*W)-pad),y=Math.max(0,Math.floor((box[1]*.5+.5)*H)-pad)
   gl.scissor(x,y,Math.min(W,Math.ceil((box[2]*.5+.5)*W)+pad)-x,Math.min(H,Math.ceil((box[3]*.5+.5)*H)+pad)-y)
  }
  gl.enable(gl.SCISSOR_TEST);clip(cw,ch,0)
  gl.activeTexture(gl.TEXTURE0+NOISE);gl.bindTexture(gl.TEXTURE_3D,noise)
  gl.activeTexture(gl.TEXTURE0+LAYERS);gl.bindTexture(gl.TEXTURE_2D_ARRAY,null)
  // Depth of the axis on screen, and where its near side begins.
  const axisDepth=axes[6]*bx+axes[7]*by+axes[8]*(bz+Math.min(height*wide,Math.max(0,-bz)))
  // Far away, the depth of the dust no longer tells. One layer does.
  const skirt=girth*1.9+(7+15*force)*wide,near=axisDepth-mid*.6,single=axisDepth>5*skirt+60
  const {p,at}=march
  gl.useProgram(p)
  gl.uniform1i(at.noise,NOISE)
  gl.uniformMatrix3fv(at.back,false,back);gl.uniform2fv(at.lens,lens)
  gl.uniform3f(at.base,bx,by,bz);gl.uniform3f(at.sun,sun[0],sun[1],sun[2]);gl.uniform3fv(at.ambient,ambient)
  // A wide one has dug below the grass, so its dust is dark soil.
  const dug=Math.max(0,Math.min(.9,(wide-1)/5)),soil=[.25,.215,.18].map((c,i)=>v[8+i]+(c-v[8+i])*dug)
  gl.uniform3f(at.dust,...soil);gl.uniform3f(at.haze,v[16],v[17],v[18])
  gl.uniform4f(at.shape,height,span,force,v[20]||0)
  gl.uniform4f(at.load,v[11],v[12]/wide,v[13],v[14]/Math.max(.01,v[13]))
  const TAU=2*Math.PI
  gl.uniform4f(at.phase,wrap(time,.47/TAU)*TAU,wrap(time,.36/TAU)*TAU,wrap(time,2*1.76/TAU),wrap(time,.045))
  gl.uniform3f(at.cut,single?1e9:axisDepth,mid,.34*v[19])
  gl.uniform1f(at.steps,low?32:48);gl.uniform1f(at.breadth,wide)
  gl.drawArrays(gl.TRIANGLES,0,3)
  gl.bindFramebuffer(gl.FRAMEBUFFER,target)
  gl.viewport(0,0,w,h);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  clip(w,h,4)
  gl.useProgram(lay.p)
  gl.bindTexture(gl.TEXTURE_2D_ARRAY,layers)
  gl.uniform1i(lay.at.layers,LAYERS);gl.uniform2f(lay.at.texel,1/W,1/H);gl.uniform2f(lay.at.used,cw/W,ch/H)
  for(const [i,depth] of single?[[0,near]]:[[2,axisDepth],[1,near],[0,axisDepth-skirt*1.5]]){
   gl.uniform1f(lay.at.layer,i);gl.uniform1f(lay.at.depth,Math.max(1.4,depth))
   gl.drawArrays(gl.TRIANGLES,0,3)
  }
  gl.disable(gl.SCISSOR_TEST);gl.disable(gl.BLEND);gl.depthMask(true)
  // What this frame took, for the event cards.
  return {pixels:Math.round(cover*scale*scale),steps:low?32:48}
 }
 return {draw}
}
