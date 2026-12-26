// One geographic index feeds the Atlas, the surface queries and the aerial survey.
const earthChart=(()=>{
 let image,world,facetMap,lines,heights,mat,mesh,enabled=false,packed=false
 const ox=-90112,oy=-40960,extent=131072
 async function load(download,stage=()=>{}){
  if(globalThis.builtWorld)return builtLoad(download)
  const [buf,img,net,facets]=await Promise.all([download('drainage.bin?v=395'),download('district.png?v=45'),download('watershed.png?v=58'),download('slopes.webp').catch(()=>null)])
  stage('Unpacking river channels')
  const bytes=await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  if(bytes.byteLength!==14191780)throw Error('Incomplete river index')
  const decode=data=>createImageBitmap(new Blob([data],{type:'image/png'}),{colorSpaceConversion:'none',premultiplyAlpha:'none'})
  stage('Decoding lake and elevation maps')
  ;[image,world]=await Promise.all([decode(img),decode(net)])
  stage('Reading slopes and watersheds')
  if(facets)facetMap=await createImageBitmap(new Blob([facets],{type:'image/webp'}),{colorSpaceConversion:'none'}).catch(()=>null)
  const c=document.createElement('canvas');c.width=2048;c.height=1536
  const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0)
  mat=g.getImageData(0,0,1024,1024).data
  g.drawImage(world,0,0);const w=g.getImageData(0,0,2048,1536).data
  heights=new Uint8Array(1024*1024)
  for(let i=0;i<heights.length;i++)heights[i]=mat[i*4]
  world.close();world=w
  c.width=c.height=1
  return bytes
 }
 // A built world brings its own heights and rain, and an empty index: its rivers
 // are the ones that the engine lays into the land (source/watersheds.h).
 async function builtLoad(download){
  const facets=await download('slopes.webp').catch(()=>null)
  if(facets)facetMap=await createImageBitmap(new Blob([facets],{type:'image/webp'}),{colorSpaceConversion:'none'}).catch(()=>null)
  world=builtWorld.maps.world;mat=new Uint8Array(1024*1024*4);heights=new Uint8Array(1024*1024)
  const bytes=new ArrayBuffer((4+3*262144)*4)
  new Uint32Array(bytes).set([0,262144,0,14])
  return bytes
 }
 function attach(m,bytes){
  if(!m.openChart)return
  new Uint8Array(m.memory.buffer,m.lineIndex(),bytes.byteLength).set(new Uint8Array(bytes))
  new Uint8Array(m.memory.buffer,m.cityDEM(),heights.length).set(heights)
  if(!m.openChart(bytes.byteLength))throw Error('Invalid river table')
  const climate=new Uint8Array(m.memory.buffer,m.climateGrid(),2048*1536*2)
  for(let j=0;j<climate.length;j+=2){climate[j]=world[2*j+1];climate[j+1]=world[2*j+2]}
  const [count,slots,n]=new Uint32Array(bytes,0,3)
  profiles=new Uint8Array((512*512+32768)*4)
  profiles.set(new Uint8Array(bytes,16+count*20+slots*12+n*4))
  mesh=m;enabled=true;snapshot=null
  lines=new Int32Array(m.memory.buffer,m.lineIndex()+16,new Uint32Array(bytes)[0]*5)
  heights=null
  buildBins()
 }
 // Include the neighbouring cross-sections used by the physical bank.
 function lakeSpacing(r){
  return r===186?320:r===418?720:r===835?1440:r===70?128:0
 }
 const bins=new Map(),step=196608,scales=[512,6144]
 let endpoints,profiles,bends
 function buildBins(){
  bins.clear()
  endpoints=new Int32Array((262144+32768)*4)
  bends=new Uint32Array(262144+32768)
  let count=0
  for(let i=0;i<lines.length;i+=5){
   const packed=lines[i+4]
   if(packed<=0)continue
   const radius=packed&2047
   bends[count]=packed>>>11
   if(count>=262144+32768||radius>2047)throw Error('Water geometry exceeds page capacity')
   const key=Math.floor(lines[i]/step)+512*Math.floor(lines[i+1]/step)
   if(!bins.has(key))bins.set(key,[])
   for(let j=0;j<4;j++)endpoints[count*4+j]=lines[i+j]
   const local=lines[i]>=-90112&&lines[i]<=40960&&lines[i+1]>=-40960&&lines[i+1]<=90112
   bins.get(key).push((local?1<<29:0)|(radius<<18)|(count>=262144?1<<30:0)|(count++&262143))
  }
 }
 // Neighbouring cells often share every candidate in a lake. Store
 // the list once for each constant run between span boundaries.
 const boundary=new Uint8Array(512*512)
 const heads=new Uint32Array(512*512),refs=new Uint32Array(512*512),candidates=[]
 function page(x,y,unit){
  const reach=unit*256+42000
  heads.fill(0);boundary.fill(0);candidates.length=0
  for(let i=Math.floor((x-reach)/step);i<=Math.floor((x+reach)/step);i++)
  for(let j=Math.floor((y-reach)/step);j<=Math.floor((y+reach)/step);j++){
   const ids=bins.get(i+512*j)
   if(!ids)continue
   for(const ref of ids){
    const k=((ref&262143)+((ref>>>30)<<18))*4
    const a=(endpoints[k]-x)/unit+256,b=(endpoints[k+1]-y)/unit+256
    const c=(endpoints[k+2]-x)/unit+256,d=(endpoints[k+3]-y)/unit+256
    // Include the entire bent axis, even if the straight chord misses this cell.
    const code=bends[k>>2]
    const excursion=code>>19?32*Math.max(Math.abs((code&63)-32),Math.abs((code>>6&63)-32),Math.abs((code>>12&63)-32)):0
    const radius=(ref>>>18)&2047,pitch=b===d&&!code?lakeSpacing(radius):0
    const r=Math.max((radius+(code?340:120)+excursion)/unit+.5,1.51*pitch/unit)
    const lo=Math.max(0,Math.floor(Math.min(b,d)-r)),hi=Math.min(511,Math.floor(Math.max(b,d)+r))
    if(lo>hi||Math.min(a,c)-r>=512||Math.max(a,c)+r<0)continue
    for(let row=lo;row<=hi;row++){
     const t1=b===d?0:Math.min(1,Math.max(0,(row-r-b)/(d-b)))
     const t2=b===d?1:Math.min(1,Math.max(0,(row+1+r-b)/(d-b)))
     const u=a+(c-a)*t1,v=a+(c-a)*t2
     const left=Math.max(0,Math.floor(Math.min(u,v)-r)),right=Math.min(511,Math.floor(Math.max(u,v)+r))
     if(left>right)continue
     const first=row*512+left,last=row*512+right
     candidates.push(first,last,ref)
     boundary[first]=boundary[last+1]=1
     for(let p=first;p<=last;p++)heads[p]++
    }
   }
  }
  let n=0
  for(let i=0;i<heads.length;i++)if(heads[i]&&boundary[i]){
   const len=heads[i]
   heads[i]=(len<<19)|n;n+=len
  }
  if(n>refs.length)throw Error('Water page overflow')
  for(let j=0;j<candidates.length;j+=3){
   for(let p=candidates[j];p<=candidates[j+1];p++)if(boundary[p])refs[heads[p]++&524287]=candidates[j+2]
  }
  for(let i=1;i<heads.length;i++)if(!boundary[i])heads[i]=heads[i-1]
  return Math.ceil(n/512)
 }
 // Keep these channel equations in sync with district::at and drainage().
 function riverDetail(r,t,L,x,axis,branch=false){
  if(L<=18*r||r>165)return 0
  const S=v=>v<=0?0:v>=1?1:v*v*(3-2*v)
  const u=t*L/Math.max(58,2.35*r)+(x&127)*.17-(mesh?.riversAge?.(-1)??0)
  const f=S((L-18*r)/(16*r))*S(Math.min(t,1-t)*L/(4*r))*(1-S((Math.abs(axis)-570)/225))
  if(branch)return r<=62&&(x&7)<3?((x&8)?1:-1)*r*2.9*f*S((Math.sin(u*.46)-.02)/.83):0
  return Math.min(92,1.44*r)*f*(Math.sin(u+.68*Math.sin(.37*u))+.21*Math.sin(2.16*u))
 }
 function routeOffset(code,t,L,x,branch=false){
  const r=code&2047,m=t*(1-t)
  if(code<=2047)return 0
  function bend(path){
   const smooth=v=>v<=0?0:v>=1?1:v*v*(3-2*v)
   const phase=t*L/Math.max(325,r*5)+(x&255)*.13
   const wave=Math.sin(.0033*t*L+(x&255)*.061)+smooth((L-3600)/4300)*(1-smooth((Math.abs(path)-600)/250))*
    (2.2*Math.sin(phase+.62*Math.sin(phase*.47))+.56*Math.sin(phase*2.32))
   const axis=path+r*4.25*m*m*wave
   return axis+riverDetail(r,t,L,x,axis)+(branch?riverDetail(r,t,L,x,axis,true):0)
  }
  if(code<1073741824)return bend(r*m*.016*(((code>>11)&255)*(1-t)+(code>>19)*t-127))
  const a=((code>>11&63)-32)*32,b=((code>>17&63)-32)*32,c=((code>>23&63)-32)*32
  const knots=[-a,0,a,b,c,0,-c],j=Math.floor(4*t+.5),u=4*t-j
  return bend(.5*(.5-u)**2*knots[j]+(.75-u*u)*knots[j+1]+.5*(.5+u)**2*knots[j+2])
 }
 // Follow the widest continuation at shared survey endpoints. Lake
 // records are horizontal cross-sections and join on neighbouring rows.
 // Never include all tributaries just because they share a watershed.
 function mappedWater(x,y){
  if(!enabled||!endpoints)return
  function near(x,y,visit){
   for(let i=Math.floor((x-42000)/step);i<=Math.floor((x+42000)/step);i++)
   for(let j=Math.floor((y-42000)/step);j<=Math.floor((y+42000)/step);j++){
    const ids=bins.get(i+512*j)
    if(!ids)continue
    for(const ref of ids){
     const id=(ref&262143)+((ref>>>30)<<18),k=id*4
     const a=endpoints[k],b=endpoints[k+1],c=endpoints[k+2],d=endpoints[k+3]
     if(x<Math.min(a,c)-2600||x>Math.max(a,c)+2600||y<Math.min(b,d)-2600||y>Math.max(b,d)+2600)continue
     const r=ref>>>18&2047,code=bends[id]<<11|r
     visit({id,a,b,c,d,r,code,pitch:b===d?lakeSpacing(code):0})
    }
   }
  }
  let root,best=Infinity
  near(x,y,q=>{
   const u=q.c-q.a,v=q.d-q.b,L=Math.hypot(u,v)
   if(!L)return
   const t=Math.max(0,Math.min(1,((x-q.a)*u+(y-q.b)*v)/(L*L)))
   const s=routeOffset(q.code,t,L,q.a)/L
   const dist=Math.hypot(x-q.a-u*t+v*s,y-q.b-v*t-u*s)
   if(dist<=1.25*q.r&&dist<best){best=dist;root=q}
  })
  if(!root)return
  const seen=new Set([root.id]),rows=[root]
  if(root.pitch){
   for(let i=0;i<rows.length&&rows.length<2048;i++){
    const p=rows[i]
    near((p.a+p.c)/2,p.b,q=>{
     if(!seen.has(q.id)&&q.pitch===p.pitch&&Math.abs(q.b-p.b)===p.pitch&&q.a<=p.c&&p.a<=q.c){
      seen.add(q.id);rows.push(q)
     }
    })
   }
  }else for(let [a,b] of [[root.a,root.b],[root.c,root.d]]){
   while(rows.length<1024){
    let next
    near(a,b,q=>{
     if(q.pitch||seen.has(q.id)||next&&next.r>=q.r)return
     if(q.a===a&&q.b===b||q.c===a&&q.d===b)next=q
    })
    if(!next)break
    rows.push(next);seen.add(next.id)
    ;[a,b]=next.a===a&&next.b===b?[next.c,next.d]:[next.a,next.b]
   }
  }
  let volume=0,length=0
  for(const q of rows){
   const u=q.c-q.a,v=q.d-q.b,L=Math.hypot(u,v)
   if(!L)continue
   const n=Math.max(1,Math.min(12,Math.ceil(L/1200),Math.ceil(128/rows.length)))
   for(let i=0;i<n;i++){
    const t=(i+.5)/n,s=routeOffset(q.code,t,L,q.a)/L
    const x=q.a+t*u-s*v,y=q.b+t*v+s*u
    let depth=0
    for(const f of [-.8,-.4,0,.4,.8])depth+=mesh.waterDepth(x-f*q.r*v/L,y+f*q.r*u/L)
    volume+=depth/5*L/n*(q.pitch||2*q.r)
   }
   length+=L
  }
  if(volume>0)return {volume,length,lake:!!root.pitch,partial:rows.length>=(root.pitch?2048:1024)}
 }
 const waterShader=`
 uniform float landRecipe; // see source/landform.h
// Generated by source/anchors.py
float mountains(vec2 p,float base){
 if(p.x<17287565.||p.x>18603498.||p.y<-651433.||p.y>363345.)return base;
 const vec3 pins[20]=vec3[20](
 vec3(18461895.,-591768.,8848.),
 vec3(17494371.,285926.,8611.),
 vec3(18575498.,-623433.,8586.),
 vec3(18462644.,-594707.,8516.),
 vec3(18477125.,-602708.,8485.),
 vec3(18437347.,-579974.,8188.),
 vec3(18142976.,-512979.,8167.),
 vec3(18242097.,-529288.,8163.),
 vec3(17315565.,214297.,8126.),
 vec3(18173383.,-524222.,8091.),
 vec3(17511382.,268473.,8080.),
 vec3(17499482.,278050.,8051.),
 vec3(17507381.,272181.,8035.),
 vec3(18355365.,-551157.,8027.),
 vec3(18445168.,-579541.,7952.),
 vec3(18201416.,-530987.,7937.),
 vec3(17503922.,272490.,7932.),
 vec3(18249531.,-541890.,7893.),
 vec3(17371192.,335345.,7884.),
 vec3(18242743.,-534477.,7871.));
 float h=base;
 for(int i=0;i<20;i++){
  vec2 d=p-pins[i].xy;
  float r=dot(d,d);
  if(r<625000000.){
   // Eroded flanks. Preserve the exact crest and a smooth zero at the edge.
   float dist=sqrt(r+122500.);
   float u=d.x/dist,v=d.y/dist;
   float spur=u*(u*u-3.*v*v);
   float axis=sin(float(i)*2.4+sin(d.x*.00074+d.y*.00031)*.18);
   float ridge=abs(spur*(1.-axis*axis)+axis*v*(3.*u*u-v*v));
   float fold=abs(sin(d.x*.0014-d.y*.0018+sin(d.y*.0022)));
   if(landRecipe>.5){
    float bend=sin(d.x*.0014-d.y*.0018+1.9*sin(d.y*.0009+.7*sin(d.x*.0011)));
    fold=sqrt(bend*bend+.07);ridge=sqrt(ridge*ridge+.03);
   }
   float fade=1.-r/625000000.;
   float slope=1.+fade*(.47*(1.-ridge)+.13*fold);
   float x=max(0.,1.-(dist-350.)*slope/24652.45);
   h=max(h,mix(base,pins[i].z,x*x*x));
  }
 }
 return h;
}
// End summit pins
 uniform highp sampler2DArray district;
 uniform vec2 riverCentre[2];
 uniform float chartHeight;
 uniform vec4 terrainTune;
 uniform float riverDrift;
 // Same global chart as source/relief.h. Evaluate the addresses once,
 // then reuse them for average height, material coverage and normals.
 struct RockChart {vec3 a,b,c; vec4 weight; vec2 raw;};
 vec2 rockRotation(float code){
  int r=int(code);
  float k=float((r>>2)-(r>>9)*256)*(.41421356/128.);
  vec2 axis=vec2(1.-k*k,2.*k)*(((r&2)!=0?-1.:1.)/(1.+k*k));
  return (r&1)!=0?vec2(-axis.y,axis.x):axis;
 }
 vec3 rockSite(vec2 p,ivec2 ij,out float weight){
  vec2 d=p-vec2(3072+4096*ij.x+2048*ij.y,2368+3584*ij.y);
  uvec2 key=uvec2(ij-ivec2(322,50));
  uint h=key.x*0x63641363u+key.y*0x9e3779b1u;
  h^=h>>16;h*=0x7feb352du;h^=h>>15;h*=0x846ca68bu;h^=h>>16;
  float rot=float(h>>22);
  float t=max(0.,.75-dot(d,d)/16777216.);
  weight=t*t;
  vec2 phase=vec2(7168.,1344.)+4.*vec2(h&2047u,(h>>11)&2047u);
  vec2 unitX=rockRotation(rot);
  return vec3(phase+mat2(unitX,-unitX.y,unitX.x)*d,rot);
 }
 RockChart rockChart(vec2 p){
  float zone=max(abs(p.x),abs(p.y));
  float mouth=max(min(abs(p.x+98304.),abs(p.x+131072.)),abs(p.y-2112.)-2112.);
  float w=smoothstep(10500.,16500.,zone)*smoothstep(900.,3300.,mouth);
  if(w==0.)return RockChart(vec3(p,0.),vec3(p,0.),vec3(p,0.),vec4(0.,0.,0.,1.),p);
  float q=(p.y-2368.)/3584.;
  vec2 cell=vec2((p.x-3072.)/4096.-.5*q,q);
  ivec2 ij=ivec2(floor(cell));
  int upper=int(dot(fract(cell),vec2(1.))>1.);
  vec3 k;
  vec3 a=rockSite(p,ij+ivec2(upper),k.x);
  vec3 b=rockSite(p,ij+ivec2(1,0),k.y);
  vec3 c=rockSite(p,ij+ivec2(0,1),k.z);
  return RockChart(a,b,c,vec4(k*(w/dot(k,vec3(1.))),1.-w),p);
 }
 vec4 groundSlope(vec4 encoded,float rotation){
  vec2 d=encoded.xy-128./255.;
  vec2 unitX=rockRotation(rotation);
  encoded.xy=mat2(unitX.x,-unitX.y,unitX.y,unitX.x)*d+128./255.;
  return encoded;
 }
 // Unresolved facets contribute directional light only. Neither this
 // lookup nor the satellite colour controls the water or collision masks.
 vec3 strataBand(vec2 q,float pixel,float period){
  float lod=log2(max(1.,pixel*(1024./period)));
  // Two independent orientations prevent the unresolved drainage
  // texture from reintroducing a larger repeat over the native slopes.
  vec2 u=q/period;
  mat2 spin=mat2(.93232735,.36161543,-.36161543,.93232735);
  vec3 a=textureLod(district,vec3(fract(u),4.),lod).rgb*2.-1.;
  vec3 b=textureLod(district,vec3(fract(spin*u*1.137+.394),4.),lod+.185).rgb*2.-1.;
  b.xy=transpose(spin)*b.xy;
  return .66*(a+b);
 }
 float formLight(vec4 sampleZ,vec3 sunDir,float px){
  vec4 h=(sampleZ*255.-128.)/127.;
  float slope=-dot(h.xy,sunDir.xy);
  float crest=.16*h.z+.12*h.w;
  // Repeating local relief becomes subordinate to geographic relief
  // in a wide footprint. The transition is continuous between levels.
  return clamp(.45*slope+crest,-.27,.25)*mix(1.,.52,smoothstep(28.,360.,px))*(1.-smoothstep(320.,2700.,px));
 }
 float terrainLight(vec2 p,float px,float distanceM,vec3 sunDir,float ridge){
  if(textureSize(district,0).z<5||px>4200.)return 1.;
  // Incommensurate scales and rotations. Transform slopes back to east
  // and north before lighting, so all wavelengths face the same sun.
  mat2 a=mat2(.8,.6,-.6,.8),b=mat2(.384615,-.923077,.923077,.384615);
  vec3 rough=vec3(0.);
  if(px>3.){
   vec3 high=strataBand(a*p,px,390000.);
   high.xy=transpose(a)*high.xy;
   rough+=high*smoothstep(3.,76.,px)*(1.-smoothstep(2200.,4200.,px));
  }
  if(px<500.){
   vec3 medium=strataBand(b*p,px,49300.);
   medium.xy=transpose(b)*medium.xy;
   rough+=medium*(1.-smoothstep(110.,500.,px))*.84;
  }
  if(px<65.){
   vec3 close=strataBand(p,px,5740.);
   rough+=close*(1.-smoothstep(15.,65.,px))*.72;
  }
  float diffuse=-dot(rough.xy,sunDir.xy);
  float occlusion=.15*min(rough.z,0.)+.068*max(rough.z,0.);
  float gain=mix(.32,1.,clamp(ridge,0.,1.));
  return 1.+gain*clamp(.34*diffuse+occlusion,-.53,.52);
 }


 uvec4 waterBytes(ivec3 uv){
  return uvec4(texelFetch(district,uv,0)*255.+.5);
 }
 uint waterID(uvec4 b){return b.x+(b.y<<8)+(b.z<<16);}
 int riverCoord(ivec2 uv){
  uvec4 b=waterBytes(ivec3(uv.x,uv.y&1023,uv.y>=1024?3:2));
  return int(waterID(b)+(b.w<<24));
 }
 float valleyPath(uint code,float t){
  vec3 q=(vec3(uvec3(code,code>>6,code>>12)&63u)-32.)*32.;
  float f=t*4.;
  if(f<.5)return q.x*f;
  if(f>=3.5)return q.z*(4.-f);
  if(f<1.5){q=vec3(0.,q.xy);f-=1.;}
  else if(f<2.5)f-=2.;
  else{q=vec3(q.yz,0.);f-=3.;}
  vec2 w=vec2(.5-f,.5+f);
  return q.y+.5*dot(q.xz-q.yy,w*w);
 }
 // Flow changes use the spare alpha byte beside a link's bend data.
 // Mip 2 has 128 moving profiles and five independent reserve streams.
 float lossByte(int index){
  vec4 b=texelFetch(district,ivec3((index>>2)&255,index>>10,1),2);
  return b[index&3];
 }
 float reserveSupply(vec2 p){
  if(chartHeight<0.)return 1.;
  ivec2 zone=ivec2(floor(p/3600.+.5));
  vec2 q=p-vec2(zone)*3600.;
  int row=-1;
  if(zone==ivec2(-1,0))row=32;
  if(zone==ivec2(1,0)){
   float bend=62.*sin(.007*q.y)+20.*sin(.016*q.y);
   row=abs(q.x-.63*bend)-19.-6.*sin(.026*q.y)<=abs(q.x-96.+63.*sin(.008*q.y))-8.?33:34;
  }
  if(zone==ivec2(0,1))row=35;
  if(zone==ivec2(-1,1))row=36;
  if(row<0)return 1.;
  float at=clamp((1800.-q.y)/8.,0.,450.);
  int k=row*1024+int(at);
  return 1.-mix(lossByte(k),lossByte(k+1),fract(at));
 }
 vec3 drainage(vec2 position,float pixel,bool carve,vec2 dx,vec2 dy){
  vec3 channel=vec3(0.,9999.,0.);
  if(chartHeight<0.)return channel;
  // A cell contains every segment within half a cell of its boundary.
  // Both pages give identical results throughout their overlap.
  vec2 d=position-riverCentre[0];
  // Select by the full projected footprint, including oblique rays.
  // A footprint reaching across two axes must fit in the page padding.
  bool fits=dot(dx,dx)+dot(dy,dy)<=512.*512.;
  int i=!carve&&max(abs(d.x),abs(d.y))<130000.&&(fits||riverCentre[1].x>9.e8)?0:1;
  if(i==1)d=position-riverCentre[1];
  float unit=i==0?512.:6144.;
  ivec2 cell=ivec2(floor(d/unit))+256;
  if(any(lessThan(cell,ivec2(0)))||any(greaterThanEqual(cell,ivec2(512))))return channel;
  int left=i*512;
  uvec4 head=waterBytes(ivec3(cell.x+left,cell.y,1));
  int count=int(head.w*32u+(head.z>>3));
  if(count==0)return channel;
  int end=int(waterID(head)&524287u);
  float water=0.,axis=99999.;
  // Same signed bank field as district::LakeBank in the terrain solver.
  vec2 rows=vec2(0.);
  float spacing=0.,lakeAxis=99999.,lakeWidth=0.;
  vec3 lake=vec3(0.,99999.,0.);
  for(int j=end-count;j<end;j++){
   uvec4 ref=waterBytes(ivec3(left+(j&511),512+(j>>9),1));
   int k=int(waterID(ref)&262143u)+int(ref.w>>6)*262144;
   // The overflow layer stores 32k more endpoint quads and two 64-row
   // lookup tables. The old page layout and profile precision are fixed.
   ivec3 bend=k<262144?ivec3(k&511,k>>9,1):ivec3(k&511,64+((k-262144)>>9),3);
   ivec3 levelsUV=k<262144?ivec3(k&511,k>>9,2):ivec3(k&511,(k-262144)>>9,3);
   ivec2 t=ivec2(4*(k&255),k>>8);
   vec2 a=vec2(riverCoord(t),riverCoord(t+ivec2(1,0)));
   vec2 b=vec2(riverCoord(t+ivec2(2,0)),riverCoord(t+ivec2(3,0)));
   vec2 v=b-a,w=position-a;
   float t0=clamp(dot(w,v)/max(1.,dot(v,v)),0.,1.);
   vec2 perp=w-v*t0;
   float dist=length(perp);
   float r=float((ref.z>>2)+((ref.w&31u)<<6));
   float pitch=v.y!=0.?0.:(r==186.?320.:r==418.?720.:r==835.?1440.:r==70.?128.:0.);
   // Bit 19 distinguishes relief-fitted offsets from legacy end slopes.
   if(r>=22.&&r<=165.&&t0>0.&&t0<1.&&dist<r+(carve?1950.:min(pixel,6144.)+1150.)){
    uvec4 control=uvec4(texelFetch(district,bend,1)*255.+.5);
    uint code=waterID(control);
    if(code!=0u){
     float len=length(v),m=t0*(1.-t0);
     float path=code>=524288u?valleyPath(code,t0):r*m*.016*(mix(float(control.x),float(control.y),t0)-127.);
     float wave=sin(.0033*t0*len+float(int(a.x)&255)*.061);
     float phase=t0*len/max(325.,r*5.)+float(int(a.x)&255)*.13;
     wave+=smoothstep(3600.,7900.,len)*(1.-smoothstep(600.,850.,abs(path)))*
      (2.2*sin(phase+.62*sin(phase*.47))+.56*sin(phase*2.32));
     float bend=(path+r*4.25*m*m*wave)*(1.-smoothstep(1240.,1950.,dist-r));
     perp-=vec2(-v.y,v.x)*(bend/len);
     dist=length(perp);
     if(len>18.*r&&dist<r+280.){
      float u0=t0*len/max(58.,2.35*r)+float(int(a.x)&127)*.17-riverDrift;
      float f=smoothstep(18.*r,34.*r,len)*smoothstep(0.,4.*r,min(t0,1.-t0)*len)*(1.-smoothstep(570.,795.,abs(bend)));
      float meander=min(92.,1.44*r)*f*(sin(u0+.68*sin(.37*u0))+.21*sin(2.16*u0));
      float lateral=dot(perp,vec2(-v.y,v.x))/len-meander;
      dist=abs(lateral);
      if(r<=62.&&(int(a.x)&7)<3){
       float split=f*smoothstep(.02,.85,sin(u0*.46));
       float other=abs(lateral-((int(a.x)&8)!=0?1.:-1.)*r*2.9*split);
       dist=min(dist,other+.48*r);
      }
     }
    }
   }
   if(pitch==0.&&dist<r+240.&&r<160.){
    // Shared bank undulations stay anchored in chart metres.
    r*=1.+(1.-smoothstep(96.,240.,dist-r))*(.087*sin(dot(position,vec2(.0039,.0047)))+.045*sin(dot(position,vec2(-.011,.013)))+.018*sin(dot(position,vec2(.037,.029))));
   }
   r*=1.+terrainTune.y;
   if(!carve){
    int lossCode=int(texelFetch(district,bend,1).w*255.+.5);
    if(lossCode!=0){
     float deficit=lossCode<128?float(lossCode)/127.:lossByte((lossCode-128)*256+int(t0*255.+.5));
     if(deficit>=.999)continue;
     r*=1.-deficit;
    }
   }
   bool basin=pitch>0.;
   if(basin&&abs(w.y)<pitch){
    spacing=pitch;lakeWidth=r;
    float edge=max(-w.x,w.x-v.x)-.85*r;
    float influence=(pitch-max(-pitch,edge))*(1.-abs(w.y)/pitch);
    if(w.y<0.)rows.y=max(rows.y,influence);
    else rows.x=max(rows.x,influence);
   }
   if(carve||basin){
    vec3 reach=basin?lake:channel;
    float best=basin?lakeAxis:axis;
    float rank=k>=262067&&dist<=max(abs(position.x),abs(position.y))*1.19e-7?-.01:dist;
    if(reach.y>0.?dist-r<reach.y:(dist<=r&&rank<best)){
     if(carve){
      float span=(ref.w&32u)!=0u?130.:k>=262067?360.:1950.;
      uvec4 h=uvec4(texelFetch(district,levelsUV,1)*255.+.5);
      vec2 levels=vec2(h.xz+(h.yw<<8));
      levels-=step(32768.,levels)*65536.;
      if(min(levels.x,levels.y)<0.){
       span=850.;
       levels=mix(levels,-levels*(16./3.),lessThan(levels,vec2(0.)));
      }
      reach.x=mix(levels.x,levels.y,t0)*.0625;
      reach.z=span;
     }
     best=rank;
    }
    reach.y=min(reach.y,dist-r);
    if(basin){lake=reach;lakeAxis=best;}
    else{channel=reach;axis=best;}
    continue;
   }
   // Integrate the two banks across a pixel. Boost contrast only on
   // unresolved channels without moving either bank outwards.
   channel.y=min(channel.y,dist-r);
   // A long footprint looking along the valley should not turn
   // into an equally wide blur across it. Project onto the bank normal.
   vec2 normal=dist>.01?perp/dist:normalize(vec2(-v.y,v.x));
   float across=length(vec2(dot(normal,dx),dot(normal,dy)));
   float aa=clamp(across,1.,min(unit,2.*max(pixel,1.)));
   float f=clamp(.5+(r-dist)/aa,0.,1.)-clamp(.5-(r+dist)/aa,0.,1.);
   water=max(water,mix(f,sqrt(f),smoothstep(r*1.5,r*5.,aa)));
   // All overlapping segments contribute to bank depth, even after saturation.
  }
  if(lake.y<99999.){
   float bank=lake.y;
   if(spacing>0.){
    float edge=max(-lakeWidth,spacing-rows.x-rows.y);
    bank=mix(edge,lake.y,smoothstep(.5*spacing,spacing,edge));
   }
   if(channel.y>0.?bank<channel.y:bank<=0.&&lakeAxis<axis)channel.xz=lake.xz;
   float aa=max(1.,min(unit,pixel*1.35));
   water=max(water,1.-smoothstep(-aa,aa,bank));
   channel.y=min(channel.y,bank);
  }
  return carve?channel:vec3(water,channel.y,0.);
 }
 vec3 drainage(vec2 position,float pixel,bool carve){
  return drainage(position,pixel,carve,vec2(pixel,0.),vec2(0.,pixel));
 }
 vec3 streamTint(float distanceToBank,float grain){
  float shoal=smoothstep(-44.,0.,distanceToBank);
  return mix(vec3(.038,.187,.248),vec3(.201,.476,.435),clamp(.21+.49*grain+(.39+.34*grain)*shoal,0.,1.));
 }
 float valleyFloor(vec3 ch,float height){
  ch.z*=1.+terrainTune.w;
  if(ch.y>=ch.z)return height;
  float d=max(0.,ch.y),u=d/ch.z;
  float bank=ch.x+smoothstep(0.,14.,d)*1.6+min(d*.035,21.);
  float shoulder=mix(.39,.98,smoothstep(24.,360.,height-bank));
  return mix(bank,height,height>bank?smoothstep(0.,shoulder,u):landRecipe>.5?smoothstep(.01,.9,u):smoothstep(.68,1.,u));
 }
 `.replace('float mountains(vec2 p,float base){',v=>v+(globalThis.builtWorld?'return base;':'')) // The Earth's summits stay on the Earth.
 // Share one WASM snapshot across WebGL contexts and the canvas Atlas.
 // Never rewrite the immutable survey or allocate a second planet map.
 let snapshot
 function riverState(){
  const version=mesh?.riverVersion?.()||0
  if(snapshot?.version===version)return snapshot
  const count=mesh?.riverAtlas?.()||0,codes=new Map()
  if(count){
   const data=new Uint32Array(mesh.memory.buffer,mesh.riverCodes(),count)
   for(const entry of data)codes.set(entry&0xffffff,entry>>>24)
  }
  const ramp=version?new Uint8Array(mesh.memory.buffer,mesh.riverProfiles(),37*1024):new Uint8Array(37*1024)
  return snapshot={version,codes,ramp}
 }
 function upload(gl,unit){
  const target=gl.TEXTURE_2D_ARRAY,tex=gl.createTexture(),size=enabled?1024:1
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(target,tex)
  gl.texStorage3D(target,enabled?11:1,gl.RGBA8,size,size,enabled?(facetMap?5:4):1)
  if(enabled){
   if(facetMap)gl.texSubImage3D(target,0,0,0,4,size,size,1,gl.RGBA,gl.UNSIGNED_BYTE,facetMap)
   gl.texSubImage3D(target,0,0,0,0,size,size,1,gl.RGBA,gl.UNSIGNED_BYTE,mat)
   gl.texSubImage3D(target,0,0,0,2,size,size,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(endpoints.buffer))
   gl.texSubImage3D(target,0,0,0,3,1024,128,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(endpoints.buffer,4194304))
  }
  gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.REPEAT)
  gl.generateMipmap(target);gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  if(enabled)gl.texSubImage3D(target,1,0,0,1,512,512,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(bends.buffer))
  if(enabled)gl.texSubImage3D(target,1,0,0,2,512,512,1,gl.RGBA,gl.UNSIGNED_BYTE,profiles)
  if(enabled){
   gl.texSubImage3D(target,1,0,0,3,512,64,1,gl.RGBA,gl.UNSIGNED_BYTE,profiles.subarray(1048576))
   gl.texSubImage3D(target,1,0,64,3,512,64,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(bends.buffer,1048576))
  }
  const centers=new Float32Array(4).fill(1e9),scratch=new Uint32Array(512)
  let prior
  function writeFlow(state){
   const dirty=new Set()
   for(const [k,code] of state.codes)if(prior?.codes.get(k)!==code)dirty.add(k>>9)
   if(prior)for(const k of prior.codes.keys())if(!state.codes.has(k))dirty.add(k>>9)
   for(const row of dirty){
    const base=row*512
    scratch.set(bends.subarray(base,base+512))
    for(let j=0;j<512;j++)scratch[j]|=(state.codes.get(base+j)||0)<<24
    gl.texSubImage3D(target,1,0,row>=512?64+row-512:row,row>=512?3:1,512,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(scratch.buffer))
   }
   gl.texSubImage3D(target,2,0,0,1,256,37,1,gl.RGBA,gl.UNSIGNED_BYTE,state.ramp)
   prior=state
  }
  return (loc,heightLoc,x,y,h)=>{
   gl.uniform1f(heightLoc,enabled?Math.max(0,h):-1)
   gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(target,tex)
   if(enabled&&h<22000000){
    const state=riverState()
    if(prior!==state)writeFlow(state)
   }
   if(enabled&&h<22000000)for(let i=0;i<(unit===5?1:2);i++){
    const u=scales[i],snap=64*u
    if(Math.max(Math.abs(x-centers[2*i]),Math.abs(y-centers[2*i+1]))<snap)continue
    const a=centers[2*i]=Math.round(x/snap)*snap,b=centers[2*i+1]=Math.round(y/snap)*snap
    const rows=page(a,b,u)
    gl.texSubImage3D(target,0,i*512,0,1,512,512,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(heads.buffer))
    if(rows)gl.texSubImage3D(target,0,i*512,512,1,512,rows,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(refs.buffer))
   }
   gl.uniform2fv(loc,centers)
  }
 }
 function channels(gl,data){
  const a=enabled?world:new Uint8Array(data.length*4)
  if(!packed)for(let i=0;i<data.length;i++){
   const j=i*4;a[j+3]=a[j+2];a[j+2]=a[j+1];a[j+1]=a[j];a[j]=data[i]
  }
  packed=enabled
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,2048,1536,0,gl.RGBA,gl.UNSIGNED_BYTE,a)
 }
 const stops=[['Gilbert',0,0],['South Mountain',-29504,2496],['Salt River',-18037,13617],['Colorado',-257994,35300],['Gila',-52052,7957],['Verde',7297,28187],['Agua Fria',-54393,13567],['New River',-49797,25160],['Hassayampa',-89687,1587],['Ember Canyon',-3600,0],['Lava tubes',-98304,-8],['Quartz caves',-131072,-8],['Highland lake',11840,60224],['West lake',-45376,48064],['Lake Mead',-256276,316290],['Lake Powell',89234,430772],['Great Salt Lake',-65264,866019],['Dead Sea',13678084,-236809],['Colorado delta',-277089,-209046],['Colorado headwaters',548328,788830],['Bear River',83907,836414],['Snowmelt',549433,788660],['Ridge bend',588311,574110],['Gila overlook',169794,-38706],['Thin roof',-131052,64],['Cathedral lake',-131060,129,37,-.32,-.16],['Spring run',-131081,64,41,.11,.04],['Everest approach',18461895,-601940],['Himalchuli approach',18249531,-551002],['Lagoon shore',7195,-5]]
 function distance(q,p={lat:HOME_LAT,lon:HOME_LON}){
  const h=Math.sin((q.lat-p.lat)/2)**2+Math.cos(q.lat)*Math.cos(p.lat)*Math.sin((q.lon-p.lon)/2)**2
  return 2*R*Math.asin(Math.sqrt(Math.min(1,h)))
 }
 function coordinates(q,precision=4){
  const angle=(v,d)=>(Math.abs(v)/RAD).toFixed(precision)+'°'+d[+(v<0)]
  return angle(q.lat,'NS')+'  '+angle(q.lon,'EW')
 }
 // A short acceleration, fast pull and longer brake give each change of
 // scale a definite stop. Integrate speed so both ends have zero velocity.
 function zoomPulse(t){
  const a=.16,b=.32,speed=1/(1-(a+b)/2)
  if(t<a)return speed*t*t/(2*a)
  if(t>1-b)return 1-speed*(1-t)**2/(2*b)
  return speed*(t-a/2)
 }
 function travelZoom(range,depart,arrive){
  // Frame a neighbourhood even on a very short jump. A high ship starts
  // at its actual altitude, with room for three changes of scale.
  const eye=Math.max(depart,arrive)
  const peak=Math.max(eye,Math.min(16e6,Math.max(610,range*1.12,eye*48)))
  function leg(base,inbound){
   const first=Math.min(base+Math.max(6.096,base*2),base*(peak/base)**.32)
   const second=Math.min(base+Math.max(60.96,base*12),base*(peak/base)**.68)
   const heights=[base,first,second,peak]
   const moves=[580,680,840+Math.max(0,Math.log2(peak/second)-3.4)*185]
   const holds=[320,350,380]
   const length=moves.reduce((sum,m,i)=>sum+m+holds[i],0)
   const actions=inbound?['Arriving','Descending','Approaching']:['Lift off','Climbing','Looking down']
   const stops=[first,second].map(h=>Math.round((h-base)/.3048).toLocaleString()+' ft · '+Math.round(h-base).toLocaleString()+' m')
   return {length,at(ms){
    for(let i=0;i<3;i++){
     const moving=ms<moves[i]
     if(ms<moves[i]+holds[i]){
      const u=moving?zoomPulse(ms/moves[i]):1
      const height=heights[i]*(heights[i+1]/heights[i])**u
      return {height,part:i+u,label:moving?actions[i]:stops[i]??'Overhead'}
     }
     ms-=moves[i]+holds[i]
    }
    return {height:peak,part:3,label:'Overhead'}
   }}
  }
  const up=leg(depart,false),down=leg(arrive,true)
  const cross=1120+smooth(0,14,Math.log2(peak/610))*960
  const duration=up.length+cross+down.length
  return {duration,peak,at(ms){
   if(ms<up.length)return {...up.at(ms),pan:0}
   if(ms>up.length+cross)return {...down.at(duration-ms),pan:1}
   return {height:peak,part:3,pan:smooth(up.length,up.length+cross,ms),label:'Crossing Earth'}
  }}
 }
 let surveyPose,repaint=0,serial=0
 let padMap,journey,visit,flyScout,update=()=>{},showWorld=()=>{}
 // The blue lines use the engine's actual bank vertices. At close zoom
 // retain the live, metre-resolution wet/dry overlay above these lines.
 function streamOverlay(ctx,x,y,span){
  if(!mesh.streamLines||span>24576)return
  const {width,height}=ctx.canvas,scale=width/span
  const count=mesh.streamLines(x,y,span,height/scale)
  if(!count)return
  const v=new Float32Array(mesh.memory.buffer,mesh.streamPort(),count*24)
  const widths=new Float32Array(mesh.memory.buffer,mesh.streamWidths(),count*9)
  ctx.save();ctx.strokeStyle='#46d3eb';ctx.lineCap=ctx.lineJoin='round'
  const dynamic=mesh.riverRoutes()>0
  for(let k=0;k<v.length;k+=24){
   ctx.beginPath()
   let pen=false
   const row=k/24*9
   for(let a=k;a<=k+16;a+=2){
    const u=v[a],w=v[a+1]
    // An island can dry a vertex without cutting off either bank.
    // Only a real travelling deficit can remove an entire segment.
    if(dynamic&&mesh.riverLoss(u,w)>.001&&mesh.waterDepth(u,w)<.02){pen=false;continue}
    const px=(u-x)*scale+width*.5,py=(y-w)*scale+height*.5
    if(pen){
     const i=row+(a-k)/2
     ctx.lineTo(px,py)
     ctx.lineWidth=Math.max(1.35,(widths[i-1]+widths[i])*scale)
     ctx.stroke()
    }
    ctx.beginPath();ctx.moveTo(px,py);pen=true
   }
  }
  ctx.restore()
 }
 // Paint the live channels on top of the broad survey strokes. Include
 // unedited side passages and exposed bed, even when the centre is dry.
 function flowOverlay(ctx,x,y,span){
  if(span>4800||!mesh.flowOrigin)return
  const {width,height}=ctx.canvas,k=width/span
  const step=k>=.65?1:k>=.3?2:4
  const count=mesh.flowTiles()
  for(let t=0;t<count;t++){
   const a=mesh.flowOrigin(t,0),b=mesh.flowOrigin(t,1)
   if(Math.abs(a+4-x)>span/2+4||Math.abs(b+4-y)>height/(2*k)+4)continue
   for(let i=a;i<a+8;i+=step)for(let j=b;j<b+8;j+=step){
    const wet=mesh.impounded(i+(step>>1),j+(step>>1))
    if(!wet)continue
    ctx.fillStyle=wet>0?'#4fd6ff':'#988262'
    const l=Math.round(width/2+(i-x-.5)*k),r=Math.round(width/2+(i+step-x-.5)*k)
    const h=Math.round(height/2+(y-j+.5)*k),v=Math.round(height/2+(y-j-step+.5)*k)
    if(r>l&&h>v)ctx.fillRect(l,v,r-l,h-v)
   }
  }
 }
 function bind(){
  const canvas=$('cityMap'),g=canvas.getContext('2d'),panel=$('chartPanel')
  let width=800,height=632,projection
  const lonUnit=R*Math.cos(HOME_LAT)
  const earthWidth=TAU*lonUnit,earthHeight=Math.PI*R,cx=-HOME_LON*lonUnit,cy=-HOME_LAT*R
  const clamp=(n,limit)=>Math.max(-limit,Math.min(limit,n))
  // Pan the terrain under a fixed sight. Permit the centre itself
  // to approach the poles and date line, even at world scale.
  function frame(a,b){
   return [cx+clamp(a-cx,earthWidth/2),cy+clamp(b-cy,earthHeight/2)]
  }
  const mini=$('miniMap'),hud=$('miniView').getContext('2d')
  const mint='#7dffe1',gold='#ffcf80',ink='#061929'
  let pinned=null,waterOn=globalThis.playerSettings?.get('mapRivers')==='true',x=0,y=0,span=4200,target=null,gesture,dirty,following=true,globe
  // Use the same global coast, elevation and moisture samples as the surface.
  // The in-game longitude axis is measured at Gilbert's latitude.
  function relief(){
   if(globe)return globe
   globe=document.createElement('canvas');globe.width=2048;globe.height=1024
   const ctx=globe.getContext('2d'),img=ctx.createImageData(2048,1024),p=img.data
   const coast=alpine.coast(),climate=new Uint8Array(mesh.memory.buffer,mesh.climateGrid(),2048*1536*2)
   for(let row=0;row<1024;row++){
    const lat=Math.abs(row-512)/512,base=Math.floor(row*1.5)*2048
    for(let i=0;i<2048;i++){
     const j=row*2048+i,k=4*j,t=2*(base+i)
     const land=coast[j]/255,h=climate[t],wet=Math.min(1,climate[t+1]/160)
     const shade=clamp((climate[t-(i?2:0)]-h)*1.6,38)
     const ice=Math.min(1,Math.max(0,(lat-.8)*5,(h-137)/58))
     const tint=shade+h*.32
     p[k]=12+land*((1-ice)*(182-114*wet+tint)+ice*207-12)
     p[k+1]=48+land*((1-ice)*(148-20*wet+tint)+ice*230-48)
     p[k+2]=74+land*((1-ice)*(86+13*wet+tint)+ice*236-74)
     p[k+3]=255
    }
   }
   ctx.putImageData(img,0,0)
   // Blend the same equirectangular day texture used on the globe.
   // Keep the terrain chart available while the texture decodes.
   if(globalThis.Image){
    const earth=new Image()
    earth.onload=()=>{
     ctx.globalAlpha=.56;ctx.drawImage(earth,0,0,2048,1024);ctx.globalAlpha=1
     lastMini='';if(!panel.hidden&&span>=1200000)draw()
    }
    earth.src='compact/earth-color.webp'
   }
   return globe
  }
  // World minimap only. Keep the large static chart and day image,
  // updating a thumbnail mask when the snow line moves appreciably.
  let snowMap,lastHeat
  const heatBand=()=>{
   const state=globalThis.worldClimate?.snowState?.()
   return state?Math.round(2*state[0])+','+Math.round(100*state[2]):''
  }
  function snowOverlay(){
   const model=globalThis.worldClimate,heat=heatBand()
   if(!model?.canopy)return null
   if(heat===lastHeat)return snowMap
   const state=model.snowState()
   lastHeat=heat
   if(!snowMap){snowMap=document.createElement('canvas');snowMap.width=512;snowMap.height=256}
   const ctx=snowMap.getContext('2d'),img=ctx.createImageData(512,256),p=img.data
   const coast=alpine.coast(),grid=new Uint8Array(mesh.memory.buffer,mesh.climateGrid(),2048*1536*2)
   for(let j=0,k=0;j<256;j++){
    const sine=Math.cos(Math.PI*(j+.5)/256)
    for(let i=0;i<512;i++,k+=4){
     const col=4*i+2,soil=coast[(4*j+2)*2048+col]
     if(!soil)continue
     const t=2*((6*j+3)*2048+col),z=grid[t]*grid[t]/7
     const wet=grid[t+1]/255,snow=.93*model.snowCover(sine,z,wet,state[0])
     const leaves=(1-snow)*model.canopy(sine,z,wet,state),alpha=snow+leaves
     if(!alpha)continue
     p[k]=(216*snow+180*leaves)/alpha;p[k+1]=(234*snow+105*leaves)/alpha;p[k+2]=(248*snow+37*leaves)/alpha
     p[k+3]=soil*alpha
    }
   }
   ctx.putImageData(img,0,0)
   return snowMap
  }
  function overview(ctx,w,h,a,b,range){
   const unit=w/range,dx=earthWidth*unit,dy=earthHeight*unit
   const left=w/2+(cx-a)*unit-dx/2,top=h/2-(cy-b)*unit-dy/2
   ctx.fillStyle=ink;ctx.fillRect(0,0,w,h)
   for(const layer of [relief(),snowOverlay()]){
    if(!layer)continue
    ctx.drawImage(layer,left,top,dx,dy)
    if(left>.5)ctx.drawImage(layer,left-dx,top,dx,dy)
    if(left+dx<w-.5)ctx.drawImage(layer,left+dx,top,dx,dy)
   }
   ctx.beginPath()
   for(let i=0;i<=12;i++){const u=left+dx*i/12;ctx.moveTo(u,top);ctx.lineTo(u,top+dy)}
   for(let j=0;j<=6;j++){const v=top+dy*j/6;ctx.moveTo(left,v);ctx.lineTo(left+dx,v)}
   ctx.lineWidth=1;ctx.strokeStyle='#c0f4ff25';ctx.stroke()
   if(w===width&&range>=earthWidth*.48){
    ctx.save();ctx.textAlign='center';ctx.font='bold 17px Inter,sans-serif'
    ctx.shadowColor='#001323';ctx.shadowBlur=5;ctx.fillStyle='#efffffde'
    for(const [name,lon,lat] of [['N. AMERICA',-105,56],['S. AMERICA',-60,-17],['EUROPE',16,54],['AFRICA',17,8],['ASIA',92,43],['AUSTRALIA',134,-25],['ANTARCTICA',0,-79]])
     ctx.fillText(name,left+dx*(.5+lon/360),top+dy*(.5-lat/180))
    ctx.restore()
   }
  }
  function disc(ctx,u,v,r,color){
   ctx.fillStyle=color;ctx.beginPath();ctx.arc(u,v,r,0,TAU);ctx.fill()
  }
  function badge(ctx,txt,u,v,col){
   ctx.save();ctx.font='bold 20px Inter,sans-serif';ctx.textAlign='center'
   const w=ctx.measureText(txt).width+22
   u=Math.max(w/2+4,Math.min(ctx.canvas.width-w/2-4,u))
   ctx.fillStyle=ink;ctx.beginPath();ctx.roundRect(u-w/2,v-16,w,32,9);ctx.fill()
   ctx.fillStyle=col;ctx.fillText(txt,u,v+7);ctx.restore()
  }
  function position(ctx,u,v,large=false){
   // Draw last, above named stops, river lines and the destination pin.
   const w=ctx.canvas.width,h=ctx.canvas.height
   if(u<-.01||v<-.01||u>w+.01||v>h+.01)return
   const r=large?22:w<300?9:15
   u=Math.max(r+2,Math.min(w-r-2,u));v=Math.max(r+2,Math.min(h-r-2,v))
   disc(ctx,u,v,r*1.5,'#80ffdf4d');disc(ctx,u,v,r+2,mint);disc(ctx,u,v,r,ink)
   ctx.save();ctx.translate(u,v);ctx.rotate(s.yaw+(s.walk?0:s.orbitYaw||0));ctx.scale(r/20,r/20)
   ctx.fillStyle=mint;ctx.fill(new Path2D('M0 -16L12 12L0 7L-12 12Z'));ctx.restore()
   if(large)badge(ctx,'YOU',u,v<h-65?v+47:v-47,mint)
  }
  function gilbert(ctx,u,v){
   disc(ctx,u,v,9,ink);disc(ctx,u,v,6,gold)
  }
  function location(){
   const onEarth=!s.body&&!s.trip
   $('geoYou').textContent=onEarth?'You · '+coordinates(s):'Earth · Gilbert, Arizona'
   const d=distance(s)
   $('geoRange').textContent=onEarth?(d<50?'At Gilbert':(d<1000?Math.round(d)+' m':Math.round(d/1000).toLocaleString()+' km')+' from Gilbert'):'Player is away from Earth'
   $('geoHere').disabled=!onEarth
  }
  // Pan a cached tile under the arrow. A turn never resamples terrain.
  const ranges=[120,300,800,2000,5000,15000,50000,150000,450000,1200000,3500000,9000000,18000000,earthWidth]
  const last=ranges.length-1
  let level=2,previous=2,folded=false,tile,lastMini='',lastChart='',lastPaint=0
  // Refresh markers even for a stationary player. A changing source
  // invalidates the overlay only, never the cached terrain thumbnail.
  let marks='',nextMarkCheck=0,herds='',herdsAt=0
  function refreshEvents(){
   const now=performance.now()
   if(now<nextMarkCheck)return
   nextMarkCheck=now+500
   // Animals walk all the time. The small map follows them closely and the
   // large one, which draws the whole land again, every other second.
   const alive=ranges[level]<=5000||!panel.hidden?globalThis.animalMap?.trace(Math.max(1,ranges[level]/180)):''
   if(alive!==herds){
    herds=alive;lastMini=''
    if(now-herdsAt>2000){herdsAt=now;lastChart=''}
   }
   // A moving storm or front counts once it has gone a pixel or so.
   const step=ranges[level]/120,events=globalThis.groundId?[]:globalThis.eventAtlas?.read()||[]
   const next=events.map(e=>[e.kind,...[e.x,e.y,...(e.to||[])].map(v=>Math.round(v/step))]).join('/')
   if(next===marks)return
   marks=next
   lastMini=lastChart=''
  }
  function waterKey(){
   return [mesh.riverVersion?.(),mesh.waterBedVersion?.(),mesh.worldRevision?.(),
    heatBand(),typeof festive!=='undefined'&&festive].join('/')
  }
  function localTile(a,b,range){
   const version=waterKey()
   if(!tile||tile.range!==range||Math.abs(a-tile.x)>range*.2||Math.abs(b-tile.y)>range*.2||
     version!==tile.version&&performance.now()-tile.time>1500){
    // During continuous digging keep the current full-detail tile on
    // screen while sampling its replacement. Don't synchronously survey
    // 864 points and flash a low-resolution preview for every water tick.
    const reuse=tile&&tile.range===range&&Math.abs(a-tile.x)<=range*.2&&Math.abs(b-tile.y)<=range*.2
    const patch=tile={map:reuse?tile.map:document.createElement('canvas'),x:reuse?tile.x:a,y:reuse?tile.y:b,range,version,time:performance.now()}
    // Paint a quick preview, then refine in small slices. Throw away work
    // when the camera changes scale or leaves this tile while it's loading.
    function sample(res){
     const w=res*1.5,h=res,spacing=range/res,pen=patch.map.getContext('2d')
     const img=pen.createImageData(w,h),data=img.data
     let row=0
     function paint(){
      if(patch!==tile||folded||mini.hidden||range!==ranges[level])return
      const start=performance.now()
      do{
       const Y=patch.y+(h/2-.5-row)*spacing
       for(let i=0;i<w;i++){
        const X=patch.x+(i+.5-w/2)*spacing,k=(row*w+i)*4,rgba=range>15000&&mesh.mapRegional?mesh.mapRegional(X,Y):globalThis.earthStudio?.mapSample(mesh,X,Y)??mesh.mapTerrain(X,Y)
        const river=(rgba>>>0)!==0xff593214&&(range>15000&&mesh.surveyWater?mesh.surveyWater(X,Y):mesh.waterDepth(X,Y)>.02)
        data[k]=river?57:rgba&255;data[k+1]=river?187:rgba>>>8&255
        data[k+2]=river?222:rgba>>>16&255;data[k+3]=255
       }
       row++
      }while(row<h&&(res===24||performance.now()-start<1.6))
      if(row<h)return requestAnimationFrame(paint)
      patch.map.width=w;patch.map.height=h;pen.putImageData(img,0,0)
      if(res===128&&range>=800){
       streamOverlay(pen,patch.x,patch.y,range*1.5)
       flowOverlay(pen,patch.x,patch.y,range*1.5)
      }
      if(res===24)requestAnimationFrame(()=>{if(patch===tile)sample(128)})
      else{lastMini='';miniDraw()}
     }
     paint()
    }
    sample(reuse?128:24)
   }
   const {map}=tile,n=map.height
   hud.drawImage(map,n*(.25+(a-tile.x)/range),n*(.2-(b-tile.y)/range),n,n*.6,0,0,360,216)
  }
  function miniDraw(){
   if(!enabled||s.body||s.trip||folded||mini.hidden)return
   refreshEvents()
   const range=ranges[level],unit=360/range,[px,py]=alpine.local(s),[a,b]=frame(px,py,range,.6)
   const u=n=>180+(n-a)*unit,v=n=>108-(n-b)*unit
   const key=[level,Math.round(px*unit),Math.round(py*unit),Math.round((s.yaw+(s.orbitYaw||0))*40),s.walk,mesh.riverVersion?.(),range>=1200000?heatBand():0,globalThis.waymarks?.stamp()].join()
   if(key===lastMini&&(!tile||performance.now()-tile.time<=1500||tile.version===waterKey()))return
   lastMini=key
   if(range>=1200000)overview(hud,360,216,a,b,range)
   else localTile(a,b,range)
   if(range<=5000)globalThis.animalMap?.marks(hud,(x,y)=>[u(x),v(y)],1.4,
    // The compass, the fold button and the scale sit in three corners.
    {avoid:[[0,0,42,42],[312,0,360,48],[0,174,112,216]]})
   if(s.walk&&s.ship&&range<=5000){
    const [sx,sy]=alpine.local(s.ship)
    disc(hud,u(sx),v(sy),10,ink);disc(hud,u(sx),v(sy),7,'#fff')
   }
   if(range>5000)gilbert(hud,u(0),v(0))
   globalThis.waymarks?.pins(hud,(x,y)=>[u(x),v(y)],24,[6,26,354,212],[u(px),v(py)])
   position(hud,u(px),v(py))
   if(!globalThis.groundId)globalThis.eventAtlas?.marks(hud,(x,y)=>{
    const dx=x-a
    return [180+(dx-earthWidth*Math.round(dx/earthWidth))*unit,v(y)]
   },1.1,{small:true})
   if(level!==last){
    badge(hud,'N',22,22,'#fff')
    badge(hud,range<1000?range+' m':range/1000+' km',56,193,'#fff')
   }
  }
  function changeLevel(index){
   level=Math.max(0,Math.min(last,index))
   if(level!==last)previous=Math.min(2,level)
   if(tile&&tile.range!==ranges[level])tile=null
   miniDraw()
  }
  showWorld=local=>{previous=2;changeLevel(local?2:last)}
  mini.onwheel=e=>{if(!folded){e.preventDefault();changeLevel(level+Math.sign(e.deltaY))}}
  // Share the left rail with the workbench and any live status panels.
  // Measure only on layout changes. The map and readout move together.
  function dockMap(){
   if(mini.hidden||!mini.getBoundingClientRect)return
   mini.removeAttribute('data-compact')
   mini.style.visibility=''
   const rect=mini.getBoundingClientRect()
   if(!rect.width)return
   const field=$('fieldStatus'),status=field.getBoundingClientRect()
   const busy=[]
   for(const el of obstacles){
    if(el===field)continue
    const r=el.getBoundingClientRect()
    if(r.width&&r.height&&r.right>rect.left&&r.left<Math.max(rect.right,status.right)+8)busy.push(r)
   }
   busy.sort((a,b)=>a.top-b.top)
   function room(w,h){
    let y=16
    for(const r of busy)if(r.left<rect.left+w+8&&y+h+8>r.top)y=Math.max(y,Math.ceil(r.bottom+9))
    if(y+h<=innerHeight-10)return y
   }
   const stack=(w,h)=>room(Math.max(w,status.width),h+8+status.height)
   let top=stack(rect.width,rect.height)
   if(top==null&&!folded){
    mini.setAttribute('data-compact','')
    top=stack(84,38)
   }
   mini.toggleAttribute('data-undocked',top==null)
   if(top==null)mini.style.visibility='hidden'
   else{
    mini.style.top=top+'px'
    field.style.setProperty('--below-map',Math.ceil(mini.getBoundingClientRect().bottom+8)+'px')
   }
   globalThis.hudRoom?.arrange()
  }
  const obstacles=new Set()
  if(typeof ResizeObserver!=='undefined'){
   const watch=new ResizeObserver(dockMap)
   const scan=()=>{
    for(const el of document.querySelectorAll('#hud > :not(#miniMap,#walkControls,#touch,#fpsCounter,#pilotHud),#walkControls > button,#touch > button,#pilot > *')){
     // Notices make way for the map. hud-room.js finds them a place.
     if(el.id!=='fieldStatus'&&globalThis.hudRoom?.movers.includes(el.id))continue
     if(!obstacles.has(el)){obstacles.add(el);watch.observe(el)}
    }
   }
   scan()
   new MutationObserver(scan).observe($('hud'),{childList:true})
   window.addEventListener('resize',dockMap)
  }
  $('miniFold').onclick=()=>{
   folded=!folded
   if(folded){tile=null;lastMini=''}
   $('miniOpen').hidden=folded
   const btn=$('miniFold')
   btn.setAttribute('aria-expanded',String(!folded))
   btn.title=folded?'Show minimap':'Hide minimap';btn.setAttribute('aria-label',btn.title)
   dockMap();miniDraw()
  }
  visit=(lat,lon)=>{
   openPanel('chartPanel');locate(4200)
   x=(lon-HOME_LON)*lonUnit;y=(lat-HOME_LAT)*R
   following=false;target=['Map point',x,y];draw();$('geoGo').click()
  }
  const miniButton=$('miniOpen')
  let press,ignoreTap=0
  function miniFlight(e){
   if(folded||mini.hidden||journey||s.trip||s.body)return
   const box=$('miniView').getBoundingClientRect()
   if(!box.width||!box.height)return
   const range=ranges[level],[a,b]=frame(...alpine.local(s).slice(0,2),range,.6)
   const u=(e.clientX-box.left)/box.width-.5,v=.5-(e.clientY-box.top)/box.height
   const lat=HOME_LAT+(b+v*.6*range)/R,lon=HOME_LON+(a+u*range)/lonUnit
   if(Math.abs(lat)>Math.PI/2||Math.abs(lon)>Math.PI)return
   ignoreTap=performance.now()+800;visit(lat,lon)
  }
  miniButton.oncontextmenu=e=>{
   e.preventDefault()
   if(e.pointerType!=='touch'&&!press&&performance.now()>ignoreTap)miniFlight(e)
  }
  const stopPress=()=>{clearTimeout(press?.timer);press=null}
  miniButton.onpointerdown=e=>{
   if(e.pointerType!=='touch')return
   stopPress()
   miniButton.setPointerCapture?.(e.pointerId)
   press={x:e.clientX,y:e.clientY,timer:setTimeout(()=>{stopPress();miniFlight(e)},560)}
  }
  miniButton.onpointermove=e=>{if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>10)stopPress()}
  miniButton.onpointerup=miniButton.onpointercancel=miniButton.onlostpointercapture=stopPress
  miniButton.onclick=e=>{
   if(journey||performance.now()<ignoreTap)return
   if(e?.shiftKey)return changeLevel(level===last?previous:last)
   openEarthMap(ranges[level])
  }
  update=()=>{
   const onEarth=enabled&&!s.body&&!s.trip
   const hide=!onEarth||!$('drawer').hidden||!$('floodHud').hidden||!$('condition').hidden&&$('condition').matches('.critical,.alert')
   if(mini.hidden!==hide){
    mini.hidden=hide
    if(!hide)dockMap()
    if(tile?.map.height===24){tile=null;lastMini=''}
   }
   if(!hide)miniDraw()
   if(!panel.hidden&&enabled){
    refreshEvents()
    const now=performance.now(),key=[s.lat,s.lon,s.body,s.trip,s.yaw,s.orbitYaw,globalThis.waymarks?.stamp()].join()
    if(key!==lastChart&&now-lastPaint>300){
     if(following&&onEarth)[x,y]=alpine.local(s)
     draw()
    }
   }
  }
  function waterways(span,scale){
   const u=a=>width/2+(a-x)*scale,v=b=>height/2-(b-y)*scale
   // The paused map can show an entirely different catchment.
   mesh.riverSnapshot?.()
   const {codes,ramp}=riverState()
   const layers=[new Path2D(),new Path2D(),new Path2D()]
   for(let j=0;j<lines.length;j+=5){
    const a=lines[j],b=lines[j+1],c=lines[j+2],d=lines[j+3],code=lines[j+4],r=code<0?code:code&2047
    const pad=Math.abs(r)+(code>=1073741824?1024:0)
    if(span>=1200000&&r<Math.min(410,span/180000))continue
    if(r<0&&span>300000||Math.min(a,c)>x+span/2+pad||Math.max(a,c)<x-span/2-pad||Math.min(b,d)>y+height/(2*scale)+pad||Math.max(b,d)<y-height/(2*scale)-pad)continue
    const loss=r>0?codes.get(j/5):0
    // Resolved lakes already have a continuous bank in the base map.
    // The optional river tracers must not redraw each survey strip.
    if(!loss&&b===d&&lakeSpacing(code)&&r*2*scale>3.5)continue
    if(loss){
     const dx=c-a,dy=d-b,L=Math.hypot(dx,dy)
     const n=loss>=128?128:Math.min(128,Math.max(8,Math.ceil(L/115)))
     let lastX=u(a),lastY=v(b)
     g.lineCap='round';g.strokeStyle='#44c7df'
     for(let h=1;h<=n;h++){
      const t=h/n,s=L&&code>2047?routeOffset(code,t,L,a)/L:0
      const nextX=u(a+t*dx-s*dy),nextY=v(b+t*dy+s*dx)
      const fraction=loss<128?loss/127:ramp[(loss-128)*256+Math.round(255*(h-.5)/n)]/255
      if(fraction<1){
       g.lineWidth=Math.max(3.5,2*r*scale)*(1-fraction)
       g.beginPath();g.moveTo(lastX,lastY);g.lineTo(nextX,nextY);g.stroke()
      }
      lastX=nextX;lastY=nextY
     }
     continue
    }
    const trace=(path,branch=false)=>{
     path.moveTo(u(a),v(b))
     if(code>2047&&pad*scale>.45){
      const dx=c-a,dy=d-b,L=Math.hypot(dx,dy)
      const n=Math.min(1600,Math.max(8,Math.ceil(L/Math.max(18,1.2/scale))))
      for(let h=1;h<n;h++){
       const t=h/n,s=routeOffset(code,t,L,a,branch)/L
       path.lineTo(u(a+t*dx-s*dy),v(b+t*dy+s*dx))
      }
     }
     path.lineTo(u(c),v(d))
    }
    if(code>2047&&r<=62&&(a&7)<3&&r*scale>.75){
     g.lineWidth=Math.max(1.5,1.04*r*scale);g.strokeStyle='#44c7df';g.lineCap='round'
     g.beginPath();trace(g,true);g.stroke()
    }
    if(r>0&&r*2*scale>3.5){
     g.lineWidth=2*r*scale;g.strokeStyle='#44c7df';g.lineCap='round';g.beginPath()
     trace(g);g.stroke();continue
    }
    let path=layers[r>0?2:r< -6?1:0]
    trace(path)
   }
   g.lineCap='round'
   layers.forEach((p,i)=>{g.strokeStyle=['#d0e5dd50','#ffda94bc','#4fd6ff'][i];g.lineWidth=span>=1200000?1:Math.max([.85,2,3.5][i],[11,21,70][i]*scale);g.stroke(p)})
   streamOverlay(g,x,y,span)
   // Plot the fantasy reserve water from the actual 8 m coverage raster.
   if(span<40000&&Math.abs(x)<30000&&Math.abs(y)<30000){
    const a=habitat.waterways();g.fillStyle='#46daed'
    for(let j=0;j<1536;j++)for(let i=0;i<2048;i++)if(a[i+2048*j]>95&&(!mesh.riverLoss||mesh.riverLoss(i*8-6148,j*8-6148)<.98))g.fillRect(u(i*8-6148),v(j*8-6140),Math.max(1,8*scale),Math.max(1,8*scale))
   }
   // Sample the full backwater, including its coarse outer shelves.
   if(span<24000&&mesh.lakeSize?.()&&mesh.impounded){
    const res=span<2000?2:3
    for(let row=0;row<height;row+=res)for(let col=0;col<width;col+=res){
     const wet=mesh.impounded(x+(col+res/2-width/2)/scale,y-(row+res/2-height/2)/scale)
     if(!wet)continue
     g.fillStyle=wet>0?'#4fd6ff':'#988262'
     g.fillRect(col,row,res,res)
    }
   }
   flowOverlay(g,x,y,span)
  }
  function redraw(){
   dirty=false
   if(panel.hidden||journey)return
   if(!enabled){$('geoLoc').textContent='Geography unavailable · reload to retry';$('geoGo').disabled=true;return}
   refreshEvents()
   lastPaint=performance.now()
   lastChart=[s.lat,s.lon,s.body,s.trip,s.yaw,s.orbitYaw,globalThis.waymarks?.stamp()].join()
   ;[x,y]=frame(x,y,span,height/width)
   location()
   $('geoZoomOut').disabled=span>=earthWidth
   $('geoZoomIn').disabled=span<=120
   $('geoWorld').setAttribute('aria-pressed',String(span===earthWidth))
   // The flight renderer owns the terrain. This transparent layer only
   // carries navigation marks and the optional hydrology inspection.
   if(typeof innerWidth==='number'){
    const k=Math.max(.62,Math.min(1,innerHeight/900))
    width=Math.round(innerWidth/k);height=Math.round(innerHeight/k)
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
   }
   projection=earthSurvey.map(x,y,span,width,height,mesh)
   surveyPose=projection.pose;surveyPose.mapPose=++serial;repaint=4
   if(surveyPose.h>=4750&&typeof prepareFlight==='function')prepareFlight()
   $('geoPlane').classList?.toggle('loading',surveyPose.h>=4750&&typeof gpuRender!=='undefined'&&!gpuRender&&!ready)
   $('geoWater').disabled=span>=430000
   g.clearRect(0,0,width,height)
   const {scale,project,axis}=projection
   const [name,tx,ty]=target||[]
   if(waterOn&&span<430000){
    g.save();g.globalAlpha=.65
    g.translate(width/2,0);g.scale(axis,1);g.translate(-width/2,0)
    waterways(width/scale,scale)
    g.restore()
   }
   globalThis.highways?.map(g,project,x,y,span,width,height)
   const boxes=[]
   function label(txt,a,b,col){
    const [i,j]=project(a,b)||[-100,-100]
    if(i<1||i>width||j<0||j>height)return
    g.font='600 23px Inter, sans-serif';const w=g.measureText(txt).width+20,l=Math.max(6,Math.min(width-6-w,i-w/2)),t=j<65?j+14:j-49
    g.fillStyle=col;g.beginPath();g.arc(i,j,6,0,7);g.fill()
    if(boxes.some(([p,q,r])=>l<p+r&&l+w>p&&Math.abs(t-q)<37))return
    boxes.push([l,t,w]);g.fillStyle='#071925eb';g.beginPath();g.roundRect(l,t,w,34,8);g.fill()
    g.fillStyle=col;g.fillText(txt,l+10,t+25)
   }
   if(target){
    const [px,py]=project(tx,ty)||[-100,-100]
    if(name==='Map point'){
     disc(g,px,py,24,'#ffcf8033')
     g.strokeStyle=gold;g.lineWidth=4;g.beginPath();g.arc(px,py,18,0,TAU);g.stroke()
     disc(g,px,py,10,ink)
    }
    label(name==='Map point'?'Pin':name,tx,ty,gold)
   }
   for(const m of globalThis.waymarks?.places()||[])label(m.name,m.x,m.y,m.color)
   if(!s.body&&!s.trip){
    const pt=project(...alpine.local(s))
    if(pt)for(const y of [-50,0,45])boxes.push([pt[0]-50,pt[1]+y,100])
   }
   if(span>=430000&&name!=='Gilbert'&&(s.body||distance(s)*scale>100))label('Gilbert',0,0,gold)
   if(span<430000)for(const [n,a,b] of [...stops.slice(0,2),['Phoenix',-30510,15450],...stops.slice(2)])if(n!==name)label(n,a,b,n==='Phoenix'||n==='Gilbert'?'#f4f9ff':'#91e6ff')
   const bar=Math.pow(10,Math.floor(Math.log10(width/scale/4))),bottom=height-(width<800?250:175)
   g.fillStyle='#071925cf';g.fillRect(12,bottom,Math.max(128,bar*scale+28),56);g.fillStyle='#edf9ff';g.font='22px Inter,sans-serif';g.fillText(bar>=1000?bar/1000+' km':bar+' m',24,bottom+28);g.fillRect(24,bottom+39,bar*scale,4)
   if(span<24000)globalThis.animalMap?.marks(g,project,width/(globalThis.innerWidth||width),{names:true,avoid:boxes.map(([l,t,w])=>[l,t,l+w,t+34]),
    under:'#travelTabs,#geoPosition,#geoTools,#pinActions,#geoPlaces,#padAtlasHint'})
   globalThis.waymarks?.pins(g,project,32,[0,0,width,height])
   if(!s.body&&!s.trip){
    const [a,b]=alpine.local(s)
    const [i,j]=project(a,b)||[-100,-100]
    position(g,i,j,true)
    if(i<0||i>width||j<0||j>height)$('geoRange').textContent+=' · Off map'
   }
   if(!globalThis.groundId)globalThis.eventAtlas?.marks(g,project,1.25)
   $('geoGo').hidden=!target
   if(target?.[0]==='Map point')pinned={x:target[1],y:target[2]}
   const rides=!!target&&target.length<4&&!/ approach$|overlook$/.test(target[0])&&globalThis.tripGuide?.offer(target[1],target[2])
   $('geoRide').hidden=!rides
   if(rides)$('geoRide').textContent=rides
   for(const [i,b] of Array.from($('geoStops').children).entries())b.setAttribute('aria-pressed',String(target===stops[i]))
   if(!target){
    $('geoLoc').textContent='Tap to pin · Double-tap to fly · Drag to explore'
    return
   }
   $('geoLoc').textContent=name+' · '+coordinates({lat:HOME_LAT+ty/R,lon:HOME_LON+tx/lonUnit})
   if(target.length>3)$('geoLoc').textContent+=' · Inside Quartz caves · T for torch · Space rise / C dive'
   if(name.endsWith(' approach'))$('geoLoc').textContent+=' · Ship at 10.9 km · C to descend'
   if(name==='Lagoon shore')$('geoLoc').textContent+=' · G to lower ground · Cut a path to the water'
   if(name==='Gila overlook')$('geoLoc').textContent+=' · Ship at 18 km · Hold on · C to descend'
   if(name==='Thin roof')$('geoLoc').textContent+=' · Quartz fault · Use 7 and dig straight down'
   if(name==='Lava tubes'||name==='Quartz caves')$('geoLoc').textContent+=' · Walk north 8 m · T to light your torch'
   $('geoGo').textContent=name==='Map point'?'Fly to pin':'Travel to '+name
  }
  function draw(){if(!dirty){dirty=true;requestAnimationFrame(redraw)}}
  function locate(range){
   following=!s.body&&!s.trip
   ;[x,y]=following?alpine.local(s):[0,0]
   target=null;span=range;draw()
  }
  function zoom(f){
   if(following&&!s.body&&!s.trip)[x,y]=alpine.local(s)
   else if(target&&f<1){x=target[1];y=target[2]}
   span=Math.max(120,Math.min(earthWidth,span*f));draw()
  }
  for(const stop of stops){
   const b=document.createElement('button');b.textContent=stop[0]
   b.onclick=()=>{$('geoPlaces').open=false;following=false;target=stop;x=stop[1];y=stop[2];span=stop[0]==='Lagoon shore'?1200:stop[0]==='Gila overlook'||stop[0].endsWith(' approach')?44000:stop===stops[0]?32000:stops.indexOf(stop)>=9?4200:20000;draw()}
   $('geoStops').append(b)
  }
  const showRivers=()=>{$('geoWater').textContent=waterOn?'Rivers ✓':'Rivers';$('geoWater').setAttribute('aria-pressed',String(waterOn))}
  showRivers()
  $('geoWater').onclick=()=>{
   waterOn=!waterOn;globalThis.playerSettings?.set('mapRivers',waterOn);showRivers();draw()
  }
  $('geoHere').onclick=()=>locate(4200)
  $('geoWorld').onclick=()=>locate(earthWidth)
  $('geoHome').onclick=()=>{following=false;x=-21600;y=13700;span=108000;target=stops[0];draw()}
  function openEarthMap(width=4200){
   if((!s.body||solid(s.body))&&globalThis.godMode?.map?.())return true
   openPanel('chartPanel');locate(s.body?earthWidth:width)
   return false
  }
  $('openChart').onclick=()=>openEarthMap()
  globalThis.addEventListener?.('resize',()=>{if(!panel.hidden)draw()})
  // Pan beneath the fixed reticle at a constant fraction of screen height.
  let panTime=0,refineAt
  padMap=(now,pressed,btn,sx,sy,look,pitch,ps)=>{
   const drawer=$('drawer'),pointer=$('mapCursor')
   const shortcut=now===0
   if(shortcut){
    if(!panel.hidden&&drawer.classList.contains('bigMap')){openPanel('');return true}
    if(openEarthMap())return true
    drawer.classList.add('bigMap')
    panTime=0
   }else if(!drawer.classList.contains('bigMap'))return false
   if(!enabled)return false
   const hint=$('padAtlasHint')
   if(!shortcut){
    if(pressed[1]){if(target){target=null;draw()}else openPanel('');return true}
    const dt=panTime?Math.min(.085,(now-panTime)/1000):0
    panTime=now
    const mx=sx||look||.24*(Number(btn[15])-Number(btn[14])),my=sy||pitch||.24*(Number(btn[13])-Number(btn[12]))
    const dz=Number(btn[6])-Number(btn[7])
    if(pressed[2]||pressed[3]){
     locate(pressed[2]?earthWidth:4200)
    }else if((mx||my||dz)&&dt){
     span=Math.max(120,Math.min(earthWidth,span*Math.exp(dz*dt*3.1)))
     const travel=dt*.52*(projection?height/projection.scale:span)
     ;[x,y]=frame(x+mx*travel/(projection?.axis||1),y-my*travel)
     following=false;target=null
     clearTimeout(refineAt);refineAt=setTimeout(()=>{if(!panel.hidden)draw()},160)
     if(now-lastPaint>35)draw()
    }
    if(pressed[5]&&!$('geoRide').hidden){$('geoRide').click();return true}
    if(pressed[11]){
     if(!target)target=['Map point',x,y]
     $('geoGo').click();return true
    }
    if(pressed[0]){
     if(target){$('geoGo').click();return true}
     target=['Map point',x,y];following=false;draw()
    }
   }
   pointer.style.left=pointer.style.top='50%'
   const text='L  Move   ·   '+(ps?'L2 / R2':'LT / RT')+'  Zoom   ·   '+(ps?'□':'X')+'  World   ·   '+(ps?'△':'Y')+'  Locate   ·   '+(ps?'✕':'A')+(target?'  Fly':'  Pin')+'   ·   '+(ps?'○':'B')+'  Back'
   if(hint.textContent!==text+'  ·  R3 Fly')hint.textContent=text+'  ·  R3 Fly'
   return true
  }
  $('geoZoomIn').onclick=()=>zoom(.5);$('geoZoomOut').onclick=()=>zoom(2)
  canvas.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?1.32:.76)}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);gesture=[e.clientX,e.clientY,x,y]}
  canvas.onpointermove=e=>{
   if(!gesture||Math.hypot(e.clientX-gesture[0],e.clientY-gesture[1])<6)return
   following=false
   const f=width/(projection.scale*canvas.clientWidth)
   x=gesture[2]-(e.clientX-gesture[0])*f/projection.axis;y=gesture[3]+(e.clientY-gesture[1])*f;draw()
  }
  let lastTap
  canvas.onpointercancel=()=>{lastTap=null;gesture=null}
  canvas.onpointerup=e=>{
   if(gesture&&Math.hypot(e.clientX-gesture[0],e.clientY-gesture[1])<6){
    const rect=canvas.getBoundingClientRect()
    const point=projection?.pick((e.clientX-rect.left)*width/rect.width,(e.clientY-rect.top)*height/rect.height)
    if(!point){gesture=lastTap=null;return}
    const [a,b]=point
    if(Math.abs(a-cx)<=earthWidth/2&&Math.abs(b-cy)<=earthHeight/2){
     const now=performance.now()
     if(lastTap&&now-lastTap.time<470&&Math.hypot(e.clientX-lastTap.u,e.clientY-lastTap.v)<18&&target&&lastTap.target===target){
      lastTap=null;gesture=null;$('geoGo').click();return
     }
     following=false
     target=stops.find(([n,u,v])=>Math.hypot(u-a,v-b)<Math.min(span*.019,3000))||['Map point',a,b]
     lastTap={time:now,u:e.clientX,v:e.clientY,target};draw()
    }
   }
   gesture=null
  }
  // Only the Earth Studio camera moves until arrival. Keep the player,
  // ship, saves and co-op position at the real origin throughout.
  // Keep the search results and the source position intact until arrival.
  flyScout=(q,land,active,button)=>{
   const [a,b]=alpine.local(q)
   flyTo(a,b,land,active,button,q)
  }
  function flyTo(a,b,land,active=()=>!panel.hidden,back=$('geoGo'),destination){
   if(journey)return
   if(s.body||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return land()
   const film=$('geoFilm'),source=s,origin=baseView()
   const sea=!destination&&mesh.soilAt(a,b)<.12
   const arrival={lat:HOME_LAT+b/R,lon:HOME_LON+a/lonUnit,yaw:destination?.yaw??0,
    pitch:destination?.tilt??(sea?1.073:.13),h:sea?91:1.72,fov:sea?1.17:1.235}
   const d=arrival.lon-origin.lon,lonDelta=Math.atan2(Math.sin(d),Math.cos(d))
   const zoom=travelZoom(distance(origin,arrival),Math.max(.1,origin.h),arrival.h)
   if(zoom.peak>4750)prepareFlight()
   const start=performance.now()
   let elapsed=0,last=start
   function surfaceView({height,part,pan}){
    const q=pan<.5?origin:arrival
    const lon=origin.lon+lonDelta*pan
    // Look down in the first beat. Turn north more gradually so a
    // south-facing player doesn't spin through 180 degrees at takeoff.
    const pitch=mix(q.pitch,Math.PI/2,smooth(0,1.55,part))
    const yaw=Math.atan2(Math.sin(q.yaw),Math.cos(q.yaw))*(1-smooth(.8,3,part))
    const p=earthStudio.surveyCamera(mix(origin.lat,arrival.lat,pan),Math.atan2(Math.sin(lon),Math.cos(lon)),
     height,yaw,pitch,false)
    p.pinFlight=p.mirror=true;p.tune=[0,0,0,0]
    p.fov=mix(q.fov,1.235,smooth(0,1,part))
    const anchor=origin.anchor??origin.feet
    if(!pan&&part<2&&Number.isFinite(anchor)){
     p.anchor=mix(anchor,mesh.terrainLevel(...alpine.local(origin)),smooth(1,2,part))
    }
    return p
   }
   function finish(commit){
    if(journey!==finish)return
    journey=null;film.hidden=true;document.body.classList.remove("pinFlight")
    if(commit&&source===s&&active())land()
    else if(active()){back.focus();if(!panel.hidden)draw()}
   }
   function tick(t){
    if(journey!==finish)return
    if(!active()||source!==s)return finish(false)
    if(paused){last=t;requestAnimationFrame(tick);return}
    elapsed+=Math.max(0,Math.min(70,t-last));last=t
    const time=elapsed/zoom.duration
    if(time>=1)return finish(true)
    const frame=zoom.at(elapsed)
    finish.pose=surfaceView(frame)
    $('geoPhase').textContent=frame.label
    $('geoProgress').style.transform='scaleX('+time+')'
    requestAnimationFrame(tick)
   }
   journey=finish;film.hidden=false;document.body.classList.add("pinFlight")
   $('geoTo').textContent=coordinates(arrival)
   $('geoSkip').onclick=()=>finish(true);$('geoStop').onclick=()=>finish(false)
   $('geoSkip').focus();tick(start)
  }
  if(typeof window!=='undefined')window.addEventListener('keydown',e=>{
   if(!journey||paused||e.code==='KeyP')return
   e.stopImmediatePropagation()
   if(e.key==='Tab'){e.preventDefault();$(document.activeElement===$('geoSkip')?'geoStop':'geoSkip').focus()}
   if(e.key==='Escape'){e.preventDefault();journey(false)}
   if(e.key==='Enter'||e.code==='Space'){e.preventDefault();if(!e.repeat)journey(document.activeElement!==$('geoStop'))}
  },true)
  // Go there on wheels, in the saddle or on foot instead of landing there.
  globalThis.mapPin=()=>pinned
  $('geoRide').onclick=()=>{
   if(!target||$('geoRide').hidden)return
   globalThis.tripGuide?.go(target[0]==='Map point'?'Your pin':target[0],target[1],target[2])
  }
  $('geoGo').onclick=()=>{
   if(journey)return
   if(!target)return
   if(s.homing||s.trip){notify('Finish the current flight first');return}
   const [name,a,b]=target
   if(target===stops[0])return visitReserve(0)
   const lat=HOME_LAT+b/R,lon=HOME_LON+a/(R*Math.cos(HOME_LAT))
   if(Math.abs(lat)>Math.PI*.5||Math.abs(lon)>Math.PI){$('geoLoc').textContent='Outside Earth · choose another point';return}
   if(name==='Map point')return flyTo(a,b,arrive)
   arrive()
   function arrive(){
   if(name==='Gila overlook'||name.endsWith(' approach')||(name==='Map point'&&mesh.soilAt(a,b)<.12)){

    const q=initial(),alt=name==='Map point'?85:name==='Gila overlook'?18000:10900
    setGeo(q,lat,lon,0,alt)
    Object.assign(q,{hold:true,vel:[0,0,0],v:0,pitch:1.073,time:s.time,climate:s.climate,cover:s.cover,rain:s.rain,charge:s.charge,visited:true})
    if(s.pod)q.pod=s.pod
    pendingFlight=null;openPanel('');s=q;keys={};drag=null;firstPerson=false;joyX=joyY=0
    displays();notify(name==='Map point'?'Ocean pin · Ship holding at 85 m':name+' · Holding at '+alt/1000+' km · C to descend')
    return
   }
   const q=home()
   const underground=target.length>3
   setGeo(q,lat,lon,target[4]??0,0);q.tilt=target[5]??(name==='Thin roof'?1.27:.13)
   if(underground){
    const z=mesh.footing(a,b,target[3])
    if(z>target[3]+.5||mesh.ceiling(a,b,z)<z+1.85){notify('This landing is blocked · Try Quartz caves');return}
    q.feet=z;q.footYaw=q.yaw
   }
   keepShip(q,s)
   Object.assign(q,{time:s.time,climate:s.climate,cover:s.cover,rain:s.rain,charge:s.charge,visited:true})
   pendingFlight=null;openPanel('');s=q;firstPerson=true;joyX=joyY=0;forge.settle(q);displays();notify(name==='Thin roof'?'Quartz fault · Laser 9 · Dig with X':name+' · Earth')
   }
  }
 }
 document.addEventListener(globalThis.worldVault?'perigeeready':'DOMContentLoaded',bind)
 return {load,attach,mappedWater,flyScout:(...args)=>flyScout(...args),visit:(...args)=>visit?.(...args),upload,waterShader,routeOffset,channels,stops,distance,coordinates,update:()=>update(),showWorld:local=>showWorld(local),padMap:(...args)=>padMap?.(...args),wake(){repaint=4;$('geoPlane').classList?.remove('loading')},needsFrame(){if(!surveyPose||!repaint)return false;repaint--;return true},
 get camera(){return journey?.pose||(!$('chartPanel').hidden?surveyPose:null)},get travelling(){return !!journey},get enabled(){return enabled}}
})()
