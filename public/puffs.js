'use strict'
// Soft sprites: smoke, glow, ash and mist. Every puff keeps its own distance,
// so a hill, a tree or a wall hides exactly the puffs that are behind it.
// A puff is [distance, x, y, half width, half height, opacity, art, glow].
// Places and sizes are fractions of the view, with y downward. Art is a small
// canvas, and distance is measured straight ahead, like the depth buffer.
globalThis.softPuffs=(()=>{
 const LIMIT=6000,SIDE=128,TILES=60
 // Soft edge where a puff meets the ground: it may reach this far through.
 // Glow also lights the leaves just above the flames.
 const give=(d,r,glow)=>Math.min(.06*d,(glow?.8:.4)*r)
 const far=(a,b)=>b[0]-a[0]
 // WebGL. Three small steps: the nearest and farthest surface in each cell of
 // a small grid, the puffs against both, then the full picture, which picks
 // between the two by its own depth. Ridges and leaves stay sharp.
 function pass(gl){
  const DEPTH=12,RANGE=14,ART=8
  const full='void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}'
  // Distances are compared as logarithms, 1/16 m to 65 km. The sky is 1.
  const shared=`precision highp float;precision highp int;
   float place(float depth){return clamp((log2(.05/max(depth,1e-7))+4.)/20.,0.,1.);}
   vec2 pack(float v){v*=255.;return vec2(floor(v)/255.,fract(v));}
   float unpack(vec2 v){return v.x+v.y/255.;}`
  const sprite=direct=>`uniform vec2 lens;
   layout(location=0) in vec4 box;layout(location=1) in vec4 look;
   out vec3 at;flat out vec4 kind;
   void main(){
    vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);
    at=vec3(q,look.z);
    float d=box.w,r=look.x*lens.x*d,give=min(.06*d,(look.w>0.?.8:.4)*r);
    float l=(log2(d)+4.)/20.;
    kind=vec4(l,max(1e-4,l-(log2(d-give)+4.)/20.),look.y,look.w);
    vec2 p=box.xy+(q-.5)*2.*vec2(look.x,box.z);
    gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,${direct?'.1/(d-give)-1.':'0.'},1.);
   }`
  function program(vertex,fragment,names){
   const p=gl.createProgram(),parts=[[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]].map(([type,text])=>{
    const s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\n'+shared+text);gl.compileShader(s);gl.attachShader(p,s);return s
   })
   gl.linkProgram(p)
   if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error(parts.map(s=>gl.getShaderInfoLog(s)).join('\n')||gl.getProgramInfoLog(p))
   parts.forEach(s=>gl.deleteShader(s))
   return {p,at:Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(p,n)]))}
  }
  const ink=`uniform highp sampler2DArray art;in vec3 at;flat in vec4 kind;
   vec4 ink(){vec4 c=texture(art,at)*kind.z;return vec4(c.rgb,c.a*(1.-.15*kind.w));}`
  let set
  const make=()=>set??={
   range:program(full,`uniform highp sampler2D depth;uniform vec2 ratio;out vec4 colour;
    void main(){
     vec2 cell=floor(gl_FragCoord.xy);float a=1.,b=0.;
     for(int i=0;i<16;i++){
      float l=place(texelFetch(depth,ivec2((cell+(vec2(i&3,i>>2)+.5)*.25)*ratio),0).r);
      a=min(a,l);b=max(b,l);
     }
     colour=vec4(pack(a),pack(b));
    }`,['depth','ratio']),
   puff:program(sprite(false),ink+`uniform highp sampler2D range;
    layout(location=0) out vec4 front;layout(location=1) out vec4 back;
    void main(){
     vec4 r=texelFetch(range,ivec2(gl_FragCoord.xy),0);
     vec2 open=clamp((vec2(unpack(r.xy),unpack(r.zw))-kind.x)/kind.y+1.,0.,1.);
     if(open.y<=0.)discard;
     vec4 c=ink();front=c*open.x;back=c*open.y;
    }`,['lens','art','range']),
   lay:program(full,`uniform highp sampler2D depth,range;uniform highp sampler2DArray pair;uniform vec2 ratio;out vec4 colour;
    void main(){
     ivec2 most=textureSize(range,0)-1;
     float l=place(texelFetch(depth,ivec2(gl_FragCoord.xy),0).r),sum=0.;
     vec2 q=gl_FragCoord.xy/ratio,uv=q/vec2(most+1);
     colour=texture(pair,vec3(uv,1.));
     // Nothing here, or nothing but sky around: one look is enough.
     if(colour==vec4(0))discard;
     if(l>=1.&&texture(range,uv).x>.9999)return;
     q-=.5;vec2 f=fract(q);ivec2 o=ivec2(floor(q));
     colour=vec4(0);
     for(int i=0;i<4;i++){
      ivec2 k=ivec2(i&1,i>>1),c=clamp(o+k,ivec2(0),most);
      vec4 r=texelFetch(range,c,0);float a=unpack(r.xy),b=unpack(r.zw);
      vec2 g=mix(1.-f,f,vec2(k));
      float w=(g.x*g.y+.002)*(exp(-600.*max(0.,max(a-l,l-b)))+1e-5);
      colour+=w*mix(texelFetch(pair,ivec3(c,0),0),texelFetch(pair,ivec3(c,1),0),clamp((l-a)/max(b-a,1e-5),0.,1.));
      sum+=w;
     }
     colour/=sum;
    }`,['depth','range','pair','ratio'])
  }
  // Without a copy of the depth, draw at full size against the real one.
  let plain
  const direct=()=>plain??=program(sprite(true),ink+'out vec4 colour;void main(){colour=ink();}',['lens','art'])
  const data=new Float32Array(LIMIT*8)
  let vao,buffer,atlas,tiles=new Map(),brush
  function prepare(){
   if(vao)return
   vao=gl.createVertexArray();buffer=gl.createBuffer()
   gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
   gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW)
   for(const i of [0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,16*i);gl.vertexAttribDivisor(i,1)}
   atlas=gl.createTexture()
   gl.activeTexture(gl.TEXTURE0+ART);gl.bindTexture(gl.TEXTURE_2D_ARRAY,atlas)
   gl.texStorage3D(gl.TEXTURE_2D_ARRAY,6,gl.RGBA8,SIDE,SIDE,TILES)
   setup(gl.TEXTURE_2D_ARRAY,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_NEAREST)
   brush=document.createElement('canvas').getContext('2d');brush.canvas.width=brush.canvas.height=SIDE
  }
  function setup(kind,filter){
   for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(kind,k,filter)
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(kind,k,gl.CLAMP_TO_EDGE)
  }
  // Expects the atlas to be bound.
  function tile(art){
   let i=tiles.get(art)
   if(i!=null)return i
   if(tiles.size>=TILES)return 0
   i=tiles.size;tiles.set(art,i)
   brush.clearRect(0,0,SIDE,SIDE);brush.drawImage(art,0,0,SIDE,SIDE)
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
   gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,SIDE,SIDE,1,gl.RGBA,gl.UNSIGNED_BYTE,brush.canvas)
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
   gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
   return i
  }
  let deep,copy,sw=0,sh=0,range,pair,cells,sheets,W=0,H=0,refused=false
  // One copy of the depth serves the whole picture.
  function snapshot(w,h,target){
   gl.activeTexture(gl.TEXTURE0+DEPTH)
   if(w!==sw||h!==sh){
    sw=w;sh=h
    if(deep)gl.deleteTexture(deep)
    copy??=gl.createFramebuffer();deep=gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D,deep);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH24_STENCIL8,w,h);setup(gl.TEXTURE_2D,gl.NEAREST)
    gl.bindFramebuffer(gl.FRAMEBUFFER,copy)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_STENCIL_ATTACHMENT,gl.TEXTURE_2D,deep,0)
    // Ask about errors only when the size changes: the question stalls.
    while(gl.getError()&&!gl.isContextLost());
    blit(w,h,target)
    if(gl.getError()&&!gl.isContextLost())refused=true
    return
   }
   gl.bindTexture(gl.TEXTURE_2D,deep);blit(w,h,target)
  }
  function blit(w,h,target){
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,target);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,copy)
   gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.DEPTH_BUFFER_BIT,gl.NEAREST)
  }
  function resize(w,h){
   if(w===W&&h===H)return
   W=w;H=h
   for(const t of [range,pair])if(t)gl.deleteTexture(t)
   cells??=gl.createFramebuffer();sheets??=gl.createFramebuffer()
   range=gl.createTexture();gl.activeTexture(gl.TEXTURE0+RANGE);gl.bindTexture(gl.TEXTURE_2D,range)
   gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h);setup(gl.TEXTURE_2D,gl.LINEAR)
   gl.bindFramebuffer(gl.FRAMEBUFFER,cells)
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,range,0)
   pair=gl.createTexture();gl.activeTexture(gl.TEXTURE0+ART);gl.bindTexture(gl.TEXTURE_2D_ARRAY,pair)
   gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA8,w,h,2);setup(gl.TEXTURE_2D_ARRAY,gl.LINEAR)
   gl.bindFramebuffer(gl.FRAMEBUFFER,sheets)
   for(const i of [0,1])gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,pair,0,i)
   gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1])
  }
  const clear=new Float32Array(4)
  // wide: tangent of half the view, sideways.
  function draw(puffs,{w,h,wide,target=null}){
   if(!puffs.length)return
   prepare();puffs.sort(far)
   const n=Math.min(LIMIT,puffs.length),skip=puffs.length-n
   gl.activeTexture(gl.TEXTURE0+ART);gl.bindTexture(gl.TEXTURE_2D_ARRAY,atlas)
   let l=1,t=1,r=0,b=0
   for(let i=0;i<n;i++){
    const [d,x,y,rx,ry,alpha,art,glow]=puffs[i+skip],j=8*i
    data[j]=x;data[j+1]=y;data[j+2]=ry;data[j+3]=d;data[j+4]=rx;data[j+5]=Math.min(1,alpha);data[j+6]=tile(art);data[j+7]=glow?1:0
    l=Math.min(l,x-rx);r=Math.max(r,x+rx);t=Math.min(t,y-ry);b=Math.max(b,y+ry)
   }
   l=Math.max(0,l);t=Math.max(0,t);r=Math.min(1,r);b=Math.min(1,b)
   if(r<=l||b<=t)return
   gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,8*n)
   gl.depthMask(false)
   if(!refused)snapshot(w,h,target)
   if(refused){
    const {p,at}=direct()
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.useProgram(p)
    gl.uniform2f(at.lens,2*wide,0);gl.uniform1i(at.art,ART)
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)
    gl.disable(gl.BLEND);gl.depthMask(true)
    return
   }
   const set=make(),scale=Math.min(1,560/w,340/h)
   resize(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)))
   const clip=(w,h)=>{
    const x=Math.max(0,Math.floor(l*w)-1),y=Math.max(0,Math.floor((1-b)*h)-1)
    gl.scissor(x,y,Math.min(w,Math.ceil(r*w)+1)-x,Math.min(h,Math.ceil((1-t)*h)+1)-y)
   }
   gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.enable(gl.SCISSOR_TEST)
   gl.viewport(0,0,W,H);clip(W,H)
   gl.activeTexture(gl.TEXTURE0+RANGE);gl.bindTexture(gl.TEXTURE_2D,null)
   gl.bindFramebuffer(gl.FRAMEBUFFER,cells)
   let {p,at}=set.range
   gl.useProgram(p);gl.uniform1i(at.depth,DEPTH);gl.uniform2f(at.ratio,w/W,h/H)
   gl.drawArrays(gl.TRIANGLES,0,3)
   gl.bindTexture(gl.TEXTURE_2D,range)
   gl.bindFramebuffer(gl.FRAMEBUFFER,sheets)
   gl.clearBufferfv(gl.COLOR,0,clear);gl.clearBufferfv(gl.COLOR,1,clear)
   ;({p,at}=set.puff)
   gl.activeTexture(gl.TEXTURE0+ART);gl.bindTexture(gl.TEXTURE_2D_ARRAY,atlas)
   gl.useProgram(p);gl.uniform1i(at.art,ART);gl.uniform1i(at.range,RANGE);gl.uniform2f(at.lens,2*wide,0)
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
   gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)
   gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.viewport(0,0,w,h);clip(w,h)
   gl.bindTexture(gl.TEXTURE_2D_ARRAY,pair)
   ;({p,at}=set.lay)
   gl.useProgram(p);gl.uniform1i(at.depth,DEPTH);gl.uniform1i(at.range,RANGE);gl.uniform1i(at.pair,ART);gl.uniform2f(at.ratio,w/W,h/H)
   gl.drawArrays(gl.TRIANGLES,0,3)
   for(const unit of [RANGE,DEPTH]){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,null)}
   gl.disable(gl.SCISSOR_TEST);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthMask(true)
  }
  return {draw,get refused(){return refused}}
 }
 // The same picture for computers without WebGL. depth holds one over the
 // distance of every pixel, and every second pixel is enough for smoke.
 const pixels=new Map()
 let sheet,image
 function read(art){
  let v=pixels.get(art)
  if(!v){
   v={w:art.width,h:art.height,data:art.getContext('2d').getImageData(0,0,art.width,art.height).data}
   pixels.set(art,v)
  }
  return v
 }
 function blend(ink,depth,w,h,puffs,wide){
  const W=w>>1,H=h>>1
  puffs.sort(far)
  for(const [d,x,y,rx,ry,alpha,art,glow] of puffs){
   const tile=read(art),l=(x-rx)*W,t=(y-ry)*H,sx=tile.w/(2*rx*W),sy=tile.h/(2*ry*H)
   const x0=Math.max(0,Math.ceil(l-.5)),x1=Math.min(W,Math.ceil(l+2*rx*W-.5)),y1=Math.min(H,Math.ceil(t+2*ry*H-.5))
   const behind=1/(d-give(d,2*rx*wide*d,glow)),near=1/d,slope=1/(behind-near),a=Math.min(1,alpha)/255,keep=glow?.85:1
   for(let j=Math.max(0,Math.ceil(t-.5));j<y1;j++){
    const row=Math.min(tile.h-1,(j+.5-t)*sy|0)*tile.w,line=2*j*w
    for(let i=x0;i<x1;i++){
     const z=depth[line+2*i]
     if(z>=behind)continue
     const s=4*(row+Math.min(tile.w-1,(i+.5-l)*sx|0)),v=tile.data[s+3]
     if(!v)continue
     let k=v*a
     if(z>near)k*=(behind-z)*slope
     const o=4*(j*W+i),rest=1-k*keep
     ink[o]=ink[o]*rest+tile.data[s]*k
     ink[o+1]=ink[o+1]*rest+tile.data[s+1]*k
     ink[o+2]=ink[o+2]*rest+tile.data[s+2]*k
     ink[o+3]=ink[o+3]*rest+k*keep
    }
   }
  }
 }
 let ink
 function paint(depth,w,h,puffs,wide){
  const W=w>>1,H=h>>1
  if(!puffs.length||!W||!H)return null
  sheet??=document.createElement('canvas').getContext('2d')
  if(!image||image.width!==W||image.height!==H){
   sheet.canvas.width=W;sheet.canvas.height=H
   image=sheet.createImageData(W,H);ink=new Float32Array(4*W*H)
  }else ink.fill(0)
  blend(ink,depth,w,h,puffs,wide)
  const out=image.data
  for(let i=0;i<ink.length;i+=4){
   // Glow adds more light than it hides. A canvas needs the cover for it.
   const a=Math.min(1,Math.max(ink[i+3],ink[i]/255,ink[i+1]/255,ink[i+2]/255)),k=a?1/a:0
   out[i]=ink[i]*k;out[i+1]=ink[i+1]*k;out[i+2]=ink[i+2]*k;out[i+3]=255*a
  }
  sheet.putImageData(image,0,0)
  return sheet.canvas
 }
 return {pass,paint,blend}
})()
