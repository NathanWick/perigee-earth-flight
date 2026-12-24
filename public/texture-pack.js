// Keep large pictures in the block formats that graphics cards read directly.
// They take a quarter of the graphics memory. The card packs them itself, so
// downloads stay as small as they were and a new format needs no new files.
// A card without a suitable format, or one that fails the check, keeps the
// plain pictures. Nothing waits for this: the game starts with plain pictures
// and swaps them one strip at a time once the card has the program ready.
globalThis.texturePack=(()=>{
 const contexts=new WeakMap()
 // ASTC stores endpoints in 192 steps: one base-3 digit and six bits each.
 function digits(){
  const table=new Array(243).fill(-1)
  for(let T=0;T<256;T++){
   let c,t4,t3,t2,t1,t0
   if((T>>2&7)===7){c=(T>>5&7)<<2|T&3;t4=t3=2}
   else{c=T&31;if((T>>5&3)===3){t4=2;t3=T>>7}else{t4=T>>7;t3=T>>5&3}}
   if((c&3)===3){t2=2;t1=c>>4;t0=(c>>3&1)<<1|(c>>2&1&~(c>>3))}
   else if((c>>2&3)===3){t2=2;t1=2;t0=c&3}
   else{t2=c>>4;t1=c>>2&3;t0=(c>>1&1)<<1|(c&1&~(c>>1))}
   const at=t0+3*t1+9*t2+27*t3+81*t4
   if(table[at]<0)table[at]=T
  }
  return table
 }
 // For each brightness: the nearest stored step and what it unpacks to.
 function steps(){
  const real=[]
  for(let code=0;code<192;code++){
   const D=code>>6,b=code&63,a=b&1?511:0,B=(b>>1)<<4|b>>5
   let T=(D*5+B)^a;T=a&128|T>>2
   real.push(T)
  }
  return Array.from({length:256},(_,v)=>{let best=0;for(let i=1;i<192;i++)if(Math.abs(real[i]-v)<Math.abs(real[best]-v))best=i;return best|real[best]<<8})
 }
 const vertex='#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}'
 const encoder=(array,astc)=>`#version 300 es
 precision highp float;precision highp int;precision highp sampler2DArray;
 uniform highp ${array?'sampler2DArray':'sampler2D'} source;
 uniform ivec4 from;uniform ivec2 size;uniform bool opaque;
 // How much an error in each channel shows.
 uniform vec4 care;
 out uvec4 block;
 vec4 x[16];uint pick[16];uvec4 bits;int cursor;
 void put(uint v,int n){
  int word=cursor>>5,shift=cursor&31;bits[word]|=v<<shift;
  if(shift+n>32)bits[word+1]|=v>>(32-shift);
  cursor+=n;
 }
 float sq(vec4 v){return dot(v,v);}
 // The line through the colours of a block, by its widest direction.
 void line(vec4 use,vec4 on,out vec4 a,out vec4 b){
  vec4 mean=vec4(0.);for(int i=0;i<16;i++)mean+=x[i];mean/=16.;
  mat4 c=mat4(0.);for(int i=0;i<16;i++){vec4 d=(x[i]-mean)*use;c+=outerProduct(d,d);}
  vec4 axis=c[0];float most=c[0][0];for(int i=1;i<4;i++)if(c[i][i]>most){most=c[i][i];axis=c[i];}
  for(int i=0;i<5;i++){float m=max(max(abs(axis.x),abs(axis.y)),max(abs(axis.z),abs(axis.w)));if(m<1e-4)break;axis=c*(axis/m);}
  float l=length(axis);axis=l<1e-4?vec4(0.):axis/l;
  float lo=1e9,hi=-1e9;for(int i=0;i<16;i++){float t=dot((x[i]-mean)*use,axis);lo=min(lo,t);hi=max(hi,t);}
  axis*=on/max(use,vec4(1e-3));a=clamp(mean+axis*lo,0.,255.);b=clamp(mean+axis*hi,0.,255.);
 }
 // Move both ends to where the chosen steps leave the least error.
 void settle(float w[16],inout vec4 a,inout vec4 b){
  float aa=0.,ab=0.,bb=0.;vec4 p=vec4(0.),q=vec4(0.);
  for(int i=0;i<16;i++){float t=w[i],s=1.-t;aa+=s*s;ab+=s*t;bb+=t*t;p+=s*x[i];q+=t*x[i];}
  float det=aa*bb-ab*ab;if(abs(det)<1e-3)return;
  a=clamp((p*bb-q*ab)/det,0.,255.);b=clamp((q*aa-p*ab)/det,0.,255.);
 }
 ${astc?`
 const uint near[256]=uint[256](${steps().map(v=>v+'u').join()});
 const uint trits[243]=uint[243](${digits().map(v=>v+'u').join()});
 uvec4 code(vec4 v,out vec4 got){
  uvec4 r;for(int i=0;i<4;i++){uint k=near[int(v[i]+.5)];r[i]=k&255u;got[i]=float(k>>8);}
  return r;
 }
 void main(){
  ivec2 at=(from.xy+ivec2(gl_FragCoord.xy))*4;
  for(int i=0;i<16;i++)x[i]=floor(texelFetch(source,${array?'ivec3(min(at+ivec2(i&3,i>>2),size-1),from.z)':'min(at+ivec2(i&3,i>>2),size-1)'},from.w)*255.+.5);
  if(opaque)for(int i=0;i<16;i++)x[i].a=255.;
  bool same=true;for(int i=1;i<16;i++)same=same&&x[i]==x[0];
  int n=opaque?4:3;float top=opaque?15.:7.,best=1e18;
  vec4 a,b;line(care,vec4(1.),a,b);vec4 heed=care*care;
  uvec4 A,B;vec4 GA,GB;uint keep[16];float w[16];
  for(int pass=0;pass<(same?1:3);pass++){
   vec4 ga,gb;uvec4 ca=code(a,ga),cb=code(b,gb);if(opaque)ga.a=gb.a=255.;
   vec4 d=gb-ga;float l=max(dot(d*heed,d),1e-6),e=0.;
   for(int i=0;i<16;i++){
    uint k=uint(clamp(floor(dot((x[i]-ga)*heed,d)/l*top+.5),0.,top));
    uint u=opaque?k<<2|k>>2:k<<3|k;u+=u>32u?1u:0u;
    pick[i]=k;w[i]=float(u)/64.;e+=sq((ga+d*w[i]-x[i])*care);
   }
   if(e<best){best=e;A=ca;B=cb;GA=ga;GB=gb;keep=pick;}
   settle(w,a,b);
  }
  // The brighter end comes second, or the format reads the pair another way.
  float sa=dot(GA.rgb,vec3(1.)),sb=dot(GB.rgb,vec3(1.));
  if(sa>sb){uvec4 t=A;A=B;B=t;for(int i=0;i<16;i++)keep[i]=uint(top)-keep[i];}
  bits=uvec4(0u);cursor=0;
  put(opaque?0x242u:0x53u,11);put(0u,2);put(opaque?8u:12u,4);
  uint v[10];for(int i=0;i<10;i++)v[i]=0u;
  for(int i=0;i<4;i++){v[2*i]=A[i];v[2*i+1]=B[i];}
  int count=opaque?6:8;
  for(int g=0;g<count;g+=5){
   uint t=0u,m=1u;for(int i=0;i<5;i++){if(g+i<count)t+=m*(v[g+i]>>6);m*=3u;}
   t=trits[int(t)];
   for(int i=0;i<5&&g+i<count;i++){
    put(v[g+i]&63u,6);
    if(i==0)put(t&3u,2);else if(i==1)put(t>>2&3u,2);else if(i==2)put(t>>4&1u,1);else if(i==3)put(t>>5&3u,2);else put(t>>7&1u,1);
   }
  }
  // Weights run backwards from the last bit.
  for(int i=0;i<16;i++)for(int k=0;k<n;k++){int p=127-(i*n+k);bits[p>>5]|=(keep[i]>>k&1u)<<(p&31);}
  block=bits;
 }`:`
 const float w4[16]=float[16](0.,4.,9.,13.,17.,21.,26.,30.,34.,38.,43.,47.,51.,55.,60.,64.);
 const float w2[4]=float[4](0.,21.,43.,64.);
 // Seven bits per channel and one shared low bit.
 vec4 snap(vec4 v,out uint low){
  vec4 even=clamp(floor(v*.5+.5),0.,127.)*2.,odd=clamp(floor((v-1.)*.5+.5),0.,127.)*2.+1.;
  low=sq(odd-v)<sq(even-v)?1u:0u;return low==1u?odd:even;
 }
 vec3 seven(vec3 v){vec3 q=floor(v*(127./255.)+.5);return q*2.+floor(q/64.);}
 void main(){
  ivec2 at=(from.xy+ivec2(gl_FragCoord.xy))*4;
  for(int i=0;i<16;i++)x[i]=floor(texelFetch(source,${array?'ivec3(min(at+ivec2(i&3,i>>2),size-1),from.z)':'min(at+ivec2(i&3,i>>2),size-1)'},from.w)*255.+.5);
  if(opaque)for(int i=0;i<16;i++)x[i].a=255.;
  bool same=true;for(int i=1;i<16;i++)same=same&&x[i]==x[0];
  float best=1e18;vec4 a,b;line(care,vec4(1.),a,b);vec4 heed=care*care;
  vec4 A,B;uint pa,pb;uint keep[16];float w[16];
  for(int pass=0;pass<(same?1:3);pass++){
   uint la,lb;vec4 ga=snap(a,la),gb=snap(b,lb),d=gb-ga;float l=max(dot(d*heed,d),1e-6),e=0.;
   for(int i=0;i<16;i++){
    uint k=uint(clamp(floor(dot((x[i]-ga)*heed,d)/l*15.+.5),0.,15.));
    pick[i]=k;w[i]=w4[k]/64.;e+=sq((floor(ga+d*w[i]+.5)-x[i])*care);
   }
   if(e<best){best=e;A=ga;B=gb;pa=la;pb=lb;keep=pick;}
   settle(w,a,b);
  }
  // A channel that goes its own way gets a line to itself.
  int turn=-1;uint other[16],lone[16];vec4 plain[16];plain=x;
  if(best>40.&&!same)for(int r=0;r<4;r++){
   for(int i=0;i<16;i++){x[i]=plain[i];if(r>0){float t=x[i].a;x[i].a=x[i][r-1];x[i][r-1]=t;}}
   if(opaque&&r==0)continue;
   vec4 mind=care;if(r>0){mind.a=care[r-1];mind[r-1]=care.a;}
   float lo=255.,hi=0.;for(int i=0;i<16;i++){lo=min(lo,x[i].a);hi=max(hi,x[i].a);}
   vec4 c,d;line(vec4(mind.rgb,0.),vec4(1.,1.,1.,0.),c,d);vec3 weigh=mind.rgb*mind.rgb;
   float span=max(hi-lo,1e-6),fixed_=0.;uint side[16];
   for(int i=0;i<16;i++){uint k=uint(clamp(floor((x[i].a-lo)/span*3.+.5),0.,3.));side[i]=k;float v=floor(mix(lo,hi,w2[k]/64.)+.5)-x[i].a;fixed_+=v*v*mind.a*mind.a;}
   for(int pass=0;pass<2;pass++){
    vec3 ga=seven(c.rgb),gb=seven(d.rgb),l=gb-ga;float e=fixed_,n=max(dot(l*weigh,l),1e-6);
    for(int i=0;i<16;i++){uint k=uint(clamp(floor(dot((x[i].rgb-ga)*weigh,l)/n*3.+.5),0.,3.));pick[i]=k;w[i]=w2[k]/64.;vec3 v=floor(ga+l*w[i]+.5)-x[i].rgb;e+=dot(v*weigh,v);}
    if(e<best){best=e;turn=r;A=vec4(ga,lo);B=vec4(gb,hi);other=pick;lone=side;}
    settle(w,c,d);
   }
  }
  bits=uvec4(0u);cursor=0;
  if(turn<0){
   if(keep[0]>7u){vec4 t=A;A=B;B=t;uint p=pa;pa=pb;pb=p;for(int i=0;i<16;i++)keep[i]=15u-keep[i];}
   put(64u,7);for(int i=0;i<4;i++){put(uint(A[i])>>1,7);put(uint(B[i])>>1,7);}
   put(pa,1);put(pb,1);
   for(int i=0;i<16;i++)put(keep[i],i==0?3:4);
  }else{
   if(other[0]>1u){vec3 t=A.rgb;A.rgb=B.rgb;B.rgb=t;for(int i=0;i<16;i++)other[i]=3u-other[i];}
   if(lone[0]>1u){float t=A.a;A.a=B.a;B.a=t;for(int i=0;i<16;i++)lone[i]=3u-lone[i];}
   put(32u,6);put(uint(turn),2);
   for(int i=0;i<3;i++){put(uint(A[i])>>1,7);put(uint(B[i])>>1,7);}
   put(uint(A.a),8);put(uint(B.a),8);
   for(int i=0;i<16;i++)put(other[i],i==0?1:2);
   for(int i=0;i<16;i++)put(lone[i],i==0?1:2);
  }
  block=bits;
 }`}`
 function choose(gl){
  let asked=''
  try{asked=localStorage.getItem('perigee.texturePack')||''}catch{}
  if(asked==='off')return null
  // A processor that stands in for a card has no graphics memory to save.
  const info=gl.getExtension('WEBGL_debug_renderer_info')
  const card=String(gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER))
  if(!asked&&/swiftshader|llvmpipe|softpipe|basic render/i.test(card))return null
  const bc7=asked!=='astc'&&gl.getExtension('EXT_texture_compression_bptc')
  if(bc7)return {name:'BC7',format:bc7.COMPRESSED_RGBA_BPTC_UNORM_EXT,astc:false}
  const astc=gl.getExtension('WEBGL_compressed_texture_astc')
  return astc?{name:'ASTC',format:astc.COMPRESSED_RGBA_ASTC_4x4_KHR,astc:true}:null
 }
 // Blocks per strip. A small one keeps a weak card's frame short.
 const COLS=256,ROWS=64,PAUSE=12
 function make(gl){
  const kind=choose(gl)
  if(!kind)return null
  const A=gl.TEXTURE_2D_ARRAY,F=gl.TEXTURE_2D,programs={},stats={format:kind.name,ready:false,textures:0,saved:0,waiting:0}
  // Some drivers need seconds for a program like this, so only start it here.
  const together=gl.getExtension('KHR_parallel_shader_compile')
  for(const array of [false,true]){
   const p=gl.createProgram()
   for(const [type,text] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,encoder(array,kind.astc)]]){
    const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);gl.attachShader(p,s);gl.deleteShader(s)
   }
   gl.linkProgram(p);programs[array]={p}
  }
  const compiled=()=>!together||Object.values(programs).every(({p})=>gl.getProgramParameter(p,together.COMPLETION_STATUS_KHR))
  function link(){
   for(const q of Object.values(programs)){
    if(!gl.getProgramParameter(q.p,gl.LINK_STATUS))throw Error(gl.getAttachedShaders(q.p).map(s=>gl.getShaderInfoLog(s)).join(' ')||gl.getProgramInfoLog(q.p))
    for(const key of ['from','size','opaque','source','care'])q[key]=gl.getUniformLocation(q.p,key)
   }
  }
  const page=gl.createTexture(),frame=gl.createFramebuffer(),blank=gl.createVertexArray(),bridge=gl.createBuffer()
  // Run work that leaves every setting of the caller as it was.
  function aside(work){
   const unit=gl.getParameter(gl.ACTIVE_TEXTURE),flat=gl.getParameter(gl.TEXTURE_BINDING_2D),deep=gl.getParameter(gl.TEXTURE_BINDING_2D_ARRAY)
   const running=gl.getParameter(gl.CURRENT_PROGRAM),array=gl.getParameter(gl.VERTEX_ARRAY_BINDING),view=gl.getParameter(gl.VIEWPORT)
   const draw=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),read=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),mask=gl.getParameter(gl.COLOR_WRITEMASK)
   const set=[gl.DEPTH_TEST,gl.BLEND,gl.CULL_FACE,gl.STENCIL_TEST,gl.SCISSOR_TEST,gl.RASTERIZER_DISCARD].filter(k=>gl.isEnabled(k))
   set.forEach(k=>gl.disable(k));gl.colorMask(true,true,true,true);gl.bindVertexArray(blank)
   try{return work()}finally{
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,null)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,draw);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,read);gl.viewport(...view)
    gl.useProgram(running);gl.bindVertexArray(array);gl.colorMask(...mask);set.forEach(k=>gl.enable(k))
    gl.activeTexture(unit);gl.bindTexture(F,flat);gl.bindTexture(A,deep)
   }
  }
  const desk=()=>aside(()=>{
   gl.bindTexture(F,page);gl.texStorage2D(F,1,gl.RGBA32UI,COLS,ROWS)
   gl.texParameteri(F,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(F,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
   gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,F,page,0)
   gl.bindBuffer(gl.PIXEL_PACK_BUFFER,bridge);gl.bufferData(gl.PIXEL_PACK_BUFFER,COLS*ROWS*16,gl.STREAM_COPY)
  })
  // One strip of blocks: draw them as numbers, then hand them to the texture.
  function strip(from,to,target,level,[a,b],w,h,x,y,cols,rows,opaque,care=[1,1,1,1]){
   const use=programs[target===A]
   gl.useProgram(use.p);gl.uniform1i(use.source,gl.getParameter(gl.ACTIVE_TEXTURE)-gl.TEXTURE0)
   gl.uniform4i(use.from,x,y,a,level);gl.uniform2i(use.size,w,h);gl.uniform1i(use.opaque,+opaque);gl.uniform4f(use.care,...care)
   gl.bindTexture(target,from);gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.viewport(0,0,cols,rows)
   gl.drawArrays(gl.TRIANGLES,0,3)
   gl.bindBuffer(gl.PIXEL_PACK_BUFFER,bridge);gl.readPixels(0,0,cols,rows,gl.RGBA_INTEGER,gl.UNSIGNED_INT,0);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null)
   gl.bindTexture(target,to);gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,bridge)
   const wide=Math.min(cols*4,w-x*4),tall=Math.min(rows*4,h-y*4),bytes=cols*rows*16
   if(target===A)gl.compressedTexSubImage3D(A,level,x*4,y*4,b,wide,tall,1,kind.format,bytes,0)
   else gl.compressedTexSubImage2D(F,level,x*4,y*4,wide,tall,kind.format,bytes,0)
   gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,null)
  }
  function* strips(w,h,levels){
   for(let level=0;level<levels;level++){
    const lw=Math.max(1,w>>level),lh=Math.max(1,h>>level),cols=Math.ceil(lw/4),rows=Math.ceil(lh/4)
    for(let y=0;y<rows;y+=ROWS)for(let x=0;x<cols;x+=COLS)yield [level,lw,lh,x,y,Math.min(COLS,cols-x),Math.min(ROWS,rows-y)]
   }
  }
  // An empty packed array with room for layers.
  function shelf(w,h,count,levels){
   const t=gl.createTexture()
   gl.bindTexture(A,t);gl.texStorage3D(A,levels,kind.format,w,h,count)
   return t
  }
  // Pack all levels of one layer into another texture of the same shape.
  function layer(from,a,to,b,w,h,levels,{opaque=false,care}={}){
   aside(()=>{for(const [level,lw,lh,x,y,cols,rows] of strips(w,h,levels))strip(from,to,A,level,[a,b],lw,lh,x,y,cols,rows,opaque,care)})
  }
  const keys=[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER,gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T],sharp=gl.getExtension('EXT_texture_filter_anisotropic')
  // A packed twin of a texture with the same settings, still empty.
  function twin({target,texture,w,h,count,levels}){
   return aside(()=>{
    while(gl.getError()!==gl.NO_ERROR&&!gl.isContextLost());
    gl.bindTexture(target,texture)
    const old=keys.map(k=>gl.getTexParameter(target,k)),fine=sharp&&gl.getTexParameter(target,sharp.TEXTURE_MAX_ANISOTROPY_EXT)
    const to=gl.createTexture();gl.bindTexture(target,to)
    if(target===A)gl.texStorage3D(A,levels,kind.format,w,h,count);else gl.texStorage2D(F,levels,kind.format,w,h)
    keys.forEach((k,i)=>gl.texParameteri(target,k,old[i]));if(fine>1)gl.texParameterf(target,sharp.TEXTURE_MAX_ANISOTROPY_EXT,fine)
    return to
   })
  }
  function* work(job){
   const {target,texture,w,h,count,levels,opaque,care}=job,to=twin(job)
   for(let i=0;i<count;i++)for(const [level,lw,lh,x,y,cols,rows] of strips(w,h,levels)){
    aside(()=>strip(texture,to,target,level,[i,i],lw,lh,x,y,cols,rows,opaque,care))
    yield cols*rows
   }
   if(gl.isContextLost())return
   if(gl.getError()!==gl.NO_ERROR){gl.deleteTexture(to);return}
   if(job.unit>=0){
    // The shaders find it where the plain one was, unless that has moved on.
    const unit=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0+job.unit)
    if(gl.getParameter(target===A?gl.TEXTURE_BINDING_2D_ARRAY:gl.TEXTURE_BINDING_2D)===texture)gl.bindTexture(target,to)
    gl.activeTexture(unit)
   }
   job.done?.(to);gl.deleteTexture(texture)
   stats.textures++;stats.saved+=3*w*h*count*(levels>1?4/3:1)
  }
  const jobs=[];let current=null,timer=0
  function turn(){
   timer=0
   if(gl.isContextLost()){jobs.length=0;current=null;return}
   for(let n=0;n<COLS*ROWS;){
    if(!current){if(!jobs.length)break;current=work(jobs.shift())}
    const {done,value}=current.next()
    if(done){current=null;stats.waiting--}else n+=value
   }
   if(current||jobs.length)timer=setTimeout(turn,PAUSE)
  }
  // Swap a plain RGBA8 texture for a packed one when the card gets to it.
  // unit is where it stays bound, or -1. done hears the texture that replaces
  // it. The plain one must stay unchanged until then.
  function swap(target,texture,w,h,{unit=-1,count=1,levels=Math.floor(Math.log2(Math.max(w,h)))+1,opaque=false,care,done}={}){
   // BC7 holds whole blocks of four by four at the largest size.
   if(failed||!kind.astc&&(w%4||h%4))return false
   jobs.push({target,texture,w,h,unit,count,levels,opaque,care,done});stats.waiting++
   if(stats.ready&&!timer)timer=setTimeout(turn,PAUSE)
   return true
  }
  // Pack a small picture and read it back before trusting the card with more.
  function check(){
   const side=32,data=new Uint8Array(side*side*4),back=new Uint8Array(data.length)
   for(let y=0,k=0;y<side;y++)for(let x=0;x<side;x++,k+=4)data.set([x*7+9,y*6+20,240-3*x-3*y,x+y>30?255:x+y<20?0:128+4*x],k)
   return aside(()=>{
    let worst=0
    for(const target of [F,A]){
     const plain=gl.createTexture();gl.bindTexture(target,plain)
     if(target===A)gl.texStorage3D(A,1,gl.RGBA8,side,side,1);else gl.texStorage2D(F,1,gl.RGBA8,side,side)
     if(target===A)gl.texSubImage3D(A,0,0,0,0,side,side,1,gl.RGBA,gl.UNSIGNED_BYTE,data);else gl.texSubImage2D(F,0,0,0,side,side,gl.RGBA,gl.UNSIGNED_BYTE,data)
     gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
     let packed=null
     for(const _ of work({target,texture:plain,w:side,h:side,count:1,levels:1,opaque:false,unit:-1,done:t=>{packed=t}}));
     if(!packed)return false
     read(target,packed,0,0,side,side,back)
     gl.deleteTexture(packed)
     for(let i=0;i<data.length;i++)worst=Math.max(worst,Math.abs(data[i]-back[i]))
    }
    stats.worst=worst
    return worst<=48&&gl.getError()===gl.NO_ERROR
   })
  }
  // The colours a texture really holds, packed or not.
  function read(target,texture,z,level,w,h,out=new Uint8Array(w*h*4)){
   aside(()=>{
    const p=gl.createProgram()
    for(const [type,text] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,`#version 300 es
     precision highp float;precision highp sampler2DArray;uniform highp ${target===A?'sampler2DArray':'sampler2D'} source;uniform ivec2 at;out vec4 pixel;
     void main(){pixel=texelFetch(source,${target===A?'ivec3(ivec2(gl_FragCoord.xy),at.x)':'ivec2(gl_FragCoord.xy)'},at.y);}`]]){
     const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);gl.attachShader(p,s);gl.deleteShader(s)
    }
    gl.linkProgram(p);gl.useProgram(p)
    const t=gl.createTexture(),f=gl.createFramebuffer();gl.bindTexture(F,t);gl.texStorage2D(F,1,gl.RGBA8,w,h)
    gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,F,t,0);gl.viewport(0,0,w,h)
    gl.bindTexture(F,null);gl.bindTexture(target,texture)
    gl.uniform1i(gl.getUniformLocation(p,'source'),gl.getParameter(gl.ACTIVE_TEXTURE)-gl.TEXTURE0);gl.uniform2i(gl.getUniformLocation(p,'at'),z,level)
    gl.drawArrays(gl.TRIANGLES,0,3);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,out)
    gl.deleteTexture(t);gl.deleteFramebuffer(f);gl.deleteProgram(p)
   })
   return out
  }
  let failed=false
  const began=performance.now()
  function prepare(){
   if(gl.isContextLost())return
   try{
    if(!compiled()&&performance.now()-began<60000)return void setTimeout(prepare,100)
    link();desk()
    if(!check())throw Error('the packed picture differs by '+stats.worst)
    stats.textures=stats.saved=0;stats.ready=true
    if(jobs.length)turn()
   }catch(error){failed=true;jobs.length=0;stats.waiting=0;console.warn('This graphics card keeps plain pictures:',error.message)}
  }
  setTimeout(prepare,together?100:3000)
  const pack={swap,shelf,layer,read,stats,get ready(){return stats.ready}}
  return pack
 }
 return Object.assign(gl=>{
  if(!contexts.has(gl)){
   let pack=null
   try{pack=make(gl)}catch(error){console.warn('Texture packing unavailable',error)}
   contexts.set(gl,pack)
  }
  return contexts.get(gl)
 },{digits,steps})
})()
