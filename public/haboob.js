// A dust front as a lit volume. The engine supplies where the front stands,
// which way it faces, how strong it is and the air before it (weather::Front
// in source/storms.h). Lengths are metres around the eye.
//
// A small picture gathers the dust along every view ray and keeps the running
// total at four distances (SLICES) from where the ray enters the storm. The
// full picture then reads how far away each pixel is and blends between those
// totals, so trees, hills and houses sink into the dust one after another.
globalThis.haboobPass=(gl,small)=>{
 const NOISE=12,DEPTH=12,LAYERS=14
 const {link,noise:makeNoise}=globalThis.stormKit(gl)
 const shared=`
  uniform vec2 lens;
  uniform mat3 axes;
  uniform vec3 base;
  uniform vec2 heading;  // points from the front into the storm
  uniform vec3 shape;    // height, force, strength
  uniform float cloud;   // from dust, 0, to a cloud that has faded, 1
  const vec3 SLICES=vec3(12.,42.,130.);
  const float WIDE=1700.,DEEP=310.,SWEPT=300.,LEAD=62.;
  // Spent dust leaves the ground.
  float lift(){return 110.*cloud*cloud;}
  vec3 local(vec3 v){return vec3(v.x*heading.y-v.y*heading.x,dot(v.xy,heading),v.z);}
  // Where the ray enters and leaves the box that holds the storm.
  vec2 span(vec3 eye,vec3 ray){
   vec3 inv=1./(ray+vec3(equal(ray,vec3(0.)))*1e-6);
   vec3 a=(vec3(-WIDE,-LEAD,-220.)-eye)*inv,b=(vec3(WIDE,DEEP+SWEPT,shape.x*1.42+lift())-eye)*inv;
   vec3 n=min(a,b),f=max(a,b);
   return vec2(max(max(n.x,n.y),max(n.z,0.)),min(f.x,min(f.y,f.z)));
  }`
 // Two versions of each program. The lite one is for the lowest graphics
 // level: longer strides, no fine curls and no light felt through the dust.
 const programs=[]
 const build=lite=>programs[+lite]??=(()=>{
 const LITE=lite?'\n#define LITE\n':''
 const march=link(`out vec2 uv;
  void main(){uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.)*2.-1.;gl_Position=vec4(uv,0.,1.);}`,LITE+shared+`
  in vec2 uv;
  layout(location=0) out vec4 one;
  layout(location=1) out vec4 two;
  layout(location=2) out vec4 three;
  layout(location=3) out vec4 four;
  uniform sampler3D noise;
  uniform vec3 sun,ambient,dust,haze;
  uniform vec3 drift;    // how far the billows have rolled up, along and in
  uniform float air,shelter,steps;
  float broad(vec3 p){return textureLod(noise,p*vec3(.0042,.0047,.0051)+vec3(0.,drift.z,-drift.x),0.).r;}
  float middle(vec3 p){return textureLod(noise,p.yxz*.0127+vec3(.31,drift.y,-1.9*drift.x),0.).r;}
  // Metres inside the dust, before the billows push its surface around.
  float body(vec3 p){
   // Some stretches of the front tower over the rest.
   float tall=shape.x*(.92+.2*sin(p.x*.0061+1.)+.13*sin(p.x*.0153+p.y*.006+shape.x));
   float v=p.z/tall,trail=p.x*p.x/(WIDE*WIDE)*SWEPT;
   float toe=1.-smoothstep(-.02,.3,v);
   float face=p.y-trail-14.*toe*toe-62.*v*v*v;
   float crest=(tall*(1.-.3*smoothstep(0.,DEEP,p.y-trail))-p.z)*.9;
   float side=(WIDE-120.-abs(p.x))*.5;
   // Rounded where the face turns over into the top.
   float k=max(46.-abs(face-crest),0.);
   return min(min(face,crest)-k*k*.0055,side);
  }
  void main(){
   vec3 ray=normalize(axes*vec3(uv*lens,1.)),eye=local(-base);
   float loose=smoothstep(.02,.5,cloud),white=smoothstep(.1,.6,cloud),raised=lift();
   ray=local(ray);
   vec2 range=span(eye,ray);
   one=two=three=four=vec4(0.);
   if(range.y<=range.x)discard;
   vec3 light=normalize(local(vec3(sun.xy,max(sun.z,.16))));
   float forward=pow(max(dot(ray,light),0.),7.);
   float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   // Inside, a wide stride would show the grain of its own jitter.
   #ifdef LITE
   jitter=mix(.5,jitter,range.x>0.?.4:.1);
   #else
   jitter=mix(.5,jitter,range.x>0.?1.:.35);
   #endif
   float t=range.x,left=1.,border=range.x+SLICES.x;
   int slot=0;
   vec3 sum=vec3(0.);
   for(float i=0.;i<steps&&t<range.y&&left>.012;i++){
    vec3 p=eye+ray*t;p.z-=raised;
    // Past the back of the storm the air is clear, all the way out.
    if(ray.y>0.&&p.y-p.x*p.x/(WIDE*WIDE)*SWEPT>DEEP+30.)break;
    float inside=body(p),stride;
    if(inside<-44.)stride=max(-inside-40.,5.);
    else stride=inside<30.?3.2+.006*t:min(6.+inside*.24,46.);
    #ifdef LITE
    stride*=1.7;
    #endif
    // End a stride at each border, so the totals belong to it.
    bool last=t+stride>=border;
    if(last)stride=max(border-t,.05);
    float at=t+stride*(.15+.7*jitter);
    p=eye+ray*at;p.z-=raised;
    inside=body(p);
    if(inside>-44.){
     float b=broad(p),m=.5,puff=b;
     // Behind the head only broad gusts are left to see.
     #ifdef LITE
     float crisp=mix(1.-smoothstep(25.,75.,inside),.4,loose);
     #else
     float crisp=max(1.-smoothstep(25.,75.,inside),loose);
     #endif
     if(crisp>0.){
      m=middle(p);
      #ifdef LITE
      float n=b;
      #else
      float n=textureLod(noise,p.zxy*.041+vec3(-3.7*drift.x,.57,2.*drift.y),0.).r;
      #endif
      // Heads of dust stand out round, with sharp creases between them.
      puff=mix(b,.56*b+.27*(1.-abs(2.*m-1.))+.17*n,crisp);
     }
     // A spent storm parts into separate clouds that shrink as they fade.
     float d=mix(inside+(puff-.5)*92.,min(inside,34.)+(.6*b+.4*puff-.5)*230.+14.-60.*cloud,loose);
     if(d>0.){
      float back=1.-smoothstep(DEEP*.55,DEEP,p.y-p.x*p.x/(WIDE*WIDE)*SWEPT+60.*(b-.5));
      float dense=mix(.007,.027,shape.y);
      // The head is thickest. Behind it the air opens up in passing gusts.
      float sigma=smoothstep(0.,7.+.008*at,d)*dense*(1.+6.*exp(-d*.042))*(.42+1.16*puff)*back;
      sigma*=mix(1.25,.8,clamp(p.z/shape.x,0.,1.))*shape.z;
      sigma*=mix(1.,smoothstep(0.,.3*shape.x,p.z+20.*(m-.5)),loose)*(1.-smoothstep(.62,1.,cloud));
      // A little sight for whoever stands in it, and none of it indoors.
      sigma*=.12+.88*smoothstep(2.,24.,at);
      sigma*=1.-shelter*(1.-smoothstep(7.,24.,at));
      float v=clamp(p.z/shape.x,0.,1.15);
      // Dust between here and the sun, felt at two reaches.
      #ifdef LITE
      float lean=.9*(m-.5)*crisp;
      #else
      float lean=d<70.?(b-broad(p+light*34.))*1.2+(m-middle(p+light*12.))*.4*crisp:0.;
      #endif
      float lit=.30+.34*v+.22*max(dot(vec3(0.,-1.,.25),light),0.)+.72*lean+.55*(puff-.46);
      // Deep inside, daylight comes down from above.
      lit=mix(lit,.34+.42*smoothstep(-.15,.75,ray.z)+.5*(b-.5),smoothstep(12.,90.,d)*.8);
      lit=clamp(lit,0.,1.);
      vec3 shade=dust*vec3(.47,.39,.34),bright=min(dust*vec3(1.16,1.2,1.32)+.03,vec3(1.));
      vec3 col=mix(shade,mix(dust*vec3(.86,.80,.74),bright,smoothstep(.35,1.,lit)),smoothstep(0.,.62,lit));
      col+=vec3(.30,.19,.08)*forward*(.25+.75*v)*exp(-max(d,0.)*.004);
      col=mix(col,mix(vec3(.60,.64,.70),vec3(1.),smoothstep(.1,.75,lit+.12*v)),white);
      col*=ambient;
      float q=at*air;col=mix(haze*ambient,col,1./(1.+q+q*q));
      float gone=1.-exp(-sigma*stride);
      sum+=col*gone*left;left*=1.-gone;
     }
    }
    t+=stride;
    if(last){
     vec4 total=vec4(sum,1.-left);
     if(slot==0)one=total;else if(slot==1)two=total;else if(slot==2)three=total;
     slot++;
     border=slot==1?range.x+SLICES.y:slot==2?range.x+SLICES.z:1e9;
    }
   }
   four=vec4(sum,1.-left);
   if(slot<3)three=four;
   if(slot<2)two=four;
   if(slot<1)one=four;
  }`)
 const lay=link(`out vec2 uv;
  void main(){uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(uv*2.-1.,0.,1.);}`,LITE+shared+`
  in vec2 uv;uniform sampler2DArray layers;uniform highp sampler2D depth;uniform vec2 texel,used;out vec4 pixel;
  vec4 total(float i){
   // Two soft taps even out the stride jitter of the small picture.
   vec2 at=uv*used,o=texel*vec2(.5,.25);
   #ifdef LITE
   return texture(layers,vec3(min(at,used-.5*texel),i));
   #endif
   return .5*(texture(layers,vec3(min(at+o,used-.5*texel),i))+texture(layers,vec3(min(at-o,used-.5*texel),i)));
  }
  void main(){
   vec3 look=vec3((uv*2.-1.)*lens,1.);
   float reach=length(look),near=texelFetch(depth,ivec2(gl_FragCoord.xy),0).r;
   vec2 range=span(local(-base),local(axes*look/reach));
   if(range.y<=range.x)discard;
   // The scene stores .05 over its distance. The sky stores nothing.
   float t=near>0.?.05/near*reach-range.x:1e9;
   if(t<=0.)discard;
   if(t>=range.y-range.x)pixel=total(3.);
   else{
    int i=t<SLICES.x?0:t<SLICES.y?1:t<SLICES.z?2:3;
    float from=i==0?0.:SLICES[i-1],to=i==3?range.y-range.x:SLICES[i];
    vec4 a=i==0?vec4(0.):total(float(i-1)),b=total(float(i));
    #ifdef LITE
    pixel=mix(a,b,clamp((t-from)/(to-from),0.,1.));
    #else
    // Even dust between two totals fades light by the same share per metre.
    float clearA=1.-a.a,clearB=max(1.-b.a,.004);
    float here=clearA*pow(min(clearB/max(clearA,.004),1.),clamp((t-from)/(to-from),0.,1.));
    float part=clamp((clearA-here)/max(clearA-clearB,.0001),0.,1.);
    pixel=vec4(mix(a.rgb,b.rgb,part),1.-here);
    #endif
   }
   if(pixel.a<.003)discard;
   #ifndef LITE
   // Break up the bands that eight bits leave in a wide, even glow.
   pixel.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
   #endif
  }`)
 return {march,lay}
 })()
 build(small)
 let noise,layers,fb,W=0,H=0,scene,copy,sw=0,sh=0
 function resize(w,h){
  if(w===W&&h===H)return
  W=w;H=h
  if(layers)gl.deleteTexture(layers)
  fb??=gl.createFramebuffer()
  layers=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+LAYERS);gl.bindTexture(gl.TEXTURE_2D_ARRAY,layers)
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA8,w,h,4)
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D_ARRAY,k,v)
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
  const all=[0,1,2,3].map(i=>gl.COLOR_ATTACHMENT0+i)
  all.forEach((a,i)=>gl.framebufferTextureLayer(gl.FRAMEBUFFER,a,layers,0,i))
  gl.drawBuffers(all)
 }
 // How far away every pixel of the finished scene is. The visible buffer is
 // only read here, never written. It has to share the format of the copy.
 function distances(w,h,target){
  if(w!==sw||h!==sh){
   sw=w;sh=h
   if(scene)gl.deleteTexture(scene)
   copy??=gl.createFramebuffer()
   scene=gl.createTexture()
   gl.activeTexture(gl.TEXTURE0+DEPTH);gl.bindTexture(gl.TEXTURE_2D,scene)
   gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH24_STENCIL8,w,h)
   for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST)
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
   gl.bindFramebuffer(gl.FRAMEBUFFER,copy)
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_STENCIL_ATTACHMENT,gl.TEXTURE_2D,scene,0)
  }
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,target);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,copy)
  gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.DEPTH_BUFFER_BIT,gl.NEAREST)
 }
 // Try the copy once. A browser that refuses it keeps the plain dust sheets.
 {
  while(gl.getError()&&!gl.isContextLost());
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
  distances(w,h,null)
  const ok=!gl.getError()&&gl.checkFramebufferStatus(gl.DRAW_FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  gl.activeTexture(gl.TEXTURE0+DEPTH);gl.bindTexture(gl.TEXTURE_2D,null)
  if(!ok)throw Error('The scene depth cannot be copied')
 }
 // Screen rectangle of the storm, in the -1..1 range, or null when it is
 // out of view. A corner behind the eye means it can fill the screen.
 function bounds(v,axes,lens){
  const [,bx,by,bz,fx,fy,height]=v,lift=110*v[17]**2,ahead=-(bx*fx+by*fy),across=-(bx*fy-by*fx)
  if(ahead>-64&&ahead<612&&Math.abs(across)<1702&&-bz<height*1.42+2+lift)
   return Object.assign([-1,-1,1,1],{inside:ahead<20})
  let a=1,b=1,c=-1,d=-1,behind=0,past=15
  for(let i=0;i<8;i++){
   const u=i&1?1700:-1700,s=i&2?610:-62
   const x=bx+u*fy+s*fx,y=by-u*fx+s*fy,z=bz+(i&4?height*1.42+lift:-220)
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
 const wrap=v=>v-Math.floor(v)
 function draw(v,{axes,lens,sun,ambient,w,h,target,level}){
  const box=bounds(v,axes,lens)
  if(!box)return false
  noise??=makeNoise(NOISE)
  // A fixed number of pixels, however large the screen or the storm. From
  // inside there are only broad gusts to see, so fewer will do.
  const low=small||level===2,{march,lay}=build(low),most=Math.min(low?.25:.5,Math.sqrt((low?30000:130000)/(w*h)))
  const cover=(box[2]-box[0])*(box[3]-box[1])*.25*w*h
  const scale=Math.min(most,Math.sqrt((low?box.inside?1600:v[17]>0?11000:7000:box.inside?14000:36000)/cover))
  resize(Math.max(8,Math.round(w*most)),Math.max(8,Math.round(h*most)))
  const cw=Math.min(W,Math.max(8,Math.round(w*scale))),ch=Math.min(H,Math.max(8,Math.round(h*scale)))
  distances(w,h,target)
  const clip=(W,H,pad)=>{
   const x=Math.max(0,Math.floor((box[0]*.5+.5)*W)-pad),y=Math.max(0,Math.floor((box[1]*.5+.5)*H)-pad)
   gl.scissor(x,y,Math.min(W,Math.ceil((box[2]*.5+.5)*W)+pad)-x,Math.min(H,Math.ceil((box[3]*.5+.5)*H)+pad)-y)
  }
  const common=at=>{
   gl.uniformMatrix3fv(at.axes,false,axes);gl.uniform2fv(at.lens,lens)
   gl.uniform3f(at.base,v[1],v[2],v[3]);gl.uniform2f(at.heading,v[4],v[5])
   // A young storm rises out of the ground.
   gl.uniform3f(at.shape,v[6]*(.3+.7*v[0]),v[7],v[0]);gl.uniform1f(at.cloud,v[17])
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
  gl.viewport(0,0,cw,ch);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.disable(gl.BLEND)
  gl.bindVertexArray(null)
  gl.activeTexture(gl.TEXTURE0+LAYERS);gl.bindTexture(gl.TEXTURE_2D_ARRAY,null)
  gl.activeTexture(gl.TEXTURE0+NOISE);gl.bindTexture(gl.TEXTURE_3D,noise)
  gl.enable(gl.SCISSOR_TEST);clip(cw,ch,2)
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.clearColor(0,0,0,1)
  let {p,at}=march
  gl.useProgram(p);common(at)
  gl.uniform1i(at.noise,NOISE)
  gl.uniform3f(at.sun,sun[0],sun[1],sun[2]);gl.uniform3fv(at.ambient,ambient)
  gl.uniform3f(at.dust,v[9],v[10],v[11]);gl.uniform3f(at.haze,v[12],v[13],v[14])
  // The engine's haze after one kilometre, as thickness per metre.
  const f=Math.min(.95,Math.max(0,v[15]))
  gl.uniform1f(at.air,(Math.sqrt(1+4*f/(1-f))-1)/2000)
  gl.uniform1f(at.shelter,v[16])
  const pace=.7+.8*v[7],time=v[8]
  gl.uniform3f(at.drift,wrap(time*.016*pace),wrap(time*.021*pace),wrap(time*.009*pace))
  gl.uniform1f(at.steps,low?22:48)
  gl.drawArrays(gl.TRIANGLES,0,3)
  gl.bindFramebuffer(gl.FRAMEBUFFER,target)
  gl.viewport(0,0,w,h);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  clip(w,h,4)
  ;({p,at}=lay)
  gl.useProgram(p);common(at)
  gl.bindTexture(gl.TEXTURE_3D,null)
  gl.activeTexture(gl.TEXTURE0+DEPTH);gl.bindTexture(gl.TEXTURE_2D,scene)
  gl.activeTexture(gl.TEXTURE0+LAYERS);gl.bindTexture(gl.TEXTURE_2D_ARRAY,layers)
  gl.uniform1i(at.layers,LAYERS);gl.uniform1i(at.depth,DEPTH)
  gl.uniform2f(at.texel,1/W,1/H);gl.uniform2f(at.used,cw/W,ch/H)
  gl.drawArrays(gl.TRIANGLES,0,3)
  gl.activeTexture(gl.TEXTURE0+DEPTH);gl.bindTexture(gl.TEXTURE_2D,null)
  gl.disable(gl.SCISSOR_TEST);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthMask(true)
  // What this frame took, for the event cards.
  return {pixels:Math.round(cover*scale*scale),steps:low?22:48}
 }
 return {draw}
}
