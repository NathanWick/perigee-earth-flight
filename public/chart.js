// One geographic index feeds the Atlas, the surface queries and the aerial survey.
const earthChart=(()=>{
 let image,world,facetMap,lines,heights,mat,mesh,enabled=false,basemap,packed=false
 const ox=-90112,oy=-40960,extent=131072
 async function load(download){
  const [buf,img,net,facets]=await Promise.all([download('drainage.bin?v=55'),download('district.png?v=45'),download('watershed.png?v=58'),download('slopes.webp').catch(()=>null)])
  const bytes=await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  if(bytes.byteLength!==13462304)throw Error('Incomplete river index')
  const decode=data=>createImageBitmap(new Blob([data],{type:'image/png'}),{colorSpaceConversion:'none',premultiplyAlpha:'none'})
  ;[image,world]=await Promise.all([decode(img),decode(net)])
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
 function attach(m,bytes){
  if(!m.openChart)return
  new Uint8Array(m.memory.buffer,m.lineIndex(),bytes.byteLength).set(new Uint8Array(bytes))
  new Uint8Array(m.memory.buffer,m.cityDEM(),heights.length).set(heights)
  if(!m.openChart(bytes.byteLength))throw Error('Invalid river table')
  const climate=new Uint8Array(m.memory.buffer,m.climateGrid(),2048*1536*2)
  for(let j=0;j<climate.length;j+=2){climate[j]=world[2*j+1];climate[j+1]=world[2*j+2]}
  const [count,slots,n]=new Uint32Array(bytes,0,3)
  profiles=new Uint8Array(512*512*4)
  profiles.set(new Uint8Array(bytes,16+count*20+slots*12+n*4))
  mesh=m;enabled=true;snapshot=null
  lines=new Int32Array(m.memory.buffer,m.lineIndex()+16,new Uint32Array(bytes)[0]*5)
  heights=null
  buildBins()
 }
 // Spatial pages only choose candidates. The GPU intersects the exact same
 // metre-space capsules as district::at, including round joins and end caps.
 const bins=new Map(),step=196608,scales=[512,6144]
 let endpoints,profiles,bends
 function buildBins(){
  bins.clear()
  endpoints=new Int32Array(1024*1024)
  bends=new Uint32Array(512*512)
  let count=0
  for(let i=0;i<lines.length;i+=5){
   const packed=lines[i+4]
   if(packed<=0)continue
   const radius=packed&2047
   bends[count]=packed>>>11
   if(count>=262144||radius>2047)throw Error('Water geometry exceeds page capacity')
   const key=Math.floor(lines[i]/step)+512*Math.floor(lines[i+1]/step)
   if(!bins.has(key))bins.set(key,[])
   for(let j=0;j<4;j++)endpoints[count*4+j]=lines[i+j]
   const local=lines[i]>=-90112&&lines[i]<=40960&&lines[i+1]>=-40960&&lines[i+1]<=90112
   bins.get(key).push((local?1<<29:0)|(radius<<18)|count++)
  }
 }
 const heads=new Uint32Array(512*512),refs=new Uint32Array(512*512),candidates=[]
 function page(x,y,unit){
  const reach=unit*256+42000
  heads.fill(0);candidates.length=0
  for(let i=Math.floor((x-reach)/step);i<=Math.floor((x+reach)/step);i++)
  for(let j=Math.floor((y-reach)/step);j<=Math.floor((y+reach)/step);j++){
   const ids=bins.get(i+512*j)
   if(!ids)continue
   for(const ref of ids){
    const k=(ref&262143)*4
    const a=(endpoints[k]-x)/unit+256,b=(endpoints[k+1]-y)/unit+256
    const c=(endpoints[k+2]-x)/unit+256,d=(endpoints[k+3]-y)/unit+256
    // Include the entire bent axis, even if the straight chord misses this cell.
    const code=bends[k>>2]
    const excursion=code>>19?32*Math.max(Math.abs((code&63)-32),Math.abs((code>>6&63)-32),Math.abs((code>>12&63)-32)):0
    const r=(((ref>>>18)&2047)+120+excursion)/unit+.5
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
     for(let p=first;p<=last;p++)heads[p]++
    }
   }
  }
  let n=0
  for(let i=0;i<heads.length;i++)if(heads[i]){
   const len=heads[i]
   heads[i]=(len<<19)|n;n+=len
  }
  if(n>refs.length)throw Error('Water page overflow')
  for(let j=0;j<candidates.length;j+=3){
   for(let p=candidates[j];p<=candidates[j+1];p++)refs[heads[p]++&524287]=candidates[j+2]
  }
  return Math.ceil(n/512)
 }
 function routeOffset(code,t,L,x){
  const r=code&2047,m=t*(1-t)
  const wave=r*4.25*m*m*Math.sin(.0033*t*L+(x&255)*.061)
  if(code<1073741824)return code>2047?wave+r*m*.016*(((code>>11)&255)*(1-t)+(code>>19)*t-127):0
  const a=((code>>11&63)-32)*32,b=((code>>17&63)-32)*32,c=((code>>23&63)-32)*32
  const knots=[-a,0,a,b,c,0,-c],j=Math.floor(4*t+.5),u=4*t-j
  return wave+.5*(.5-u)**2*knots[j]+(.75-u*u)*knots[j+1]+.5*(.5+u)**2*knots[j+2]
 }
 const waterShader=`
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
  vec3 a=textureLod(district,vec3(fract(u),3.),lod).rgb*2.-1.;
  vec3 b=textureLod(district,vec3(fract(spin*u*1.137+.394),3.),lod+.185).rgb*2.-1.;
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
  if(textureSize(district,0).z<4||px>4200.)return 1.;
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
  uvec4 b=waterBytes(ivec3(uv,2));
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
  for(int j=end-count;j<end;j++){
   uvec4 ref=waterBytes(ivec3(left+(j&511),512+(j>>9),1));
   int k=int(waterID(ref)&262143u);
   ivec2 t=ivec2(4*(k&255),k>>8);
   vec2 a=vec2(riverCoord(t),riverCoord(t+ivec2(1,0)));
   vec2 b=vec2(riverCoord(t+ivec2(2,0)),riverCoord(t+ivec2(3,0)));
   vec2 v=b-a,w=position-a;
   float t0=clamp(dot(w,v)/max(1.,dot(v,v)),0.,1.);
   vec2 perp=w-v*t0;
   float dist=length(perp);
   float r=float((ref.z>>2)+((ref.w&31u)<<6));
   // Bit 19 distinguishes relief-fitted offsets from legacy end slopes.
   if(r>=22.&&r<=165.&&t0>0.&&t0<1.&&dist<r+(carve?1950.:min(pixel,6144.)+1150.)){
    uvec4 control=uvec4(texelFetch(district,ivec3(k&511,k>>9,1),1)*255.+.5);
    uint code=waterID(control);
    if(code!=0u){
     float len=length(v),m=t0*(1.-t0);
     float path=code>=524288u?valleyPath(code,t0):r*m*.016*(mix(float(control.x),float(control.y),t0)-127.);
     float wave=sin(.0033*t0*len+float(int(a.x)&255)*.061);
     float bend=(path+r*4.25*m*m*wave)*(1.-smoothstep(1240.,1950.,dist-r));
     perp-=vec2(-v.y,v.x)*(bend/len);
     dist=length(perp);
    }
   }
   if(dist<r+240.&&r<160.){
    // Shared bank undulations stay anchored in chart metres.
    r*=1.+(1.-smoothstep(96.,240.,dist-r))*(.087*sin(dot(position,vec2(.0039,.0047)))+.045*sin(dot(position,vec2(-.011,.013)))+.018*sin(dot(position,vec2(.037,.029))));
   }
   r*=1.+terrainTune.y;
   if(carve){
    float span=(ref.w&32u)!=0u?130.:1950.;
    if(channel.y>0.?dist-r<min(channel.y,span):(dist<=r&&dist<axis)){
     uvec4 h=uvec4(texelFetch(district,ivec3(k&511,k>>9,2),1)*255.+.5);
     vec2 levels=vec2(h.xz+(h.yw<<8));
     levels-=step(32768.,levels)*65536.;
     if(min(levels.x,levels.y)<0.){
      span=850.;
      levels=mix(levels,-levels*(16./3.),lessThan(levels,vec2(0.)));
     }
     axis=dist;channel=vec3(mix(levels.x,levels.y,t0)*.0625,min(channel.y,dist-r),span);
    }else if(dist<=r)channel.y=min(channel.y,dist-r);
    continue;
   }
   int lossCode=int(texelFetch(district,ivec3(k&511,k>>9,1),1).w*255.+.5);
   if(lossCode!=0){
    float deficit=lossCode<128?float(lossCode)/127.:lossByte((lossCode-128)*256+int(t0*255.+.5));
    if(deficit>=.999)continue;
    r*=1.-deficit;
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
  return mix(bank,height,height>bank?smoothstep(0.,shoulder,u):smoothstep(.68,1.,u));
 }
 `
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
  gl.texStorage3D(target,enabled?11:1,gl.RGBA8,size,size,enabled?(facetMap?4:3):1)
  if(enabled){
   if(facetMap)gl.texSubImage3D(target,0,0,0,3,size,size,1,gl.RGBA,gl.UNSIGNED_BYTE,facetMap)
   gl.texSubImage3D(target,0,0,0,0,size,size,1,gl.RGBA,gl.UNSIGNED_BYTE,mat)
   gl.texSubImage3D(target,0,0,0,2,size,size,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(endpoints.buffer))
  }
  gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.REPEAT)
  gl.generateMipmap(target);gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  if(enabled)gl.texSubImage3D(target,1,0,0,1,512,512,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(bends.buffer))
  if(enabled)gl.texSubImage3D(target,1,0,0,2,512,512,1,gl.RGBA,gl.UNSIGNED_BYTE,profiles)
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
    gl.texSubImage3D(target,1,0,row,1,512,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(scratch.buffer))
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
 function bind(){
  const canvas=$('cityMap'),g=canvas.getContext('2d'),panel=$('chartPanel')
  let waterOn=true,x=-21600,y=13700,span=108000,target=stops[0],gesture,dirty
  const width=800,height=632
  function background(){
   if(basemap)return
   basemap=document.createElement('canvas');basemap.width=basemap.height=1024
   const ctx=basemap.getContext('2d'),a=ctx.createImageData(1024,1024)
   for(let j=0;j<1024;j++)for(let i=0;i<1024;i++){
    const t=4*(j*1024+i),k=4*((1023-j)*1024+i)
    const h=Math.min(1,Math.max(0,(mat[t]-38)/85)),shade=Math.min(48,Math.max(-44,2.8*((mat[t-4]||mat[t])-(mat[t+4]||mat[t])+(mat[t+4096]||mat[t])-(mat[t-4096]||mat[t]))))
    a.data[k]=28+105*h+shade;a.data[k+1]=53+68*h+shade;a.data[k+2]=63+33*h+shade;a.data[k+3]=255
   }
   ctx.putImageData(a,0,0)
  }
  function redraw(){
   dirty=false
   if(!enabled){$('geoLoc').textContent='Geography unavailable · reload to retry';$('geoGo').disabled=true;return}
   background()
   const scale=width/span,u=a=>width/2+(a-x)*scale,v=b=>height/2-(b-y)*scale
   g.fillStyle='#102232';g.fillRect(0,0,width,height)
   // The relief and vegetation are sampled from the terrain query,
   // with an independent water overlay. Keep the detailed regional DEM.
   if(x-span/2<ox||x+span/2>ox+extent||y-span*.4<oy||y+span*.4>oy+extent||span<50000){
    const topo=document.createElement('canvas');topo.width=256;topo.height=202
    const pen=topo.getContext('2d'),pixels=pen.createImageData(256,202)
    for(let row=0;row<202;row++)for(let i=0;i<256;i++){
     const a=x+(i-127.5)*span/256,b=y+(100.5-row)*span/256
     const rgba=mesh.mapTerrain(a,b)
     const k=(256*row+i)*4
     pixels.data[k]=rgba&255;pixels.data[k+1]=(rgba>>>8)&255;pixels.data[k+2]=(rgba>>>16)&255;pixels.data[k+3]=255
    }
    pen.putImageData(pixels,0,0);g.drawImage(topo,0,0,800,632)
   }
   if(span>=50000)g.drawImage(basemap,u(ox),v(oy+extent),extent*scale,extent*scale)
   const [name,tx,ty]=target
   const {codes,ramp}=riverState()
   const layers=[new Path2D(),new Path2D(),new Path2D()]
   for(let j=0;j<lines.length;j+=5){
    const a=lines[j],b=lines[j+1],c=lines[j+2],d=lines[j+3],code=lines[j+4],r=code<0?code:code&2047
    const pad=Math.abs(r)+(code>=1073741824?1024:0)
    if(!waterOn&&r>0||r<0&&span>300000||Math.min(a,c)>x+span/2+pad||Math.max(a,c)<x-span/2-pad||Math.min(b,d)>y+span*.4+pad||Math.max(b,d)<y-span*.4-pad)continue
    const loss=r>0?codes.get(j/5):0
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
    const trace=path=>{
     path.moveTo(u(a),v(b))
     if(code>2047&&pad*scale>.45){
      const dx=c-a,dy=d-b,L=Math.hypot(dx,dy)
      const n=Math.min(128,Math.max(8,Math.ceil(L/115)))
      for(let h=1;h<n;h++){
       const t=h/n,s=routeOffset(code,t,L,a)/L
       path.lineTo(u(a+t*dx-s*dy),v(b+t*dy+s*dx))
      }
     }
     path.lineTo(u(c),v(d))
    }
    if(r>0&&r*2*scale>3.5){
     g.lineWidth=2*r*scale;g.strokeStyle='#44c7df';g.lineCap='round';g.beginPath()
     trace(g);g.stroke();continue
    }
    let path=layers[r>0?2:r< -6?1:0]
    trace(path)
   }
   g.lineCap='round'
   layers.forEach((p,i)=>{g.strokeStyle=['#d0e5dd50','#ffda94bc','#4fd6ff'][i];g.lineWidth=Math.max([.85,2,3.5][i],[11,21,70][i]*scale);g.stroke(p)})
   // Plot the fantasy reserve water from the actual 8 m coverage raster.
   if(waterOn&&span<40000&&Math.abs(x)<30000&&Math.abs(y)<30000){
    const a=habitat.waterways();g.fillStyle='#46daed'
    for(let j=0;j<1536;j++)for(let i=0;i<2048;i++)if(a[i+2048*j]>95&&(!mesh.riverLoss||mesh.riverLoss(i*8-6148,j*8-6148)<.98))g.fillRect(u(i*8-6148),v(j*8-6140),Math.max(1,8*scale),Math.max(1,8*scale))
   }
   // Sample the full backwater, including its coarse outer shelves.
   if(waterOn&&span<24000&&mesh.lakeSize?.()&&mesh.impounded){
    const res=span<2000?2:3
    for(let row=0;row<height;row+=res)for(let col=0;col<width;col+=res){
     const wet=mesh.impounded(x+(col+res/2-width/2)/scale,y-(row+res/2-height/2)/scale)
     if(!wet)continue
     g.fillStyle=wet>0?'#4fd6ff':'#988262'
     g.fillRect(col,row,res,res)
    }
   }
   // At street scale overwrite cached coverage with the solved water
   // and the exposed bed. This also clears old water under raised banks.
   if(waterOn&&span<=4800&&mesh.flowTiles?.()&&typeof forge!=='undefined'){
    forge.soilTiles?.((a,b)=>{
     if(Math.abs(a-x)>span*.5+8||Math.abs(b-y)>span*.4+8)return
     for(let i=a;i<a+8;i++)for(let j=b;j<b+8;j++){
      const d=mesh.waterDepth(i,j)
      if(!d&&Math.abs(mesh.soilChange(i,j))<.001)continue
      g.fillStyle=d>0?'#4fd6ff':'#988262'
      g.fillRect(u(i-.5),v(j+.5),scale+.34,scale+.34)
     }
    })
   }
   if(!s.body){
    const [a,b]=alpine.local(s)
    g.save();g.translate(u(a),v(b));g.rotate(s.yaw);g.fillStyle='#fff';g.fill(new Path2D('M0 -18L11 13L0 8L-11 13Z'));g.restore()
   }
   const boxes=[]
   function label(txt,a,b,col){
    const i=u(a),j=v(b)
    if(i<1||i>799||j<0||j>630)return
    g.font='600 23px Inter, sans-serif';const w=g.measureText(txt).width+20,l=Math.max(6,Math.min(794-w,i-w/2)),t=j<65?j+14:j-49
    g.fillStyle=col;g.beginPath();g.arc(i,j,6,0,7);g.fill()
    if(boxes.some(([p,q,r])=>l<p+r&&l+w>p&&Math.abs(t-q)<37))return
    boxes.push([l,t,w]);g.fillStyle='#071925eb';g.beginPath();g.roundRect(l,t,w,34,8);g.fill()
    g.fillStyle=col;g.fillText(txt,l+10,t+25)
   }
   label(name,tx,ty,'#ffcd7e')
   if(span<430000)for(const [n,a,b] of [...stops.slice(0,2),['Phoenix',-30510,15450],...stops.slice(2)])if(n!==name)label(n,a,b,n==='Phoenix'||n==='Gilbert'?'#f4f9ff':'#91e6ff')
   const bar=Math.pow(10,Math.floor(Math.log10(span/4)))
   g.fillStyle='#071925cf';g.fillRect(12,566,Math.max(128,bar*scale+28),56);g.fillStyle='#edf9ff';g.font='22px Inter,sans-serif';g.fillText(bar>=1000?bar/1000+' km':bar+' m',24,594);g.fillRect(24,605,bar*scale,4)
   $('geoLoc').textContent=name+'  ·  '+(HOME_LAT/RAD+ty/(R*RAD)).toFixed(4)+'°, '+(HOME_LON/RAD+tx/(R*RAD*Math.cos(HOME_LAT))).toFixed(4)+'°'
   if(target.length>3)$('geoLoc').textContent+=' · Inside Quartz caves · T for torch · Space rise / X dive'
   if(name.endsWith(' approach'))$('geoLoc').textContent+=' · Ship at 10.9 km · X to descend'
   if(name==='Lagoon shore')$('geoLoc').textContent+=' · G to lower ground · Cut a path to the water'
   if(name==='Gila overlook')$('geoLoc').textContent+=' · Ship at 18 km · Hold on · X to descend'
   if(name==='Thin roof')$('geoLoc').textContent+=' · Quartz fault · Use 7 and dig straight down'
   if(name==='Lava tubes'||name==='Quartz caves')$('geoLoc').textContent+=' · Walk north 8 m · T to light your torch'
   $('geoGo').textContent='Travel to '+name
   for(const [i,b] of Array.from($('geoStops').children).entries())b.setAttribute('aria-pressed',String(target===stops[i]))
  }
  function draw(){if(!dirty){dirty=true;requestAnimationFrame(redraw)}}
  function zoom(f){span=Math.max(1200,Math.min(35000000,span*f));draw()}
  for(const stop of stops){
   const b=document.createElement('button');b.textContent=stop[0]
   b.onclick=()=>{target=stop;x=stop[1];y=stop[2];span=stop[0]==='Lagoon shore'?1200:stop[0]==='Gila overlook'||stop[0].endsWith(' approach')?44000:stop===stops[0]?32000:stops.indexOf(stop)>=9?4200:20000;draw()}
   $('geoStops').append(b)
  }
  $('geoWater').onclick=()=>{
   waterOn=!waterOn;$('geoWater').textContent=waterOn?'Water ✓':'Water off'
   $('geoWater').setAttribute('aria-pressed',String(waterOn));draw()
  }
  $('geoHere').onclick=()=>{if(!s.body){[x,y]=alpine.local(s);span=19000;draw()}}
  $('geoHome').onclick=()=>{x=-21600;y=13700;span=108000;target=stops[0];draw()}
  $('openChart').onclick=()=>{openPanel('chartPanel');draw()}
  $('geoZoomIn').onclick=()=>zoom(.5);$('geoZoomOut').onclick=()=>zoom(2)
  canvas.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?1.32:.76)}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);gesture=[e.clientX,e.clientY,x,y]}
  canvas.onpointermove=e=>{if(gesture){const f=span/canvas.clientWidth;x=gesture[2]-(e.clientX-gesture[0])*f;y=gesture[3]+(e.clientY-gesture[1])*f;draw()}}
  canvas.onpointercancel=()=>gesture=null
  canvas.onpointerup=e=>{
   if(gesture&&Math.hypot(e.clientX-gesture[0],e.clientY-gesture[1])<6){
    const rect=canvas.getBoundingClientRect(),a=x+span*((e.clientX-rect.left)/rect.width-.5),b=y+span*(height/width)*(.5-(e.clientY-rect.top)/rect.height)
    target=stops.find(([n,u,v])=>Math.hypot(u-a,v-b)<span*.019)||['Map point',a,b]
    draw()
   }
   gesture=null
  }
  $('geoGo').onclick=()=>{
   if(s.homing||s.trip){notify('Finish the current flight first');return}
   const [name,a,b]=target
   if(target===stops[0])return visitReserve(0)
   const lat=HOME_LAT+b/R,lon=HOME_LON+a/(R*Math.cos(HOME_LAT))
   if(Math.abs(lat)>Math.PI*.5||Math.abs(lon)>Math.PI){$('geoLoc').textContent='Outside Earth · choose another point';return}
   if(name==='Gila overlook'||name.endsWith(' approach')){
    const q=initial(),alt=name==='Gila overlook'?18000:10900
    setGeo(q,lat,lon,0,alt)
    Object.assign(q,{hold:true,vel:[0,0,0],v:0,pitch:1.073,time:s.time,climate:s.climate,cover:s.cover,rain:s.rain,charge:s.charge,visited:true})
    pendingFlight=null;openPanel('');s=q;keys={};drag=null;firstPerson=false;joyX=joyY=0
    displays();notify(name+' · Holding at '+alt/1000+' km · X to descend')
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
   const pad={...q};if(underground)setGeo(pad,HOME_LAT-8/R,HOME_LON-131072/(R*Math.cos(HOME_LAT)),0,0);displace(pad,14.8,5.45);q.ship={lat:pad.lat,lon:pad.lon,yaw:0}
   Object.assign(q,{time:s.time,climate:s.climate,cover:s.cover,rain:s.rain,charge:s.charge,visited:true})
   pendingFlight=null;openPanel('');s=q;firstPerson=true;joyX=joyY=0;forge.settle(q);displays();notify(name==='Thin roof'?'Quartz fault · Shovel 7 · Dig with X':name+' · Earth')
  }
 }
 document.addEventListener(globalThis.worldVault?'perigeeready':'DOMContentLoaded',bind)
 return {load,attach,upload,waterShader,routeOffset,channels,stops,get enabled(){return enabled}}
})()
