// Draw the world with fewer pixels and rebuild a sharp picture from them.
// Without this the browser stretches the small canvas over the screen, which
// blurs it. The scene goes to a target of its own. One pass smooths its
// edges, then two rebuild it at the canvas size: one follows the edges, one
// sharpens. The last two are AMD FidelityFX Super Resolution 1.0 (EASU and RCAS),
// written out for WebGL 2.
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
  {id:'off',name:'Off',share:1,floor:0,note:'The browser stretches the picture.'},
  {id:'fast',name:'Faster',share:.5,floor:.82,sharp:.87,note:'Half the pixels, then rebuilt and sharpened.'},
  {id:'sharp',name:'Sharper',share:1,floor:0,sharp:.8,note:'The usual pixels, then rebuilt and sharpened.'}
 ]
 let mode=0,trial=null,ready=false
 // What this computer can draw stays with it, not with a world file.
 try{mode=Math.max(0,modes.findIndex(v=>v.id===localStorage.getItem(KEY)))}catch{}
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
 const SHARPEN=HEAD+`uniform float sharp;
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
   // The globe shows through where the canvas is clear. Colour is premultiplied.
   pixel=vec4(clamp(c,0.,e.a),e.a);
  }`
 // The passes of one drawing context.
 function attach(gl){
  ready=true;label()
  const UNIT=10
  let soften,edges,sharpen,blank,scene=null,smooth=null,wide=null,failed=false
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
   gl.useProgram(program);gl.uniform1i(at('photo'),UNIT);gl.useProgram(running)
   return {program,ratio:at('ratio'),sharp:at('sharp'),texel:at('texel')}
  }
  function drop(t){
   if(!t)return
   gl.deleteFramebuffer(t.fb);gl.deleteTexture(t.color)
   if(t.depth)gl.deleteRenderbuffer(t.depth)
  }
  function target(w,h,{depth=false,filter=gl.NEAREST}={}){
   const t={w,h,fb:gl.createFramebuffer(),color:gl.createTexture()}
   gl.bindFramebuffer(gl.FRAMEBUFFER,t.fb)
   gl.activeTexture(gl.TEXTURE0+UNIT);gl.bindTexture(gl.TEXTURE_2D,t.color)
   gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h)
   for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,filter)
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t.color,0)
   // The same depth format as the canvas and the copies the effects take.
   if(depth){
    t.depth=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,t.depth)
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH24_STENCIL8,w,h)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_STENCIL_ATTACHMENT,gl.RENDERBUFFER,t.depth)
   }
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){drop(t);throw Error('No room for the scene picture')}
   return t
  }
  const fits=(t,w,h)=>t&&t.w===w&&t.h===h
  function release(){for(const t of [scene,smooth,wide])drop(t);scene=smooth=wide=null}
  // Where to draw this frame's scene, or null for the canvas itself.
  function begin(w,h){
   if(!modes[now()].sharp||failed){if(scene)release();return null}
   try{
    if(!edges){soften=build(SMOOTH);edges=build(EDGES);sharpen=build(SHARPEN);blank=gl.createVertexArray()}
    if(!fits(scene,w,h)){
     drop(scene);drop(smooth);scene=smooth=null
     scene=target(w,h,{depth:true,filter:gl.LINEAR})
     smooth=target(w,h)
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
  // Rebuild the finished scene on the canvas. The caller restores its program.
  function finish(W,H){
   const {w,h}=scene
   // Depth is done with. A phone or a Mac need not store it.
   gl.bindFramebuffer(gl.FRAMEBUFFER,scene.fb);gl.invalidateFramebuffer(gl.FRAMEBUFFER,[gl.DEPTH_STENCIL_ATTACHMENT])
   if(!fits(wide,W,H)){drop(wide);wide=null;wide=target(W,H)}
   for(const k of [gl.DEPTH_TEST,gl.BLEND,gl.STENCIL_TEST,gl.SCISSOR_TEST])gl.disable(k)
   gl.bindVertexArray(blank);gl.activeTexture(gl.TEXTURE0+UNIT);gl.viewport(0,0,w,h)
   gl.bindTexture(gl.TEXTURE_2D,scene.color);gl.bindFramebuffer(gl.FRAMEBUFFER,smooth.fb)
   gl.useProgram(soften.program);gl.uniform2f(soften.texel,1/w,1/h);gl.drawArrays(gl.TRIANGLES,0,3)
   gl.viewport(0,0,W,H)
   gl.bindTexture(gl.TEXTURE_2D,smooth.color);gl.bindFramebuffer(gl.FRAMEBUFFER,wide.fb)
   gl.useProgram(edges.program);gl.uniform2f(edges.ratio,w/W,h/H);gl.drawArrays(gl.TRIANGLES,0,3)
   gl.bindTexture(gl.TEXTURE_2D,wide.color);gl.bindFramebuffer(gl.FRAMEBUFFER,null)
   gl.useProgram(sharpen.program);gl.uniform1f(sharpen.sharp,modes[now()].sharp);gl.drawArrays(gl.TRIANGLES,0,3)
   gl.bindTexture(gl.TEXTURE_2D,null);gl.enable(gl.DEPTH_TEST)
  }
  return {begin,finish,get failed(){return failed}}
 }
 const now=()=>trial??mode
 function label(){
  const b=globalThis.document?.getElementById('upscaleMode');if(!b)return
  b.textContent='Smart upscaling · '+modes[mode].name
  b.setAttribute('aria-pressed',String(mode>0))
  const test=document.getElementById('upscaleCompare');if(test)test.disabled=!ready
  document.getElementById('upscaleTip').textContent=modes[mode].note+(ready?'':' Needs the 3D graphics of this computer.')
 }
 function set(i){
  mode=(i+modes.length)%modes.length
  try{localStorage.setItem(KEY,modes[mode].id)}catch{}
  label()
 }
 return {attach,modes,set,label,
  // A test can show another mode for a moment without changing the setting.
  preview(id){trial=id==null?null:Math.max(0,modes.findIndex(v=>v.id===id))},
  lost(){ready=false;label()},
  get active(){return ready&&now()>0},
  get share(){return ready?modes[now()].share:1},
  get floor(){return ready?modes[now()].floor:0},
  get mode(){return modes[mode].id}}
})()
