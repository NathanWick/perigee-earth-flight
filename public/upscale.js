// Draw the world with fewer pixels and rebuild a sharp picture from them.
// Without this the browser stretches the small canvas over the screen, which
// blurs it. The scene goes to a target of its own. One pass smooths its
// edges, one gathers the last frames into a picture of the canvas size
// (GATHER, below), and one sharpens it. A picture that stands alone, such as a
// photo, is rebuilt from its own edges instead. That pass and the sharpening are
// AMD FidelityFX Super Resolution 1.0 (EASU and RCAS), written out for WebGL 2.
//
// Copyright (c) 2021 Advanced Micro Devices, Inc. All rights reserved.
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions: The above copyright
// notice and this permission notice shall be included in all copies or
// substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS",
// WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED
// TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
// NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE
// FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
// TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR
// THE USE OR OTHER DEALINGS IN THE SOFTWARE.
globalThis.upscale=(()=>{
 const KEY='perigee.upscale'
 // share: how many of the usual pixels the world is drawn with.
 // floor: how far slow frames may still shrink it. A picture that starts
 // from half the pixels has less to give away.
 const modes=[
  {id:'off',name:'Off',share:1,floor:0,note:'Can make the picture sharper, or the game faster.'},
  {id:'fast',name:'Faster',share:.5,floor:.82,sharp:.87,crisp:.72,note:'Half the pixels, rebuilt from the last frames and sharpened.'},
  {id:'sharp',name:'Sharper',share:1,floor:0,sharp:.8,crisp:.62,note:'The usual pixels, rebuilt from the last frames and sharpened.'}
 ]
 // mode is the player's choice, null while the computer decides (try-out.js):
 // then the picture is Sharper wherever play stays smooth with it.
 let mode=null,trial=null,ready=false
 // What this computer can draw stays with it, not with a world file.
 try{const i=modes.findIndex(v=>v.id===localStorage.getItem(KEY));if(i>=0)mode=i}catch{}
 const auto=globalThis.tryOut?.('perigee.upscaleAuto',()=>label()),picked=()=>mode??(auto?.on?2:0)
 const VERTEX='#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}'
 const HEAD='#version 300 es\nprecision highp float;precision highp sampler2D;uniform sampler2D photo;out vec4 pixel;\n'
 // Smooth the stairs along edges first, or the next pass would rebuild them
 // faithfully. Find the end of each step on both sides and blend by how near it
 // is, after FXAA by Timothy Lottes. Several samples a pixel would do this too,
 // but they pick up every hairline gap between two faces as a dark dotted line.
 const SMOOTH=HEAD+`uniform vec2 texel;
  float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
  float at(vec2 uv){return luma(textureLod(photo,uv,0.).rgb);}
  void main(){
   vec2 uv=gl_FragCoord.xy*texel;
   vec4 here=textureLod(photo,uv,0.);
   float m=luma(here.rgb),n=at(uv+vec2(0.,texel.y)),s=at(uv-vec2(0.,texel.y)),e=at(uv+vec2(texel.x,0.)),w=at(uv-vec2(texel.x,0.));
   float high=max(m,max(max(n,s),max(e,w))),low=min(m,min(min(n,s),min(e,w))),span=high-low;
   if(span<max(.04,high*.12)){pixel=here;return;}
   float ne=at(uv+texel),sw=at(uv-texel),nw=at(uv+texel*vec2(-1.,1.)),se=at(uv+texel*vec2(1.,-1.));
   bool level=abs(n+s-2.*m)*2.+abs(ne+se-2.*e)+abs(nw+sw-2.*w)>=abs(e+w-2.*m)*2.+abs(ne+nw-2.*n)+abs(se+sw-2.*s);
   float a=level?s:w,b=level?n:e,da=abs(a-m),db=abs(b-m),steep=.25*max(da,db);
   float across=level?texel.y:texel.x,middle;
   if(da>=db){across=-across;middle=.5*(a+m);}else middle=.5*(b+m);
   vec2 walk=level?vec2(texel.x,0.):vec2(0.,texel.y),edge=uv+(level?vec2(0.,.5*across):vec2(.5*across,0.));
   vec2 back=edge,ahead=edge;float lb=0.,la=0.;bool endB=false,endA=false;
   for(int i=0;i<9;i++){
    float stride=i<4?1.:i<7?2.:4.;
    if(!endB){back-=walk*stride;lb=at(back)-middle;endB=abs(lb)>=steep;}
    if(!endA){ahead+=walk*stride;la=at(ahead)-middle;endA=abs(la)>=steep;}
    if(endA&&endB)break;
   }
   float x=level?uv.x-back.x:uv.y-back.y,y=level?ahead.x-uv.x:ahead.y-uv.y;
   bool nearBack=x<y;
   // Only the side that belongs to the step moves.
   float shift=((nearBack?lb:la)<0.)!=(m-middle<0.)?.5-min(x,y)/(x+y):0.;
   // Single stray pixels lean on their neighbours a little.
   float lone=clamp(abs((2.*(n+s+e+w)+ne+nw+se+sw)/12.-m)/span,0.,1.);
   lone=lone*lone*(3.-2.*lone);shift=max(shift,.6*lone*lone);
   pixel=textureLod(photo,uv+(level?vec2(0.,shift*across):vec2(shift*across,0.)),0.);
  }`
 const EDGES=HEAD+`uniform vec2 ratio;
  ivec2 last;
  vec4 at(ivec2 p){return texelFetch(photo,clamp(p,ivec2(0),last),0);}
  float luma(vec4 c){return c.g+.5*(c.r+c.b);}
  // Which way the edge runs through one of the four middle pixels.
  void lean(inout vec2 dir,inout float len,float w,float up,float left,float mid,float right,float down){
   float dc=right-mid,cb=mid-left,most=max(abs(dc),abs(cb)),d=right-left;
   dir.x+=d*w;
   float l=most>0.?clamp(abs(d)/most,0.,1.):0.;len+=l*l*w;
   dc=down-mid;cb=mid-up;most=max(abs(dc),abs(cb));d=down-up;
   dir.y+=d*w;
   l=most>0.?clamp(abs(d)/most,0.,1.):0.;len+=l*l*w;
  }
  vec4 sum;float total;
  void tap(vec2 off,vec2 dir,vec2 len,float lob,float clip,vec4 c){
   vec2 v=vec2(dot(off,dir),dot(off,vec2(-dir.y,dir.x)))*len;
   float d=min(dot(v,v),clip),b=.4*d-1.,a=lob*d-1.;
   b*=b;a*=a;b=1.5625*b-.5625;
   float w=b*a;sum+=c*w;total+=w;
  }
  void main(){
   last=textureSize(photo,0)-1;
   vec2 p=gl_FragCoord.xy*ratio-.5,whole=floor(p);p-=whole;
   ivec2 o=ivec2(whole);
   //    b c
   //  e f g h
   //  i j k l
   //    n o
   vec4 b=at(o+ivec2(0,-1)),c=at(o+ivec2(1,-1)),e=at(o+ivec2(-1,0)),f=at(o),g=at(o+ivec2(1,0)),h=at(o+ivec2(2,0));
   vec4 i=at(o+ivec2(-1,1)),j=at(o+ivec2(0,1)),k=at(o+ivec2(1,1)),l=at(o+ivec2(2,1)),n=at(o+ivec2(0,2)),q=at(o+ivec2(1,2));
   float bl=luma(b),cl=luma(c),el=luma(e),fl=luma(f),gl=luma(g),hl=luma(h),il=luma(i),jl=luma(j),kl=luma(k),ll=luma(l),nl=luma(n),ql=luma(q);
   vec2 dir=vec2(0.);float len=0.;
   lean(dir,len,(1.-p.x)*(1.-p.y),bl,el,fl,gl,jl);
   lean(dir,len,p.x*(1.-p.y),cl,fl,gl,hl,kl);
   lean(dir,len,(1.-p.x)*p.y,fl,il,jl,kl,nl);
   lean(dir,len,p.x*p.y,gl,jl,kl,ll,ql);
   float size=dot(dir,dir);
   dir=size<1./32768.?vec2(1.,0.):dir*inversesqrt(size);
   len*=.5;len*=len;
   float stretch=1./max(abs(dir.x),abs(dir.y));
   vec2 shape=vec2(1.+(stretch-1.)*len,1.-.5*len);
   float lob=.5+(.25-.04-.5)*len,clip=1./lob;
   sum=vec4(0.);total=0.;
   tap(vec2(0.,-1.)-p,dir,shape,lob,clip,b);tap(vec2(1.,-1.)-p,dir,shape,lob,clip,c);
   tap(vec2(-1.,0.)-p,dir,shape,lob,clip,e);tap(-p,dir,shape,lob,clip,f);
   tap(vec2(1.,0.)-p,dir,shape,lob,clip,g);tap(vec2(2.,0.)-p,dir,shape,lob,clip,h);
   tap(vec2(-1.,1.)-p,dir,shape,lob,clip,i);tap(vec2(0.,1.)-p,dir,shape,lob,clip,j);
   tap(vec2(1.)-p,dir,shape,lob,clip,k);tap(vec2(2.,1.)-p,dir,shape,lob,clip,l);
   tap(vec2(0.,2.)-p,dir,shape,lob,clip,n);tap(vec2(1.,2.)-p,dir,shape,lob,clip,q);
   // Never brighter or darker than the pixels around it: no halos.
   pixel=clamp(sum/total,min(min(f,g),min(j,k)),max(max(f,g),max(j,k)));
  }`
 // A drop that falls past is in no two frames at one place, so the past would
 // wash it out. rain-chip.js marks its pixels with a hair less than full cover:
 // the gathering leaves them out, and the last pass lays them on top.
 const DROP=`bool drop(vec4 c){return rainy>.5&&abs(c.a*255.-254.)<.5;}`
 const SHARPEN=HEAD+`uniform float sharp,rainy;uniform sampler2D plain;uniform vec2 shift;${DROP}
  void main(){
   ivec2 o=ivec2(gl_FragCoord.xy),last=textureSize(photo,0)-1;
   vec4 e=texelFetch(photo,o,0);
   vec3 b=texelFetch(photo,max(o-ivec2(0,1),ivec2(0)),0).rgb,d=texelFetch(photo,max(o-ivec2(1,0),ivec2(0)),0).rgb;
   vec3 f=texelFetch(photo,min(o+ivec2(1,0),last),0).rgb,h=texelFetch(photo,min(o+ivec2(0,1),last),0).rgb;
   vec3 low=min(min(b,d),min(f,h)),high=max(max(b,d),max(f,h));
   vec3 under=min(low,e.rgb)/max(4.*high,vec3(1e-4)),over=(1.-max(high,e.rgb))/min(4.*low-4.,vec3(-1e-4));
   vec3 lobes=max(-under,over);
   float lobe=max(-.1875,min(max(lobes.r,max(lobes.g,lobes.b)),0.))*sharp;
   vec3 c=(lobe*(b+d+f+h)+e.rgb)/(4.*lobe+1.);
   if(rainy>.5){
    ivec2 end=textureSize(plain,0)-1;vec2 at=gl_FragCoord.xy/vec2(last+1)*vec2(end+1)+shift-.5,f=fract(at);
    vec3 wet=vec3(0.);float cover=0.;
    for(int i=0;i<4;i++){
     ivec2 q=ivec2(i%2,i/2);vec4 s=texelFetch(plain,clamp(ivec2(floor(at))+q,ivec2(0),end),0);
     if(drop(s)){float w=(q.x==1?f.x:1.-f.x)*(q.y==1?f.y:1.-f.y);wet+=s.rgb*w;cover+=w;}
    }
    c=c*(1.-cover)+wet;
   }
   // The globe shows through where the canvas is clear. Colour is premultiplied.
   pixel=vec4(clamp(c,0.,e.a),e.a);
  }`
 // One look at each pixel misses whatever is thinner than a pixel: a stem turns
 // into dots, a field into grain. So every frame looks from a hair to the side
 // (`nudge`), and this pass gathers the last dozen frames into one picture of
 // the canvas size. It finds where each point was a frame ago from its depth.
 const GATHER=HEAD+`uniform sampler2D depth,past,plain;uniform vec2 size,shift,lens,lensWas,wide;uniform mat3 axes,axesWas;uniform vec3 went;uniform float fresh,near_,rainy;${DROP}
  vec3 split(vec3 c){return vec3(.25*(c.r+c.b)+.5*c.g,.5*(c.r-c.b),.5*c.g-.25*(c.r+c.b));}
  vec3 whole(vec3 c){return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);}
  // Five looks at the past, with the weights of a Catmull-Rom curve, keep it crisp.
  vec4 before(vec2 uv){
   vec2 p=uv*wide,c=floor(p-.5)+.5,f=p-c,a=f*(-.5+f*(1.-.5*f)),b=1.+f*f*(-2.5+1.5*f),d=f*(.5+f*(2.-1.5*f)),e=f*f*(-.5+.5*f),m=b+d;
   vec2 u0=(c-1.)/wide,u1=(c+d/m)/wide,u2=(c+2.)/wide;
   vec4 s=textureLod(past,vec2(u1.x,u0.y),0.)*(m.x*a.y)+textureLod(past,vec2(u0.x,u1.y),0.)*(a.x*m.y)+textureLod(past,u1,0.)*(m.x*m.y)
    +textureLod(past,vec2(u2.x,u1.y),0.)*(e.x*m.y)+textureLod(past,vec2(u1.x,u2.y),0.)*(m.x*e.y);
   return max(vec4(0.),s/(m.x*a.y+a.x*m.y+m.x*m.y+e.x*m.y+m.x*e.y));
  }
  void main(){
   vec2 uv=gl_FragCoord.xy/wide,at=uv*size+shift;ivec2 mid=ivec2(floor(at)),last=ivec2(size)-1;
   vec4 sum=vec4(0.);vec3 mean=vec3(0.),spread=vec3(0.);
   float total=0.,weigh=0.,close=0.,best=9.;bool wet=false;
   for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){
    ivec2 q=clamp(mid+ivec2(i,j),ivec2(0),last);
    vec4 c=texelFetch(photo,q,0);if(drop(c)){wet=true;continue;}
    vec2 o=vec2(mid+ivec2(i,j))+.5-at;float r=dot(o,o),w=exp(-2.8*r);
    sum+=c*w;total+=w;
    // These weights reach zero where the next pixel takes over, so no blocks show.
    vec3 y=split(c.rgb);vec2 g=max(vec2(0.),1.5-abs(o));float k=g.x*g.y;mean+=y*k;spread+=y*y*k;weigh+=k;
    best=min(best,r);
    close=max(close,texelFetch(depth,q,0).r);
   }
   // This frame alone, its stairs smoothed: all there is where the past fails.
   vec4 now=sum/total,alone=textureLod(plain,at/size,0.);
   // Nothing but rain here: behind it is what was there before.
   bool hidden=total==0.;if(wet&&!hidden)alone=now;
   mean/=weigh;
   // Where was this a frame ago? Hands and tools move with the eye.
   vec2 was=uv;
   if(close<=.9){
    vec2 q=(uv*2.-1.)*lens;vec3 ray=axes*vec3(q,1.);
    if(close>1.7e-6)ray+=went*close/.05;
    vec3 v=transpose(axesWas)*ray;was=v.z>0.?v.xy/(v.z*lensWas)*.5+.5:vec2(-1.);
   }
   // The walker or the car in front of the lens keeps its place on the screen
   // while the land goes by. Whichever spot looks more like now is the one.
   if(close<=.9&&close*near_>.05){
    vec3 a=split(textureLod(past,was,0.).rgb)-mean,b=split(textureLod(past,uv,0.).rgb)-mean;
    if(dot(b,b)<dot(a,a))was=uv;
   }
   if(fresh>.5||was!=clamp(was,vec2(0.),vec2(1.))){pixel=alone;return;}
   vec4 old=before(was);if(hidden){pixel=old;return;}
   spread=sqrt(max(vec3(0.),spread/weigh-mean*mean));
   // What the past may still say: a color near those here now. A resting
   // picture may remember more, or thin lines would come and go.
   float moved=length((was-uv)*wide);
   vec3 y=split(old.rgb),room=spread*mix(1.25,1.75,1.-clamp(moved*2.,0.,1.))+.004,kept=clamp(y,mean-room,mean+room);
   old.rgb=max(vec3(0.),whole(kept));
   // A sample right on this spot counts more than one beside it.
   float step_=mix(.10,.16,clamp(moved*.25,0.,1.))*(.25+1.1*exp(-3.*best*dot(wide/size,wide/size)*.5));
   // Something moved here by itself: a branch, a wing. Take this frame at once.
   float lost=smoothstep(.04,.20,length(y-kept));
   pixel=mix(old,mix(now,alone,lost),mix(step_,.7,lost));
  }`
 // The passes of one drawing context.
 function attach(gl){
  ready=true;label()
  const UNIT=10,DEPTH=20,PAST=21,PLAIN=22 // the enhanced look binds its own again for every use
  let soften,edges,sharpen,gather,blank,scene=null,smooth=null,wide=null,failed=false
  let tired=false,past=null,next=null,seen=null,turn=0,shift=null
  const deep=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'))
  function build(source){
   const program=gl.createProgram()
   for(const [type,text] of [[gl.VERTEX_SHADER,VERTEX],[gl.FRAGMENT_SHADER,source]]){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,text);gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader);gl.deleteShader(shader)
   }
   gl.linkProgram(program)
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
   const at=k=>gl.getUniformLocation(program,k)
   const running=gl.getParameter(gl.CURRENT_PROGRAM)
   gl.useProgram(program);for(const [k,i] of [['photo',UNIT],['depth',DEPTH],['past',PAST],['plain',PLAIN]])if(at(k))gl.uniform1i(at(k),i);gl.useProgram(running)
   return {program,at,ratio:at('ratio'),sharp:at('sharp'),texel:at('texel')}
  }
  function drop(t){
   if(!t)return
   gl.deleteFramebuffer(t.fb);gl.deleteTexture(t.color)
   if(t.depth)gl.deleteTexture(t.depth)
  }
  function target(w,h,{depth=false,filter=gl.NEAREST,format=gl.RGBA8}={}){
   const t={w,h,fb:gl.createFramebuffer(),color:gl.createTexture()}
   gl.bindFramebuffer(gl.FRAMEBUFFER,t.fb)
   gl.activeTexture(gl.TEXTURE0+UNIT);gl.bindTexture(gl.TEXTURE_2D,t.color)
   gl.texStorage2D(gl.TEXTURE_2D,1,format,w,h)
   for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,filter)
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t.color,0)
   // The same depth format as the canvas and the copies the effects take.
   if(depth){
    t.depth=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t.depth)
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH24_STENCIL8,w,h)
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST)
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_STENCIL_ATTACHMENT,gl.TEXTURE_2D,t.depth,0)
   }
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){drop(t);throw Error('No room for the scene picture')}
   return t
  }
  const fits=(t,w,h)=>t&&t.w===w&&t.h===h
  function forget(){drop(past);drop(next);past=next=seen=null}
  function release(){for(const t of [scene,smooth,wide])drop(t);scene=smooth=wide=null;forget()}
  // Where to draw this frame's scene, or null for the canvas itself.
  function begin(w,h){
   if(!modes[now()].sharp||failed){if(scene)release();return null}
   try{
    if(!edges){soften=build(SMOOTH);edges=build(EDGES);sharpen=build(SHARPEN);blank=gl.createVertexArray()}
    if(!fits(scene,w,h)){
     drop(scene);drop(smooth);scene=smooth=null
     scene=target(w,h,{depth:true,filter:gl.LINEAR})
     smooth=target(w,h,{filter:gl.LINEAR})
     gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    }
    return scene.fb
   }catch(error){
    // Too little memory or an old driver. The usual picture still works.
    // Nothing is rebuilt then, so the scene goes back to its full size.
    failed=true;ready=false;label();release();gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    console.warn('Upscaling',error);return null
   }
  }
  // How far this frame looks to the side, in scene pixels: a new spot each time,
  // spread evenly. null where every frame has to stand for itself.
  function nudge(on){
   shift=null
   if(!on||!deep||tired||!scene||failed)return null
   const part=(i,b)=>{let f=1,v=0;while(i){f/=b;v+=f*(i%b);i=Math.floor(i/b)}return v}
   turn=turn%24+1
   return shift=[part(turn,2)-.5,part(turn,3)-.5]
  }
  // Smooth the stairs along the edges of this frame.
  function relax(){
   const {w,h}=scene
   gl.activeTexture(gl.TEXTURE0+UNIT);gl.viewport(0,0,w,h)
   gl.bindTexture(gl.TEXTURE_2D,scene.color);gl.bindFramebuffer(gl.FRAMEBUFFER,smooth.fb)
   gl.useProgram(soften.program);gl.uniform2f(soften.texel,1/w,1/h);gl.drawArrays(gl.TRIANGLES,0,3)
  }
  // Gather this frame into the picture so far. view: axes, lens, eye, east.
  function collect(W,H,view){
   const {w,h}=scene
   if(!fits(past,W,H)){forget();past=target(W,H,{filter:gl.LINEAR,format:gl.RGBA16F});next=target(W,H,{filter:gl.LINEAR,format:gl.RGBA16F})}
   if(!gather)gather=build(GATHER)
   const u=gather.at,was=seen||view,a=view.axes,b=was.axes,went=[(view.eye[0]-was.eye[0])*view.east,view.eye[1]-was.eye[1],view.eye[2]-was.eye[2]]
   // A cut to another place begins a new picture.
   const cut=!seen||view.place!==was.place||Math.hypot(...went)>25||a[6]*b[6]+a[7]*b[7]+a[8]*b[8]<.8||view.lens[1]/was.lens[1]>1.3||was.lens[1]/view.lens[1]>1.3
   relax()
   gl.bindFramebuffer(gl.FRAMEBUFFER,next.fb);gl.viewport(0,0,W,H);gl.useProgram(gather.program)
   for(const [i,t] of [[UNIT,scene.color],[DEPTH,scene.depth],[PAST,past.color],[PLAIN,smooth.color]]){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)}
   gl.uniform2f(u('size'),w,h);gl.uniform2f(u('wide'),W,H);gl.uniform2fv(u('shift'),shift);gl.uniform2fv(u('lens'),view.lens);gl.uniform2fv(u('lensWas'),was.lens)
   gl.uniformMatrix3fv(u('axes'),false,a);gl.uniformMatrix3fv(u('axesWas'),false,b);gl.uniform3fv(u('went'),went);gl.uniform1f(u('fresh'),+cut);gl.uniform1f(u('near_'),view.near);gl.uniform1f(u('rainy'),+!!view.rain)
   gl.drawArrays(gl.TRIANGLES,0,3)
   for(const i of [PLAIN,PAST,DEPTH]){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,null)}
   gl.activeTexture(gl.TEXTURE0+UNIT);[past,next]=[next,past];seen=view
   return past
  }
  // Rebuild the finished scene on the canvas. The caller restores its program.
  function finish(W,H,view=null){
   const {w,h}=scene
   if(shift&&view){
    for(const k of [gl.DEPTH_TEST,gl.BLEND,gl.STENCIL_TEST,gl.SCISSOR_TEST])gl.disable(k)
    gl.bindVertexArray(blank)
    let sum;try{sum=collect(W,H,view)}catch(error){console.warn('Gathering frames',error);gather=null;tired=true}
    if(sum){
     gl.bindTexture(gl.TEXTURE_2D,sum.color);gl.bindFramebuffer(gl.FRAMEBUFFER,null)
     gl.useProgram(sharpen.program);gl.uniform1f(sharpen.sharp,modes[now()].crisp)
     if(view.rain){gl.uniform1f(sharpen.at('rainy'),1);gl.uniform2fv(sharpen.at('shift'),shift);gl.activeTexture(gl.TEXTURE0+PLAIN);gl.bindTexture(gl.TEXTURE_2D,scene.color)}
     gl.drawArrays(gl.TRIANGLES,0,3)
     if(view.rain){gl.uniform1f(sharpen.at('rainy'),0);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0+UNIT)}
     gl.bindTexture(gl.TEXTURE_2D,null);gl.enable(gl.DEPTH_TEST);return
    }
   }
   // Depth is done with. A phone or a Mac need not store it.
   gl.bindFramebuffer(gl.FRAMEBUFFER,scene.fb);gl.invalidateFramebuffer(gl.FRAMEBUFFER,[gl.DEPTH_STENCIL_ATTACHMENT])
   if(!fits(wide,W,H)){drop(wide);wide=null;wide=target(W,H)}
   for(const k of [gl.DEPTH_TEST,gl.BLEND,gl.STENCIL_TEST,gl.SCISSOR_TEST])gl.disable(k)
   gl.bindVertexArray(blank);relax()
   gl.viewport(0,0,W,H)
   gl.bindTexture(gl.TEXTURE_2D,smooth.color);gl.bindFramebuffer(gl.FRAMEBUFFER,wide.fb)
   gl.useProgram(edges.program);gl.uniform2f(edges.ratio,w/W,h/H);gl.drawArrays(gl.TRIANGLES,0,3)
   gl.bindTexture(gl.TEXTURE_2D,wide.color);gl.bindFramebuffer(gl.FRAMEBUFFER,null)
   gl.useProgram(sharpen.program);gl.uniform1f(sharpen.sharp,modes[now()].sharp);gl.drawArrays(gl.TRIANGLES,0,3)
   gl.bindTexture(gl.TEXTURE_2D,null);gl.enable(gl.DEPTH_TEST)
  }
  return {begin,finish,nudge,get failed(){return failed}}
 }
 const now=()=>trial??picked()
 function label(){
  const b=globalThis.document?.getElementById('upscaleMode');if(!b)return
  b.value=modes[picked()].id
  const test=document.getElementById('upscaleCompare');if(test)test.disabled=!ready
  document.getElementById('upscaleTip').textContent=modes[picked()].note+(mode===null&&auto?.on?' On by itself, because this computer keeps up.':'')+(ready?'':' Needs the 3D graphics of this computer.')
 }
 function set(i){
  mode=(i+modes.length)%modes.length
  try{localStorage.setItem(KEY,modes[mode].id)}catch{}
  label()
 }
 // Back to letting the computer decide.
 function leave(){mode=null;try{localStorage.removeItem(KEY)}catch{}label()}
 return {attach,modes,set,leave,label,get automatic(){return mode===null},
  // A test can show another mode for a moment without changing the setting.
  preview(id){trial=id==null?null:Math.max(0,modes.findIndex(v=>v.id===id))},
  lost(){ready=false;label()},
  get active(){return ready&&now()>0},
  get share(){return ready?modes[now()].share:1},
  get floor(){return ready?modes[now()].floor:0},
  get mode(){return modes[picked()].id},
  // Every frame, as in try-out.js. Nothing happens once the player has chosen.
  frame:(...a)=>mode===null?auto?.frame(...a):undefined,
  drop(now){auto?.drop(now)},
  get alone(){return mode===null&&!!auto?.on},get judging(){return mode===null&&!!auto?.judging},
  get doubtful(){return mode===null&&!!auto?.doubtful},get waiting(){return mode===null&&!!auto?.waiting}}
})()
