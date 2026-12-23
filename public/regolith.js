'use strict'
// The ground of worlds without air. The same craters are drawn from orbit
// and underfoot: each is one hash per cell, so nothing is stored or loaded.
// Those of 16 m and more are real ground: source/craters.h digs them, and
// moonCraters() repeats that relief here so that they stay sharp at any
// distance. Anything smaller is light and shade only.
const regolith=(()=>{
 // Decided once, like the engine's own ground. 0 is the ground from before
 // the craters, 1 the craters of builds 273 to 285, 2 those of today.
 const grade=globalThis.worldVault?.cratered??2,old=!grade,real=grade===2
 // The shape of one crater. q is metres from its middle. Returns the tilt,
 // and how far out the pixel is in crater radii.
 const shape=`
   vec3 craterTilt(vec2 q,float r,float age,vec2 w){
    float d=length(q);
    vec2 n=q/max(d,.001),n2=n*n;
    float ring=1.+.10*(w.x*(n2.x-n2.y)+w.y*2.*n.x*n.y)+.05*(w.y*n.x*(n2.x-3.*n2.y)+w.x*n.y*(3.*n2.x-n2.y));
    float t=d/(r*ring);
    if(t>=2.)return vec3(0.,0.,2.);
    float depth=(r<2000.?.34*r:r<16000.?680.+.06*(r-2000.):r<150000.?1520.*sqrt(sqrt(r/16000.)):2660.*sqrt(150000./r))*age,lip=depth*.27;
    float broad=smoothstep(1800.,7000.,r),base=.6*broad;
    float s=max(0.,t-base)/(1.-base),e=2.-t,sum2=depth*(.42-.36*age);
    float bowl=-depth+(depth+lip)*s*s,skirt=lip*e*e*e;
    float down=2.*(depth+lip)*s/(1.-base),up=-3.*lip*e*e;
    float join=.5*max(0.,1.-abs(bowl-skirt)/sum2);
    float fall=bowl<skirt?mix(down,up,join):mix(up,down,join);
    float peak=max(0.,1.-t*t*17.361);
    fall-=broad*(1.-smoothstep(200000.,500000.,r))*depth*34.722*t*peak;
    return vec3(n*(fall/(r*ring)),t);
   }`
 // The slope of the engine's craters at a chart address: whole 8,192 m
 // tiles and metres past them. Returns the tilt, and how pale the dust is.
 const relief=shape+`
   uniform vec4 lunarChart; // tile and metres of the ground below the eye
   void craterCell(int tile,float local,int bits,out int cell,out float at){
    if(bits>=13){
     int q=bits-13;
     float u=(float(tile&((1<<q)-1))*8192.+local)/float(1<<bits);
     cell=(tile>>q)+int(floor(u));at=fract(u);
    }else{
     float u=local/float(1<<bits);
     cell=(tile<<(13-bits))+int(floor(u));at=fract(u);
    }
   }
   vec3 moonCraters(vec2 ray,float blur){
    ivec2 tile=ivec2(lunarChart.xy);
    vec2 local=lunarChart.zw+ray;
    vec3 sum=vec3(0.);
    // One sine and cosine for the whole pixel. Each row is a short step away.
    float north=(lunarChart.y*8192.+local.y)/6371000.,cosine=cos(north),sine=sin(north);
    for(int layer=0;layer<${real?10:5};layer++){
     int bits=16-${real?'layer':'2*layer'};
     float size=float(1<<bits);
     if(blur>size*.12)break;
     int row;float v;
     craterCell(tile.y,local.y,bits,row,v);
     row+=v>=.5?0:-1;v-=v>=.5?0.:-1.;
     for(int j=0;j<2;j++,row++,v-=1.){
      float d0=(.5-v)*size/6371000.,shrink=max(.18,cosine*(1.-.5*d0*d0)-sine*d0);
      int wide=shrink>.999?0:shrink>=.5?1:shrink>=.25?2:3;
      float span=size*float(1<<wide)*shrink;
      int column;float u;
      craterCell(tile.x,local.x,bits+wide,column,u);
      column+=u>=.5?0:-1;u-=u>=.5?0.:-1.;
      for(int i=0;i<2;i++,column++,u-=1.){
       uint h=(uint(column)+uint(layer)*${real?'2654435769u':'65536u'})*1597334677u^uint(row)*3812015801u;
       h=(h^(h>>15))*2246822519u;h^=h>>13;
       uint k=h*2654435761u;k^=k>>15;
       if(float(k>>22)/1023.>${real?'(layer==0?.935:layer==1?.62:layer==2?.412:.42)':'.95'}*float(1<<wide)*shrink)continue;
       float pick=float(k&1023u)/1023.,r=size*${real?'.1225/sqrt(1.-.75*pick)':'(.055+.19*pick*(layer<3?1.:pick))'};
       vec2 q=vec2(u-float(h&1023u)/1023.,v-float((h>>10)&1023u)/1023.)*vec2(span,size);
       float d=length(q),seen=1.-smoothstep(.12,.5,blur/r);
       if(d>=2.1*r||seen<=0.)continue;
       float age=.3+.7*float((h>>20)&1023u)/1023.;
       vec3 tilt=craterTilt(q,r,age,vec2((k>>10)&31u,(k>>15)&31u)/31.-.5);
       float t=tilt.z;
       if(t>=2.)continue;
       float young=smoothstep(.62,1.,age);
       sum.xy+=tilt.xy*seen;
       sum.z+=seen*(young*(.05+.17*(1.-smoothstep(.9,2.,t)))-.05*(1.-smoothstep(.5,1.,t)));
      }
     }
    }
    return sum;
   }`
 // Bowl and rim of at most one crater in each cell. Returns how the ground
 // tilts, and how much of the bowl is fresh and pale.
 const shader=`
   vec3 cellHash(vec2 id){
    uvec2 q=uvec2(ivec2(id)+ivec2(65536));
    uint n=q.x*1597334677u^q.y*3812015801u;
    n=(n^(n>>15))*2246822519u;n^=n>>13;
    return vec3(n&1023u,(n>>10)&1023u,(n>>20)&1023u)/1023.;
   }
   // east is how far the chart squeezes longitude here.
   vec3 craters(vec2 p,float size,float wrap,float blur,float share,float east){
    vec2 at=p/size,id=floor(at);
    vec3 h=cellHash(wrap>0.?mod(id,wrap):id);
    if(h.z>share)return vec3(0.);
    float r=.07+.25*fract(h.z*37.)*fract(h.z*37.);
    vec2 c=.5+(h.xy-.5)*(1.-3.1*r),q=(at-id-c)*vec2(east,1.);r*=east;
    float d=length(q)/r,soft=blur/(size*r);
    float seen=1.-smoothstep(.16,.75,soft);
    if(d>1.55||seen<=0.)return vec3(0.);
    float bowl=d*(1.-smoothstep(.74-soft,1.02+soft,d));
    float rim=smoothstep(.88-soft,1.05,d)*(1.-smoothstep(1.06,1.55,d));
    float age=.35+.65*fract(h.x*19.);
    return vec3(q/max(1.e-5,length(q))*(.62*bowl-.34*rim)*age*seen,(rim*.10-bowl*.07)*age*seen);
   }`
 // Close ground. delta is metres from the eye, near repeats every
 // 1024 m and stays exact, world is the coarse address of the pixel.
 // Working out the relief for every pixel of every frame is too much for a
 // slow graphics chip. Keep it in nested square maps around the eye, each
 // four times as coarse as the last, and add only the strips that come into
 // reach. They borrow the slot of the Earth's river charts, which no other
 // world reads, so that the shaders stay within their texture limit.
 const lookup=relief+`
   uniform vec4 pitGrid[5]; // offset of the eye, metres per texel, reach
   // blur is the long side of the pixel on the ground, narrow its short side.
   vec3 moonRelief(vec2 ray,float blur,float narrow){
    if(pitGrid[0].w<0.)return moonCraters(ray,blur);
    float far=max(abs(ray.x),abs(ray.y)),left=1.,mean=sqrt(blur*narrow),size=float(textureSize(district,0).x);
    vec3 sum=vec3(0.);
    for(int k=0;k<5;k++){
     vec4 g=pitGrid[k];
     if(g.w<=0.||far>=g.w)continue;
     float w=left*(1.-smoothstep(.8*g.w,g.w,far))*(k==4?1.:1.-smoothstep(.9*g.z,3.4*g.z,mean));
     if(w<=.004)continue;
     sum+=w*textureLod(district,vec3(g.xy+ray/(g.z*size),float(k)),0.).rgb;
     left-=w;
     if(left<.01)break;
    }
    return sum;
   }`
 // The real craters, from the engine, sorted by latitude. The same numbers as
 // site() in source/craters.h, so that light and ground agree.
 let landmarks=[],widest=0
 const AROUND=40030174
 function place(m){
  if(!real||!m.moonCraters)return
  const n=m.moonCraterCount(),raw=new Uint16Array(m.memory.buffer,m.moonCraters(),n*3)
  landmarks=Array.from({length:n},(_,i)=>{
   let k=Math.imul(i+1,2654435761);k^=k>>>15;k=Math.imul(k,2246822519);k^=k>>>13
   const y=Math.floor(raw[i*3+1]*(AROUND/2)/65536)-Math.floor(AROUND/4)
   return {x:Math.floor(raw[i*3]*AROUND/65536)-AROUND/2,y,r:4600000*(raw[i*3+2]/65535)**2,age:.5+.5*(k&1023)/1023,
    a:(k>>>10&31)/31-.5,b:(k>>>15&31)/31-.5,shrink:Math.max(.18,Math.cos(y/R))}
  }).sort((a,b)=>a.y-b.y)
  // The few widest can reach any strip. Search the rest by latitude.
  widest=300000
 }
 function reaching(x0,y0,x1,y1){
  const out=[],middle=(x0+x1)/2,half=(x1-x0)/2,far=Math.max(Math.abs(y0),Math.abs(y1))
  const cosine=Math.max(.18,Math.cos(Math.min(Math.PI/2,far/R)))
  let low=0,high=landmarks.length
  const from=y0-2.3*widest
  while(low<high){const i=low+high>>1;if(landmarks[i].y<from)low=i+1;else high=i}
  const add=c=>{
   const reach=2.3*c.r
   if(c.y<y0-reach||c.y>y1+reach)return
   let x=c.x;if(x-middle>AROUND/2)x-=AROUND;else if(x-middle<-AROUND/2)x+=AROUND
   const wide=reach/Math.sqrt(cosine*c.shrink)
   if(Math.abs(x-middle)<half+wide)out.push(x-x0,c.y-y0,c.r,c.age,c.a,c.b,c.shrink,wide)
  }
  for(let i=low;i<landmarks.length&&landmarks[i].y<=y1+2.3*widest;i++)if(landmarks[i].r<=widest)add(landmarks[i])
  for(const c of giants??=landmarks.filter(c=>c.r>widest))add(c)
  return out
 }
 let giants=null
 function maps(gl,texels,unit,size=1024){
  if(old)return null
  const grid=new Float32Array(20),direct=()=>({grid:grid.fill(-1),update:()=>false,bind(){}})
  if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))return direct()
  function build(vertex,fragment){
   const program=gl.createProgram()
   for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,'#version 300 es\nprecision highp float;precision highp int;\n'+source)
    gl.compileShader(shader);gl.attachShader(program,shader);gl.deleteShader(shader)
   }
   gl.linkProgram(program)
   return gl.getProgramParameter(program,gl.LINK_STATUS)?program:null
  }
  const program=build('void main(){gl_Position=vec4(vec2[3](vec2(-1.),vec2(3.,-1.),vec2(-1.,3.))[gl_VertexID],0.,1.);}',
   relief+'uniform vec3 slot;out vec4 slope;void main(){slope=vec4(moonCraters((gl_FragCoord.xy-slot.xy)*slot.z,slot.z*.8),1.);}')
  if(!program)return direct()
  // One rectangle for each real crater, added to what the lattices drew.
  const stamp=real&&build(`layout(location=0) in vec4 where;layout(location=1) in vec4 kind;
   uniform vec4 area;out vec2 ground;flat out vec4 pit;flat out vec4 look;
   void main(){
    ground=where.xy+(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*vec2(kind.w,2.3*where.z);
    gl_Position=vec4(ground/area.xy*2.-1.,0.,1.);pit=where;look=kind;
   }`,shape+`uniform vec4 area;in vec2 ground;flat in vec4 pit;flat in vec4 look;out vec4 slope;
   void main(){
    float here=max(.18,cos((area.z+ground.y)/6371000.));
    vec2 q=(ground-pit.xy)*vec2(sqrt(here*look.z),1.);
    vec3 tilt=craterTilt(q,pit.z,pit.w,look.xy);
    slope=vec4(tilt.z<2.?tilt.xy:vec2(0.),0.,0.);
   }`)
  const area=stamp&&gl.getUniformLocation(stamp,'area'),pieces=stamp&&gl.createBuffer()
  const place=gl.getUniformLocation(program,'lunarChart'),slot=gl.getUniformLocation(program,'slot')
  const empty=gl.createVertexArray(),target=gl.createFramebuffer(),map=gl.createTexture()
  const active=gl.getParameter(gl.ACTIVE_TEXTURE)
  gl.activeTexture(gl.TEXTURE0+unit)
  const before=gl.getParameter(gl.TEXTURE_BINDING_2D_ARRAY)
  gl.bindTexture(gl.TEXTURE_2D_ARRAY,map)
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA16F,size,size,5)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_T,gl.REPEAT)
  gl.bindTexture(gl.TEXTURE_2D_ARRAY,before);gl.activeTexture(active)
  const quads=stamp&&gl.createVertexArray()
  if(stamp){
   const vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING),buffer=gl.getParameter(gl.ARRAY_BUFFER_BINDING)
   gl.bindVertexArray(quads);gl.bindBuffer(gl.ARRAY_BUFFER,pieces)
   for(const i of [0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,16*i);gl.vertexAttribDivisor(i,1)}
   gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  }
  const levels=texels.map(step=>({step,x:0,y:0,ready:false})),mod=n=>(n%size+size)%size,snap=16
  // Draw a block of texels by their address on the whole Moon. The map
  // wraps, so a block can land in up to four pieces.
  function fill(k,x0,y0,w,h){
   const {step}=levels[k]
   for(let y=y0;y<y0+h;){
    const v=mod(y),rows=Math.min(size-v,y0+h-y)
    for(let x=x0;x<x0+w;){
     const u=mod(x),columns=Math.min(size-u,x0+w-x)
     const i=Math.floor(x*step/8192),j=Math.floor(y*step/8192)
     gl.viewport(u,v,columns,rows);gl.scissor(u,v,columns,rows)
     gl.uniform4f(place,i,j,x*step-i*8192,y*step-j*8192);gl.uniform3f(slot,u,v,step)
     gl.drawArrays(gl.TRIANGLES,0,3)
     const found=stamp?reaching(x*step,y*step,(x+columns)*step,(y+rows)*step):[]
     if(found.length){
      gl.useProgram(stamp);gl.bindVertexArray(quads);gl.bindBuffer(gl.ARRAY_BUFFER,pieces)
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(found),gl.STREAM_DRAW)
      gl.enable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);gl.blendFunc(gl.ONE,gl.ONE)
      gl.uniform4f(area,columns*step,rows*step,y*step,0)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,found.length/8)
      gl.disable(gl.BLEND);gl.useProgram(program);gl.bindVertexArray(empty)
     }
     x+=columns
    }
    y+=rows
   }
  }
  // pixel is the size on the ground of the pixel right below the eye.
  function update(p,pixel){
   const X=p.lon*R,Y=p.lat*R,jobs=[]
   let budget=size*size*1.5
   for(let k=4;k>=0;k--){
    const a=levels[k],{step}=a
    if(k<4&&pixel>4*step){a.ready=false;continue}
    const x=Math.round(X/step/snap)*snap-size/2,y=Math.round(Y/step/snap)*snap-size/2
    const dx=x-a.x,dy=y-a.y
    if(a.ready&&!dx&&!dy)continue
    if(!a.ready||Math.abs(dx)>size/2||Math.abs(dy)>size/2){
     a.ready=false
     if(budget<size*size)continue
     budget-=size*size
     jobs.push([k,x,y,size,size])
    }else{
     // A column strip at full height, then a row strip. The corner is
     // drawn twice, which costs less than splitting it off.
     if(dx)jobs.push([k,dx>0?a.x+size:x,y,Math.abs(dx),size])
     if(dy)jobs.push([k,x,dy>0?a.y+size:y,size,Math.abs(dy)])
     budget-=size*(Math.abs(dx)+Math.abs(dy))
    }
    a.x=x;a.y=y;a.ready=true
   }
   for(let k=0;k<5;k++){
    const a=levels[k],span=size*a.step
    grid.set([X/span-Math.floor(X/span),Y/span-Math.floor(Y/span),a.step,a.ready?(size/2-snap/2-2)*a.step:0],k*4)
   }
   if(!jobs.length)return false
   const flags=[gl.DEPTH_TEST,gl.CULL_FACE,gl.BLEND,gl.SCISSOR_TEST].map(f=>[f,gl.isEnabled(f)])
   const held=[gl.CURRENT_PROGRAM,gl.VERTEX_ARRAY_BINDING,gl.DRAW_FRAMEBUFFER_BINDING,gl.READ_FRAMEBUFFER_BINDING,gl.VIEWPORT,gl.SCISSOR_BOX,gl.ARRAY_BUFFER_BINDING,gl.BLEND_EQUATION_RGB,gl.BLEND_EQUATION_ALPHA,gl.BLEND_SRC_RGB,gl.BLEND_DST_RGB,gl.BLEND_SRC_ALPHA,gl.BLEND_DST_ALPHA].map(n=>gl.getParameter(n))
   for(const [f] of flags)gl.disable(f)
   gl.useProgram(program);gl.bindVertexArray(empty);gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.enable(gl.SCISSOR_TEST)
   let bound=-1
   for(const [k,...block] of jobs){
    if(k!==bound)gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,map,0,bound=k)
    fill(k,...block)
   }
   gl.useProgram(held[0]);gl.bindVertexArray(held[1]);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,held[2]);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,held[3])
   gl.viewport(...held[4]);gl.scissor(...held[5]);gl.bindBuffer(gl.ARRAY_BUFFER,held[6])
   gl.blendEquationSeparate(held[7],held[8]);gl.blendFuncSeparate(...held.slice(9))
   for(const [f,on] of flags)on?gl.enable(f):gl.disable(f)
   return true
  }
  const bind=what=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D_ARRAY,what)}
  return {grid,update,bind:()=>bind(map)}
 }
 const ground=lookup+shader+`
   vec3 airlessGround(vec3 col,float moonly,vec2 world,vec2 near,vec2 ray,float dist,vec2 key,float day){
    float blur=max(length(dFdx(ray)),length(dFdy(ray)));
    float plain=texture(grass,world/5760.).r+texture(grass,world.yx/1970.).g-.9;
    float wear=clamp(.75+.9*plain,.35,1.15);
    vec3 pit=moonly>0.?moonRelief(ray,blur,min(length(dFdx(ray)),length(dFdy(ray)))):
     craters(world,1310.,0.,blur,.72,chartEast)+craters(world+371.,356.,0.,blur,.5,chartEast)*wear;
    // A share that varied inside a cell would cut craters off along its
    // contours. Keep the share fixed and let old ground wear them down.
    pit+=(craters(near,64.,16.,blur,.5,chartEast)*.85+craters(near+9.,16.,64.,blur,.42,chartEast)*.7)*wear;
    if(dist<90.)pit+=craters(near+2.7,4.,256.,blur,.36,chartEast)*.55*wear;
    // Low sun draws long relief. Keep a floor of light in every hollow.
    float shade=(1.-dot(pit.xy,key))/sqrt(1.+dot(pit.xy,pit.xy));
    col*=mix(1.,clamp(shade,.16,1.8),day);
    vec2 tile=near/1024.;
    float mottled=texture(grass,mat2(3.,-2.,2.,3.)*tile).g+.5*texture(grass,mat2(11.,7.,-7.,11.)*tile).r-.68;
    float fine=texture(grass,mat2(61.,-37.,37.,61.)*tile).g+.6*texture(grass,mat2(211.,97.,-97.,211.)*tile).g-.75;
    col*=1.+pit.z+.20*mottled*(1.-smoothstep(300.,2600.,dist))+.24*fine*(1.-smoothstep(9.,85.,dist));
    return col;
   }`
  // Full tiles stay exact as floats, so the far side is as sharp as the near.
 // A negative offset asks the shaders for the painted craters of older ground.
 const chart=p=>{
  if(old)return [0,0,-1,0]
  const x=p.lon*R,y=p.lat*R,i=Math.floor(x/8192),j=Math.floor(y/8192);return [i,j,x-i*8192,y-j*8192]}
 return {shader:lookup+shader,ground,chart,maps,place,moon:grade}
})()
if(typeof globalThis!=='undefined')globalThis.regolith=regolith
