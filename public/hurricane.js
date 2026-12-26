// A hurricane as a lit volume: the turning deck of cloud with its bands, the
// towering wall and the calm hole in the middle. The engine supplies where the
// eye is and how strong it is (weather::Cyclone in source/storms.h), and the
// same numbers drive the wind and the rain. Lengths are metres around the eye
// of the viewer.
//
// The storm is larger than the view, so one small picture gathers the cloud
// along every ray together with how far away most of it is. The full picture
// then lays it behind whatever stands nearer than that.
globalThis.hurricanePass=(gl,small)=>{
 const NOISE=12,DEPTH=12,LAYERS=14
 const {link,noise:makeNoise,depthOf}=globalThis.stormKit(gl)
 const march=link(`out vec2 uv;
  void main(){uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.)*2.-1.;gl_Position=vec4(uv,0.,1.);}`,`
  in vec2 uv;
  layout(location=0) out vec4 ink;
  layout(location=1) out vec4 place;
  uniform sampler3D noise;
  uniform mat3 back; // from the view to the land
  uniform vec2 lens;
  uniform vec3 base,sun,ambient,haze;
  uniform vec4 shape;  // strength, force, turn, which way it spins
  uniform vec3 rim;    // eye, wall, reach
  uniform float air,steps;
  const float TAU=6.2831853,LOW=210.,TOP=640.;
  // The hole widens upward like the seats of a stadium.
  float hole(float z){float v=clamp(z/TOP,0.,1.2);return rim.x*(.72+.75*v*v);}
  float cloud(vec3 p,float r,float at,out float puff){
   float v=clamp((p.z-LOW)/(TOP-LOW),0.,1.);
   float around=atan(p.y,p.x)*shape.w/TAU;
   // Bands wind inward and turn faster near the middle.
   float swirl=around+1.15*log(r/rim.x+.25)-shape.z*(.55+1.6*rim.x/(r+rim.x));
   vec2 q=p.xy;float c=cos(TAU*shape.z*.6),s=sin(TAU*shape.z*.6)*shape.w;q=vec2(c*q.x+s*q.y,c*q.y-s*q.x);
   float broad=textureLod(noise,vec3(q*.0021,p.z*.0026+.3),0.).r;
   float fine=textureLod(noise,vec3(q*.0083+.4,p.z*.011-.7*shape.z),0.).r;
   puff=.62*broad+.38*fine;
   float arm=.5+.5*sin(TAU*2.*swirl+2.4*(broad-.5));
   float edge=hole(p.z)+70.*(fine-.5);
   float inner=smoothstep(edge,edge+34.,r);
   float wall=inner*smoothstep(rim.y+190.,rim.y-20.,r+90.*(broad-.5));
   float outer=smoothstep(rim.z,rim.z*.55,r+300.*(broad-.5));
   // The deck: ragged below, billowing on top, lower and thinner far out.
   float under=LOW+70.*(.5-fine)+45.*(1.-arm),over=mix(TOP,LOW+150.,smoothstep(rim.y,rim.z,r))*(.72+.5*puff);
   float deck=smoothstep(under-25.,under+45.,p.z)*smoothstep(over+20.,over-60.,p.z)*inner*outer*(.25+.95*arm)*smoothstep(.2,.55,puff+.28*arm);
   // Rain hangs below the bands and all the way round the wall.
   float rain=smoothstep(under+60.,under-30.,p.z)*smoothstep(-20.,5.,p.z)*inner*outer*(.12+.88*arm*arm);
   float tower=wall*smoothstep(-20.,10.,p.z)*smoothstep(TOP*1.1,TOP*.82,p.z)*(.35+1.1*puff);
   return deck*.020+tower*.021+rain*(.0006+.0009*shape.y);
  }
  void main(){
   vec3 look=vec3(uv*lens,1.),ray=normalize(back*look),eye=-base;
   ink=vec4(0.);place=vec4(1.);
   // The flat round box around all of it.
   float reach=rim.z+120.,a=max(dot(ray.xy,ray.xy),1e-6),b=dot(eye.xy,ray.xy),c=dot(eye.xy,eye.xy)-reach*reach,d=b*b-a*c;
   if(d<=0.)discard;
   d=sqrt(d);float t0=max((-b-d)/a,2.),t1=(-b+d)/a;
   float z0=(-20.-eye.z)/ray.z,z1=(TOP*1.15-eye.z)/ray.z;
   if(abs(ray.z)>1e-5){t0=max(t0,min(z0,z1));t1=min(t1,max(z0,z1));}
   t1=min(t1,t0+4200.);
   if(t1<=t0)discard;
   vec3 light=normalize(vec3(sun.xy,max(sun.z,.15)));
   float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   float t=t0,left=1.,far=0.,weight=0.;vec3 sum=vec3(0.);
   float grow=pow((t1-t0)/14.+1.,1./steps);
   for(float i=0.;i<steps&&left>.02;i++){
    // Strides grow with distance, so near folds are as crisp as they look.
    float next=t0+14.*(pow(grow,i+1.)-1.),stride=next-t,at=t+stride*(.2+.6*jitter);t=next;
    vec3 p=eye+ray*at;float r=length(p.xy),puff;
    float sigma=cloud(p,r,at,puff)*shape.x;
    // Whoever stands in the rain still sees the land around them.
    sigma*=.06+.94*smoothstep(30.,420.,at);
    if(sigma<1e-5)continue;
    float up=clamp(p.z/TOP,0.,1.);
    // Lit from above and from the side of the sun, dark at the bottom.
    float side=dot(normalize(p.xy+.01),light.xy)*(r<rim.y+80.?-1.:1.);
    float lit=clamp(.10+.62*up*up+.5*(puff-.42)+.16*side*up+.1*light.z,0.,1.);
    vec3 col=mix(vec3(.25,.29,.34),vec3(.94,.96,.98),lit);
    float q=at*air;col=mix(haze,col,1./(1.+q+q*q))*ambient;
    float gone=1.-exp(-sigma*stride);
    sum+=col*gone*left;far+=log2(at)*gone*left;weight+=gone*left;left*=1.-gone;
   }
   ink=vec4(sum,1.-left);
   place=vec4(weight>0.?far/weight/13.:1.);
  }`)
 const lay=link(`out vec2 uv;
  void main(){uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(uv*2.-1.,0.,1.);}`,`
  in vec2 uv;uniform sampler2DArray layers;uniform highp sampler2D depth;uniform vec2 texel,used,lens;out vec4 pixel;
  vec4 soft(float i){
   vec2 at=uv*used,o=texel*vec2(.5,.25);
   return .5*(texture(layers,vec3(min(at+o,used-.5*texel),i))+texture(layers,vec3(min(at-o,used-.5*texel),i)));
  }
  void main(){
   pixel=soft(0.);
   if(pixel.a<.003)discard;
   // The scene stores .05 over its distance. The sky stores nothing.
   float near=texelFetch(depth,ivec2(gl_FragCoord.xy),0).r;
   if(near>0.){
    float t=.05/near*length(vec3((uv*2.-1.)*lens,1.)),mid=exp2(soft(1.).r*13.);
    pixel*=smoothstep(.25,1.15,t/mid);
   }
   pixel.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.*pixel.a;
  }`)
 let noise,layers,fb,W=0,H=0
 function resize(w,h){
  if(w===W&&h===H)return
  W=w;H=h
  if(layers)gl.deleteTexture(layers)
  fb??=gl.createFramebuffer()
  layers=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+LAYERS);gl.bindTexture(gl.TEXTURE_2D_ARRAY,layers)
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA8,w,h,2)
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D_ARRAY,k,v)
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
  for(let i=0;i<2;i++)gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,layers,0,i)
  gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1])
 }
 // [strength, base x, y, z, force, time, spin, eye, wall, reach, haze r, g, b, fog]
 function draw(v,{axes,back=axes,lens,sun,ambient,w,h,target,level}){
  noise??=makeNoise(NOISE)
  const low=small||level===2,most=Math.min(low?.25:.4,Math.sqrt((low?12000:46000)/(w*h))),steps=low?20:34
  resize(Math.max(8,Math.round(w*most)),Math.max(8,Math.round(h*most)))
  const scene=depthOf(DEPTH,w,h,target)
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
  gl.viewport(0,0,W,H);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.disable(gl.BLEND)
  gl.bindVertexArray(null)
  gl.activeTexture(gl.TEXTURE0+LAYERS);gl.bindTexture(gl.TEXTURE_2D_ARRAY,null)
  gl.activeTexture(gl.TEXTURE0+DEPTH);gl.bindTexture(gl.TEXTURE_2D,null)
  gl.activeTexture(gl.TEXTURE0+NOISE);gl.bindTexture(gl.TEXTURE_3D,noise)
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.clearColor(0,0,0,1)
  let {p,at}=march
  gl.useProgram(p)
  gl.uniform1i(at.noise,NOISE)
  gl.uniformMatrix3fv(at.back,false,back);gl.uniform2fv(at.lens,lens)
  gl.uniform3f(at.base,v[1],v[2],v[3]);gl.uniform3f(at.sun,sun[0],sun[1],sun[2]);gl.uniform3fv(at.ambient,ambient)
  gl.uniform3f(at.haze,v[10],v[11],v[12])
  gl.uniform4f(at.shape,v[0],v[4],v[5]*.011*(.7+.6*v[4])%1000,v[6]);gl.uniform3f(at.rim,v[7],v[8],v[9])
  const f=Math.min(.95,Math.max(0,v[13]))*.5
  gl.uniform1f(at.air,(Math.sqrt(1+4*f/(1-f))-1)/2000);gl.uniform1f(at.steps,steps)
  gl.drawArrays(gl.TRIANGLES,0,3)
  gl.bindFramebuffer(gl.FRAMEBUFFER,target)
  gl.viewport(0,0,w,h);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  ;({p,at}=lay)
  gl.useProgram(p)
  gl.bindTexture(gl.TEXTURE_3D,null);gl.bindTexture(gl.TEXTURE_2D,scene)
  gl.activeTexture(gl.TEXTURE0+LAYERS);gl.bindTexture(gl.TEXTURE_2D_ARRAY,layers)
  gl.uniform1i(at.layers,LAYERS);gl.uniform1i(at.depth,DEPTH);gl.uniform2fv(at.lens,lens)
  gl.uniform2f(at.texel,1/W,1/H);gl.uniform2f(at.used,1,1)
  gl.drawArrays(gl.TRIANGLES,0,3)
  gl.activeTexture(gl.TEXTURE0+DEPTH);gl.bindTexture(gl.TEXTURE_2D,null)
  gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthMask(true)
  return {pixels:W*H,steps}
 }
 return {draw}
}
