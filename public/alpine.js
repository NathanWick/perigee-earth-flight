// One surface model feeds the CPU and GPU. The on-foot camera and all
// characters use the same height queries, even across a network rendezvous.
const alpine=(()=>{
 let avatar,waterDebt=0,hydraulicCPU=0
 let m,config,nHull,screen,renderer,image,pen,previous,wasMoving=0
 let indoors=false,severe=false,stalled=0,sampleAt=0,slowFrames=0,samples=0,chronic=0,checks=0
 // Scale just the world, never the HUD, simulation or picking. Use
 // multiple sustained misses to step down, a longer stable run to step up.
 // A healthy display locked to 60 Hz must not be treated as overloaded.
 function resolution(){
  let last=0,n=0,late=0,fast=0,rung=0,clean=0,mode=-1
  const ratios=[1,.82,.68,.55]
  return (t,quality,hardware,playing)=>{
   const profile=quality+3*Number(hardware),dt=Math.max(1,t-last-hydraulicCPU)
   if(mode!==profile){mode=profile;rung=0;last=0}
   if(!playing||!last||dt>1500||dt<=0||quality===1){
    last=playing?t:0;n=late=fast=clean=0
    return playing&&quality!==1?ratios[rung]:1
   }
   last=t
   if(dt>18.8)late++
   if(dt<12)fast++
   // Respond to sustained stalls without waiting a second for a full window.
   if(dt>50&&n>=5&&late>=5){n=late=fast=clean=0;rung=Math.min(hardware&&quality===0?2:3,rung+1)}
   if(++n===(hardware?48:24)){
    if(late>=(hardware?9:5)||(hardware&&fast>=21&&fast<38&&late>=4)){
     rung=Math.min(hardware&&quality===0?2:3,rung+1);clean=0
    }else if(late<3){
     if(++clean>=6){rung=Math.max(0,rung-1);clean=0}
    }else clean=0
    n=late=fast=0
   }
   return ratios[rung]
  }
 }
 const adjust=resolution()
 // Some browsers emulate WebGL in software. Observe actual presentation
 // intervals. One shader compile, paused tab or time jump cannot trigger this.
 function slowSurface(now,visible,automatic){
  const dt=now-sampleAt-hydraulicCPU
  if(!automatic||!visible||!sampleAt){
   sampleAt=visible&&automatic?now:0
   stalled=samples=slowFrames=chronic=checks=0
   return false
  }
  sampleAt=now
  // Repeated multi-second frames on an emulated GPU are real
  // presentation stalls. A single compilation pause is insufficient.
  stalled=dt>=550?stalled+1:0
  if(stalled>=4)return true
  if(dt>1800){samples=slowFrames=chronic=checks=0;return false}
  // Some emulated graphics drivers sustain 8–10 FPS without hitting
  // the severe-stall cutoff. Require four poor windows in a row.
  if(dt>85)chronic++
  if(dt>180)slowFrames++
  if(++samples<12)return false
  checks=chronic>=9?checks+1:0
  const switchOver=slowFrames>=9||checks>=4
  samples=slowFrames=chronic=0
  return switchOver
 }
 const ride=q=>m?.landingHeight?.(...local(q),q.yaw,q.h)??3.25
 const chartScale=p=>p.walk?1:p.chartEast??mix(1,Math.max(.175,Math.cos(p.lat))/Math.cos(HOME_LAT),smooth(45,480,p.h))
 const local=p=>[(p.lon-HOME_LON)*R*Math.cos(HOME_LAT),(p.lat-HOME_LAT)*R]
 // A flooded gallery can be underneath dry terrain. Resolve the water
 // plane and the bottom in the player's current vertical interval only.
 function caveLine(q,x,y){
  return Number.isFinite(q.feet)&&m?.caveWater?m.caveWater(x,y,q.feet):-1e7
 }
 function underground(q,x,y){
  return Number.isFinite(q.feet)&&(m?.ceiling?.(x,y,q.feet)<9999||m?.ceiling?.(x,y,q.feet+.92)<9999)
 }
 function water(q){
  if(!m)return 0
  const [x,y]=local(q),z=caveLine(q,x,y)
  if(z> -1e6)return Math.max(0,z-m.footing(x,y,z+.025))
  return underground(q,x,y)?0:m.waterDepth(x,y)
 }
 function line(q){
  const [x,y]=local(q),z=caveLine(q,x,y)
  if(z> -1e6)return Math.max(z,m.footing(x,y,z+.025))
  return underground(q,x,y)?m.footing(x,y,q.feet+.98):m.terrainLevel(x,y)
 }
 // Keep sub-centimetre camera motion even when the longitude is
 // millions of metres away from zero. Each chart spans 8 km.
 function chart(p){
  const a=p.lon*R,b=p.lat*R,i=Math.floor(a/8192),j=Math.floor(b/8192)
  return [i,j,a-i*8192,b-j*8192,Math.max(.18,Math.cos(p.lat))]
 }
 // Keep the fractional eye position through the WASM boundary once
 // float coordinates are spaced a few centimetres or more apart.
 function walkingGround(x,y){
  return m.walkHeight&&Math.max(Math.abs(x),Math.abs(y))>=524288?m.walkHeight(x,y):m.elevation(x,y)
 }
 function height(p,e=0,n=0){
  if(!m)return 0
  if(p.body){
   if(!m.otherFloor||!solid(p.body))return 0
   const [i,j,x,y,c]=chart(p)
   return m.otherFloor(p.body,i,j,x+e/c,y+n)
  }
  const [x,y]=local(p)
  if(!e&&!n&&Number.isFinite(p.anchor))return p.anchor
  if(!e&&!n&&p.walk&&Number.isFinite(p.feet))return p.feet
  if(!e&&!n&&p.walk===false)return m.terrainLevel(x,y)
  const z=p.walk?walkingGround(x+e,y+n):m.elevation(x+e,y+n)
  return p.walk&&typeof fieldcraft!=='undefined'&&fieldcraft.timberFloor?fieldcraft.timberFloor(x+e,y+n,z):z
 }
 // Keep the volume in front of the ship until it clears the upper deck.
 const weight=p=>m&&p.body===0?smooth(8200,4750,p.h/(p.blendScale||1)):0
 // Exact nested lattices in the same metre chart as the surface renderer.
 // Only one slice (1,024 points) per frame, including during a fast descent.
 const bands=[[128,22000,16800,3800],[32,14500,11500,3500],[8,8200,5800,1950]]
   .map(([step,start,far,near])=>({step,start,far,near,ready:null,job:null,fade:0}))
 let serial=0,lastEye=null
 function survey(p){
  const [x,y]=local(p)
  const active=m&&!p.body&&p.h<=22000
  const revision=active?m.worldRevision():0,sun=p.sun||[-.62,-.55,.56]
  const bare=+(typeof festive!=='undefined'&&!festive)
  let budget=1024
  const result=[]
  for(const b of bands){
   const s=b.step
   if(!active||p.h>b.start){
    b.ready=b.job=null;b.fade=0;result.push(null);continue
   }
   const offset=t=>Math.max(Math.abs(t.x-x),Math.abs(t.y-y))/s
   if(b.ready&&(offset(b.ready)>61||b.ready.rev!==revision)){b.ready=null;b.fade=0}
   if(b.job&&(offset(b.job)>46||b.job.rev!==revision))b.job=null
   const a=b.ready
   const relight=a&&(bare!==a.bare||sun.some((v,i)=>Math.abs(v-a.sun[i])>(i===2?.08:.13)))
   if(budget&&!b.job&&(!a||offset(a)>16||relight)){
    const moving=lastEye&&Math.max(Math.abs(x-lastEye.x),Math.abs(y-lastEye.y))<3*s
    const reuse=moving&&a&&!relight
    // Estimate the centre at publication. A shifted page needs only its
    // exposed strips, usually four frames vs sixteen for a full survey.
    const center=(v,old)=>{
     const ahead=moving?Math.max(-28*s,Math.min(28*s,(v-old)*(reuse?5:16))):0
     return Math.round((v+ahead)/(16*s))*(16*s)
    }
    const t=b.job={x:center(x,lastEye?.x),y:center(y,lastEye?.y),rev:revision,
      sun:reuse?a.sun:sun.slice(),bare,id:++serial,data:new Uint16Array(16384),color:new Uint8Array(65536),rects:[]}
    const add=(x0,x1,y0,y1)=>{if(x1>x0&&y1>y0)t.rects.push({x0,x1,y0,y1})}
    if(reuse){
     const dx=(t.x-a.x)/s,dy=(t.y-a.y)/s
     const l=Math.max(0,-dx),r=Math.min(128,128-dx),u=Math.max(0,-dy),v=Math.min(128,128-dy)
     for(let j=u;j<v;j++){
      const i=j*128+l,k=i+dx+128*dy
      t.data.set(a.data.subarray(k,k+r-l),i)
      t.color.set(a.color.subarray(4*k,4*(k+r-l)),4*i)
     }
     add(0,128,0,u);add(0,128,v,128);add(0,l,u,v);add(r,128,u,v)
    }else add(0,128,0,128)
   }
   if(budget&&b.job){
    const t=b.job
    while(t.rects.length){
     const rect=t.rects[0],{x0,x1,y0,y1}=rect,w=x1-x0
     if(budget<w)break
     const end=Math.min(y1,y0+Math.floor(budget/w))
     m.approachRows(y0,end,t.x,t.y,...t.sun,t.bare,s,x0,x1)
     const z=new Uint16Array(m.memory.buffer,m.approachHeights(),16384)
     const rgb=new Uint8Array(m.memory.buffer,m.approachColors(),65536)
     for(let j=y0;j<end;j++){
      const i=j*128+x0
      t.data.set(z.subarray(i,i+w),i)
      t.color.set(rgb.subarray(4*i,4*(i+w)),4*i)
     }
     budget-=w*(end-y0)
     rect.y0=end
     if(end===y1)t.rects.shift()
    }
    if(!t.rects.length){b.ready=t;b.job=null}
   }
   const t=b.ready
   if(!t){result.push(null);continue}
   b.fade=Math.min(1,b.fade+.065)
   const weight=smooth(b.far,b.near,p.h)*smooth(61,32,offset(t))*smooth(0,1,b.fade)
   result.push({dx:x-t.x,dy:y-t.y,step:s,id:t.id,data:t.data,color:t.color,weight})
  }
  lastEye=active?{x,y}:null
  if(!result[0])return null
  return {...result[0],eye:height(p),children:result.slice(1)}
 }
 // The far field is a reduction of the *uncarved* four-metre height
 // samples used by countryRock. Carry the extrema separately so a single
 // summit doesn't vanish into the mean. Filter channels after reduction.
 // Store signed slope and prominence per footprint. A ridge keeps its
 // position and sign as the footprint grows. Differencing AFTER filtering
 // avoids averaging away opposing faces or leaving isolated bright specks.
 let shapeMips
 function landforms(){
  if(shapeMips)return shapeMips
  const raw=new Float32Array(m.memory.buffer,m.reliefData(),2048*2048)
  let prev
  const levels=[]
  const encode=v=>128+Math.round(Math.max(-1,Math.min(1,v))*127)
  for(let n=512;n;n>>=1){
   const z=new Float32Array(n*n),mask=2*n-1,dx=8192/n
   const out=new Uint8Array(n*n*4)
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    let sum=0
    if(!prev){
     for(let y=0;y<4;y++){
      const k=(4*j+y)*2048+4*i
      sum+=raw[k]+raw[k+1]+raw[k+2]+raw[k+3]
     }
     sum/=16
    }else{
     for(let y=-1;y<=2;y++){
      const a=((2*j+y)&mask)*2*n,x=2*i
      sum+=(prev[a+((x-1)&mask)]+3*(prev[a+x]+prev[a+x+1])+prev[a+((x+2)&mask)])*(y===0||y===1?3:1)
     }
     sum/=64
    }
    z[j*n+i]=sum
   }
   const at=(i,j)=>z[(j&(n-1))*n+(i&(n-1))]
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=j*n+i,w=at(i-1,j),e=at(i+1,j),s=at(i,j-1),b=at(i,j+1)
    out[k*4]=encode((e-w)*.5/dx)
    out[k*4+1]=encode((b-s)*.5/dx)
    out[k*4+2]=encode((4*z[k]-w-e-s-b)/dx)
    // A second, broader support preserves crests whose two flanks
    // would otherwise resolve as a single zero-gradient texel.
    out[k*4+3]=encode((4*z[k]-at(i-4,j)-at(i+4,j)-at(i,j-4)-at(i,j+4))/(4*dx))
   }
   levels.push(out);prev=z
  }
  return shapeMips=levels
 }
 async function reliefPyramid(upload,pause){
  const src=new Float32Array(m.memory.buffer,m.reliefData(),2048*2048)
  // Classify each 4 m sample BEFORE filtering. Averaging heights first
  // would flatten steep facets, then falsely admit trees on the crags.
  const stone=new Uint32Array(m.memory.buffer,m.rock(),2048*2048)
  let prev,materials
  for(let size=512,level=0;size;size>>=1,level++){
   const data=new Uint8Array(size*size*4),out=new Uint8Array(data.length)
   for(let j=0;j<size;j++){
    for(let i=0;i<size;i++){
     let sum=0,lo=Infinity,hi=-Infinity
     const k=(j*size+i)*4
     let bare=0,rough=0,shine=0,mean=0
     if(!level){
      for(let v=0;v<4;v++){
       let a=(j*4+v)*2048+i*4
       for(let u=0;u<4;u++){
        const index=a+u,z=src[index],shade=stone[index]
        const row=index&~2047
        const gx=(src[row+((index+1)&2047)]-src[row+((index-1)&2047)])*.125
        const gy=(src[(index+2048)&4194303]-src[(index-2048)&4194303])*.125
        const tilt=1-1/Math.sqrt(1+gx*gx+gy*gy)
        bare+=smooth(330,460,z)
        rough+=smooth(.10,.60,tilt+.07)
        shine+=((shade&255)+(shade>>8&255)+(shade>>16&255))/765
        mean+=tilt
        sum+=z;lo=Math.min(lo,z);hi=Math.max(hi,z)
       }
      }
      sum/=16
      out[k]=Math.round(bare*255/16);out[k+1]=Math.round(rough*255/16)
      out[k+2]=Math.round(shine*255/16);out[k+3]=Math.round(mean*255/16)
     }else{
      // Centred binomial low-pass with wrap at the relief period. The
      // four weights sum to 8, preserving area and the centre of mass.
      const mask=2*size-1
      for(let v=-1;v<=2;v++)for(let u=-1;u<=2;u++){
       const n=(((2*j+v)&mask)*size*2+((2*i+u)&mask))*4
       const w=(u===0||u===1?3:1)*(v===0||v===1?3:1)
       bare+=materials[n]*w;rough+=materials[n+1]*w
       shine+=materials[n+2]*w;mean+=materials[n+3]*w
      }
      out[k]=Math.round(bare/64);out[k+1]=Math.round(rough/64)
      out[k+2]=Math.round(shine/64);out[k+3]=Math.round(mean/64)
      for(let v=0;v<2;v++)for(let u=0;u<2;u++){
       const k=((j*2+v)*size*2+i*2+u)*4
       sum+=(prev[k]*256+prev[k+1])/32-256
       lo=Math.min(lo,prev[k+2]*5-256);hi=Math.max(hi,prev[k+3]*5-256)
      }
      sum/=4
     }
     const a=Math.max(0,Math.min(65535,Math.round((sum+256)*32)))
     data[k]=a>>8;data[k+1]=a&255
     data[k+2]=Math.max(0,Math.floor((lo+256)/5));data[k+3]=Math.min(255,Math.ceil((hi+256)/5))
    }
    if(size>=256&&j%24===23)await pause()
   }
   upload(level,size,data,out);prev=data;materials=out
  }
 }


 // Inflate the landscape by the span of the hull, with a gradual
 // approach to slopes. Buildings are handled separately as breakable voxels.
 function clearance(q,ground){
  if(q.body)return 0
  if(!m)return 0
  const [x,y]=local(q)
  let limit=0
  const ox=Math.floor(x/2)*2,oy=Math.floor(y/2)*2
  for(let j=oy-20;j<=oy+20;j+=2)for(let i=ox-20;i<=ox+20;i+=2){
   const r=(i+.5-x)**2+(j+.5-y)**2
   if(r>400)continue
   const h=m.terrainLevel(i+.5,j+.5)-ground
   if(h>0)limit=Math.max(limit,(h+1.35)*smooth(20,7.5,Math.sqrt(r)))
  }
  return limit
 }
 function boom(q,heading,length,ray,z){
  if(!m)return ray
  const [x,y]=local(q),a=Math.sin(heading),b=Math.cos(heading)
  let low=-1.48
  for(let i=1;i<=Math.ceil(length);i++){
   const h=(q.body?height(q,-i*a,-i*b):m.terrainLevel(x-i*a,y-i*b))+1.15-z
   if(i*i+h*h>length*length&&h<0)continue
   if(h>0&&i<5)continue
   low=Math.max(low,Math.atan2(h,i))
  }
  return Math.max(ray,low)
 }
 function setupGPU(canvas){
  const mobile=earthBoot.state.mobile
  const gl=canvas.getContext('webgl2',{alpha:!mobile,premultipliedAlpha:true,antialias:!mobile&&earthBoot.state.level===1,
   preserveDrawingBuffer:mobile,powerPreference:mobile?'default':'high-performance'})
  if(!gl)return null
  // Avoid seconds-long frames on software WebGL. Explicit GPU mode
  // still lets a player opt in, including on emulated adapters.
  if(earthBoot.state.surface==='auto'){
   const info=gl.getExtension?.('WEBGL_debug_renderer_info')
   if(info&&/SwiftShader|llvmpipe|softpipe|Software Rasterizer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))return null
  }
  const program=gl.createProgram()
  function attach(type,src){
   const shader=gl.createShader(type)
   gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+src)
   gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
   gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  attach(gl.VERTEX_SHADER,`
   layout(location=0) in vec3 pos;
   layout(location=1) in vec4 color;
   layout(location=2) in vec3 normal;
   uniform vec2 focal;
   uniform mat3 axes,prior;
   uniform vec3 translation;
   uniform vec4 craft[4];
   uniform int pass;
   uniform float breeze;
   uniform vec3 camera;
   out vec3 paint,point;
   out float receiveSun;
   out vec3 pelage;
   uniform vec4 titan[12];
   void main(){
    paint=color.rgb;receiveSun=color.a;pelage=vec3(0.);
    if(pass==0&&color.a>.309&&color.a<.815){
     ivec4 v=ivec4(color*255.+.5);
     int bits=(v.a-80)*64+(v.r&3)+4*(v.g&3)+16*(v.b&3);
     pelage=vec3(float(bits&63)/15.,float((bits>>6)&31)*.1,float(1+(bits>>11)));
     receiveSun=1.;
    }
    // Codes 66..77 tag only dynamic, non-emissive giant triangles.
    // Anchor strata and scale direction to the actor, independent of view.
    if(pass==0&&color.a>.257&&color.a<.304){
     vec4 frame=titan[int(color.a*255.+.5)-66];
     float family=floor(frame.w/16.),a=frame.w-16.*family;
     vec3 d=axes*pos-frame.xyz;
     vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*d.xy;
     pelage=vec3(q.x*.65+q.y,d.z+.13*q.x,6.+family);
     receiveSun=1.;
    }
    point=pos;
    if(pass==1||pass==3){
     vec3 delta=prior*pos+translation;
     if(pass==3&&color.a<1.){
      delta.x+=.31875*color.a*sin(breeze+dot(vec2(.37,.64),delta.xy));
      receiveSun=1.;
     }
     point=transpose(axes)*delta;
    }
    if(pass==2){
     vec2 r=craft[0].yz;
     mat2 heading=mat2(r,vec2(-r.y,r.x));
     vec3 delta=craft[1].xyz+vec3(heading*pos.xy,pos.z)*craft[0].x;
     point=transpose(axes)*delta;
     vec3 n=vec3(heading*normal.xy,normal.z);
     float k=clamp(dot(n,craft[2].xyz)*.65+.34+n.z*.27,0.,1.);
     vec3 col=color.b>color.r&&color.a>0.?vec3(14,64,86):color.rgb*255.;
     col=col*(vec3(.5,.60,.73)+k*vec3(.71,.57,.38))+vec3(4,5,8);
     float rim=1.-abs(dot(n,normalize(delta)));
     col+=vec3(31,50,74)*rim*rim;
     paint=clamp(mix(col,craft[3].xyz,craft[0].w)/255.,0.,1.);
     receiveSun=1.;
    }
    gl_Position=vec4(point.xy*focal,.1-point.z,point.z);
   }`)
  attach(gl.FRAGMENT_SHADER,`
   precision highp int;
   in vec3 paint,point;
   in float receiveSun;
   uniform sampler2D imprints;
   uniform vec3 trackOrigin;
   in vec3 pelage;
   uniform vec3 camera;
   uniform mat3 axes;
   uniform int terrain;
   uniform vec2 shadowOrigin,cutOrigin,fieldPhase;
   uniform float wet,chartEast;
   uniform vec2 handoff;
   uniform vec2 immersion;
   uniform vec4 caveLight;
   uniform float airLayer;
   uniform vec3 solarRay;
   uniform vec2 sunSlope;
   uniform vec3 ambient;
   uniform vec3 held;
   uniform vec4 hearth[4];
   uniform int fireCount;
   uniform highp sampler2D grass,rock,shadow,cuts,channels,forms;
   ${typeof earthChart==='undefined'?'uniform highp sampler2DArray district; float reserveSupply(vec2 p){return 1.;} float formLight(vec4 h,vec3 s,float w){return 0.;} float terrainLight(vec2 p,float px,float d,vec3 s,float r){return 1.;} vec3 streamTint(float d,float g){return vec3(0.);} vec3 drainage(vec2 p,float s,bool v,vec2 dx,vec2 dy){return vec3(0.,9999.,0.);} vec3 drainage(vec2 p,float s,bool v){return vec3(0.,9999.,0.);} struct RockChart {vec3 a,b,c;vec4 weight;vec2 raw;}; RockChart rockChart(vec2 p){return RockChart(vec3(p,0.),vec3(p,0.),vec3(p,0.),vec4(0.,0.,0.,1.),p);} vec4 groundSlope(vec4 s,float r){return s;}':earthChart.waterShader}
   out vec4 outColor;
   vec3 soilGrain(vec2 offset,float dist){
     vec2 patchUV=(fieldPhase+offset)/1024.;
     vec3 tuft=texture(grass,mat2(19.,-8.,8.,19.)*patchUV).rgb;
     vec2 flow=vec2(tuft.g-tuft.b,tuft.r-tuft.g);
     vec2 weave=mat2(97.,51.,-51.,97.)*patchUV+.008*flow;
     vec3 fibre=texture(grass,weave).rgb;
     float grit=texture(grass,mat2(173.,-237.,237.,173.)*patchUV).g;
     float closeUp=1.-smoothstep(6.,78.,dist);
     float blade=dot(fibre-vec3(.43,.45,.23),vec3(.35,.34,.1));
     return 1.+closeUp*(clamp(.43*(tuft.g-.45)+blade+.27*(grit-.45),-.28,.29)
             +vec3(.12,-.09,-.18)*(tuft.r-tuft.b-.2));
   }
   void main(){
    vec3 col=paint;
    bool spring=terrain!=1&&receiveSun>.821&&receiveSun<.843;
    if(terrain!=0||spring){
     vec3 delta=axes*point;
     vec3 world=camera+vec3(delta.x/chartEast,delta.yz);
     float dist=length(point);
     if(terrain==1){
     vec2 index=floor(vec2(delta.x/chartEast,delta.y)+cutOrigin)+256.;
     if(all(greaterThanEqual(index,vec2(0)))&&all(lessThan(index,vec2(512)))&&texelFetch(cuts,ivec2(index),0).r>.5)discard;
     float t=length(delta.xy)*(mix(.000115,.000067,smoothstep(120.,1650.,camera.z))+.00058*wet);
     float fog=1.-(1.-smoothstep(5500.,9000.,length(delta.xy)))/(1.+t+t*t);
     float veil=airLayer*.000041*length(delta.xy)*smoothstep(240.,1900.,length(delta.xy))*(1.-smoothstep(180.,3100.,camera.z));
     fog=1.-(1.-fog)/(1.+veil);
     vec3 haze=mix(vec3(.7569,.851,.918),vec3(.475,.545,.608),wet);
     if(world.x< -1800.&&world.x> -5400.&&abs(world.y)<1800.&&world.z>28.&&dist<1100.){
      float b=world.z+.031*world.x+1.6*sin(.047*world.y)+.24*sin(.31*world.x+.16*world.y);
      float layer=.10*sin(b*1.4)+.055*sin(b*4.)+.25*smoothstep(.81,.98,sin(b*.62));
      float w=(1.-smoothstep(410.,1100.,dist))*smoothstep(29.,46.,world.z)*(1.-smoothstep(1200.,1800.,max(abs(world.x+3600.),abs(world.y))));
      col=col*(1.+w*layer)+vec3(.125,.047,.008)*w;
     }
     RockChart sites=rockChart(world.xy);
     vec4 sw=sites.weight;
     float rockLod=log2(max(1.,max(length(dFdx(delta.xy)),length(dFdy(delta.xy)))/4.));
     vec3 stone=vec3(0.);
     if(sw.w>0.)stone+=sw.w*textureLod(rock,(world.xy+2.)/8192.,rockLod).rgb;
     if(sw.w<1.)stone+=sw.x*textureLod(rock,(sites.a.xy+2.)/8192.,rockLod).rgb
       +sw.y*textureLod(rock,(sites.b.xy+2.)/8192.,rockLod).rgb
       +sw.z*textureLod(rock,(sites.c.xy+2.)/8192.,rockLod).rgb;
     float zone=max(abs(world.x),abs(world.y));
     float wild=max(smoothstep(1840.,2290.,abs(world.x-7200.)),smoothstep(1830.,2210.,abs(world.y)));
     float zoneMix=max(1.-smoothstep(1220.,1800.,zone),min(wild,smoothstep(5400.,5950.,zone)));
     vec2 city=(world.xy+vec2(90112.,40960.))/131072.;
     vec2 margin=min(city,1.-city);
     float urban=smoothstep(0.,5900.,min(margin.x,margin.y)*131072.)*smoothstep(6000.,10800.,max(abs(world.x-1800.)-1800.,abs(world.y)))*step(2.,float(textureSize(district,0).x));
     zoneMix*=1.-urban;
     float rockWeight=(1.-smoothstep(1200.,2500.,world.z))*smoothstep(210.,455.,world.z)*(.42+.46*smoothstep(8.,88.,dist))*zoneMix;
     col*=1.+smoothstep(85.,180.,world.z)*zoneMix*(1.-rockWeight)*.38*(dot(stone,vec3(.607))-.79);
     // The far rock texture contains baked snow from the old repeated
     // terrain. Use it for grain only where the climate has its own colour.
     float climate=smoothstep(10500.,26500.,zone)*(1.-urban);
     rockWeight*=1.-climate;
     col=mix(col,mix(stone,haze,fog),rockWeight);
     float grain=texture(grass,world.xy/1970.).r+.51*texture(grass,world.xy/5760.).r-.65;
     col*=1.+.37*grain*smoothstep(65.,225.,dist)*(1.-smoothstep(1800.,6200.,dist));
     // The global camera may be millions of metres from Pinecrest. All
     // frequencies below are integer windings of the same 1024 m torus.
     // Wrap the camera in JS double precision, then add local rays. Rotate
     // and bend the fine fibres with the coarse layer to break up tiling.
     col*=soilGrain(delta.xy,dist);
     // Far triangles may span a whole stream. Recover its coverage
     // until the native animated water can resolve both banks.
     vec2 chartRay=vec2(delta.x/chartEast,delta.y);
     vec2 pdx=dFdx(chartRay),pdy=dFdy(chartRay);
     float width=max(length(pdx),length(pdy));
     if(dist>50.&&fog<.999){
      vec3 key=normalize(vec3(sunSlope,1.));
      float slopes=terrainLight(world.xy,width,dist,key,.38+.36*zoneMix);
      if(climate>0.){
       float lod=log2(max(1.,width/16.));
       vec4 shape=vec4(0.);
       if(sw.w>0.)shape+=sw.w*textureLod(forms,(world.xy+2.)/8192.,lod);
       if(sw.w<1.)shape+=sw.x*groundSlope(textureLod(forms,(sites.a.xy+2.)/8192.,lod),sites.a.z)
          +sw.y*groundSlope(textureLod(forms,(sites.b.xy+2.)/8192.,lod),sites.b.z)
          +sw.z*groundSlope(textureLod(forms,(sites.c.xy+2.)/8192.,lod),sites.c.z);
       slopes*=1.+formLight(shape,key,width)*climate*smoothstep(110.,660.,dist);
      }
      col*=mix(1.,slopes,(1.-fog)*smoothstep(50.,460.,dist));
     }
     if(urban>0.&&dist>260.){
      vec3 info=textureLod(district,vec3(city,0.),log2(max(1.,width/128.))).rgb;
      float w=urban*smoothstep(260.,1300.,dist);
      col=mix(col,mix(vec3(.23,.25,.275),haze,fog),min(.58,info.b*2.)*w);
     }
     if(trackOrigin.z>0.){
      vec2 uv=(world.xy-trackOrigin.xy)/4096.;
      if(all(greaterThan(uv,vec2(.001)))&&all(lessThan(uv,vec2(.999)))){
       float mark=textureLod(imprints,uv,0.).r;
       float edge=smoothstep(.01,.19,mark)*(1.-smoothstep(.23,.49,mark));
       vec3 soil=(col*.43+vec3(.12,.064,.029))*mix(1.25,.73,mark);
       col=mix(col,soil,smoothstep(.28,.8,mark)*(1.-fog))+.054*edge*(1.-fog);
      }
     }
     // Maintain the water material under the low-altitude surface rings.
     // Let the native animated surface and underwater lighting take over.
     // Terrain vertices carry live hydraulic coverage in alpha 240..255.
     // Neither survey may overwrite a dry crest as the camera backs up.
     float surveyWater=clamp((receiveSun*255.-240.)/15.,0.,1.);
     if(dist>48.&&immersion.x<.01&&surveyWater>0.){
      vec3 water=drainage(world.xy,width,false,pdx,pdy);
      float river=water.x*surveyWater;
      vec3 stream=streamTint(water.y,grain);
      col=mix(col,mix(stream,haze,fog),river*.94*smoothstep(48.,118.,dist));
     }
     vec2 chart=(world.xy+vec2(6148.))/vec2(16384.,12288.);
     if(dist>300.&&all(greaterThan(chart,vec2(.0)))&&all(lessThan(chart,vec2(1.)))){
      float water=textureLod(channels,chart,log2(max(1.,width/8.))).r;
      water=mix(water,sqrt(water),smoothstep(14.,64.,width))*reserveSupply(world.xy);
      col=mix(col,mix(vec3(.055,.59,.67),haze,fog),water*surveyWater*smoothstep(300.,1100.,dist));
     }
     }
     vec2 bias=vec2(0.);
     float openSky=1.;
     if(terrain==2||spring){
      // Eroded rock has its own range in the material byte. Both
      // oblique projections include height, so vertical cuts get the
      // same fine detail as floors without stretching a ground texture.
      if(spring){
       float flow=clamp((receiveSun*255.-210.)*.25,0.,1.);
       vec2 uv=fieldPhase+delta.xy;
       float t=immersion.y;
       vec2 current=vec2(0.,1.);
       if(terrain==0){
        int dir=int(round(flow*4.));
        current=dir==1?vec2(1.,0.):dir==2?vec2(-1.,0.):dir==4?vec2(0.,-1.):current;
        flow=step(1.,float(dir));
       }
       uv-=current*t*(.067+.52*flow);
       vec2 bend=texture(grass,uv/27.+vec2(t*.012,0.)).rg-.48;
       vec2 rip=texture(grass,uv*vec2(.078,.21)+.43*bend).rg-.48;
       float wave=texture(grass,uv*vec2(.18,.49)+rip*.41+vec2(-t*.037,t*.046)).g;
       vec3 ray=normalize(delta);
       vec3 n=normalize(vec3(.18*rip+.075*bend,1.));
       vec3 reflection=reflect(ray,n);
       float fresnel=pow(1.-abs(dot(ray,n)),3.);
       float sparkle=pow(max(0.,dot(reflection,normalize(vec3(-.37,.76,.4)))),49.);
       float caustic=smoothstep(.61,.91,wave+.54*rip.r+.27*bend.r);
       col=col*(.77+.51*wave+.18*rip.x)+vec3(.46,.68,.69)*caustic*(.21+.64*fresnel+.15*flow);
       col+=vec3(.29,.47,.53)*(fresnel*(.27+.59*wave)+sparkle*.52);
       if(immersion.x>0.)col+=vec3(.06,.15,.15)*max(0.,ray.z);
       openSky=0.;
      }
      if(receiveSun>.845&&receiveSun<.994){
       openSky=clamp((receiveSun*255.-216.)/24.,0.,1.);
       float edge=smoothstep(240.,252.,receiveSun*255.);
       vec3 p=vec3(fieldPhase+vec2(delta.x/chartEast,delta.y),world.z);
       vec2 a=vec2(.0625*p.x+.03125*p.y,.03125*p.y-.017*p.z);
       vec2 b=vec2(.09375*p.y-.0625*p.x,.085*p.z+.015625*p.y);
       vec3 ridges=texture(grass,a*.125).rgb-vec3(.44,.48,.20);
       vec3 grit=texture(grass,b+.024*ridges.rg).rgb-vec3(.44,.48,.20);
       vec3 grain=texture(grass,vec2(.3125*p.x+.52*p.z,.390625*p.y-.26*p.z)).rgb-vec3(.44,.48,.20);
       float fold=6.7*p.z+.0122718463*(29.*p.x+19.*p.y)+5.*ridges.g+1.1*grit.r;
       float vein=smoothstep(.75,1.,cos(fold));
       float layer=.12*sin(fold*.5)-.20*vein;
       float detail=.49*grit.g+.35*grain.r+.24*grain.b;
       float w=(1.-edge)*(1.-smoothstep(17.,54.,dist));
       col*=clamp(1.+w*(layer+.50*ridges.r+detail),.52,1.48);
       if(edge>0.)col*=mix(vec3(1.),soilGrain(delta.xy,dist),edge);
       col+=w*(1.-openSky)*vec3(.045,.024,.008)*max(0.,grit.r+ridges.b);
      }
      if(caveLight.w>0.&&receiveSun>.82&&receiveSun<.994){
       vec2 tilt=vec2(.146,-.072);
       vec2 path=delta.xy+tilt*delta.z;
       vec2 lamp=caveLight.xy+tilt*(21.4+caveLight.z);
       float k=dot(path,lamp)/(.001+dot(path,path)),s=clamp(k,0.,1.);
       vec2 span=path*s-lamp;
       float l=s*delta.z-caveLight.z,wide=1.62-smoothstep(1.,21.,l)*.62;
       float d=dot(span,span)/wide;
       float beam=1.-smoothstep(0.,31.,d)+.33*(1.-smoothstep(0.,108.,d));
       beam*=caveLight.w*(.58+.42*smoothstep(0.,16.,l))*smoothstep(-2.,.15,l)*smoothstep(0.,5.,dist)*smoothstep(-.22,.22,k)*(1.-smoothstep(.78,1.28,k));
       col+=vec3(.26,.416,.49)*beam;
       if(spring)col+=vec3(.27,.47,.57)*caveLight.w*(1.-smoothstep(0.,7.,distance(caveLight.xy,delta.xy)));
      }
      vec3 n=cross(dFdx(delta),dFdy(delta));
      float slope=dot(n,vec3(sunSlope,1.));
      if(abs(slope)>1.e-12)bias=-n.xy/(6.*slope);
     }
     vec2 uv=(delta.xy-sunSlope*world.z)*6.+shadowOrigin-.5;
     float edge=max(abs(uv.x-256.),abs(uv.y-256.))/6.;
     if(edge<41.&&dist<64.&&receiveSun>.6){
      ivec2 st=ivec2(floor(uv));
      vec2 f=fract(uv);
      vec4 depth=vec4(texelFetch(shadow,st,0).r,texelFetch(shadow,st+ivec2(1,0),0).r,texelFetch(shadow,st+ivec2(0,1),0).r,texelFetch(shadow,st+ivec2(1),0).r);
      vec4 offsets=vec4(0.,bias.x,bias.y,bias.x+bias.y)-dot(bias,f);
      vec4 occ=step(vec4(world.z+.115)+clamp(offsets,0.,.85),depth);
      float shade=mix(mix(occ.x,occ.y,f.x),mix(occ.z,occ.w,f.x),f.y)*(1.-smoothstep(31.,41.,edge))*(1.-smoothstep(33.,64.,dist))*(1.-.68*wet);
      if(receiveSun>.605&&receiveSun<.743)shade*=smoothstep(155.,189.,receiveSun*255.);
      col*=1.-vec3(.59,.49,.32)*shade*openSky*(terrain==2?.68:1.);
     }
    }
    if(point.z<25000.){
     float energy=0.;
     if(point.z<14.&&(held.x>0.||fireCount>0)){
      vec3 rel=axes*point;
      if(held.x>0.){
       vec3 delta=point-vec3(-.36,0.,.5);
       float amp=max(0.,1.-dot(delta,delta)/88.);
       energy=held.x*amp*amp;
      }
      for(int k=0;k<4;k++){
       if(k>=fireCount)break;
       vec3 delta=rel-hearth[k].xyz;
       float amp=max(0.,1.-dot(delta,delta)/55.);
       energy+=hearth[k].w*amp*amp*1.77;
      }
     }
     float light=min(energy,1.85)*(terrain==2&&receiveSun>.82&&receiveSun<.946?1.45:1.-.72*ambient.r);
     if(receiveSun<.245||receiveSun>.255){
      col=col*ambient+(col+.065)*vec3(.70,.39,.143)*light;
      // Soft highlight rolloff keeps snow and pale clothing legible.
      vec3 shoulder=max(col-.76,vec3(0.));
      col=min(col,vec3(.76))+.24*shoulder/(.24+shoulder);
     }
    }
    if(pelage.z>5.5){
     vec2 p=pelage.xy;
     float m=length(fwidth(p));
     vec3 vein=texture(rock,p*vec2(.0028,.0054)).rgb;
     float pits=texture(grass,mat2(.014,.007,-.007,.014)*p).g-.46;
     float grain=dot(vein-vec3(.5),vec3(.52,.55,.46));
     float fade=1.-smoothstep(7.,26.,m);
     float band=sin(.33*p.y+2.3*vein.g+.28*sin(.037*p.x));
     float patina=clamp(.56*grain+.47*pits,-.33,.27);
     if(pelage.z<6.5){
      col*=1.+patina+fade*(.064*band-.126*smoothstep(.87,1.,band));
      col+=vec3(.056,.039,.018)*smoothstep(.52,.79,vein.g);
     }else if(pelage.z<7.5){
      vec2 scale=p/vec2(23.,14.);
      scale.x+=.5*mod(floor(scale.y),2.);
      vec2 q=fract(scale)-.5;
      col*=1.+.6*patina+fade*(.1-.25*smoothstep(.36,.51,length(q))+.18*q.y);
     }else{
      vec3 normal=normalize(cross(dFdx(point),dFdy(point)));
      float edge=1.-abs(dot(normal,normalize(point)));
      col*=1.+patina*.3+fade*.045*band;
      col+=vec3(.095,.126,.14)*edge*edge;
     }
    }else if(pelage.z>.5){
     // Fur follows the spine, feather barbs lean, scales interlock.
     vec2 uv=pelage.xy;
     float family=floor(pelage.z+.5);
     float fade=1.-smoothstep(6.,30.,point.z);
     vec2 q=uv*vec2(19.,29.);
     q.x+=.5*mod(floor(q.y),2.);
     vec2 cell=fract(q)-.5;
     float grains=texture(grass,uv*vec2(.32,1.28)).g-.46;
     float coat=.095*sin(12.*uv.x+2.7*cos(8.*uv.y))+.55*grains;
     if(family==1.)coat+=.069*sin(192.*uv.y+5.*sin(22.*uv.x)+grains*4.);
     else if(family==4.)coat+=.113*sin(91.*uv.x+63.*uv.y+3.6*abs(sin(17.*uv.y)));
     else {
      float rim=smoothstep(.31,.49,length(cell));
      coat+=.105-.19*rim+.12*cell.y;
      if(family==2.)col+=vec3(.015,.061,.071)*max(0.,1.-2.*length(cell))*fade;
     }
     col*=1.+clamp(coat,-.34,.31)*fade;
    }
    float opacity=1.;
    // Storm triangles carry optical density in a reserved vertex range.
    if(terrain==0&&receiveSun>.202&&receiveSun<.245){
     vec3 w=axes*point;
     vec2 cell=(w.xy+fieldPhase)*.015625+vec2(.021,-.013)*w.z;
     float curl=texture(rock,cell+vec2(-.063,.029)*immersion.y).g;
     float density=(receiveSun*255.-52.)*.065+.13;
     opacity=clamp(density*(.68+.69*curl),.065,.81);
     col*=.87+curl*.29;
    }
    // Low mist has its own wind drift. Keep the near field crisp and
    // suppress it indoors, in caves, underwater and above the valleys.
    if(airLayer>0.&&terrain==1&&immersion.x<=0.&&camera.z<1850.&&length(point)>46.){
     vec3 delta=axes*point;
     float d=length(delta);
     vec2 site=(fieldPhase+delta.xy)/1024.;
     float drift=texture(grass,site*2.+vec2(.002,.0008)*immersion.y).g;
     float patchy=smoothstep(.17,.73,drift+.17*sin(site.x*18.849556+site.y*37.699112+.07*immersion.y));
     float layer=(1.-smoothstep(40.,335.,delta.z))*(1.-smoothstep(280.,1850.,camera.z));
     float fog=layer*smoothstep(46.,520.,d)*(1.-smoothstep(1700.,5300.,d))*(.029+.154*wet)*(.45+.77*patchy);
     col=mix(col,mix(vec3(.71,.821,.89),vec3(.56,.63,.68),wet)*ambient,fog);
    }
    bool sea=receiveSun>.036&&receiveSun<.201&&terrain==0;
    if(sea||immersion.x>0.){
     vec3 path=axes*point;
     float d=length(path);
     vec3 ray=path/max(.01,d);
     vec2 uv=fieldPhase+path.xy;
     float t=immersion.y;
     float below=immersion.x;
     if(sea){
      vec2 drift=texture(grass,uv/28.+vec2(t*.008,-t*.012)).rg-.47;
      uv+=drift*.78+vec2(.45*sin(.92*uv.y+t),.39*cos(.52*uv.x-.86*t));
      // Ripple normals, angle-dependent sky reflection and sun glitter.
      float fine=1.-smoothstep(11.,48.,d);
      vec2 slope=texture(grass,uv/13.+drift*.28-vec2(.027,.014)*t).rg-.46;
      // Independent travelling wavelets ride the longer swell. Texture
      // filtering attenuates distant facets instead of aliasing a sine lattice.
      vec2 capillary=texture(grass,mat2(.22,.13,-.13,.22)*uv+slope*.25+vec2(.083,-.047)*t).rg-.46;
      vec2 ripples=3.2*slope+fine*(3.9*capillary+vec2(.38,-.27)*sin(dot(uv,vec2(2.,3.))+2.9*t+drift.r*6.));
      vec3 normal=normalize(vec3(ripples*(.053+.05*wet),1.));
      vec3 r=reflect(ray,normal);
      float spec=pow(max(0.,dot(r,solarRay)),164.);
      float grazing=pow(1.-min(1.,abs(dot(normal,ray))),4.);
      float foam=smoothstep(.51,.94,paint.r);
      float froth=smoothstep(.19,.55,paint.r+.11*ripples.x+drift.g*.71)*(1.-smoothstep(9.,25.,d));
      col=mix(col,ambient*vec3(.84,1.,.98),froth*.7);
      col+=ambient*(.026*ripples.y+.018*ripples.x+.061*grazing+foam*.063*ripples.x);
      col+=vec3(1.,.88,.7)*spec*1.25*smoothstep(.01,.24,solarRay.z)*(1.-wet);
      if(below>0.)col=mix(col,vec3(.6,.93,.96)*ambient,smoothstep(.40,.96,ray.z)*.83);
      opacity=clamp((receiveSun*255.-10.)/40.*(1.+grazing*.43+foam*.2),0.,1.);
      opacity=mix(opacity,1.,smoothstep(0.,.56,below));
     }
     if(below>0.){
      vec2 p=uv+path.z*vec2(.28,.18);
      vec2 h=p+vec2(.29*sin(2.24*p.y+t),.35*cos(1.68*p.x-.85*t));
      float c=sin(3.2*h.x+t)+cos(3.69*h.y-.68*t)+sin(2.44*(h.x+h.y)+.84*t);
      float caustic=(1.-smoothstep(.025,.37,abs(c)))*(.48+.52*sin(1.47*p.x+.66*t))*(1.-smoothstep(9.,21.,d));
      vec3 atten=exp(-vec3(.145,.047,.033)*d);
      vec3 blue=mix(vec3(.013,.16,.26),vec3(.085,.53,.6),smoothstep(-.62,.85,ray.z));
      float shafts=pow(.5+.5*sin(17.*ray.x+13.*ray.y+.54*t+sin(21.*ray.y+t)),4.);
      blue*=ambient*(.98+.26*shafts)*exp(-.052*below);
      vec3 lit=col*(vec3(.84,.98,1.)+caustic*.38)*(1.-.31*smoothstep(0.,13.,below));
      col=mix(col,mix(blue,lit,atten),smoothstep(0.,.4,below)*smoothstep(.19,.78,d));
     }
    }
    // During the overlap, the close mesh takes over first beneath
    // the eye, then progressively farther out. At either endpoint this
    // leaves a fully opaque canvas. Waves only render below the overlap.
    float visibility=1.;
    if(handoff.y>0.){
     float range=length(point)/max(1.,handoff.x);
     visibility-=handoff.y*smoothstep(1.04,3.65,range);
    }
    outColor=vec4(col,opacity)*visibility;
   }`)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const loc=k=>gl.getUniformLocation(program,k)
  const immersion=loc('immersion'),solarRay=loc('solarRay'),caveLight=loc('caveLight')
  const lamp=new Float32Array(m.memory.buffer,m.caveGlow(),3)
  const handoff=loc('handoff')
  const giantLoc=loc('titan[0]'),titan=new Float32Array(48),actors=new Float32Array(m.memory.buffer,m.giantBuffer(),192)
  const chartScaleLoc=loc('chartEast'),terrain=loc('terrain'),focal=loc('focal'),camera=loc('camera'),axes=loc('axes'),rain=loc('wet'),airLayer=loc('airLayer')
  const slope=loc('sunSlope'),ambient=loc('ambient'),held=loc('held'),hearth=loc('hearth[0]'),nFire=loc('fireCount'),lights=new Float32Array(16)
  const vao=gl.createVertexArray();gl.bindVertexArray(vao)
  const immediate=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,immediate)
  gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1)
  gl.vertexAttribPointer(0,3,gl.FLOAT,false,16,0)
  gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,true,16,12)
  // Independent static buffers. Upload only when a layer's visibility
  // bounds, lighting or world contents changed. The dynamic stream carries
  // wildlife, companions, interactions, hands, storms and other players.
  const pass=loc('pass'),prior=loc('prior'),translation=loc('translation'),craft=loc('craft[0]'),cutOrigin=loc('cutOrigin'),fieldPhase=loc('fieldPhase')
  const spans=new Int32Array(m.memory.buffer,m.batches(),12)
  // Gear is the final tagged range in the packed hull. Both paths draw
  // the independently sprung assembly in the dynamic pass instead.
  const packedHull=new Uint8Array(m.memory.buffer,m.hull(),16*nHull)
  let shellCount=nHull
  while(shellCount&&packedHull[16*(shellCount-1)+9])shellCount--
  const parked=new Float32Array(m.memory.buffer,m.parked(),16)
  const bytes=new Uint8Array(m.memory.buffer,m.geometry(),16000000)
  const indices=new Uint32Array(m.memory.buffer,m.framebuffer(),1000000)
  const makeBuffer=(hull=false)=>{
   const array=gl.createVertexArray(),buffer=gl.createBuffer()
   gl.bindVertexArray(array);gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
   gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1)
   gl.vertexAttribPointer(0,3,hull?gl.SHORT:gl.FLOAT,false,16,0)
   gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,true,16,12)
   if(hull){
    gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,3,gl.BYTE,true,16,6)
    const count=m.weld(0,nHull,1)
    gl.bufferData(gl.ARRAY_BUFFER,bytes,gl.STATIC_DRAW,0,count*16)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW,0,nHull)
   }
   const elements=hull?null:gl.createBuffer()
   if(elements)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements)
   return {array,buffer,basis:new Float32Array(9),size:0}
  }
  const layers=Array.from({length:6},()=>makeBuffer()),dynamic=makeBuffer(),vehicle=makeBuffer(true)
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,immediate)
  function upload(layer,start,size){
   layer.size=size
   if(!size)return
   gl.bindBuffer(gl.ARRAY_BUFFER,layer.buffer)
   if(layer===dynamic){
    gl.bufferData(gl.ARRAY_BUFFER,bytes,gl.STREAM_DRAW,start*16,size*16)
   }else{
    const vertices=m.weld(start,size,0)
    gl.bindVertexArray(layer.array)
    gl.bufferData(gl.ARRAY_BUFFER,bytes,gl.DYNAMIC_DRAW,start*16,vertices*16)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.DYNAMIC_DRAW,0,size)
   }
  }
  function background(idle,dirty,w,h,paint){
   if(cache&&idle)target(w,h)
   if(cache&&idle){
    if(dirty||!valid){
     gl.bindFramebuffer(gl.FRAMEBUFFER,stored.fb);paint();valid=true
    }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,stored.fb)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null)
    gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    if(!stored.tested){
     stored.tested=true
     if(gl.getError()!==gl.NO_ERROR){cache=false;paint()}
    }
   }else{valid=false;paint()}
  }
  let lastX,lastY,lastZ,lastVersion
  const priorState=new Float32Array(20)
  const drawOrder=[2,3,4,1,0],breeze=loc('breeze')
  function drawGround(x,y,count,w,h){
   const idle=config[129]<.01&&!config[180]&&(!config[192]||config[196]<0)&&!config[188]&&!config[255]&&config[245]<.005
   let dirty=lastVersion!==lastShadow||lastX!==x||lastY!==y||lastZ!==config[123]
   if(idle){
    for(let i=6;i<20;i++)if(config[i]!==priorState[i])dirty=true
    if(Math.abs(config[4]-priorState[4])>.015)dirty=true
    priorState.set(config.subarray(0,20));lastX=x;lastY=y;lastZ=config[123];lastVersion=lastShadow
   }
   for(let i=0;i<layers.length;i++){
    const obj=layers[i],start=spans[i*2]
    if(start<0)continue
    if(i!==5)dirty=true
    obj.x=x;obj.y=y;obj.z=config[123];obj.basis.set(config.subarray(7,16))
    upload(obj,start,spans[i*2+1])
   }
   const split=m.stillEnd()
   upload(dynamic,split,count-split)
   function drawLayer(i){
    const obj=layers[i]
    if(!obj.size)return
    gl.uniform1i(pass,i===5?3:1)
    gl.bindVertexArray(obj.array)
    gl.uniform1i(terrain,i===1||i===2?i:0)
    gl.uniformMatrix3fv(prior,false,obj.basis)
    gl.uniform3f(translation,i?obj.x-x:0,i?obj.y-y:0,i?obj.z-config[123]:0)
    if(typeof costScope!=='undefined'&&costScope.on)costScope.staticDraw(gl,i,obj.size)
    else gl.drawElements(gl.TRIANGLES,obj.size,gl.UNSIGNED_INT,0)
   }
   background(idle,dirty,w,h,()=>{
    gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT)
    gl.uniform2f(cutOrigin,x-Math.floor(Math.fround(layers[2].x)),y-Math.floor(Math.fround(layers[2].y)))
    // Draw opaque structures first for early depth rejection.
    for(const i of drawOrder)drawLayer(i)
    gl.uniform1i(terrain,0)
    if(parked[0]>0){
     gl.uniform1i(pass,2);gl.uniform4fv(craft,parked)
     gl.bindVertexArray(vehicle.array);gl.drawElements(gl.TRIANGLES,shellCount,gl.UNSIGNED_INT,0)
    }
   })
   gl.uniform1f(breeze,(config[3]*2.1+x*.37+y*.64)%(2*Math.PI));drawLayer(5)
   gl.uniform1i(pass,0)
   gl.bindVertexArray(dynamic.array)
   if(dynamic.size){
    if(m.waveVertices()||config[134]===6){gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
    if(typeof costScope!=='undefined'&&costScope.on)costScope.draw(gl,0)
    else gl.drawArrays(gl.TRIANGLES,0,dynamic.size)
    if(m.waveVertices()||config[134]===6)gl.disable(gl.BLEND)
   }
   gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,immediate)
  }
  const anisotropy=gl.getExtension('EXT_texture_filter_anisotropic')
  function texture(id,key,size,ptr,mask=false){
   gl.activeTexture(gl.TEXTURE0+id)
   gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
   const data=new (id===2?Float32Array:Uint8Array)(m.memory.buffer,ptr,size*size*(mask?1:4))
   gl.texImage2D(gl.TEXTURE_2D,0,id===2?gl.R32F:mask?gl.R8:gl.RGBA,size,size,0,mask?gl.RED:gl.RGBA,id===2?gl.FLOAT:gl.UNSIGNED_BYTE,data)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mask?gl.NEAREST:gl.LINEAR_MIPMAP_LINEAR)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,mask?gl.NEAREST:gl.LINEAR)
   if(!mask){
    gl.generateMipmap(gl.TEXTURE_2D)
    if(anisotropy)gl.texParameterf(gl.TEXTURE_2D,anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
   }
   gl.uniform1i(loc(key),id)
   return data
  }
  gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texStorage2D(gl.TEXTURE_2D,10,gl.RGBA8,512,512)
  landforms().forEach((data,i)=>gl.texSubImage2D(gl.TEXTURE_2D,i,0,0,512>>i,512>>i,gl.RGBA,gl.UNSIGNED_BYTE,data))
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.uniform1i(loc('forms'),7)
  texture(0,'grass',2048,m.grass());texture(1,'rock',2048,m.rock())
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,2048,1536,0,gl.RED,gl.UNSIGNED_BYTE,habitat.waterways())
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.uniform1i(loc('channels'),4)
  const tuning=loc('terrainTune'),waterLoc=loc('riverCentre[0]'),chartHeight=loc('chartHeight'),regional=typeof earthChart!=='undefined'?earthChart.upload(gl,5):null
  gl.uniform1i(loc('district'),5)
  const prints=texture(6,'imprints',512,m.trackBuffer(),true),printLoc=loc('trackOrigin')
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  const depths=texture(2,'shadow',512,m.shadows(),true)
  const cut=texture(3,'cuts',512,m.maskData(),true),origin=loc('shadowOrigin')
  gl.clearColor(0,0,0,1)
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.GEQUAL);gl.clearDepth(0)
  // Keep static color and depth together. The exact camera, light and edit
  // generation must match before this frame can reuse the previous drawing.
  let stored=null,valid=false,allocated=0,lastShadow=-1
  // Mobile tile renderers can discard default framebuffer attachments
  // between presents. Keep geometry reuse but draw the entire color pass.
  let cache=!mobile&&gl.getParameter(gl.SAMPLES)===0&&gl.getParameter(gl.DEPTH_BITS)===24
  function target(w,h){
   if(stored&&stored.w===w&&stored.h===h)return
   if(stored){gl.deleteFramebuffer(stored.fb);gl.deleteRenderbuffer(stored.color);gl.deleteRenderbuffer(stored.depth)}
   valid=false
   const fb=gl.createFramebuffer()
   gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
   const layer=(format,at)=>{
    const obj=gl.createRenderbuffer()
    gl.bindRenderbuffer(gl.RENDERBUFFER,obj)
    gl.renderbufferStorage(gl.RENDERBUFFER,format,w,h)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,at,gl.RENDERBUFFER,obj)
    return obj
   }
   stored={fb,w,h,color:layer(gl.RGBA8,gl.COLOR_ATTACHMENT0),depth:layer(gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT)}
   cache=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
   gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  }
  return (w,h,p,x,y)=>{
   if(gl.isContextLost())return false
   if(tuning)gl.uniform4fv(tuning,p.tune||[0,0,0,0])
   if(regional)regional(waterLoc,chartHeight,x,y,p.h)
   const ground=p.walk&&p.h<210&&config[16]!==2
   // Mesh generation in hardware mode has no per-pixel cost. Do not
   // shrink the framebuffer to compensate for a hydraulic mesh rebuild.
   const meter=ground&&m.flowTiles?.()&&(m.riverFronts?.()||m.lakeSize?.())
   const mark=meter?performance.now():0
   if(typeof costScope!=='undefined'&&costScope.on)costScope.render(m,w,h,ground?2:1,nHull,config)
   else m.render(w,h,ground?2:1,nHull)
   if(meter)hydraulicCPU+=Math.max(0,performance.now()-mark-4)
   const count=m.triangles()*3,first=m.first(),end=m.last()
   gl.viewport(0,0,w,h)
   if(lastShadow!==m.shadowVersion()){
    gl.activeTexture(gl.TEXTURE2)
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,512,512,gl.RED,gl.FLOAT,depths)
    lastShadow=m.shadowVersion()
   }
   if(ground?spans[4]>=0:!m.reused()){
    gl.activeTexture(gl.TEXTURE3)
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,512,512,gl.RED,gl.UNSIGNED_BYTE,cut)
   }
   gl.uniform2f(origin,x*6-config[125],y*6-config[126])
   gl.uniform2f(fieldPhase,x%1024,y%1024)
   gl.uniformMatrix3fv(axes,false,config.subarray(7,16))
   gl.uniform3f(camera,x,y,config[123])
   if(config[252]){
    for(let i=0;i<config[252];i++){
     const j=i*16,b=i*4
     titan[b]=actors[j]-x;titan[b+1]=actors[j+1]-y;titan[b+2]=actors[j+2]-config[123]
     titan[b+3]=((actors[j+4]%(2*Math.PI)+2*Math.PI)%(2*Math.PI))+16*actors[j+5]
    }
    gl.uniform4fv(giantLoc,titan)
   }
   const changed=m.updateTracks(x,y)
   if(changed){
    valid=false
    gl.uniform3f(printLoc,m.trackOriginX(),m.trackOriginY(),changed)
    if(changed>0){
     gl.activeTexture(gl.TEXTURE6)
     gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,512,512,gl.RED,gl.UNSIGNED_BYTE,prints)
    }
   }
   gl.uniform2f(handoff,p.h,mobile?0:.86*(1-weight(p)))
   gl.uniform1f(chartScaleLoc,chartScale(p))
   gl.uniform1f(rain,p.weather[1]);gl.uniform1f(airLayer,+(p.aerial!==false))
   gl.uniform4f(caveLight,lamp[0],lamp[1],lamp[2],m.caveStrength())
   gl.uniform2f(immersion,p.swim?Math.max(0,p.dive+p.h-config[2]):0,p.time)
   gl.uniform3f(solarRay,config[171],config[172],config[173])
   const day=config[174]+.42*config[245],dusk=config[179]
   gl.uniform2f(slope,config[209],config[210])
   gl.uniform3f(ambient,.15+.85*day+.23*dusk,.235+.765*day+.05*dusk,.405+.595*day-.06*dusk)
   gl.uniform3f(held,config[180],0,0)
   gl.uniform1i(nFire,config[192])
   for(let i=0;i<config[192];i++){
    const k=i*4
    lights[k]=config[193+k]-x;lights[k+1]=config[194+k]-y
    lights[k+2]=config[195+k]+.67-config[123];lights[k+3]=Math.abs(config[196+k])
   }
   if(config[192])gl.uniform4fv(hearth,lights)
   gl.uniform2f(focal,2*h/(p.fov*w),2/p.fov)
   if(ground){
    drawGround(x,y,count,w,h)
    return !gl.isContextLost()&&gl.drawingBufferWidth===w&&gl.drawingBufferHeight===h
   }
   gl.uniform2f(cutOrigin,x-Math.floor(config[0]),y-Math.floor(config[1]))
   const saved=m.reused(),split=m.stillEnd(),blocks=m.blockEnd()
   if(count*16>allocated){
    allocated=Math.ceil(count*16/1048576)*1048576
    gl.bufferData(gl.ARRAY_BUFFER,allocated,gl.DYNAMIC_DRAW)
    gl.bufferSubData(gl.ARRAY_BUFFER,0,new Uint8Array(m.memory.buffer,m.geometry(),count*16))
   }else gl.bufferSubData(gl.ARRAY_BUFFER,saved*16,new Uint8Array(m.memory.buffer,m.geometry()+saved*16,(count-saved)*16))
   const paint=()=>{
    gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT)
    gl.uniform1i(terrain,0);gl.drawArrays(gl.TRIANGLES,0,first)
    gl.uniform1i(terrain,1);gl.drawArrays(gl.TRIANGLES,first,end-first)
    gl.uniform1i(terrain,2);gl.drawArrays(gl.TRIANGLES,end,blocks-end)
    gl.uniform1i(terrain,0);gl.drawArrays(gl.TRIANGLES,blocks,split-blocks)
   }
   valid=false;paint()
   gl.uniform1i(terrain,0)
   if(m.waveVertices()||config[134]===6){gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
   if(typeof costScope!=='undefined'&&costScope.on)costScope.draw(gl,split)
   else gl.drawArrays(gl.TRIANGLES,split,count-split)
   if(m.waveVertices()||config[134]===6)gl.disable(gl.BLEND)
   return !gl.isContextLost()&&gl.drawingBufferWidth===w&&gl.drawingBufferHeight===h
  }
 }
 function createScreen(){
  screen=document.createElement('canvas');screen.id='alpine';canvas.before(screen)
  screen.hidden=true
 }
 function fallback(){
  const old=screen
  old.remove();createScreen()
  old.width=old.height=1
  image=null
  pen=screen.getContext('2d',{alpha:false});renderer=null
 }
 async function init(){
  const bundle=await earthBoot.setup()
  m=bundle.m;nHull=bundle.nHull
  config=new Float32Array(m.memory.buffer,m.config(),256)
  companions.attach(m)
  if(typeof spawnLife!=='undefined')spawnLife.attach(m)
  if(typeof trail!=='undefined')trail.attach(m,config)
  if(typeof fieldcraft!=='undefined')fieldcraft.attach(m,config)
  forge.attach(m)
  m.liveFlow?.(1)
  if(typeof liveWorld!=='undefined')liveWorld.attach(m)
  if(typeof giants!=='undefined')giants.attach(m,config)
  if(typeof fortress!=='undefined')fortress.attach(m)
  earthBoot.show(97,'Starting the renderer','Preparing the first view')
  await earthBoot.delay()
  createScreen()
  try{if(earthBoot.state.surface!=='cpu')renderer=setupGPU(screen)}catch(error){console.warn('Surface renderer',error)}
  if(!renderer)fallback()
  else screen.addEventListener('webglcontextlost',e=>{
   e.preventDefault()
   if(screen!==e.target)return
   fallback();earthBoot.state.switched=true
   if(typeof started!=='undefined'&&started&&paused)draw()
  })
  earthBoot.finish()
 }
 // Reuse the exact surface triangles in the globe pass. Above the
 // overlap, ask WASM for the rig alone without rebuilding ground tiles.
 let latestTitan
 function titanRange(){
  const n=m.titanLimit()-m.titanFirst()
  return n?new Uint8Array(m.memory.buffer,m.geometry()+16*m.titanFirst(),16*n):null
 }
 function flightGiants(p,w,h){
  if(!m||p.body||p.mirror||p.h>=10500||p.h<=1280||typeof giants==='undefined')return
  if(p.h<3600)return latestTitan
  const [x,y]=local(p)
  config.set([x,y,p.h,p.time,p.weather[1],p.weather[0],p.fov,...p.basis.flat(),0])
  config[20]=1;config[21]=height(p);config[241]=x-config[0];config[242]=y-config[1]
  giants.frame(p,x,y)
  if(!config[252])return
  config.set([1,...p.sun,smooth(-.096,.122,p.sun[2]),0,...unit([p.sun[0],p.sun[1],Math.max(.11,p.sun[2])]),0],170)
  m.chartScale(Math.max(.175,Math.cos(p.lat))/Math.cos(HOME_LAT))
  m.prepareFrame(w,h,3,0)
  m.visualPass(3)
  return titanRange()
 }
 // One camera and pose for both the Earth scene and the other worlds.
 function pilotPose(p){
  avatar??=new Float32Array(m.memory.buffer,m.playerPose(),16)
  avatar.fill(0)
  if(!p.walk||p.mirror)return
  const hop=s.exitHop
  const blend=hop?1:s.exitTime!=null?1-smooth(0,.37,s.time-s.exitTime):0
  const third=(s.third||blend>.01)&&!s.scoped
  const [r,u,f]=p.basis
  const speed=Math.hypot(s.east,s.north)
  const fly=third&&s.wings&&!s.gliding&&!s.swim?smooth(11,23,s.v)*smooth(0,1.6,s.jump):0
  let off=third?mul(add(add(mul(f,-3.75-fly*.52),r,.64+fly*.11),u,.36-fly*.12),s.third?1:blend):null
  if(off&&s.third&&p.buildBack>3.75)off=add(off,f,3.75-p.buildBack)
  return {hop,speed,fly,off}
 }
 function suitPose({hop,fly,speed},off){
  avatar.set([1,...(off||[0,0,0]),+!!off,s.stride||0,s.v||0,+(s.jump>.12&&!hop),+!!fieldcraft.goods?.axe,+!!fieldcraft.goods?.sword])
  if(hop&&off){
   avatar[11]=hop.facing-s.yaw
   avatar.set([hop.tuck,hop.sweep,hop.bend],13)
   config[248]=config[180]=config[182]=0
  }else if(off&&fly>0){
   const turn=speed>.1?Math.atan2(s.east,s.north)-s.yaw:0
   avatar.set([fly,fly*Math.atan2(Math.sin(turn),Math.cos(turn)),fly*Math.atan2(speed,s.jv+speed*.23)],10)
  }
 }
 function spaceCamera(p){
  if(!p.body||!solid(p.body)||!m?.surfaceCrew||s.trip||p.mirror||p.tune||p.h>=8200)return
  p.surfaceCrew=true
  p.crust=smooth(8200,4750,p.h)
  p.datum=p.walk?(s.exitHop?s.feet:height(p)):height(s)
  if(!p.walk)return
  const pose=pilotPose(p)
  if(pose.off){
   const [e,n,z]=pose.off
   const limit=height(p,e,n)+.25-p.datum-p.h
   pose.off[2]=Math.max(z,limit)
   p.lon+=e/(R*Math.max(.00001,Math.cos(p.lat)))
   p.lat+=n/R;p.h+=pose.off[2]
  }
  p.suit=pose
 }
 let layer,ink,pixels
 function surfaceCrew(p){
  const [x,y,d]=p.ship?surfaceDelta(p,p.ship.lat,p.ship.lon):[0,0,0]
  const mode=p.mountPose?2:p.ship&&d<=135?1:0
  const scale=Math.min(1,1000/W,680/H,Math.sqrt((p.speed>2?310000:520000)/(W*H)))
  const w=Math.max(1,Math.round(W*scale)),h=Math.max(1,Math.round(H*scale))
  if(!layer)layer=document.createElement('canvas')
  if(!pixels||layer.width!==w||layer.height!==h){
   layer.width=w;layer.height=h;ink=layer.getContext('2d')
   pixels=new ImageData(new Uint8ClampedArray(m.memory.buffer,m.framebuffer(),w*h*4),w,h)
  }
  const old=config.slice()
  const [east,north,a,b,c]=chart(p)
  const [e,n]=p.mountPose?fromBasis(p.basis,p.mountPose.center):[x,y]
  config.set([a,b,p.h,p.time,0,-1,p.fov,...p.basis.flat(),mode,e,n,p.ship?.yaw??s.yaw,1,p.datum,p.clearance||0])
  config.set([a+e/c,b+n,+!!mode,...worldRGB(p.body).map(t=>t*255),c,mode===1?height({...p.ship,body:p.body}):0],112)
  if(p.mountPose)config.set([...p.mountPose.center,...p.mountPose.body.flat()],100)
  config[170]=config[180]=config[182]=config[248]=0
  config.set(p.sun,171)
  avatar??=new Float32Array(m.memory.buffer,m.playerPose(),16)
  avatar.fill(0)
  if(p.suit)suitPose(p.suit,p.suit.off)
  m.surfaceCrew(w,h,nHull,p.body,kind(p.body),east,north)
  config.set(old)
  ink.putImageData(pixels,0,0)
  ctx.save();ctx.globalAlpha=p.crust;ctx.drawImage(layer,0,0,W,H)
  if(kind(p.body)===11){
   const life=habitat.draw(p,W,H)
   if(life)ctx.drawImage(life,0,0,W,H)
  }
  ctx.restore()
 }
 function intersection(p,x,y){
  if(!m.streetSign||typeof junctions==='undefined')return
  let best=110**2,cross
  if(p.h<86&&Math.max(Math.abs(x),Math.abs(y))<11200)for(const row of junctions){
   const d=(row[0]+5-x)**2+(row[1]+5-y)**2
   if(d<best){best=d;cross=row}
  }
  if(!cross){m.streetSign(0,0);return}
  const [a,b,street,avenue]=cross
  const z=m.streetSign(a+5,b+5)
  if(z>-1e7&&best<24**2)p.street=[a+5-x,b+5-y,z+2.68-p.h-height(p),street,avenue]
 }
 function present(p,alpha){
  latestTitan=null
  if(!alpha){
   if(typeof fieldcraft!=='undefined')fieldcraft.hide()
   if(typeof trail!=='undefined')trail.hide()
   if(typeof giants!=='undefined')giants.hide()
   sampleAt=0;screen.hidden=true;return
  }
  // Ascending from the surface, fill the same pages before the first
  // globe pixel is visible. Walking stays completely off the survey path.
  if(alpha===1&&!p.walk&&p.h>360)survey(p)
  const mobile=earthBoot.state.mobile
  if(!mobile){screen.hidden=false;screen.style.opacity=alpha}
  const [x,y]=local(p),origin=p.ship?local(p.ship):p.hullOrigin
  intersection(p,x,y)
  const shift=p.ship?[origin[0]-x,origin[1]-y]:[0,0]
  const now=performance.now(),moving=p.speed>.3||!previous||previous.yaw!==p.yaw||previous.pitch!==p.pitch||p.h!==previous.h
  if(renderer&&slowSurface(now,!document.hidden&&!!p.walk&&!p.mirror&&typeof started!=='undefined'&&started&&!paused&&!panel,earthBoot.state.surface==='auto')){
   fallback()
   if(!mobile){screen.hidden=false;screen.style.opacity=alpha}
   earthBoot.state.switched=true
   notify('Slow graphics detected · Switched Earth to software 3D · F8 settings')
  }
  if(moving)wasMoving=now
  const active=now-wasMoving<350
  const level=earthBoot.state.level
  document.body.classList.toggle('lite',mobile||!renderer||level===2||(p.walk&&level===0))
  // Keep one allocation while alternating between walking and resting.
  const budget=mobile?(renderer?[700000,1000000,430000]:[188000,380000,140000])[level]:
   renderer?[2160000,3600000,720000][level]:active?[p.walk?195000:215000,480000,180000][level]:[490000,1250000,280000][level]
  const adapt=adjust(now,level,!!renderer,p.walk&&!document.hidden&&typeof started!=='undefined'&&started&&!paused)
  hydraulicCPU=0
  const scale=Math.min(1,Math.sqrt(budget/(W*H)),renderer?1:1540/W,renderer?1:990/H)*adapt
  const w=Math.max(1,Math.round(W*scale)),h=Math.max(1,Math.round(H*scale))
  if(screen.width!==w||screen.height!==h||(!renderer&&!image)){
   if(screen.width!==w)screen.width=w
   if(screen.height!==h)screen.height=h
   if(!renderer)image=new ImageData(new Uint8ClampedArray(m.memory.buffer,m.framebuffer(),w*h*4),w,h)
  }
  earthBoot.state.surfaceSize=w+' × '+h
  earthBoot.state.adaptive=adapt
  previous=p
  config[144]=earthBoot.state.level
  m.renderRange?.(earthBoot.state.range||1)
  m.distanceHaze?.(+(p.aerial!==false))
  config.set([x,y,p.h,p.time,p.weather[1],p.weather[0],p.fov,...p.basis.flat(),+!!p.ship,shift[0],shift[1],p.ship?.yaw||0])
  const dx=x-config[0],dy=y-config[1]
  config[243]=+(config[241]!==Math.fround(dx)||config[242]!==Math.fround(dy))
  config[241]=dx;config[242]=dy
  config[23]=p.cloudTime??p.time
  config[20]=+!!(p.walk||Number.isFinite(p.anchor));config[21]=height(p);config[22]=p.clearance??p.h
  if(!p.walk&&!firstPerson&&!p.tune){
   const pose=hullPose(p,w/h)
   config[16]=2
   config.set([...pose.center,...pose.body.flat()],100)
  }
  // Keep the original hull coordinates out of the view-space round trip.
  config[114]=+(!!origin&&!!config[16])
  if(config[114])config.set(origin,112)
  let count=0
  const companionsNearby=[]
  if(joined)for(const peer of peers.values()){
   const {a,from,at}=peer
   const t=from[0]===a[0]?sat((now-at)/300):1
   if(a[0]!==0||a[11]>=0||count>=11)continue
   const [e,n,d]=crewVector(p,peer)
   if(d>1600)continue
   if(typeof liveWorld!=='undefined')liveWorld.guest(peer,count)
   if(a[5]===2)companionsNearby.push([peer,count,t])
   config.set([e,n,mix(from[3],a[3],t)+a[14],a[4],a[6],+(a[5]===2)],26+count++*6)
  }
  indoors=!!m.covered(x,y,config[21]+p.h)
  // Record the origin and direction once. Turning or walking cannot drag
  // an active funnel or dust front around the horizon.
  if(typeof motionFx!=='undefined')m.quake(motionFx.ground,motionFx.age)
  const climate=stormKind(s),grade=stormLevel(s,climate),force=(grade-1)*.25
  config[244]=grade;config[245]=p.weather[3]
  const wt=weatherTime(s)
  config[246]=Math.floor((wt+3.03)/flashPeriod(s))
  config[251]=sharedWeather?wt:0
  severe=climate===5||climate===6
  if(!s.storm||s.storm.kind!==climate){
   const dir=sharedWeather?.dir??p.yaw
   s.storm={kind:climate,start:wt,dir,x:sharedWeather?.x??x,y:sharedWeather?.y??y,wall:174,last:wt}
  }
  const cell=s.storm,age=sharedWeather?(s.climate?wt:Math.max(0,wt%440-(climate===6?322:160))):wt-cell.start
  const range=climate===6?97+26*Math.sin(age*.078):0
  const shiftSide=climate===6?36*Math.sin(age*.14):0
  cell.wall-=(wt-cell.last)*(4+7*force);cell.last=wt
  if(cell.wall< -310)cell.wall=295
  const wall=sharedWeather?174-((age*(4+7*force))%484):cell.wall
  config.set([p.noClouds?0:climate,wall,cell.x+Math.sin(cell.dir)*range+Math.cos(cell.dir)*shiftSide,cell.y+Math.cos(cell.dir)*range-Math.sin(cell.dir)*shiftSide,cell.dir],134)
  if(!p.noClouds&&climate===6)config[4]=Math.max(.2+.45*force,config[4])
  if(climate===5)config[4]=0
  config[131]=+!festive;config[132]=+(climate===1);config[128]=+!!p.walk;config[129]=p.speed;config[127]=joined?(roomSky.now()/1000)%86400:0;config[25]=count;config[122]=forge.fragments(p)
  config[147]=s.tracking?s.tracking.i+1:0
  // Keep the shadow projection finite through sunset without reversing it.
  const sun=p.sun,sign=1
  const lamp=unit([sun[0]*sign,sun[1]*sign,Math.max(.11,sun[2])])
  config.set([1,...sun,smooth(-.096,.122,sun[2]),(p.solar.days%1)*TAU,...lamp,1-smooth(0,.157,Math.abs(sun[2]))],170)
  if(p.mirror||p.tune){
   config[180]=config[182]=config[188]=config[192]=config[247]=config[248]=config[252]=config[253]=config[255]=config[130]=0
  }else{
  if(typeof fieldcraft!=='undefined')fieldcraft.frame(p,x,y)
  if(typeof park!=='undefined')park.lights(x,y,config)
  companions.prepare(p,config,companionsNearby)
  if(typeof trail!=='undefined')trail.frame(p,x,y)
  if(typeof fieldcraft!=='undefined'&&fieldcraft.placing)config[182]=config[248]=0
  if(p.walk&&!p.swim&&p.body===0&&!s.scoped&&!s.climb&&typeof fieldcraft!=='undefined'&&fieldcraft.snake)config[248]=6
  if(typeof liveWorld!=='undefined')liveWorld.animals()
  if(typeof giants!=='undefined'){
   const sample=typeof costScope!=='undefined'&&costScope.on,at=sample?performance.now():0
   giants.frame(p,x,y)
   if(sample&&config[252])costScope.measure('Giant motion',performance.now()-at)
  }
  }
  // The surface mesh is indexed in chart metres, unlike the globe.
  // Render it at its real east-west scale in flight. Preserve local units
  // at walking height for the block grid, contact and the avatar.
  m.chartScale?.(chartScale(p))
  let renderX=x,renderY=y
  if(m.playerPose){
   const pose=pilotPose(p)
   if(pose){
    const {off}=pose
    let t=0
    if(off){
     const samples=Math.max(24,Math.ceil(Math.hypot(...off)*5))
     for(let j=1;j<=samples;j++){
      const k=j/samples,a=x+k*off[0],b=y+k*off[1],z=config[21]+p.h+k*off[2]
      if(m.solidAt(Math.floor(a),Math.floor(b),Math.floor(z))||m.footing(a,b,z)>z-.18||m.ceiling(a,b,z-.17)<z+.18)break
      t=k
     }
     if(t>.24){
      const [dx,dy,dz]=p.shoulder=mul(off,t)
      renderX=x+dx;renderY=y+dy
      config[0]=renderX;config[1]=renderY;config[2]+=dz
      config[241]=renderX-config[0];config[242]=renderY-config[1]
      config[17]-=dx;config[18]-=dy
     }
    }
    suitPose(pose,p.shoulder)
   }
  }
  let bits
  m.waterEye(p.swim?Math.max(0,p.dive+p.h-config[2]):0)
  if(renderer){
   let rendered=false
   try{rendered=renderer(w,h,p,renderX,renderY)}catch(error){console.warn('Switching surface renderer',error)}
   if(!rendered){
    fallback();earthBoot.state.switched=true
    return present(p,alpha)
   }
   bits=m.survey()
  }else{bits=typeof costScope!=='undefined'&&costScope.on?costScope.render(m,w,h,0,nHull,config):m.render(w,h,0,nHull);pen.putImageData(image,0,0)}
  if(p.h>1280&&config[252])latestTitan=titanRange()
  const extra=new Uint32Array(m.memory.buffer,m.discoveries(),5)
  for(let i=0;i<species.length;i++)if((i<27?bits:extra[i>>5])&(1<<(i%32)))sight(i)
  if(mobile)return screen
  screen.style.filter=p.weather[1]>.02?'brightness('+(1-.42*p.weather[1])+') saturate('+(1-.54*p.weather[1])+')':'none'
 }
 // Sample a boot-width neighbourhood on sculpted terrain. Buildings and
 // stairs have their own floor/ceiling collision rules in forge.move.
 function gradient(q){
  if(!m)return null
  const [x,y]=local(q)
  if(m.modified(Math.floor(x),Math.floor(y))||m.shaftAt?.(x,y)||q.feet!=null&&q.feet<m.terrainLevel(x,y)-1)return null
  const span=.58
  const sample=m.walkHeight&&Math.max(Math.abs(x),Math.abs(y))>=524288?m.walkHeight:m.terrainLevel
  return [(sample(x+span,y)-sample(x-span,y))/(span*2),
          (sample(x,y+span)-sample(x,y-span))/(span*2)]
 }
 function deflect(q,dx,dy){
  const [x,y]=local(q)
  if(typeof fieldcraft!=="undefined"&&fieldcraft.timberBlock)[dx,dy]=fieldcraft.timberBlock(q,x,y,dx,dy)
  if(m.shaftAt?.(x,y)||q.feet!=null&&q.feet<m.terrainLevel(x,y)-1)return [dx,dy]
  m.slide(x,y,dx,dy)
  if(typeof fortress!=='undefined')return fortress.block(q,x,y,config[120],config[121])
  return [config[120],config[121]]
 }
 function exitBlocked(q,e,n,z){
  if(!m)return false
  const [x,y]=local(q),a=x+e,b=y+n
  if(m.ceiling(a,b,z)<z+1.92||m.petTrunk(a,b,.42)||m.waterDepth(a,b)>.28)return true
  for(const [u,v] of [[.4,0],[-.4,0],[0,.4],[0,-.4]])if(Math.abs(m.elevation(a+u,b+v)-z)>.42)return true
  return false
 }
 return {scout(i,time){if(!m)return;m.scout(i,time);return config.slice(150,162)},
  hydro:()=>m,flightGiants,
  // The visible funnel and gameplay sample the same world-space field.
  get funnel(){return config?.[134]===6&&s.body===0&&!s.trip&&stormKind(s)===6?[config[136],config[137],config[244]]:null},
  gust(x,y,h=0){
   if(config?.[134]!==6||!m?.windAt||s.body||s.trip||stormKind(s)!==6||h>110||
      Math.abs(x-config[136])>77||Math.abs(y-config[137])>77)return
   const air=new Float32Array(m.memory.buffer,m.windAt(x,y,h),3)
   if(air[0]||air[1]||air[2])return air
  },
  belowRock(q){
   if(!q.walk||q.body||!m||!Number.isFinite(q.feet))return false
   const [x,y]=local(q),z=q.feet+(q.jump||0)
   return m.buriedDepth(x,y,z+1.65)>.05&&m.ceiling(x,y,z)<9999
  },
  // Retain elapsed play time independently of camera, planet and the
  // movement clamp. Bound work per frame after a long tab suspension.
  flowStep(dt){
   if(!m?.flowStep)return
   const mark=performance.now()
   waterDebt+=Math.max(0,dt)
   let result
   for(let i=0;waterDebt>0&&i<4;i++){
    const step=Math.min(.25,waterDebt)
    result=m.flowStep(step);waterDebt-=step
    if(waterDebt>0&&m.waterWork&&!(m.waterWork()&15)){waterDebt=0;break}
   }
   hydraulicCPU+=performance.now()-mark
   return result
  },
  survey,surveyReady:p=>bands.every(b=>p.h>b.start||b.ready&&b.fade>=1&&!b.job),landforms,reliefPyramid,get refinement(){return bands.filter(b=>b.ready).map(b=>b.step)},islands:()=>new Uint8Array(m.memory.buffer,m.islands(),768*1024),coast:()=>new Uint8Array(m.memory.buffer,m.coast(),3584*1024),gradient,wildlifeStats:()=>config?.slice(220,235),
  ground:(x,y)=>m.elevation(x,y),sighting:()=>[config[148],config[149],config[156],config[157],config[158]],
  exitBlocked,get indoors(){return indoors},get severe(){return severe},height,ride,local,water,line,inGallery:q=>!!(m?.tubeZone&&m.tubeZone(...local(q)))||underground(q,...local(q)),
  swimClear(q,dx,dy){
   const [x,y]=local(q),a=x+dx,b=y+dy
   if(caveLine(q,x,y)> -1e6){
    const z=m.footing(a,b,q.feet+.9)
    return z<=q.feet+.91&&m.ceiling(a,b,z)>Math.max(z,q.feet)+1.8
   }
   return !m.modified(Math.floor(a),Math.floor(b))&&m.terrainLevel(a,b)-m.terrainLevel(x,y)<.9
  },shore:q=>m?.shoreDistance(...local(q))??9999,region:q=>m?.region(...local(q))||0,weight,boom,clearance,init,present,spaceCamera,surfaceCrew,deflect,get accelerated(){return !!renderer}}
})()
