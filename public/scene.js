// Local positions are measured in metres from the sub-camera point. Keeping
// the planet centre out of the projection matrix preserves near-ground detail.
// A built world has its own size, warmth, heights and woods, and no spot that
// keeps older ground as the Earth does around the village (built-world.js).
const ownLand=(()=>{
 const v=globalThis.builtWorld,f=n=>Number(n).toFixed(6)
 if(!v)return {R:'6371000.',warmth:'0.',lift:'1.',hills:'1.',near:'',woods:'',leaf:'clamp(woods*(.55+.22*belt),0.,1.)',lights:'1.',turns:'1.'}
 const lift=planetMaker.lifted(v),k='(.55+.22*belt)'
 return {R:f(R),warmth:f(v.warmth),lift:f(lift),hills:f(Math.min(lift,.6+.4*lift)),near:'return 1.;',woods:v.everywhere?'woods=1.;':'',
  leaf:v.trees>1?`mix(woods*${k},min(1.,woods*1.6),${f(v.trees-1)})`:`woods*${k}*${f(v.trees)}`,lights:'0.',turns:planetMaker.evergreen.includes(v.tree)?'.15':'1.'}
})()
const shaders = {
 common:`#version 300 es
 precision highp float;
 precision highp int;
 const float R=${ownLand.R}, PI=3.14159265359;
 // Degrees above the Earth, height of the land and of the hills on it.
 const float warmth=${ownLand.warmth},lift=${ownLand.lift},hills=${ownLand.hills};
 // 0 around the village, 1 where the land follows the maps of the whole planet.
 float country(vec2 p){${ownLand.near}return smoothstep(10500.,26500.,max(abs(p.x),abs(p.y)));}
 uniform vec4 world;
 uniform vec3 paint;
 uniform vec4 state; // altitude, lat, lon, simulation time
 uniform vec4 lens; // aspect, full sensor height at unit distance, near, far
 uniform mat3 basis, sky;
 uniform vec3 sun;
 vec2 deltaGeo(vec3 n){
  float sl=sin(state.y),cl=cos(state.y);
  float x=n.z*cl-n.y*sl,y=n.z*sl+n.y*cl;
  float a=length(vec2(x,n.x));
  float dl=atan(n.x,x);
  float dp=atan(y*cl-a*sl,a*cl+y*sl);
  vec2 close=vec2(n.x/max(.0001,cl),n.y);
  return mix(close,vec2(dl,dp),smoothstep(.00002,.0004,length(n.xy)));
 }
 uniform highp sampler2D earthColour;
 uniform float hasColour,hasCover;
 uniform highp sampler2D landSamples;
 uniform highp sampler2D worldMap, basin, rockMap, noiseMap, milky;
 uniform vec2 tile;
 uniform vec4 survey,detail32,detail8; // ground metres from patch centre, weight, actual eye reference
 uniform highp usampler2DArray reliefPatch;
 uniform vec4 regionalPages[3]; // chart delta, grid pitch, publication weight
 uniform highp sampler2DArray surfaceTint,uplands;
 uniform highp sampler2D coastWorld,coastBasin;
 // The two R8 masks are the actual ground physics masks, in texel-centre
 // coordinates. The regional chart has 4x longitude and 3x latitude scale.
 uniform highp sampler2D islandChart,valleys,channels;
${typeof earthChart==='undefined'?'float mountains(vec2 p,float h){return h;} uniform vec4 terrainTune; uniform highp sampler2DArray district; float reserveSupply(vec2 p){return 1.;} float formLight(vec4 h,vec3 s,float w){return 0.;} float terrainLight(vec2 p,float px,float d,vec3 s,float r){return 1.;} vec3 streamTint(float d,float g){return vec3(0.);} vec3 drainage(vec2 p,float s,bool v,vec2 dx,vec2 dy){return vec3(0.,9999.,0.);} vec3 drainage(vec2 p,float s,bool v){return vec3(0.,9999.,0.);} float valleyFloor(vec3 ch,float z){return z;} struct RockChart {vec3 a,b,c;vec4 weight;vec2 raw;}; RockChart rockChart(vec2 p){return RockChart(vec3(p,0.),vec3(p,0.),vec3(p,0.),vec4(0.,0.,0.,1.),p);} vec4 groundSlope(vec4 s,float r){return s;}':earthChart.waterShader}
 uniform float enhanced,airLayer;
 uniform vec4 snowState; // heat, holiday, active, sine of solar declination
 // Mirror climate::site using the regional grid already sampled for
 // terrain. Never bake weather into a retained geographic colour page.
 vec2 seasonalCover(float lat,float height,float wet,float holiday){
  float s=sin(lat),annual=29.+warmth-48.*s*s-.0065*max(0.,height);
  float temp=annual+snowState.x*s;
  float snow=(1.-smoothstep(-4.,5.,temp))*(.17+.83*smoothstep(.045,.54,wet));
  // The engine tests every ridge and hollow against this line. Seen from
  // orbit those hills are averaged away, so spread the line over the
  // 1.5 degrees that their 230 m of relief is worth.
  snow=max(snow,1.-smoothstep(-1.5,1.5,annual+17.5*abs(s)));
  // Match worldClimate.canopy. Use local daylight even with the
  // camera on the other side of the equator or the Sun pinned.
  float d=snowState.w;
  float hours=(24./PI)*acos(clamp(-s*d*inversesqrt(max(1e-12,(1.-s*s)*(1.-d*d))),-1.,1.));
  float stress=min(1.,.64*(1.-smoothstep(9.5,12.6,hours))+.55*(1.-smoothstep(2.,14.,temp)));
  float turning=${ownLand.turns}*.88*stress*smoothstep(.115,.48,wet)*(.34+.75*wet)*.55*(1.-smoothstep(400.,2200.,height));
  return snowState.z*vec2(max(snow,holiday*snowState.y*(1.-smoothstep(5.,12.,temp))),turning);
 }
 vec3 leafColour(vec3 soil,float turning){
  // Preserve shade and avoid tinting bare stone and bright ice.
  float cover=turning*smoothstep(-.07,.055,soil.g-soil.r)*(1.-smoothstep(.48,.75,soil.b));
  vec3 dry=vec3(.79,.46,.16)*clamp(.52+soil.g,.59,1.05);
  return sqrt(mix(soil*soil,dry*dry,cover));
 }
 uniform vec4 entryHeat;uniform vec2 shock;uniform float pod;
 float cloudOpacity(float h){
  float scatter=smoothstep(16000.,47000.,h)*(1.-smoothstep(98000.,220000.,h));
  return .89-scatter*.26*enhanced;
 }
 float districtWeight(vec2 p){${globalThis.builtWorld?'return 0.;':''}
  vec2 uv=(p+vec2(90112.,40960.))/131072.;
  vec2 edge=min(uv,1.-uv);
  return smoothstep(0.,5900.,min(edge.x,edge.y)*131072.)*smoothstep(6000.,10800.,max(abs(p.x-1800.)-1800.,abs(p.y)))*step(2.,float(textureSize(district,0).x));
 }
 vec3 districtTile(vec2 p,float lod){return textureLod(district,vec3((p+vec2(90112.,40960.))/131072.,0.),lod).rgb;}
 uniform vec4 chartOrigin; // metre frame, plus precision-preserving periodic origin
 float island(vec2 uv,bool regional){
  vec2 q=uv*vec2(6144.,regional?4096.:3072.);
  ivec2 cell=ivec2(floor(q/16.));
  ivec2 at=ivec2(cell.x*2,cell.y+(regional?192:0));
  int i=int(round(255.*texelFetch(islandChart,at,0).r))+
        int(round(255.*texelFetch(islandChart,at+ivec2(1,0),0).r))*256-1;
  if(i<0)return 0.;
  vec2 addr=vec2(i%42,i/42)*18.+vec2(1.,449.)+mod(q,16.);
  return textureLod(islandChart,addr/vec2(768.,1024.),0.).r;
 }
 // Fold the four cubic basis weights into pairs of linear taps.
 // Identical B-spline and shore bends to the WASM and worker samples.
 vec2 coastTaps(vec2 uv,vec2 size,out vec2 lo,out vec2 hi){
  vec2 p=uv*size-.5,t=fract(p),s=1.-t;
  vec2 a=s*s*s/6.,b=(4.-6.*t*t+3.*t*t*t)/6.;
  vec2 c=(4.-6.*s*s+3.*s*s*s)/6.,d=t*t*t/6.;
  lo=(floor(p)-.5+b/(a+b))/size;
  hi=(floor(p)+1.5+d/(c+d))/size;
  return c+d;
 }
 float roundCoast(highp sampler2D atlas,vec2 uv){
  vec2 lo,hi;
  vec2 f=coastTaps(uv,vec2(textureSize(atlas,0)),lo,hi);
  return mix(mix(textureLod(atlas,lo,0.).r,textureLod(atlas,vec2(hi.x,lo.y),0.).r,f.x),
    mix(textureLod(atlas,vec2(lo.x,hi.y),0.).r,textureLod(atlas,hi,0.).r,f.x),f.y);
 }
 float groundCover(vec2 geo,vec2 metres,float footprintM){
  if(world.x!=0.)return 1.;
  // geodetic coverage
  // coord and geoAt both locate the actual surface point on the sphere.
  // Never interpolate a UV with one relative to the moving home latitude.
  vec2 uv=vec2(fract(.5+geo.x/(2.*PI)),clamp(.5-geo.y/PI,.000001,.999999));
  vec2 r=(uv-vec2(148./360.,.1))*vec2(4.,3.);
  bool regional=all(greaterThan(r,vec2(.001)))&&all(lessThan(r,vec2(.999)));
  float texel=regional?6500.:19500.;
  float size=footprintM/texel;
  float average=0.;
  if(size>.28){
   float lod=log2(max(2.,size));
   average=regional?textureLod(coastBasin,r,lod).r:textureLod(coastWorld,uv,lod).r;
   if(size>=1.8)return average;
  }
  float v=regional?textureLod(coastBasin,r,0.).r:textureLod(coastWorld,uv,0.).r;
  if(v>0.&&v<1.){
   float b=regional?roundCoast(coastBasin,r):roundCoast(coastWorld,uv);
   v=mix(v,b,smoothstep(0.,58./255.,v)*smoothstep(0.,58./255.,1.-v));
  }
  if(v<.71)v=max(v,island(regional?r:uv,regional));
  if(v>65./255.&&v<196./255.){
   vec2 a=vec2(dot(uv,vec2(733.,-361.)),dot(uv,vec2(1591.,1793.)));
   v+=dot(sin(a*(2.*PI)),vec2(6.,1.5))/255.;
  }
  return mix(smoothstep(80./255.,181./255.,v),average,smoothstep(.28,1.8,size));
 }
 // Keep the XYZ survey registered as the projected footprint changes.
 vec4 reliefFetch(vec3 site,float layer,float lod){
  float centre=layer==0.?8.:2.;
  vec4 t=textureLod(uplands,vec3((site.xy+centre)/8192.,layer),lod);
  return layer==3.?groundSlope(t,site.z):t;
 }
 vec4 reliefBlend(RockChart r,float layer,float lod){
  vec4 w=r.weight;
  if(w.w>=1.)return reliefFetch(vec3(r.raw,0.),layer,lod);
  vec4 value=w.x*reliefFetch(r.a,layer,lod)+w.y*reliefFetch(r.b,layer,lod)+w.z*reliefFetch(r.c,layer,lod);
  if(w.w>0.)value+=w.w*reliefFetch(vec3(r.raw,0.),layer,lod);
  return value;
 }
 vec4 terrainMap(vec2 metres,float lod,bool paintColour){
  vec2 p=chartOrigin.xy+metres;
  vec2 m=min(p+vec2(6144.),vec2(10240.,6144.)-p);
  float w=smoothstep(30.,640.,min(m.x,m.y));
  vec4 a=vec4(0.);
  if(w<1.){
   RockChart sites=rockChart(p);
   if(paintColour)a=reliefBlend(sites,0.,lod);
   else{
    // A mean of samples 0,4,8,12 lives at 6 m, two metres
    // before the texel centre. The offset holds through all mip levels.
    vec4 h=reliefBlend(sites,1.,lod)*255.;
    float z=dot(h.rg,vec2(256.,1.))/32.-256.;
    // Keep a little of an unresolved ridge without raising the entire
    // tile, or changing its datum. Never extrapolate outside the range.
    float residual=(h.b+h.a)*2.5-256.-z;
    z+=clamp(residual,-35.,35.)*.18*smoothstep(0.,2.,lod)*(1.-smoothstep(4.,7.,lod));
    a.a=(z/5.+32.)/255.;
   }
  }
  if(w>0.)a=mix(a,textureLod(valleys,(p+vec2(6152.))/vec2(16384.,12288.),lod),w);
  float city=districtWeight(p);
  if(city>0.){
   vec3 info=districtTile(p,max(0.,lod-3.));
   float z=max(info.r*336.6,info.r*2040.-321.);
   vec3 desert=mix(vec3(.71,.574,.40),vec3(.47,.288,.19),smoothstep(15.,460.,z));
   desert=mix(desert,vec3(.215,.233,.25),min(.68,info.b*2.2));
   a=mix(a,vec4(desert,(z/5.+32.)/255.),city);
  }
  return a;
 }
 vec4 terrainMap(vec2 metres,float lod){return terrainMap(metres,lod,false);}
 // Local asset addresses are chart metres. The angular sea mask never
 // uses this conversion. It only maps the terrain grids back to physical ENU.
 vec2 chartStep(vec2 en){
  return en*vec2(.835711526/max(.175,cos(state.y)),1.);
 }
 // Resolve a finer grid only within the common area of neighbouring
 // pages. Storage origin is independent of the radial fade. Use the
 // same split diagonal as the surface mesh at every spatial frequency.
 vec2 gridHeight(vec2 metres,vec4 page,float pitchM,int layer,float spacing){
  if(page.z<=0.)return vec2(0.);
  vec2 pos=(page.xy+metres)/pitchM;
  float w=page.z*(1.-smoothstep(26.,44.,length(metres)/pitchM))
    *(1.-smoothstep(60.,63.,max(abs(pos.x),abs(pos.y))))
    *(1.-smoothstep(2.,6.,spacing/pitchM));
  if(w<=0.)return vec2(0.);
  vec2 q=pos+64.;
  ivec2 i=ivec2(floor(q));
  vec2 f=fract(q);
  float a=float(texelFetch(reliefPatch,ivec3(i,layer),0).r);
  float d=float(texelFetch(reliefPatch,ivec3(i+1,layer),0).r);
  ivec2 side=f.x>f.y?ivec2(1,0):ivec2(0,1);
  float b=float(texelFetch(reliefPatch,ivec3(i+side,layer),0).r);
  // Reserve the last 4096 codes for summits, in whole metres.
  a+=max(0.,a-61440.)*7.;b+=max(0.,b-61440.)*7.;d+=max(0.,d-61440.)*7.;
  float z=a+(b-a)*abs(f.x-f.y)+(d-a)*min(f.x,f.y);
  return vec2(z*.125-2048.,w);
 }
 vec3 gridTint(vec3 prev,vec2 metres,vec4 page,float pitchM,int layer,float pixel,float w){
  if(w<=0.)return prev;
  vec2 uv=((page.xy+metres)/pitchM+64.5)/128.;
  vec3 c=textureLod(surfaceTint,vec3(uv,float(layer)),clamp(log2(max(1.,pixel/pitchM)),0.,4.)).rgb;
  return mix(prev,c,w);
 }
 // Regional RGB is preweighted by land area, like the continental
 // survey. A pixel fully resolved here skips its wide-area filter.
 vec4 regionSample(vec2 metres,float pixel){
  vec4 sum=vec4(0.);
  for(int i=2;i>=0;i--){
   vec4 page=regionalPages[i];
   if(page.w<=0.)continue;
   vec2 p=(metres+page.xy)/page.z;
   // Tie the transition to the eye, independent of a page re-centre.
   float edge=(1.-smoothstep(28.,48.,length(metres)/page.z))*
     (1.-smoothstep(52.,59.,max(abs(p.x),abs(p.y))));
   if(edge<=0.)continue;
   vec3 uv=vec3((p+64.5)/128.,35.+float(i));
   float lod=clamp(log2(max(1.,pixel/page.z)),0.,4.);
   // Average the metre-scale grass and rock variation within the
   // larger cells while retaining the ridge and forest boundaries.
   vec4 a=textureLod(surfaceTint,uv,lod),mean=textureLod(surfaceTint,uv,lod+1.45);
   vec4 v=mix(a,mean,mix(.38,.73,smoothstep(256.,4096.,page.z)));
   float w=(1.-sum.a)*page.w*edge*smoothstep(.26,.91,v.a);
   sum+=vec4(v.rgb/max(.001,v.a),1.)*w;
   if(sum.a>=1.)break;
  }
  return sum;
 }
 vec2 mapUV(vec2 geo){
   return vec2(fract(geo.x/(2.*PI)+.5),clamp(.5-geo.y/PI,0.0001,.9999));
 }
 vec3 sampleGlobe(vec2 geo,float lod){
   if(world.x>.5){
    vec2 uv=mapUV(geo)+vec2(world.y*.123,world.y*.031);
    vec3 feature=textureLod(rockMap,uv*vec2(6.,3.),lod).rgb;
    return vec3(feature.b,1.,0.);
   }
   vec2 uv=mapUV(geo);
   vec2 reg=(uv-vec2(148./360.,18./180.))*vec2(4.,3.);
   vec2 edge=min(reg,1.-reg)*vec2(90.,60.);
   float w=smoothstep(0.,3.,min(edge.x,edge.y));
   return mix(textureLod(worldMap,uv,max(0.,lod-2.)).rgb,textureLod(basin,clamp(reg,.001,.999),lod).rgb,w);
 }
 // Analytical column through a finite cloud deck. Integrate front-to-back
 // in camera metres, with an explicit surface limit on each ray.
 uniform highp sampler2D vapor;
 uniform highp sampler2D airDepth;
 uniform float deckSamples,cloudTime,deckHeight;
 vec4 columnAt(float q,float row){
  return textureLod(airDepth,vec2((sqrt(clamp(q,0.,1.))*255.+.5)/256.,row),0.);
 }
 vec3 daylightAt(float mu){
  float day=smoothstep(-.095,.12,mu);
  return mix(vec3(.096,.154,.276),vec3(1.),day)+vec3(.34,.06,-.09)*exp(-abs(mu)*14.);
 }
 vec3 rayAir(vec3 base,vec3 d,vec4 path,float mu,float amt){
  float a=max(0.,dot(d,sun)),twilight=exp(-abs(mu)*12.);
  vec3 light=mix(vec3(.018,.036,.089),vec3(.69,.818,1.),smoothstep(-.126,.094,mu));
  light+=twilight*vec3(.91,.24,.033)*(.23+.92*pow(a,5.));
  light+=vec3(.63,.42,.175)*pow(a,36.)*smoothstep(-.14,.115,mu);
  return mix(base,base*path.rgb+light*(1.-path.rgb),amt);
 }
 // Near intersection for descending rays, far when inside the shell.
 float shell(float height,float dz,float h){
  float b=(R+h)*dz,c=(height-h)*(2.*R+height+h),disc=b*b+c;
  if(disc<0.)return -1.;
  float root=sqrt(disc);
  // Use the conjugate close to either interface to avoid cancellation.
  if(c>0.)return b>0.?c/(b+root):root-b;
  if(b>=0.)return -1.;
  return -c/(root-b);
 }
 // The regional sheet and the resolved cloud volume share the same deck.
 // Both fade over the same heights, independently of the diagnostic bands.
 vec2 geoAt(vec3 normal){
  float s=sin(state.y),c=cos(state.y);
  return vec2(state.z+atan(normal.x,normal.z*c-normal.y*s),asin(clamp(normal.z*s+normal.y*c,-1.,1.)));
 }
 vec3 banksAt(vec2 geo,float lod){
  return textureLod(vapor,mat2(71.,37.,-49.,91.)*(geo/(2.*PI)),max(0.,lod-1.45)).rgb;
 }
 float regionalWeight(float h){return smoothstep(10500.,56000.,h);}
 // The slant range of each cloud bank controls resolution. A bank on
 // the horizon can keep its orbital outline while we enter a nearer one.
 float bankWeight(vec3 ray,float h){
  if(h>=56000.)return 1.;
  if(h<=5700.)return 0.;
  float t=shell(3750.,ray.z,h);
  if(t<0.)return 0.;
  vec2 geo=geoAt(normalize(vec3(0.,0.,R+h)+ray*t))+vec2(-16.,-5.)*cloudTime/R;
  float range=t*(.86+.28*banksAt(geo,2.).r);
  return smoothstep(5700.,14500.,h)*smoothstep(8000.,43000.,range);
 }
 uniform vec4 weather; // cover bias, precipitation, electric activity, sun flash
 vec3 weatherPath(vec3 color,vec3 d,float farT){
  if(weather.x<-.95||(world.x>.5&&world.x!=11.))return color;
  float h=state.x;
  if(h>=380000.||(h>=10500.&&d.z>=0.))return color;
  float close=1.-smoothstep(40000.,380000.,h);
  if(world.x==0.){
   if(h>=56000.)return color;
   close=1.;
  }
  float rain=weather.y;
  vec2 wind=vec2(-16.,-5.)*cloudTime;
  vec2 speed=d.xy/vec2(max(.12,cos(state.y)),1.);
  vec2 here=(state.zy*R+wind)/96000.;
  float start=(h>=1800.&&h<=5700.)?0.:shell(h>5700.?5700.:1800.,d.z,h);
  float last;
  if(h>5700.||(h>=1800.&&d.z<0.))last=shell(1800.,d.z,h);
  else last=h==5700.?0.:shell(5700.,d.z,h);
  // A grazing ray can miss the inner deck completely and leave via
  // the far side of the outer shell. Keep that path through the cloud.
  if(start>=0.&&h>=1800.&&last<0.){
   float b=(R+h)*d.z;
   last=sqrt(max(0.,b*b+(5700.-h)*(2.*R+5700.+h)))-b;
  }
  float end=start<0.?-1.:min(min(farT,530000.),last);
  float slope=d.z+.5*(start+end)*(1.-d.z*d.z)/(R+h);
  // Rays looking away from the planet can have two negative roots,
  // both behind the eye. A sentinel end of -1 is still greater than
  // those roots. Never sample the deck or take log2 at negative range.
  if(start>=0.&&end>start){
   // Wide synoptic formations are carried down from the orbital map.
   float middle=(start+end)*.5;
   // Weather coordinates wrap independently of the rectangular ground
   // mosaic. Shear and height come from a slower, rotated synoptic field.
   mat2 rotate=mat2(.819,.574,-.574,.819);
   vec2 uvMid=here+speed*(middle/96000.);
   vec3 frontMap=textureLod(vapor,rotate*uvMid*.273+vec2(.18,.71),3.4).rgb;
   vec2 flatGeo=state.zy+speed*middle/R;
   vec2 spherical=middle>16000.?geoAt(normalize(vec3(0.,0.,R+h)+d*middle)):flatGeo;
   spherical.x+=2.*PI*round((flatGeo.x-spherical.x)/(2.*PI));
   vec2 weatherGeo=mix(flatGeo,spherical,smoothstep(16000.,62000.,middle))+wind/R;
   float rayFoot=middle*lens.y/max(deckHeight,1.)/max(.18,abs(slope));
   float synoptic=sampleGlobe(weatherGeo,log2(max(1.,rayFoot/12000.))).r;
   // A large offset evaluated at the ray midpoint drags the nearer
   // samples into radial streaks. Limit it and shade the whole column
   // with the same small billows used on the regional sheet.
   vec2 warp=(frontMap.rb-.5)*.028;
   float stratus=smoothstep(.35,.74,frontMap.b);
   float fade=close*(1.-smoothstep(170000.,530000.,middle));
   float side=smoothstep(-.7,.65,-d.z);
   float scatter=pow(max(0.,dot(d,sun)),8.);
   vec3 sum=vec3(0.);
   float trans=1.;

   float len=end-start;
   // The deck gets thinner in screen space with distance. Collapse the
   // sample spread smoothly at range while retaining the same weather.
   float spread=1.-smoothstep(11000.,125000.,middle);
   // Shallow rays cross many texels per pixel. Filter the far deck
   // before the density threshold, especially at reduced resolution.
   // Approximate metres per pixel on the deck, including grazing rays.
   float footprint=clamp(log2(max(1.,middle*lens.y/(62.5*max(1.,deckHeight)*(.14+abs(slope))))),0.,6.);
   float horizon=smoothstep(70000.,205000.,middle);
   // The footprint changes, the weather doesn't. Keep the same front,
   // moving at 16/5 m per second, even when flying through individual cells.
   vec3 banks=banksAt(weatherGeo,footprint);
   vec3 billow=textureLod(vapor,mat2(311.,-93.,121.,369.)*(weatherGeo/(2.*PI))+.14*(banks.rb-.5),footprint).rgb;
   float mass=.69*synoptic+.31*banks.r+.31*(billow.r-.5);
   float cover=mass+.56*weather.x;
   float bias=.54*(cover-.37)+.36*weather.x+.24*(billow.r-.5);
   fade*=smoothstep(.018,.54,cover+.04);
   // A partial path grazes a cloud edge instead of filling the screen.
   fade*=smoothstep(0.,180.,len);
   // When the depth spread contracts to zero the samples are
   // identical. Fold them into one evaluation of Beer-Lambert opacity.
   float slices=spread==0.?1.:deckSamples;
   float sheet=smoothstep(8300.,49000.,middle*(.86+.28*banks.r));
   float opticalStep=min(2.1,len*.000182)*mix(4.65,6.,rain)/slices*mix(cloudOpacity(h)/.93,1.,rain);
   for(int i=0;i<6;i++){
    if(float(i)>=slices||sheet>=1.||fade<=0.)break;
    float k=(float(i)+.5)/slices;
    float t=mix(middle,start+k*len,spread);
    float z=clamp((h+t*(d.z+.5*t*(1.-d.z*d.z)/(R+h))-1800.)/3900.,0.,1.);
    vec2 raw=here+speed*(t/96000.);
    vec2 uv=raw+warp+vec2(.029,-.011)*(z-.5);
    vec3 plume=textureLod(vapor,rotate*raw*vec2(1.08,.96)+warp*.45,footprint+.4).rgb;
    vec3 front=textureLod(vapor,uv,footprint).rgb;
    float curls=textureLod(vapor,uv*5.+vec2(.08*z,.025*z+cloudTime*.00032),footprint+1.2).b;
    float shape=mix(front.r,plume.r,.23+.38*stratus)+bias+.24*(curls-.48)+.14*(front.b-.5);
    shape+=.09*(frontMap.g-.5);
    float tower=smoothstep(.26,.78,plume.b+.32*(frontMap.r-.5));
    float center=mix(.35+.24*tower,.63,stratus)+.12*(front.b-.5);
    float edge=abs(z-center)*mix(1.62-.94*tower,1.92,stratus);
    shape+=.24*(curls-.48)*(z+.22)+.19*(tower-.5);
    float density=smoothstep(.39-.12*horizon,.71+.12*horizon,shape-.98*edge*edge)*smoothstep(0.,.11,min(z,1.-z));
    if(density<.002)continue;
    float opacity=1.-exp(-opticalStep*density);
    float lit=clamp(mix(front.g,plume.g,.35)*.42+.27*billow.g+.26*z+.18*curls+.09*side,0.,1.);
    float blocker=textureLod(vapor,uv+sun.xy*.021,footprint+.65).r;
    float occlusion=smoothstep(.34,.79,blocker+bias)*(1.-z);
    lit=clamp(lit+.18*(front.r-blocker)+.04*z-.32*occlusion,.07,.98);
    vec3 cloud=mix(vec3(.33,.438,.583),vec3(1.,.988,.963),lit);
    cloud+=vec3(.31,.24,.165)*scatter*(1.-density)*(1.-occlusion);
    cloud+=vec3(.3,.19,.085)*scatter*(1.2-lit);
    cloud*=1.-rain*(.53-.31*z);
    cloud+=weather.w*.54;
    sum+=trans*opacity*cloud;
    trans*=1.-opacity;
    if(trans<.006)break;
   }
   float haze=1.-exp(-min(56000.,middle)*(.000003+.000024*exp(-h/4600.)));
   sum=mix(sum,vec3(.69,.795,.917)*(1.-trans)*(1.-.41*rain),haze);
   float mu=dot(normalize(vec3(0.,0.,R+h)+d*middle),sun);
   sum*=daylightAt(mu+.026);
   vec3 resolved=color*trans+sum;
   // Conserve the projected outline of the bank while the thin cloud
   // layer is subpixel. Expose the individual towers only as they resolve.
   if(sheet>0.){
    float light=clamp(.32+.46*billow.g+.22*banks.g+.15*billow.r,0.,1.);
    vec3 top=mix(vec3(.38,.506,.68),vec3(1.,.997,.987),light);
    top=mix(top,vec3(.69,.795,.917),haze)*daylightAt(mu+.026)*(1.-.39*rain);
    resolved=mix(resolved,mix(color,top,mix(cloudOpacity(h),.93,rain)*smoothstep(.14,.88,cover)),sheet);
   }
   float inside=smoothstep(1800.,2550.,h)*(1.-smoothstep(4770.,5700.,h));
   resolved=mix(resolved,vec3(.835,.9,.964)*daylightAt(mu+.026)*(1.-.34*rain),inside*.42*(1.-trans));
   color=mix(color,resolved,fade);
  }
  float mist=rain*(1.-smoothstep(1700.,5500.,h));
  color=mix(color,vec3(.32,.402,.5)*daylightAt(sun.z)+weather.w*.35,mist*(.61+.39*smoothstep(.1,.6,-d.z))*(1.-exp(-farT*.00056)));
  return color;
 }
 vec4 project(vec3 p){
   return vec4(p.xy*vec2(2./lens.x,2.)/lens.y,
     ((lens.w+lens.z)*p.z-2.*lens.w*lens.z)/(lens.w-lens.z),p.z);
 }
 `,
 titanVS:`
 layout(location=0) in vec3 vertex;
 layout(location=1) in vec4 tint;
 out vec3 point,metalTint;
 // Drifting cloud and dust are soft only in the surface view. Here they
 // would be solid balls, so they stay out of the picture.
 void main(){point=vertex;metalTint=tint.rgb;gl_Position=tint.a<.045?vec4(2.,2.,2.,1.):project(vertex);}
 `,
 // The soft shade a Titan throws on the globe.
 shadeVS:`
 uniform vec3 at;uniform mat3 turn;out vec2 spot;
 void main(){spot=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;gl_Position=project(at+turn*vec3(spot,0.));}
 `,
 shadeFS:`
 in vec2 spot;uniform vec2 veil;out vec4 frag;
 void main(){float r=1.-dot(spot,spot);if(r<=0.)discard;frag=vec4(vec3(.02,.03,.06),r*r*veil.x);}
 `,
 // One Titan on the globe, in metres around its own feet.
 giantVS:`
 layout(location=0) in vec3 vertex;
 layout(location=1) in vec4 tint;
 uniform mat3 turn;uniform vec3 at;
 out vec3 point,metalTint;out float glow;
 void main(){point=turn*vertex+at;metalTint=tint.rgb;glow=abs(tint.a-.251)<.01?1.:0.; // jewels and lamps
  gl_Position=tint.a<.045?vec4(2.,2.,2.,1.):project(point);}
 `,
 giantFS:`
 in vec3 point,metalTint;
 in float glow;
 uniform vec3 veil; // how much air is in front of it, how bright it is, and how much of it shows
 out vec4 frag;
 void main(){
  vec3 color=metalTint*mix(mix(vec3(.25,.34,.50),vec3(.91,.87,.80),veil.y),vec3(1.2),glow);
  frag=vec4(mix(color,vec3(.50,.66,.84)*mix(.05,1.,veil.y),veil.x*(1.-.6*glow)),veil.z);
 }
 `,
 titanFS:`
 in vec3 point,metalTint;
 out vec4 frag;
 void main(){
  float distanceM=length(point);
  vec3 color=metalTint*mix(vec3(.21,.30,.47),vec3(1.),smoothstep(-.096,.122,sun.z));
  color=weatherPath(color,basis*normalize(point),distanceM);
  frag=vec4(color,1.);
 }
 `,
 skyVS:`
 out vec3 ray;
 void main(){
  vec2 pos=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;
  ray=vec3(pos*vec2(lens.x,1.)*lens.y*.5,1.);
  gl_Position=vec4(pos,1.,1.);
 }`,
 skyFS:`
 in vec3 ray; out vec4 frag;
 void main(){
  vec3 d=normalize(basis*ray),st=normalize(sky*ray);
  float h=state.x;
  float limb=sqrt(h*(2.*R+h))/(R+h);
  float above=d.z+limb;
  float air=1.-exp(-4.15*exp(-h/10200.)/max(.16,sqrt(max(.0,above))));
  vec2 uv=vec2(atan(st.x,st.y)/(2.*PI)+.5,.5-(asin(st.z)+.39)/2.79253);
  // Fade the seam and the poles where right ascension is undefined.
  float border=smoothstep(0.,.075,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
  vec3 stars=mix(vec3(.014,.022,.052),textureLod(milky,uv,0.).rgb,border);
  stars=vec3(.005,.011,.026)+max(vec3(0.),stars-vec3(.017,.019,.03))*.72;
  float elev=clamp(above,0.,1.);
  vec3 skyTint=mix(vec3(.76,.855,.953),vec3(.046,.24,.51),pow(elev,.51));
  float rim=exp(-max(0.,above)*95.*max(1.,h/4000000.));
  if(world.x==1.||world.x==3.)air*=.05;
  if(world.x>0.&&world.x!=11.)skyTint=mix(skyTint,paint,.57);
  float daylight=smoothstep(-.17,.24,sun.z);
  skyTint=mix(vec3(.03,.065,.155),skyTint,daylight);
  skyTint+=vec3(.62,.21,.056)*exp(-abs(sun.z)*9.-elev*5.)*(.2+.8*max(dot(sun,d),0.));
  vec3 c=mix(stars,skyTint,air)+stars*(1.-daylight)*air*.47;
  // Only illuminated gas scatters at the tangent. Do not outline rock.
  vec3 normal=normalize(vec3(0.,0.,1.)+d*limb);
  float glowSide=smoothstep(-.06,.55,dot(normal,sun));
  float density=world.x==1.||world.x==3.?0.:world.x==2.?.09:.22;
  c+=(1.-air)*mix(paint,vec3(.72,.83,1.),.34)*density*rim*rim*glowSide;
  float glow=pow(max(0.,dot(d,sun)),12.);
  c+=air*vec3(.28,.155,.057)*glow;
  if(world.x==0.){
   vec4 path=columnAt(above*.5*pow(1.+h/R,2.),.75);
   float mu=dot(normalize(vec3(0.,0.,1.)+d*path.a),sun);
   vec3 high=rayAir(stars,d,path,mu,1.);
   c=mix(c,high,smoothstep(1500.,24500.,h));
   float low=(1.-smoothstep(1480.,5800.,h))*(1.-smoothstep(.004,.155,d.z));
   vec3 rimColor=mix(vec3(.188,.251,.365),vec3(.757,.851,.918),smoothstep(-.096,.122,sun.z));
   rimColor+=vec3(.51,.19,.031)*(1.-smoothstep(0.,.157,abs(sun.z)));
   c=mix(c,rimColor,low);
   float disc=1.-smoothstep(.00425,.0058,length(d-sun));
   c+=disc*vec3(1.14,1.04,.91)*(.26+.74*path.rgb);
  }
  if(world.x==9.)c=stars+paint*(1.3*exp(-abs(above)*16.*max(1.,h/6000000.))+.12*exp(-abs(above)*4.*max(1.,h/6000000.)));
  float resolved=world.x==0.?1.-regionalWeight(h):1.;
  if(resolved>0.)c=mix(c,weatherPath(c,d,600000.),resolved);
  frag=vec4(c,1.);
 }`,
 earthVS:`
 layout(location=0)in vec3 disk; // azimuth unit vector, normalized ring
 out vec3 local;
 out vec2 coord;
 out vec2 offset;
 out vec3 radial;
 out vec3 terrainSample;
 out vec2 chartDelta;
 out float valleyZ;
 out vec2 reliefSlope, floodplain;
 // The difference of two geodetic coordinates, evaluated in the tangent
 // frame to retain the fractional texel when the camera is metres away.
 float elevation(vec2 point){
  int mask=textureSize(rockMap,0).x-1;
  vec2 q=point*(float(mask+1)/163840.)-.5,t=fract(q);ivec2 i=ivec2(floor(q));
  float a=texelFetch(rockMap,i&mask,0).r,b=texelFetch(rockMap,(i+ivec2(1,0))&mask,0).r;
  float c=texelFetch(rockMap,(i+ivec2(0,1))&mask,0).r,d=texelFetch(rockMap,(i+1)&mask,0).r;
  return mix(mix(a,b,t.x),mix(c,d,t.x),t.y);
 }
 // The coarse elevation and water budget are the same samples the
 // surface engine uses. Preserve the original residual detail on slopes.
 // Same lattice, interpolation and wavelengths as uplandsAt in earth.cpp.
 float rangeSeed(ivec2 p){
  uint n=uint(p.x)*0x63641363u+uint(p.y)*0x9e3779b1u;
  n^=n>>16;n*=0x7feb352du;n^=n>>15;n*=0x846ca68bu;n^=n>>16;
  return float(n)/4294967296.;
 }
 float rangeNoise(vec2 p){
  ivec2 i=ivec2(floor(p));vec2 u=smoothstep(0.,1.,fract(p));
  return mix(mix(rangeSeed(i),rangeSeed(i+ivec2(1,0)),u.x),
             mix(rangeSeed(i+ivec2(0,1)),rangeSeed(i+1),u.x),u.y);
 }
 float uplandsAt(vec2 p,float h){
  float hill=smoothstep(45.,540.,h),alpine=smoothstep(480.,2500.,h);
  if(hill<=0.)return 0.;
  float a=rangeNoise(p/2816.),b=rangeNoise(mat2(.8,.6,-.6,.8)*p/960.);
  float crown=smoothstep(.17,.88,.72*a+.28*b);
  float mouth=max(min(abs(p.x+98304.),abs(p.x+131072.)),abs(p.y-2112.)-2112.);
  float weight=smoothstep(10500.,16500.,max(abs(p.x),abs(p.y)))*smoothstep(900.,3300.,mouth);
  return weight*hill*((54.+329.*alpine)*crown+(22.+45.*alpine)*b);
 }
 float watershedHeight(vec2 p,vec2 geo,float raw,float soil){
  float w=country(p)*(1.-districtWeight(p));
  if(w>0.){
   float h=textureLod(channels,mapUV(geo),0.).b*255.;
   h=h*h/7.;
   raw=mix(raw,(lift*.165*h+hills*uplandsAt(p,h))*soil+raw*(hills*(.14+.65*smoothstep(50.,1550.,h))),w);
  }
  return mountains(p,raw)*(1.+terrainTune.x);
 }
 float heightAt(vec2 at,vec2 uv,float land,float lod){
  float m=textureLod(rockMap,at/163840.,max(0.,lod)).r;
  if(lod<1.)m=mix(elevation(at),m,smoothstep(0.,1.,lod));
  m*=945.;
  m+=textureLod(noiseMap,at*(.45/2048.),max(0.,lod+1.)).r*7.;
  return m*land;
 }
 void main(){
  float h=state.x;
  float extent=R*(acos(R/(R+h))+.039);
  float start=max(28.,h*mix(.26,.54,smoothstep(8000.,36000.,h)));
  float arc=start*(exp(disk.z*log(1.+extent/start))-1.);
  float angle=arc/R;
  radial=vec3(disk.xy*sin(angle),cos(angle));
  vec2 dg=deltaGeo(radial);
  coord=state.zy+dg;
  offset=tile+dg*R;
  // Keep shading, height and channel samples locked to the same address.
  // Near the eye match the tangent plane of the walking renderer. Correct
  // curvature by distance along the ground, independent of flight altitude.
  chartDelta=mix(chartStep(radial.xy*R),dg*vec2(.835711526,1.)*R,smoothstep(5000.,22000.,arc));
  valleyZ=0.;
  reliefSlope=vec2(0.);
  floodplain=vec2(0.);
  float ht=0.,ground=0.;
  terrainSample=vec3(0.);
  if(state.x<550000.){
  float shore=groundCover(coord,radial.xy*R,0.);
  float amplitude=1.-smoothstep(120000.,550000.,h);
  float eyeSoil=groundCover(state.zy,vec2(0.),0.);
  if(world.x==0.&&textureSize(district,0).x>1){
   vec2 point=chartOrigin.xy+chartDelta;
   // Filter the uncut height first. Filtering across carved banks instead
   // would raise the channel at coarse levels. Survey grids include
   // the channel, so keep the analytic bank where a grid undersamples it.
   float spacing=max(arc*.01636,(start+arc)*log(1.+extent/start)/160.);
   float pixel=length(vec2(h,arc))*lens.y/max(deckHeight,1.);
   spacing=max(spacing,pixel);
   float lod=log2(max(1.,spacing/16.));
   if(shore>0.){
    float z=(terrainMap(chartDelta,lod).a*255.-32.)*5.;
    vec3 ch=drainage(point,1.,true);
    float rawHeight=watershedHeight(point,coord,z,1.);
    ht=valleyFloor(ch,rawHeight)*shore;
    valleyZ=ht;
    // Carry the actual width of the valley and the removed overburden
    // through the same triangles as terrain, including subpixel rivers.
    float weight=(1.-smoothstep(0.,max(1.,ch.z),ch.y))*smoothstep(.68,1.,shore);
    if(ch.z==850.)weight*=.28;
    floodplain=vec2(weight,weight*clamp((rawHeight-ht)/220.,0.,1.));
    // Light a filtered patch of actual valley wall. A single face normal
    // would show the spokes of the orbital grid. Sample across the bank
    // only where the local section can actually influence the slope.
    float nearSlope=.62*(1.-smoothstep(3500.,16600.,length(vec2(h,arc))));
    float valleyLight=1.-smoothstep(680.,1950.,ch.y);
    if(h<62000.&&max(nearSlope,valleyLight)>.001){
     float stepM=clamp(spacing*.93,64.,760.);
     vec2 e=vec2(stepM,0.);
     vec2 dz=vec2(terrainMap(chartDelta+e,lod).a,terrainMap(chartDelta+e.yx,lod).a);
     dz=(dz*255.-32.)*5.;
     dz.x=watershedHeight(point+e,coord+e/R,dz.x,1.);
     dz.y=watershedHeight(point+e.yx,coord+e.yx/R,dz.y,1.);
     if(ch.y<ch.z){
      dz.x=valleyFloor(drainage(point+e,1.,true),dz.x);
      dz.y=valleyFloor(drainage(point+e.yx,1.,true),dz.y);
     }
     reliefSlope=clamp((dz-ht/max(.001,shore))/stepM,vec2(-1.3),vec2(1.3))*
        smoothstep(.58,1.,shore)*max(nearSlope,valleyLight)*(1.-smoothstep(26000.,62000.,h));
    }
    if(survey.z>0.){
     vec2 a=gridHeight(chartDelta,survey,128.,0,spacing);
     vec2 b=gridHeight(chartDelta,detail32,32.,1,spacing);
     vec2 c=gridHeight(chartDelta,detail8,8.,2,spacing);
     // Fade a coarse residual out again where the filtered four-metre
     // field resolves more detail. Leave the finest nested page intact.
     vec3 w=vec3(a.y,b.y,c.y)*smoothstep(vec3(0.),vec3(160.,40.,10.),vec3(ch.y));
     w.x*=mix(.24,1.,smoothstep(19.,105.,spacing));
     w.y*=mix(.72,1.,smoothstep(8.,24.,spacing));
     terrainSample=w*smoothstep(.18,.96,shore);
     ht=mix(mix(mix(ht,a.x,terrainSample.x),b.x,terrainSample.y),c.x,terrainSample.z);
     valleyZ=ht;
    }
    ht*=amplitude;
   }
   if(h<24000.&&eyeSoil>0.){
    float z0=(terrainMap(vec2(0.),0.).a*255.-32.)*5.;
    ground=valleyFloor(drainage(chartOrigin.xy,1.,true),watershedHeight(chartOrigin.xy,state.zy,z0,1.))*eyeSoil;
    ground=mix(ground,survey.w,survey.z)*(1.-smoothstep(5500.,24000.,h));
   }
  }else{
   float lod=max(0.,log2(max(1.,arc/4400.)));
   // From low over the Moon the land all around is the one the engine draws,
   // with swells of some 100 m. What shows behind it must not tower over it.
   float calm=world.x==1.?mix(.1,1.,smoothstep(3000.,40000.,h)):1.;
   ht=heightAt(offset,coord,shore,lod)*amplitude*calm;
   ground=heightAt(tile,state.zy,eyeSoil,0.)*amplitude*calm;
   if(world.x==0.){
    ground*=1.-smoothstep(5500.,24000.,h);
    if(survey.z>0.)ground=mix(ground,survey.w,survey.z);
   }
  }
  ht=mix(ground,ht,max(smoothstep(25.,106.,h),smoothstep(34.,112.,arc)));
  }
  float drop=sin(.5*angle);
  local=vec3(radial.xy*(R+ht),ht-h-ground-2.*(R+ht)*drop*drop);
  gl_Position=project(transpose(basis)*local);
 }`,
 earthFS:`
 uniform float footprint;
 uniform int changedCount;
 uniform vec4 changed[32]; // centre, inverse diameter, persistent atlas slot
 // Use the actual ground intersection. New sea inherits the same glint,
 // clouds and optical depth as the adjoining natural shoreline.
 vec4 changedSurface(vec2 point,float px){
  vec4 best=vec4(0.);
  for(int i=0;i<changedCount;i++){
   vec2 d=point-changed[i].xy;
   float period=2.*PI*R*(world.x==0.?.835711526:1.);
   d.x-=period*round(d.x/period);
   vec2 uv=d*changed[i].z+.5;
   if(any(greaterThan(abs(uv-.5),vec2(.5))))continue;
   // Magnified flood pages use the same bank reconstruction as the
   // world coastline. Interpolate coverage and premultiplied tint
   // together, then unpremultiply once after choosing the best page.
   vec2 address=(uv+vec2(.5))*.5;
   float layer=changed[i].w,width=px*64.*changed[i].z;
   vec4 sampleBed;
   if(width<1.){
    vec2 lo,hi;
    vec2 f=coastTaps(address,vec2(128.),lo,hi);
    sampleBed=mix(mix(textureLod(surfaceTint,vec3(lo,layer),0.),
                     textureLod(surfaceTint,vec3(hi.x,lo.y,layer),0.),f.x),
                  mix(textureLod(surfaceTint,vec3(lo.x,hi.y,layer),0.),
                     textureLod(surfaceTint,vec3(hi,layer),0.),f.x),f.y);
   }
   if(width>.5){
    vec4 base=textureLod(surfaceTint,vec3(address,layer),clamp(log2(width),0.,6.));
    sampleBed=width>=1.?base:mix(sampleBed,base,smoothstep(.5,1.,width));
   }
   // Another tile can contain the centre of a pixel on this tile's rim.
   if(sampleBed.a>best.a)best=sampleBed;
   if(best.a>.999)break;
  }
  return best.a>.001?vec4(best.rgb/best.a,best.a):vec4(0.);
 }
 in vec3 local;
 in vec2 coord,offset;
 in vec3 radial;
 in vec3 terrainSample;
 in vec2 chartDelta;
 in float valleyZ;
 in vec2 reliefSlope, floodplain;
 out vec4 frag;
 // Sample a wind-advected spherical layer between the orbital atlas and
 // the close cloud marcher. Filter by ground footprint before thresholding.
 vec3 regionalSky(vec3 base,vec3 v,vec2 geo,float scale,float mapLod,float day){
  float h=state.x;
  float t=shell(3750.,-v.z,h);
  vec2 flow=vec2(-16.,-5.)*cloudTime/R;
  vec2 cloudGeo=geoAt(normalize(vec3(0.,0.,R+h)-v*t))+flow;
  float cover=sampleGlobe(cloudGeo,mapLod).r;
  float lod=clamp(log2(max(1.,scale*R/110.)),0.,7.);
  // Integer longitude periods keep the field continuous at the date line.
  vec2 uv=cloudGeo/(2.*PI);
  vec3 banks=banksAt(cloudGeo,lod);
  vec3 billow=textureLod(vapor,mat2(311.,-93.,121.,369.)*uv+.14*(banks.rb-.5),lod).rgb;
  float mass=.69*cover+.31*banks.r+.31*(billow.r-.5);
  // From far out a cloud bank is a few pixels wide and its billows average to
  // one flat grey. Let thickness and the side turned to the sun shape it there.
  float wide=smoothstep(90000.,900000.,h);
  float mask=smoothstep(.195+.03*wide,.88-.16*wide,mass+weather.x*.56);
  float light=clamp(.32+.46*billow.g+.22*banks.g+.15*billow.r,0.,1.);
  // Ground cloud shadows use the displaced sub-solar point, not the camera.
  vec2 shadow=geo+flow+sun.xy*3750./(R*max(.18,sun.z)*vec2(max(.13,cos(geo.y)),1.));
  // The real shadow is narrower than a pixel from orbit. Keep it two wide.
  vec2 aside=sun.xy/max(.05,length(sun.xy))*scale*2.2/vec2(max(.13,cos(geo.y)),1.);
  shadow=mix(shadow,geo+flow+aside,wide);
  float shade=sampleGlobe(shadow,mapLod).r;
  light=mix(light,clamp(.30+.62*cover+.75*(cover-shade)+.35*(billow.g-.5),0.,1.),wide);
  vec3 cloud=mix(vec3(.38,.506,.68),vec3(1.,.997,.987),light);
  cloud*=mix(vec3(.09,.15,.27),vec3(1.),day)*(1.-.39*weather.y);
  vec3 shaded=base*(1.-(.24+.16*wide)*day*smoothstep(.16,.83,shade+weather.x*.56));
  vec3 layer=mix(shaded,cloud,mask*mix(cloudOpacity(h),.93,weather.y));
  return layer;
 }
${typeof regolith==='undefined'?'':regolith.shader}
 uniform float lunarHidden;
 void main(){
  vec3 n=normalize(radial),v=normalize(-local);
  float facing=max(0.,dot(n,v));
  float distanceM=length(local);
  vec2 geo=coord;
  // Keep one spherical projection across the entire orbital approach.
  // Only use interpolated coordinates for sub-texel precision up close.
  if((world.x==0.||world.x==1.)&&state.x>8000.){
   vec2 delta=geoAt(n)-coord;
   delta.x-=2.*PI*round(delta.x/(2.*PI));
   geo=coord+delta*smoothstep(8000.,36000.,state.x);
  }
  vec2 pdx=dFdx(chartDelta),pdy=dFdy(chartDelta);
  vec2 gx=dFdx(geo),gy=dFdy(geo);
  gx.x-=2.*PI*round(gx.x/(2.*PI));gy.x-=2.*PI*round(gy.x/(2.*PI));
  // Equirectangular UV derivatives grow as sec(latitude). Filter local
  // materials using their actual ground footprint, even near the poles.
  vec2 metric=vec2(max(.012,cos(geo.y)),1.);
  float mapScale=max(length(gx*metric),length(gy*metric));
  float mapLod=max(0.,log2(max(.000001,max(length(gx),length(gy)))*3500.));
  vec3 map=sampleGlobe(geo,mapLod);
  if(world.x==9.){
   vec2 uv=mapUV(coord)*vec2(13.,6.5)+vec2(state.w*.004,world.y);
   float cell=textureLod(vapor,uv,1.).r;
   float fire=textureLod(noiseMap,uv*2.+cell*.15,1.).r;
   float hot=smoothstep(.18,.85,cell*.65+fire*.62);
   frag=vec4(mix(paint*.78,vec3(1.45,1.17,.93),hot)+.19*(1.-facing),1.);return;
  }
  // Other planets use an equatorial metre chart, including on the globe.
  if(world.x!=0.&&changedCount>0){
   vec4 edit=changedSurface(geo*R,mapScale*R);
   if(edit.a>0.){
    frag=vec4(edit.rgb*(.46+.58*sqrt(max(0.,dot(n,sun)))),1.);
    return;
   }
  }
  if(world.x>=5.&&world.x<=8.){
   vec2 uv=mapUV(coord)*vec2(3.,10.)+vec2(state.w*.003,world.y);
   float var=textureLod(vapor,uv,1.5).r;
   float band=sin(147.*coord.y+var*3.)*.17+sin(65.*coord.y+var)*.12;
   float sunlight=dot(n,sun);
   float light=.13+.32*smoothstep(-.16,.29,sunlight)+.72*sqrt(max(0.,sunlight));
   frag=vec4(mix(paint,vec3(.98,.94,.85),.25+band+.18*var)*light*(.73+.27*facing),1.);return;
  }
  if(world.x==1.){
   // Airless rock. Do not run this through the Earth clouds, snow,
   // atmospheric scattering or the generic planet colour remapping.
   vec2 uv=mapUV(geo),scale=vec2(.5,-1.)/PI;
   float lunar=hasColour>.5?textureGrad(earthColour,uv,gx*scale,gy*scale).r:.54;
   float mu=dot(n,sun),day=smoothstep(-.042,.07,mu);
   // Seas are cool basalt and highlands warm dust. Open up the contrast
   // between them, which the survey records rather flat.
   lunar=clamp(.5+(lunar-.5)*1.34,.02,1.1);
   float sea=1.-smoothstep(.3,.62,lunar);
   float phase=.04+day*(.62+.48*sqrt(max(0.,mu)));
   // World-locked smaller scales take over as individual map pixels
   // become visible. The longitude wrap and the local tile both repeat.
   float detail=1.-smoothstep(80.,2400.,mapScale*R);
   float dust=0.;
   if(detail>0.){
    vec2 stone=textureGrad(rockMap,offset/163840.,gx*(R/163840.),gy*(R/163840.)).rg;
    float chips=textureGrad(rockMap,offset/10240.,gx*(R/10240.),gy*(R/10240.)).r;
    // Measure from the average of the map, or the Moon darkens on the way down.
    vec2 even=textureLod(rockMap,vec2(.5),20.).rg;
    dust=.13*(stone.x-even.x)+.12*(stone.y-even.y)+.10*(chips-even.x);
   }
   // Close up both turn to the same grey dust that lies underfoot.
   vec3 regolith=mix(mix(vec3(1.02,.99,.945),vec3(.925,.95,.99),sea),vec3(.985,.975,.95),.8*detail);
   ${typeof regolith==='undefined'?'':`
   // Smaller craters come up as the survey runs out of detail.
   float blur=mapScale*R;
   // Skip what the opaque ground mesh is about to cover.
   // From the direction itself: coordinates carried across a triangle bend
   // the rims into a sawtooth.
   vec2 ray=deltaGeo(n)*R;
   float narrow=min(length(gx),length(gy))*R;
   if(blur<7000.&&dot(ray,ray)>=lunarHidden*lunarHidden){
    vec3 pit=lunarChart.z>=0.?moonRelief(ray,blur,narrow):
     craters(offset,40960.,4.,blur,.62,1.)+craters(offset+9000.,10240.,16.,blur,.62,1.)
     +craters(offset+700.,2560.,64.,blur,.6,1.);
    vec2 key=sun.xy/max(.12,sun.z);
    // sun is given at the point below the eye. Close to it that is exact.
    float shade=clamp((1.-dot(pit.xy,key))/sqrt(1.+dot(pit.xy,pit.xy)),.25,1.5);
    lunar*=(1.+pit.z)*mix(1.,shade,day*(1.-smoothstep(2500.,7000.,blur)));
   }`}
   // Earthshine keeps the night side readable instead of plain black.
   vec3 lit=regolith*(.13+lunar+dust*detail)*phase*(.80+.20*facing);
   frag=vec4(lit+vec3(.010,.013,.020)*(1.-day)*(.4+lunar),1.);
   return;
  }
  float land=groundCover(geo,local.xy,mapScale*R);
  // Resolve a sea-connected cut before shading, so both sides of the
  // former shore get the same marine material, waves and sun reflection.
  vec4 bed=vec4(0.);
  if(world.x==0.&&changedCount>0)bed=changedSurface(chartOrigin.xy+chartDelta,mapScale*R);
  float tidal=(1.-smoothstep(.025,.13,distance(bed.rgb,vec3(20.,50.,89.)/255.)))*bed.a;
  land*=1.-tidal;
  float mu=dot(n,sun);
  float day=smoothstep(-.065,.095,mu);
  float haze=exp(-facing*4.7);
  float cloud=weather.x<-.95?0.:map.r;
  float light=${ownLand.lights}*max(0.,map.b-.033)*(1.-.8*cloud)*(1.-day*.995);
  vec3 sea=mix(vec3(.01,.05,.133),vec3(.022,.25,.396),day);
  vec3 base=mix(sea,mix(vec3(.044,.092,.17),vec3(.235,.317,.247),day)*(.78+map.g*.46),land);
  // Keep the same land material under every refinement. The global
  // moisture field was calibrated against the day mosaic in cover.py.
  vec3 surfaceCover=vec3(0.),groundMean=vec3(0.);
  float surveyTrust=0.;
  vec3 subgrid=vec3(0.);
  float formShade=1.;
  vec2 climate=vec2(0.);
  float dryness=0.,leafArea=0.,treeLimit=0.,seasonSnow=0.,turning=0.;
  base+=vec3(1.58,.97,.42)*light;
  float fine=1.-smoothstep(14000.,285000.,state.x);
  float riverAir=0.,riverShadow=1.;
  vec3 airColor=vec3(0.);
  if(world.x==0.){
   // Keep kilometre-scale geology tied to geography. Close ground tiles
   // and their sub-metre grain are too small to resolve from orbit.
   fine=1.-smoothstep(12500.,92000.,distanceM);
   // Filter the satellite albedo using the local footprint (and a
   // separate east-west footprint near the poles). Compare with its
   // area average to restore tonal contrast lost in texture filtering.
   vec2 uv=mapUV(geo);
   vec2 atlasSize=vec2(textureSize(earthColour,0));
   vec2 scale=atlasSize/vec2(2.*PI,PI);
   float pixel=max(length(pdx),length(pdy));
   float alod=max(0.,log2(max(1.,max(length(gx*scale),length(gy*scale))))-.28);
   vec3 albedo=textureLod(earthColour,uv,alod).rgb;
   vec3 regionAvg=textureLod(earthColour,uv,alod+1.8).rgb;
   vec3 earth=clamp(albedo+.36*(albedo-regionAvg),0.,1.);
   // The imagery and the game's shore grid differ in resolution. Ignore
   // ocean-coloured texels over land and let the coastline decide.
   float quality=hasColour*(1.-smoothstep(.026,.105,albedo.b-albedo.g));
   float strength=1.;
   float proximity=1.-smoothstep(1600000.,4300000.,distanceM);
   float l=log2(max(1.,mapScale*R/13000.));
   vec2 environment=textureLod(channels,uv,l).ba;
   float relief=(1.+terrainTune.x)*mountains(chartOrigin.xy+chartDelta,environment.x*environment.x*(255.*255./7.));
   float upland=smoothstep(200.,3100.,relief);
   climate=environment;
   float cap=smoothstep(70.,81.,abs(degrees(geo.y))-1.4*warmth);
   float frost=max(0.,4950.+154.*warmth+terrainTune.z-2856.*geo.y*geo.y);
   float snow=max(cap,smoothstep(-230.,420.,relief-frost));
   // Match earth.cpp vegetation potential. A sub-pixel stand contributes
   // its expected crown cover. Sparse scrub never fills a whole cell.
   float dry=(1.-smoothstep(.14,.48,environment.y))*(1.-smoothstep(1300.,2900.,relief))*(1.-cap);
   dryness=dry;
   float belt=1.-smoothstep(1.,19.,abs(degrees(geo.y)));
   treeLimit=(1.-cap)*(1.-smoothstep(max(600.,frost)-800.,max(600.,frost),relief));
   float woods=treeLimit*(1.-.93*dry)*(.34+.75*environment.y)*smoothstep(.115,.48,environment.y);
   ${ownLand.woods}leafArea=${ownLand.leaf};
   vec3 cover=mix(vec3(.662,.659,.333),vec3(.251,.459,.208),environment.y);
   cover=mix(cover,vec3(.090,.271,.212),.70*leafArea);
   cover=mix(cover,vec3(.79,.623,.46),dry*.98);
   surfaceCover=cover;
   vec3 hills=mix(cover,vec3(.49,.46,.411),upland*.68);
   hills=mix(hills,vec3(.86,.904,.951),snow);
   // The day texture is a colour reference only. Preserve the solar
   // terminator, city lights and the separate moving cloud field.
   vec3 landTone=mix(hills,earth*vec3(1.10,1.14,1.15)+vec3(.018,.014,.008),quality*mix(.43,.94,smoothstep(4.1,5.95,log(max(distanceM,1.)*.001)/log(10.))));
   // Keep the photographic contrast, but let ground cover constrain the
   // hue when a bright desert, a glacier or forest disagrees with it.
   float regionY=dot(landTone,vec3(.25,.64,.11));
   vec3 adjusted=hills*clamp(regionY/max(.08,dot(hills,vec3(.25,.64,.11))),.74,1.28);
   float disagree=max(snow*(1.-smoothstep(.56,.86,regionY)),max(
    dry*smoothstep(-.08,.04,landTone.g-landTone.r),
    smoothstep(.47,.79,environment.y)*(1.-snow)*smoothstep(-.04,.105,landTone.r-landTone.g)));
   landTone=mix(landTone,adjusted,.11+.65*disagree);
   landTone=mix(landTone,vec3(.86,.904,.951),.48*snow*(1.-smoothstep(.56,.86,regionY)));
   // Stratified ground samples are preweighted by dry area. The mip
   // chain filters the same materials across the full descent.
   // Distribute unresolved differences between nearby stands and ridges
   // symmetrically, never introduce screen noise or tint a uniform cell.
   vec4 localCover=vec4(0.);
   if(land>.001)localCover=regionSample(chartDelta,pixel);
   if(hasCover>.5&&land>.001&&localCover.a<1.){
    vec2 cells=vec2(2048.,1536.);
    vec2 axes=cells/vec2(2.*PI,PI);
    float footprint=max(length(gx*axes),length(gy*axes));
    float level=log2(max(1.,footprint));
    // Integrate the area-weighted colour and its land fraction
    // together. At map scale the four bilinear taps form a cubic
    // B-spline, avoiding visible corners at the coarse sample centres.
    vec4 sum=textureLod(landSamples,uv,level);
    float soften=smoothstep(65.,390.,pixel)*(1.-smoothstep(.4,1.,footprint));
    if(soften>0.){
     vec2 f=fract(uv*cells-.5),g=1.-f;
     vec2 a=g*g*g/6.,b=(4.-6.*f*f+3.*f*f*f)/6.;
     vec2 d=f*f*f/6.,c=(4.-6.*g*g+3.*g*g*g)/6.;
     vec2 lo=uv+(-1.+b/(a+b)-f)/cells,hi=uv+(1.+d/(c+d)-f)/cells;
     vec4 mean0=mix(textureLod(landSamples,lo,0.),textureLod(landSamples,vec2(hi.x,lo.y),0.),c.x+d.x);
     vec4 mean1=mix(textureLod(landSamples,vec2(lo.x,hi.y),0.),textureLod(landSamples,hi,0.),c.x+d.x);
     sum=mix(sum,mix(mean0,mean1,c.y+d.y),soften);
    }
    vec3 mean=sum.rgb/max(.001,sum.a);
    vec2 dt=vec2(.56,.43)*exp2(level)/cells;
    vec4 plus=textureLod(landSamples,uv+dt,level),minus=textureLod(landSamples,uv-dt,level);
    vec3 variation=(plus.rgb-mean*plus.a)-(minus.rgb-mean*minus.a);
    vec2 grainUV=uv*vec2(11.,7.);
    float lod=log2(max(1.,max(length(gx*vec2(11.,14.)),length(gy*vec2(11.,14.)))*float(textureSize(noiseMap,0).x)/(2.*PI)));
    float pattern=textureLod(noiseMap,grainUV,lod).g-.5;
    vec3 dither=clamp(variation*pattern*1.05,vec3(-.084),vec3(.084));
    // A Studio override changes the snow line and vegetation zones in
    // both renderers. Hand back control locally where that mask changes.
    float raw=environment.x*environment.x*(255.*255./7.);
    float snow0=max(cap,smoothstep(-230.,420.,raw-max(0.,4950.+154.*warmth-2856.*geo.y*geo.y)));
    float tuned=min(1.,abs(terrainTune.x)*1.2+abs(terrainTune.z)*.00055);
    float zoneChange=tuned*max(abs(snow-snow0),.42*min(1.,abs(terrainTune.x)*2.));
    surveyTrust=smoothstep(.04,.54,sum.a)*(1.-zoneChange);
    groundMean=clamp(mean+dither,0.,1.);
   }
   if(localCover.a>0.){
    float parent=surveyTrust*(1.-localCover.a);
    surveyTrust=parent+localCover.a;
    groundMean=(groundMean*parent+localCover.rgb)/max(.0001,surveyTrust);
   }
   if(surveyTrust>0.){
    float textureY=dot(earth-regionAvg,vec3(.25,.64,.11));
    vec3 measured=groundMean*clamp(1.+textureY*.9*quality,.84,1.17);
    landTone=mix(landTone,measured,surveyTrust*.92);
   }
   // Relative to the observed regional mean, resolve subpixel stands,
   // exposed stone and its shading from the walking renderer's 4 m samples.
   // Use projected footprint, independent of camera altitude or mesh spacing.
   vec2 address=chartOrigin.xy+chartDelta;
   float natural=country(address)*(1.-districtWeight(address));
   if(land>.01&&natural>0.){
    RockChart sites=rockChart(address);
    float footprint=max(length(pdx),length(pdy));
    float lod=log2(max(1.,footprint/16.));
    vec4 agg=reliefBlend(sites,2.,lod);
    vec4 coarse=reliefBlend(sites,2.,lod+2.);
    vec4 area=textureLod(uplands,vec3(.5,.5,2.),9.);
    // A bounded centre-surround residual restores edges lost to the
    // reconstruction filter. The coarsest footprint has zero residual.
    vec4 delta=agg-area+clamp(.30*(agg-coarse),vec4(-.062),vec4(.062));
    // Keep both levels centred on the same ground point. As pixels
    // widen, favour the signed detail above the local parent mean.
    delta=mix(delta,1.18*(agg-coarse)+.19*(coarse-area),smoothstep(6.,70.,footprint));
    vec4 shape=reliefBlend(sites,3.,lod);
    formShade=1.+natural*formLight(shape,sun,footprint)*mix(.66,1.,smoothstep(30.,1100.,relief));
    float canopy=delta.r*leafArea;
    vec3 exposed=mix(vec3(.175,.124,.125),vec3(.053,.041,.015),dry);
    vec3 facet=vec3(.068,.034,.089)*delta.g+vec3(.14,.125,.12)*delta.b-vec3(.115)*delta.a;
    // Keep the measured slope, but let patches of exposed rock
    // converge towards their surroundings before they become pinpoints.
    float contrast=1.-.46*smoothstep(19.,108.,footprint);
    subgrid=natural*(1.-snow*.86)*(canopy*exposed+facet)*contrast*(1.-smoothstep(160.,1170.,footprint));
    landTone=clamp(landTone+subgrid,0.,1.);
   }
   float zone=max(abs(address.x),abs(address.y));
   float height=mix(max(0.,valleyZ),max(relief,valleyZ),natural);
   vec2 seasons=seasonalCover(geo.y,height,mix(.65,environment.y,natural),1.-smoothstep(560.,970.,zone));
   seasonSnow=seasons.x;
   turning=seasons.y*(1.-snow)*(1.-districtWeight(address));
   landTone=leafColour(landTone,turning);
   // Preserve the local relief and a little canopy contrast beneath
   // the snow. Mix only the land before coast, rivers, light and air.
   float drift=clamp(.92+.19*dot(landTone,vec3(.25,.64,.11))-.09*leafArea,.78,1.06);
   landTone=mix(landTone,vec3(.86,.925,.995)*drift,seasonSnow);
   float lightFactor=.48+.56*sqrt(max(0.,mu));
   if(proximity>0.&&land>0.){
    // At regional scales resolve the geographic DEM in both directions
    // and compare with its parent. Clamp latitude, wrap longitude.
    vec2 texel=exp2(l)/vec2(textureSize(channels,0));
    vec2 east=vec2(texel.x,0.),north=vec2(0.,texel.y);
    vec4 edge=vec4(textureLod(channels,uv+east,l).b,textureLod(channels,uv-east,l).b,
      textureLod(channels,vec2(uv.x,max(.0,uv.y-north.y)),l).b,
      textureLod(channels,vec2(uv.x,min(.999999,uv.y+north.y)),l).b);
    edge*=edge*(255.*255./7.);
    vec2 slope=(edge.xz-edge.yw)*.5/exp2(l);
    float parent=textureLod(channels,uv,l+1.65).b;
    float crest=(environment.x*environment.x-parent*parent)*(255.*255./7.)/exp2(l);
    float escarpment=smoothstep(130.,950.,length(slope));
    float reliefDetail=terrainLight(chartOrigin.xy+chartDelta,pixel,distanceM,sun,max(.38,max(upland,escarpment)));
    float largeShade=clamp(1.+dot(-slope,sun.xy)*.00034+.00013*crest,.64,1.35);
    formShade*=mix(1.,largeShade,proximity);
    landTone*=mix(1.,reliefDetail,proximity)*formShade;
   }
   float seaBlue=hasColour*smoothstep(.015,.095,albedo.b-albedo.r);
   vec3 marine=mix(vec3(.013,.083,.19),vec3(.055,.285,.325),smoothstep(.08,.46,map.g));
   marine=mix(marine,earth*vec3(.71,.83,.94),.59*seaBlue);
   base=mix(base,mix(marine,landTone,land)*lightFactor,day*strength);

  }
  if(fine>0.){
  vec3 rock=texture(rockMap,offset/163840.).rgb;
  // The fine noise atlas repeats every few kilometres. Drop its contrast
  // as the projected grain becomes subpixel to avoid a distant grid.
  vec3 grain=mix(texture(noiseMap,offset*(.45/2048.)).rgb,vec3(.5),smoothstep(2000.,29000.,distanceM));
  vec3 closeGrain=mix(texture(noiseMap,offset*(18./2048.)).rgb,vec3(.5),smoothstep(200.,2750.,distanceM));
  vec3 norm=normalize(cross(dFdx(local),dFdy(local)));
  if(dot(norm,n)<0.)norm=-norm;
  // As triangles shrink, trade face lighting for filtered relief.
  // Otherwise long, thin triangles draw visible spokes toward the eye.
  float normalMix=.23*(1.-smoothstep(3500.,15900.,distanceM));
  float bright=.40+rock.g*.54+.29*mix(.56,max(0.,dot(norm,sun)),normalMix);
  float stony=smoothstep(.12,.57,rock.b+.12*(grain.r-.5));
  vec3 hill=mix(vec3(.235,.323,.176),vec3(.495,.47,.43),stony);
  hill=mix(hill,vec3(.90,.94,1.),smoothstep(.70,.89,rock.r+grain.g*.055));
  hill=hill*bright+vec3(.039,.064,.097)+.18*(grain.r-.45)+.15*(closeGrain.g-.5);
  // Low-frequency swells have independent directions and scales.
  // At high slant ranges even these are averaged across the pixel.
  vec2 waterUV=offset/163840.;
  vec2 swell=texture(noiseMap,mat2(17.,11.,-11.,17.)*waterUV+state.w*.0008).rg;
  vec2 wave=texture(noiseMap,mat2(39.,-26.,26.,39.)*waterUV-state.w*.0013).rg;
  float ripple=(swell.r-.5)*.23+(wave.g-.5)*.12;
  ripple*=1.-smoothstep(25.,120.,mapScale*R);
  float fres=pow(clamp(1.-dot(n,v),0.,1.),4.);
  vec3 ocean=mix(vec3(.019,.175,.307),vec3(.177,.638,.684),.54+ripple);
  ocean+=vec3(.22,.29,.34)*fres;
  float shoreDetail=world.x==0.?1.-smoothstep(26000.,106000.,distanceM):0.;
  vec3 sand=mix(vec3(.84,.747,.562),vec3(.924,.854,.684),grain.r);
  float matchLand=world.x==0.?1.-smoothstep(5200.,33500.,distanceM):0.;
  if(matchLand>0.&&land>.07){
   vec4 matched=terrainMap(chartDelta,log2(max(1.,mapScale*R/16.)),true);
   hill=mix(hill,matched.rgb+(grain.r-.5)*.075,matchLand);
  }
  if(world.x==0.&&land>.01&&textureSize(district,0).x>1){
   vec2 p=chartOrigin.xy+chartDelta;
   float w=country(p)*(1.-districtWeight(p));
   vec2 env=climate;
   float altitude=(1.+terrainTune.x)*mountains(p,env.x*env.x*(255.*255./7.));
   float frost=max(0.,4950.+154.*warmth+terrainTune.z-2856.*geo.y*geo.y);
   // A low valley between snow-covered ridges must stay low when tinted.
   // Do not let the repeating fine lattice produce a grid of snow
   // caps once a summit is too small to carry meaningful relief.
   float ridge=max(0.,valleyZ-lift*.165*altitude)*1.75*(1.-smoothstep(6100.,22500.,distanceM));
   ridge=clamp(ridge,-1650.,1720.);
   float cold=smoothstep(frost-230.,frost+420.,altitude+ridge+(grain.r-.5)*620.-min(.9,dot(reliefSlope,reliefSlope)) *580.);
   cold=max(cold,smoothstep(70.,81.,abs(degrees(geo.y))-1.4*warmth));
   float dry=dryness;
   // Vary soils on a different scale from the repeating local relief.
   // Slopes and snow stay tied to the actual valley cross-section.
   float mottled=textureLod(noiseMap,mat2(.83,.55,-.55,.83)*p/38700.,log2(max(1.,mapScale*R/23.))).b;
   // Resolve clumps and slopes as detail, never as a new biome.
   // High frequency soil variation is approximately zero mean.
   float patchiness=(mottled-.5)*leafArea;
   vec3 meadow=surfaceCover*(.98+.24*(grain.r-.5)+.18*(mottled-.5)-.32*patchiness);
   float incline=length(reliefSlope);
   vec3 crag=mix(vec3(.315,.297,.263),vec3(.573,.552,.49),stony);
   crag=mix(crag,vec3(.66,.471,.324),.82*dry);
   vec3 bio=mix(meadow,crag,smoothstep(.11,.59,incline+.17*(stony-.5))*.82);
   // Beyond the valley, interpolate toward regional geology and avoid
   // multiplying repeated microrelief into a grid of identical shadows.
   float regional=smoothstep(3100.,13600.,distanceM);
   float rockCoverage=smoothstep(85.,680.,ridge+incline*440.);
   vec3 regionalBase=mix(meadow,crag,rockCoverage*.80);
   regionalBase*=.90+.18*mottled;
   // A generic crag texture can paint a continuous ridge across an
   // excavated saddle. Use measured relief and alluvium in that strip.
   float valley=floodplain.x*mix(.29,1.,smoothstep(3400.,10500.,state.x));
   float wall=smoothstep(.04,.28,incline);
   float bench=valley*(1.-wall);
   float detail=(grain.r-.5)*.18+(mottled-.5)*.16;
   vec3 silt=mix(vec3(.345,.38,.19),vec3(.625,.48,.303),dry)+detail;
   vec3 bedrock=mix(vec3(.32,.31,.27),vec3(.535,.377,.24),dry)+detail;
   bio=mix(bio,regionalBase,(.17+.20*regional)*(1.-valley));
   // As the local footprints shrink, use a gradually increasing
   // fraction of the same continental colour that is seen from orbit.
   bio=mix(bio,base,day*.59*smoothstep(2500.,72000.,distanceM)*(1.-valley));
   bio=mix(bio,silt,.48*bench);
   bio=mix(bio,bedrock,wall*valley*.73);
   float iceLight=mix(bright,.94+detail,valley);
   bio=mix(bio,vec3(.80,.889,.985)*(.47+.49*iceLight+.18*grain.g),cold);
   // Keep local rock/snow/leaf contrast as the 128, 32 and 8 m surveys
   // take over. Resolve fine material against its parent dry-land mean.
   float parent=surveyTrust*(1.-.8*valley)*mix(.54,.89,smoothstep(2600.,20400.,distanceM));
   vec3 resolved=groundMean*(1.+detail*.82-.19*patchiness);
   bio=mix(bio,resolved,parent)+subgrid*(1.-valley);
   vec3 slopeNormal=normalize(vec3(-reliefSlope*1.23,1.));
   float sidelight=clamp(1.+(.67+.95*valley)*(dot(slopeNormal,sun)-sun.z),.42,1.45);
   sidelight*=1.-.19*floodplain.y;
   hill=mix(hill,bio*sidelight,w);
  }
  // Same material boundaries as the surface. Filter only across
  // the projected pixel footprint, with foam on the wet side.
  float coastAA=clamp(.5*fwidth(land),.0002,.028);
  float shoreLine=smoothstep(.046-coastAA,.046+coastAA,land);
  float drySand=smoothstep(.17-coastAA,.17+coastAA,land);
  float breaker=smoothstep(.033,.046,land)*smoothstep(.42,.77,wave.x)*(1.-smoothstep(8.,42.,mapScale*R));
  vec3 surf=mix(ocean,vec3(.86,.99,.98),breaker*.78);
  vec3 beach=mix(surf,mix(sand,hill,drySand),shoreLine);
  vec3 canyon=mix(mix(ocean,hill,land),beach,shoreDetail);
  if(world.x==0.&&survey.z>0.&&land>.02){
   float pixel=max(length(pdx),length(pdy));
   // Colour has its own sampling footprint. A coarse mesh is still
   // capable of carrying sharp imagery. Use the entire valid survey.
   vec3 w=vec3(survey.z,detail32.z,detail8.z);
   vec2 a=abs(chartDelta+survey.xy)/128.,b=abs(chartDelta+detail32.xy)/32.,c=abs(chartDelta+detail8.xy)/8.;
   w*=1.-smoothstep(vec3(41.),vec3(61.),vec3(max(a.x,a.y),max(b.x,b.y),max(c.x,c.y)));
   w*=smoothstep(.42,.98,land)*(1.-smoothstep(.12,.76,floodplain.x));
   w*=vec3(.34,.66,.92);
   canyon=gridTint(canyon,chartDelta,survey,128.,0,pixel,w.x);
   canyon=gridTint(canyon,chartDelta,detail32,32.,1,pixel,w.y);
   canyon=gridTint(canyon,chartDelta,detail8,8.,2,pixel,w.z);
  }
  if(turning>0.)canyon=leafColour(canyon,turning*smoothstep(.11,.35,land)*(1.-floodplain.x));
  if(seasonSnow>0.){
   float fraction=clamp(seasonSnow+seasonSnow*(1.-seasonSnow)*(grain.g-.5)*2.4,0.,1.);
   float hold=1.-smoothstep(.65,1.72,length(reliefSlope));
   vec3 snow=vec3(.84,.92,.99)*(.78+.15*grain.r+.13*closeGrain.g);
   canyon=mix(canyon,snow,fraction*hold*smoothstep(.11,.35,land));
  }
  // Filter the fraction of each cell occupied by a channel. Averaging
  // a signed distance before applying a cutoff loses thin tributaries.
  vec2 riverUV=(chartOrigin.xy+chartDelta+vec2(6148.))/vec2(16384.,12288.);
  if(matchLand>0.&&all(greaterThan(riverUV,vec2(0.)))&&all(lessThan(riverUV,vec2(1.)))){
   float water=textureLod(channels,riverUV,log2(max(1.,mapScale*R/8.))).r;
   // Keep subpixel channels discernible at reduced dynamic resolution.
   // Remap partial coverage only. Zero remains zero on both banks.
   water=mix(water,sqrt(water),smoothstep(14.,64.,mapScale*R))*reserveSupply(chartOrigin.xy+chartDelta);
   canyon=mix(canyon,vec3(.055,.59,.67),matchLand*water);
  }
  vec2 districtPos=chartOrigin.xy+chartDelta;
  float metro=districtWeight(districtPos)*step(world.x,.1);
  if(metro>0.){
   vec3 info=districtTile(districtPos,log2(max(1.,mapScale*R/128.)));
   float hgt=max(info.r*336.6,info.r*2040.-321.);
   vec2 sampleWidth=vec2(max(128.,mapScale*R),0.);
   float mip=log2(sampleWidth.x/128.);
   vec2 highSide=vec2(districtTile(districtPos+sampleWidth,mip).r,districtTile(districtPos+sampleWidth.yx,mip).r);
   vec2 lowSide=vec2(districtTile(districtPos-sampleWidth,mip).r,districtTile(districtPos-sampleWidth.yx,mip).r);
   vec2 gradient=(highSide-lowSide)*1020./sampleWidth.x;
   float crest=(info.r-.25*dot(highSide+lowSide,vec2(1.)))*2040./sampleWidth.x;
   vec3 sandRock=mix(vec3(.69,.545,.385),vec3(.47,.279,.189),smoothstep(15.,440.,hgt));
   float slopeShade=clamp(1.-dot(gradient,sun.xy)*1.31+.75*crest,.54,1.37);
   sandRock*=slopeShade+.10*(grain.g-.5);
   canyon*=mix(1.,slopeShade,metro*.7);
   canyon=mix(canyon,sandRock,metro*(1.-matchLand));
  }
  if(world.x==0.&&land>.04){
   vec2 p=chartOrigin.xy+chartDelta;
   float pixels=max(length(pdx),length(pdy));
   // Derive light from the actual 16 m ground heights per fragment.
   // Filter out the large repeating hills away from the local biome.
   float closeSlope=(1.-country(p))*(1.-metro)*(1.-smoothstep(320.,1300.,pixels));
   float ridgeGain=smoothstep(.02,.41,length(reliefSlope));
   float rockShade=1.;
   if(closeSlope>.001){
    float lod=log2(max(1.,pixels/16.));
    vec2 e=vec2(max(16.,pixels),0.);
    vec2 dz=vec2(terrainMap(chartDelta+e,lod).a-terrainMap(chartDelta-e,lod).a,
                 terrainMap(chartDelta+e.yx,lod).a-terrainMap(chartDelta-e.yx,lod).a);
    vec2 slope=dz*(637.5/e.x);
    slope*=mix(1.,.48,country(p));
    ridgeGain=max(ridgeGain,smoothstep(.04,.37,length(slope))*closeSlope);
    // Cap contrast on bright snow. The diffuse response of a normal
    // stays bounded even where a rock wall rises faster than its run.
    vec3 normalM=normalize(vec3(-slope,1.));
    float reliefLight=dot(normalM,sun)-sun.z;
    rockShade+=closeSlope*clamp(.58*reliefLight,-.235,.24);

   }
   float g=terrainLight(p,pixels,distanceM,sun,max(ridgeGain,.41*(1.-metro)));
   float dryBank=1.-smoothstep(.16,.96,floodplain.x);
   float reflectance=smoothstep(.51,.88,dot(canyon,vec3(.28,.57,.15)));
   float direct=mix(1.,g*rockShade*formShade,1.-.55*reflectance);
   canyon*=mix(1.,direct,smoothstep(.25,.92,land)*dryBank);
  }
  // Integrate an exponential density profile. High empty space contributes
  // no extra fog just because the camera is a long way from the ground.
  float column=8150.*(1.-exp(-state.x/8150.))*distanceM/max(1.,state.x);
  // This aerosol term hands over to columnAt. Applying both at full
  // strength washed out the ground twice at aircraft altitude.
  float columnWeight=smoothstep(3500.,20000.,state.x);
  float air=1.-exp(-(min(150000.,column)*.000012+distanceM*.000031*exp(-state.x/2200.))*(1.-columnWeight));
  float horizontal=length(local.xy);
  float valleyMix=1.-smoothstep(200.,900.,state.x);
  float q=horizontal*(.000067+.00058*weather.y*(.25+.75*valleyMix));
  float veil=airLayer*.000041*horizontal*smoothstep(240.,1900.,horizontal)*(1.-smoothstep(180.,3100.,state.x));
  float valley=1.-(1.-smoothstep(5500.,9000.,horizontal))/((1.+q+q*q)*(1.+veil));
  // High clear air reveals distant ridges. Only approach the surface
  // visibility limit once low in the valley, independently of mesh detail.
  // The globe is in view behind the ground from 450 m up. It starts as hazy as
  // the land in front of it and clears slowly, so no height has a pale band.
  air=mix(air,valley,valleyMix*airLayer);
  vec2 flow=(coord*R+vec2(-16.,-5.)*cloudTime+sun.xy*3750./(max(.18,sun.z)*vec2(max(.12,cos(coord.y)),1.)))/96000.;
  float cover=textureLod(vapor,flow,max(1.,log2(max(1.,mapScale*100000.)))).r+weather.x;
  riverShadow=1.-.23*smoothstep(.43,.7,cover)-.26*weather.y;
  airColor=mix(vec3(.65,.776,.905),vec3(.757,.851,.918),valleyMix)*(1.-.3*weather.y);
  riverAir=air*fine;
  canyon=mix(canyon*riverShadow,airColor,air);
  base=mix(base,canyon*mix(vec3(.14,.21,.36),vec3(1.),day),fine);
  }
  // Past the detailed ground the land keeps some of its air. Without it the
  // horizon is darker than everything in front of it.
  if(world.x==0.)base=mix(base,vec3(.62,.75,.89)*mix(vec3(.14,.21,.36),vec3(1.),day),.34*airLayer*(1.-fine)*(1.-smoothstep(3500.,20000.,state.x)));
  if(world.x==0.&&land>.002){
   vec2 uv=vec2(fract(.5+geo.x/(2.*PI)),.5-geo.y/PI);
   float orbital=textureLod(channels,uv,log2(max(1.,mapScale*R/15300.))).g;
   vec2 address=chartOrigin.xy+chartDelta;
   float px=max(length(pdx),length(pdy));
   float farWeight=max(smoothstep(2800.,9200.,px),smoothstep(880000.,1150000.,length(chartDelta)));
   vec3 basinSample=vec3(0.,9999.,0.);
   if(farWeight<1.)basinSample=drainage(address,px,false,pdx,pdy);
   float flowCoverage=mix(basinSample.x,min(.31,orbital*.46*(1.+terrainTune.y)),farWeight);
   float coverageWeight=smoothstep(.002,.06,land)*(1.-smoothstep(8000000.,22000000.,state.x));
   // Reuse the ground material and apply the valley's illumination and
   // air column to both banks. A distant strand cannot shine through fog.
   float bank=(1.-smoothstep(8.,245.,basinSample.y))*(1.-smoothstep(68.,260.,px));
   if(bank+flowCoverage>0.){
    float grain=textureLod(noiseMap,address/5000.,log2(max(1.,px*.4))).g-.5;
    vec3 blue=mix(streamTint(basinSample.y,grain),vec3(.045,.186,.238),smoothstep(38.,520.,px));
    float bar=textureLod(noiseMap,address/28600.,log2(max(1.,px*.072))).r;
    float shoal=(1.-smoothstep(0.,4.+smoothstep(.27,.76,bar+.33*grain)*35.,abs(basinSample.y)))*
      (1.-smoothstep(4.,36.,px))*smoothstep(.24,.68,bar+.38*grain);
    float exposure=smoothstep(1800.,12500.,state.x)*(1.-smoothstep(45000.,115000.,state.x));
    float gravel=smoothstep(.32,.65,bar+.22*grain);
    // Break up the edge with sediment fans and riparian growth. The
    // footprint filter still integrates the original physical width.
    bank*=.33+.67*(1.-smoothstep(25.,65.+170.*gravel,basinSample.y));
    vec3 rim=mix(vec3(.142,.255,.146)+.25*grain,vec3(.692,.61,.413),shoal);
    rim=mix(rim,mix(vec3(.215,.297,.154),vec3(.627,.493,.309),gravel),exposure*.72);
    blue=mix(blue,vec3(.198,.311,.278)+.078*grain,exposure*(.22+.61*gravel));
    blue=mix(blue,rim,shoal*.57);
    vec3 illumination=mix(vec3(.14,.21,.36),vec3(1.),day);
    float shade=mix(1.,riverShadow,fine)*(1.-.18*floodplain.y);
    base=mix(base,mix(rim*shade,airColor,riverAir)*illumination,bank*coverageWeight*(.36+.37*bar));
    base=mix(base,mix(blue*shade,airColor,riverAir)*illumination,flowCoverage*.94*coverageWeight);
   }
  }
  if(bed.a>tidal){
    float water=smoothstep(.04,.18,bed.b-bed.r);
    // Match local deep-water and channel shading at the mesh handoff.
    // Preserve the natural sea material on the ocean side of a cut.
    vec3 illumination=mix(vec3(.14,.21,.36),vec3(1.),day);
    vec2 address=chartOrigin.xy+chartDelta;
    float px=max(length(pdx),length(pdy));
    float ripple=textureLod(noiseMap,address/3900.,log2(max(1.,px*.35))).g-.5;
    vec3 pool=mix(vec3(.06,.49,.59)+.14*ripple,streamTint(-60.,ripple),smoothstep(5300.,54000.,state.x));
    vec3 liquid=mix(sea,pool*illumination,smoothstep(.12,.5,land));
    land=mix(land,1.-water,bed.a);
    // Seasonal cover lies over exposed burns and cuts. The edit
    // atlas stays dry so a thaw reveals the original scar immediately.
    vec3 exposed=mix(bed.rgb,vec3(.84,.92,.99),seasonSnow);
    vec3 material=mix(exposed*illumination,liquid,water);
    material=mix(material*mix(1.,riverShadow,fine),airColor,riverAir);
    base=mix(base,material,bed.a);
  }
  vec3 cloudColor=mix(vec3(.055,.096,.16),vec3(.95,.96,.99),day);
  float distant=smoothstep(34000.,345000.,state.x);
  float orbitCloud=0.;
  if(weather.x>=-.95&&(world.x!=0.||land<1.)){
   orbitCloud=sampleGlobe(geo+vec2(-16.,-5.)*cloudTime/R,mapLod).r;
   if(world.x!=0.)base+=cloudColor*orbitCloud*(.66+.28*haze)*distant;
  }
  if(world.x==0.){
   vec3 H=normalize(sun+v+vec3(.00001));
   float gloss=pow(max(0.,dot(H,n)),235.);
   float fresnel=.12+.88*pow(1.-facing,4.);
   vec3 gold=mix(vec3(1.65,.52,.095),vec3(1.28,1.13,.86),smoothstep(.01,.31,mu));
   base+=gold*gloss*(.26+fresnel)*smoothstep(-.012,.028,mu)*(1.-land)*(1.-orbitCloud*.89);
   // Observe the same ground ray through both representations. Compose
   // optical depth once, with one volume integration at most per pixel.
   float region=weather.x<-.95?0.:bankWeight(-v,state.x);
   vec4 path=columnAt(facing,.25);
   // Retain the full optical limb, with lower veiling light through
   // clear overhead air. Keep orange low-sun scattering and storm cover.
   float transmission=smoothstep(.08,.82,facing)*smoothstep(.04,.41,mu)*(1.-weather.y);
   path.rgb=mix(path.rgb,sqrt(path.rgb),.68*transmission);
   float rayWeight=smoothstep(3500.,20000.,state.x);
   vec3 sheet=vec3(0.);
   if(weather.x>=-.95&&region>0.)sheet=rayAir(regionalSky(base,v,geo,mapScale,mapLod,day),-v,path,mu,rayWeight);
   base=rayAir(base,-v,path,mu,rayWeight);
   if(weather.x>=-.95){
    if(region<1.)base=weatherPath(base,-v,distanceM);
    base=mix(base,sheet,region);
   }
   // From flying height the last land goes over into the sky just above it,
   // so there is no dark band and no hard line at the horizon. Low down the
   // same air begins much closer, as it does over the drawn ground.
   float low=airLayer*(1.-smoothstep(6000.,30000.,state.x));
   if(low>0.){
    float reach=min(1.,distanceM/sqrt(12742000.*max(1.,state.x)));
    float thick=(1.-smoothstep(200.,900.,state.x))*smoothstep(4000.,16000.,distanceM);
    vec3 air=vec3(.80,.875,.925)*mix(vec3(1.),vec3(.7,.7,.72),weather.y)*mix(vec3(.14,.21,.36),vec3(1.),day);
    base=mix(base,air,low*max(.94*thick,.8*smoothstep(.2,.95,reach)));
   }
  }
  float scatter=exp(-facing*3.35)*(1.-fine)*step(.5,world.x);
  base=mix(base,vec3(.076,.365,.79),scatter);
  base+=vec3(.76,.57,.34)*exp(-facing*facing*135.)*(1.-fine)*step(.5,world.x);
  if(world.x>.5){
   vec2 uv=mapUV(coord)*vec2(6.,3.)+world.y*vec2(.123,.031);
   vec3 stone=textureLod(rockMap,uv,1.).rgb;
   float value=dot(base,vec3(.27,.60,.13));
   vec3 terrain=mix(vec3(.06,.045,.06),paint,clamp(value*2.2,.05,1.15));
   vec3 orbit=paint*(.72+.28*facing)*(.55+.66*stone.g+.32*stone.r);
   vec3 daylight=mix(vec3(.105,.12,.16),vec3(.48+.67*sqrt(max(0.,mu))),smoothstep(-.14,.19,mu));
   base=mix(orbit*daylight,terrain*mix(vec3(.13,.21,.4),vec3(1.),day),fine);
   if(world.x!=1.&&world.x!=3.)base+=paint*.13*exp(-facing*6.)*(1.-fine)*smoothstep(.02,.6,mu);
  }
  if(footprint>0.&&state.x<38.){
   vec2 plane=vec2(dot(local.xy,basis[0].xy),dot(local.xy,normalize(basis[2].xy))-footprint);
   float dist=state.x-6.;
   vec2 f=plane/(vec2(6.,4.)+dist*.3);
   vec2 pad=(abs(plane)-vec2(2.52,2.2))*vec2(1.6,.95);
   float shade=.74*exp(-1.3*dot(f,f))/(1.+dist*.22);
   if(plane.y<0.)shade+=.58*exp(-dot(pad,pad)*2.-dist*3.);
   base*=1.-min(.94,shade*(1.-smoothstep(15.,32.,dist)));
  }
  if(world.x!=0.)base=weatherPath(base,-v,distanceM);
  frag=vec4(base,1.);
 }`,
 hullVS:`
 layout(location=0)in vec3 pos;layout(location=1)in vec3 normal;
 layout(location=2)in vec4 albedo;layout(location=3)in float gear;
 layout(location=4)in float nozzle;
 uniform vec2 drive;
 uniform mat3 body;
 uniform vec3 center;
 out vec3 N,P,panel;out vec4 material;
 void main(){
  vec3 pt=pos*.00025;
  if(gear>.5){
   float extend=1.-smoothstep(35.,136.,state.x);
   if(extend==0.){gl_Position=vec4(2.,2.,2.,1.);return;}
   pt.z*=extend;
   pt.x*=mix(.72,1.,extend);
  }
  vec3 localN=normal;
  if(nozzle>.5){
   float c=cos(drive.x),s=sin(drive.x);
   mat2 turn=mat2(c,s,-s,c);
   vec2 pivot=vec2(-4.0,.11);
   pt.yz=pivot+turn*(pt.yz-pivot);
   localN.yz=turn*localN.yz;
  }
  panel=pt;N=body*localN;P=body*pt+center;material=albedo;
  if(albedo.b>albedo.r&&albedo.a>.01){
   float hot=nozzle>.5?min(1.,drive.y*2.6):smoothstep(6.,16.,state.x);
   material.rgb*=.11+.89*hot;material.a*=hot;
  }
  gl_Position=project(P);
 }`,
 hullFS:`
 uniform mat3 body;in vec3 N,P,panel;in vec4 material;
 float seam(float p,float width){
  float aa=max(.0002,fwidth(p));
  return (1.-smoothstep(width-aa,width+aa,abs(p)))*(1.-smoothstep(.028,.12,aa));
 }out vec4 frag;
 void main(){
  vec3 n=normalize(N),v=normalize(-P);
  vec3 key=normalize(transpose(basis)*sun+vec3(-.2,.64,-.33));
  float beam=max(0.,dot(n,key));
  vec3 env=vec3(.19,.265,.42)+vec3(.41,.45,.54)*max(n.y,0.)+vec3(.14,.23,.38)*max(n.x,0.);
  vec3 lighting=env+vec3(.74,.51,.28)*beam;
  vec3 c=material.rgb*lighting;
  c+=vec3(.6,.8,1.)*(.29*pow(1.-max(dot(n,v),0.),4.)+.4*pow(max(0.,dot(reflect(-key,n),v)),28.));
  if(enhanced>.5){
   vec3 lightDir=normalize(transpose(basis)*sun);
   vec2 q=vec2(abs(panel.x),panel.y);
   float ndv=max(0.,dot(n,v)),rim=pow(1.-ndv,3.);
   float metal=1.-smoothstep(.19,.45,material.r);
   float wing=smoothstep(1.72,2.34,q.x)*(1.-pod);
   float run=q.y+q.x*.64;
   float line=seam(fract(run*.79+.5)-.5,.006)+seam(q.x-2.29,.012)+seam(q.x-3.38,.009);
   float rivets=seam(fract(q.x*3.6)-.5,.045)*seam(fract(run*.79+.46)-.5,.014);
   float stripe=seam(run+.41,.034)*wing;
   vec3 skyFill=mix(vec3(.17,.235,.32),vec3(.51,.57,.65),smoothstep(-.35,.86,n.y));
   float reflection=clamp(dot(reflect(-lightDir,n),v),0.,1.);
   vec3 sheen=vec3(1.,.862,.68)*(.36*pow(reflection,30.)+.65*pow(reflection,134.));
   vec3 paintLight=material.rgb*(skyFill+vec3(.81,.68,.51)*max(0.,dot(n,lightDir)));
   paintLight*=1.-.34*min(line,1.)*wing-.42*stripe-.18*rivets;
   c=mix(c,paintLight+sheen,.73);
   c+=vec3(.24,.51,.8)*rim*(.41+.56*metal);
   float nav=(1.-pod)*smoothstep(3.57,3.73,q.x)*seam(q.y+2.85,.087);
   c+=nav*(panel.x<0.?vec3(1.,.05,.02):vec3(.04,1.,.58));
  }
  // Approximate the swept leading boundary of hull.bin in model metres.
  float span=abs(panel.x),side=step(0.,panel.x);
  float chine=panel.y+.87*span-3.16;
  float wingEdge=smoothstep(1.75,2.55,span)*smoothstep(-.96,-.07,chine);
  float nose=smoothstep(2.4,5.29,panel.y);
  float edgeTemp=mix(entryHeat.z,entryHeat.w,side);
  float temp=mix(mix(entryHeat.x,edgeTemp,wingEdge),entryHeat.y,nose);
  // Keep the physical heat model, localize the visible glow to the outer tips.
  float hotTip=smoothstep(5.25,6.94,span);
  float emission=smoothstep(790.,1570.,temp)*hotTip;
  vec3 incandescence=vec3(1.,.055+.58*smoothstep(1180.,2300.,temp),.025+.37*smoothstep(1600.,2600.,temp));
  c=mix(c,c*.26+incandescence,emission);
  c+=vec3(1.,.46,.18)*mix(shock.x,shock.y,side)*hotTip*wingEdge*(.26+.48*abs(dot(n,body[1])));
  if(pod>.5){
   // The heat shield and its rim, the hottest in the middle of the flow.
   float under=smoothstep(.05,-.5,panel.z);
   float ember=smoothstep(700.,1500.,max(entryHeat.z,entryHeat.y))*under;
   c=mix(c,c*.2+vec3(1.,.34,.09),ember)+vec3(1.,.5,.2)*max(shock.x,shock.y)*under*.6;
  }
  c+=material.rgb*material.a*2.4;
  if(world.x==0.&&weather.x>=-.95&&state.x>1800.&&state.x<5700.){
   vec2 geo=state.zy+vec2(-16.,-5.)*cloudTime/R;
   vec3 banks=banksAt(geo,1.);
   float billow=textureLod(vapor,mat2(311.,-93.,121.,369.)*(geo/(2.*PI))+.14*(banks.rb-.5),1.).r;
   float cover=.69*sampleGlobe(geo,0.).r+.31*banks.r+.31*(billow-.5)+.56*weather.x;
   float path=smoothstep(1800.,2550.,state.x)*(1.-smoothstep(4770.,5700.,state.x));
   c=mix(c,vec3(.82,.88,.93)*daylightAt(sun.z+.026),.18*path*smoothstep(.24,.72,cover));
  }
  frag=vec4(c,1.);
 }`
}
shaders.lifeVS=shaders.skyVS
shaders.lifeFS=`
 uniform highp sampler2D life;
 uniform float cloudInverse;
 in vec3 ray;out vec4 frag;
 void main(){
  vec2 uv=ray.xy/vec2(lens.x*lens.y,-lens.y)+.5;
  frag=texture(life,uv);
  // Same perspective depth as project(). Keep remote haze behind terrain
  // and allow a close wisp to cross only the portion of the hull behind it.
  gl_FragDepth=clamp(lens.w*(1.-lens.z*cloudInverse)/(lens.w-lens.z),0.,1.);
 }`
function globeGrid(count=384,rings=160){
 const vs=new Float32Array(count*(rings+1)*3),ix=new Uint16Array(rings*count*6)
 let j=0
 for(let k=0;k<=rings;k++)for(let i=0;i<count;i++){
  let a=i*Math.PI*2/count,b=k*count+i,c=k*count+(i+1)%count
  vs.set([Math.cos(a),Math.sin(a),k/rings],3*b)
  if(k<rings){ix.set([b,b+count,c+count,b,c+count,c],j);j+=6}
 }
 return {vs,ix}
}
function hullPose(p,aspect){
 if(p.mountPose)return p.mountPose
 // Model coordinates are right, forward, up. Camera coordinates are
 // right, up, forward. A chase boom lags a turn and tracks pitch.
 let ground=smooth(72,15,p.h)
 let a=mix(.23+.13*p.pilot,p.pitch,ground),b=.43*p.bank*(1-ground),c=-p.bank*.105*(1-ground)
 let cx=Math.cos(c),sx=Math.sin(c),r=[cx,0,-sx],f=[sx*Math.cos(a),Math.sin(a),cx*Math.cos(a)]
 let u=cross(f,r),body=[add(mul(r,Math.cos(b)),u,-Math.sin(b)),f,add(mul(u,Math.cos(b)),r,Math.sin(b))]
 let z=Math.max(25,22/aspect)*(1+.13*Math.max(0,p.thrust)),center=[0,-z*.173,z]
 // The camera sits six metres above the gear. Keep the soles on the
 // same plane as the terrain under the chase camera at zero clearance.
 center[1]=mix(center[1],(-4.2+z*Math.sin(p.pitch))/Math.cos(p.pitch),ground)
 return {center,body}
}
// Rebuild the chain belonging to a single RGBA layer. A global
// generateMipmap here would invalidate 37 other slices on every edit.
// Edit pages occupy the middle 64² texels, including transparent edges.
function surfaceAtlas(gl){
 const slots=new Map(),sizes=Array.from({length:8},(_,i)=>new Uint8Array(4*(128>>i)**2))
 function upload(layer,rgba){
  let src=rgba
  if(src.length===64*64*4){
   src=sizes[0]
   for(let y=0;y<64;y++)src.set(rgba.subarray(y*256,y*256+256),(32+y)*512+128)
  }
  for(let level=0,n=128;n;n>>=1,level++){
   gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,level,0,0,layer,n,n,1,gl.RGBA,gl.UNSIGNED_BYTE,src)
   if(n===1)break
   const dst=sizes[level+1],stride=4*n
   let k=0
   for(let j=0;j<n;j+=2)for(let i=j*stride;i<(j+1)*stride;i+=8)
    for(let c=i;c<i+4;c++)dst[k++]=(src[c]+src[c+4]+src[c+stride]+src[c+stride+4]+2)>>2
   src=dst
  }
 }
 function update(tiles){
  const keep=new Set(tiles)
  for(const t of slots.keys())if(!keep.has(t))slots.delete(t)
  const used=new Set(slots.values())
  const data=new Float32Array(tiles.length*4)
  let next=3
  for(const [i,t] of tiles.entries()){
   if(!slots.has(t)){
    while(used.has(next))next++
    upload(next,new Uint8Array(t.pixels.buffer,t.pixels.byteOffset,t.pixels.byteLength))
    slots.set(t,next++)
   }
   data.set([t.x,t.y,.5/t.r,slots.get(t)],4*i)
  }
  return data
 }
 return {upload,update}
}
async function buildRenderer(gl,fixedResolution=false){
 function program(name){
  let prog=gl.createProgram()
  for(const [type,ext] of [[gl.VERTEX_SHADER,'VS'],[gl.FRAGMENT_SHADER,'FS']]){
   let sh=gl.createShader(type)
   gl.shaderSource(sh,shaders.common+shaders[name+ext]);gl.compileShader(sh)
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(name+ext+' '+gl.getShaderInfoLog(sh))
   gl.attachShader(prog,sh);gl.deleteShader(sh)
  }
  gl.linkProgram(prog)
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
  gl.useProgram(prog)
  let loc={}
  for(let key of ['turn','at','veil','cloudInverse','regionalPages[0]','changedCount','changed[0]','snowState','terrainTune','riverDrift','landRecipe','hasColour','hasCover','entryHeat','shock','pod','airLayer','enhanced','basis','sun','sky','lens','tile','state','body','center','drive','footprint','deckSamples','deckHeight','cloudTime','chartOrigin','chartHeight','riverCentre[0]','survey','detail32','detail8','weather','world','paint','lunarChart','lunarHidden','pitGrid[0]'])loc[key]=gl.getUniformLocation(prog,key)
  ;['worldMap','basin','rockMap','noiseMap','milky','vapor'].forEach((key,i)=>gl.uniform1i(gl.getUniformLocation(prog,key),i))
  gl.uniform1i(gl.getUniformLocation(prog,'earthColour'),4)
  gl.uniform1i(gl.getUniformLocation(prog,'landSamples'),16)
  gl.uniform1i(gl.getUniformLocation(prog,'district'),6)
  gl.uniform1i(gl.getUniformLocation(prog,'airDepth'),7)
  gl.uniform1i(gl.getUniformLocation(prog,'reliefPatch'),8)
  gl.uniform1i(gl.getUniformLocation(prog,'surfaceTint'),9)
  gl.uniform1i(gl.getUniformLocation(prog,'coastWorld'),10)
  gl.uniform1i(gl.getUniformLocation(prog,'coastBasin'),11)
  for(const [unit,key] of [[12,'islandChart'],[13,'uplands'],[14,'valleys'],[15,'channels']])
   gl.uniform1i(gl.getUniformLocation(prog,key),unit)
  return {prog,loc}
 }
 const earth=program('earth'),stars=program('sky'),hull=program('hull'),life=program('life'),warden=program('titan'),giant=program('giant'),shade=program('shade')
 const guardians=gl.createVertexArray(),guardianBuffer=gl.createBuffer()
 gl.bindVertexArray(guardians);gl.bindBuffer(gl.ARRAY_BUFFER,guardianBuffer)
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,16,0)
 gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,true,16,12)
 gl.bindVertexArray(null)
 // The pictures of Titans seen from high up, by their number (`afar` in giants.js).
 const giantMeshes=new Map()
 function keepGiant(id,corners){
  let own=giantMeshes.get(id)
  if(!own){
   giantMeshes.set(id,own={vao:gl.createVertexArray(),buffer:gl.createBuffer()})
   gl.bindVertexArray(own.vao);gl.bindBuffer(gl.ARRAY_BUFFER,own.buffer)
   gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,16,0)
   gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,true,16,12)
   gl.bindVertexArray(null)
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,own.buffer);gl.bufferData(gl.ARRAY_BUFFER,corners,gl.DYNAMIC_DRAW)
  own.count=corners.byteLength/16
 }
 function dropGiant(id){
  const own=giantMeshes.get(id);if(!own)return
  gl.deleteVertexArray(own.vao);gl.deleteBuffer(own.buffer);giantMeshes.delete(id)
 }
 const grid=globeGrid()
 function geometry(data,attrs,index){
  let vao=gl.createVertexArray();gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
  attrs.forEach((args,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,...args)})
  if(index){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW)}
  gl.bindVertexArray(null)
  return vao
 }
 let globeVAO=geometry(grid.vs,[[3,gl.FLOAT,false,0,0]],grid.ix)
 let max=gl.getParameter(gl.MAX_TEXTURE_SIZE)
 const pack=globalThis.texturePack?.(gl)||null
 const mobile=earthBoot.state.mobile
 const files=['earth','basin','range','relief','galaxy','vapor']
 // Two in flight, yield between uploads and avoid decoding every large map at once.
 let pits=null
 let next=0,starAtlas,dayAtlas,coverAtlas,moonAtlas,moonWidth=0,moonLoading=false,moonPending=false
 // Only fetch the large lunar dataset when approaching the Moon. Keep
 // the small sky atlas ready throughout, including on a failed fetch.
 const lunarWidth=mobile||max<8192?4096:8192
 function requestMoon(){
  if(moonLoading||max<4096)return
  moonLoading=moonPending=true
  earthBoot.download((lunarWidth===4096?'compact/':'')+'moon.webp').then(async data=>{
   const image=await createImageBitmap(new Blob([data],{type:'image/webp'}))
   if(image.width!==lunarWidth||gl.isContextLost())return image.close()
   const texture=gl.createTexture()
   gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,texture)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
   // One-channel luminance keeps the 8k orbital texture to 32 MiB before mipmaps.
   await pour(gl.TEXTURE4,texture,image,gl.R8,gl.RED)
   gl.generateMipmap(gl.TEXTURE_2D)
   gl.deleteTexture(moonAtlas);moonAtlas=texture;moonWidth=lunarWidth
  }).catch(error=>console.warn('Lunar survey unavailable',error)).finally(()=>{moonPending=false})
 }
 // A whole planetary map handed over at once holds up a frame of flight.
 // Give it to the driver in strips. Leaves the texture bound to its unit.
 async function pour(unit,texture,image,internal=gl.RGBA,format=gl.RGBA){
  const {width,height}=image
  for(let y=-1;y<height;y=y<0?0:y+256){
   gl.activeTexture(unit);gl.bindTexture(gl.TEXTURE_2D,texture)
   if(y<0)gl.texImage2D(gl.TEXTURE_2D,0,internal,width,height,0,format,gl.UNSIGNED_BYTE,null)
   else{
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS,y)
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,y,width,Math.min(256,height-y),format,gl.UNSIGNED_BYTE,image)
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0)
   }
   await earthBoot.delay()
  }
  image.close()
  gl.activeTexture(unit);gl.bindTexture(gl.TEXTURE_2D,texture)
 }
 // Loaded ahead for a trip, this page must not disturb the one in view.
 const unseen=!!globalThis.voyage?.waiting
 const coverDownload=globalThis.builtWorld?Promise.resolve(new ImageData(new Uint8ClampedArray(builtWorld.maps.cover.buffer),2048,1536)):earthBoot.download('ground-cover.webp?v=72').catch(()=>null)
 async function upload(){
  while(next<files.length){
   const i=next++,name=files[i]
   let blob=new Blob([await earthBoot.download((mobile?'compact/':'')+name+'.webp'+(name==='earth'?'?v=418':''))],{type:'image/webp'}),bmp=await createImageBitmap(blob,unseen&&i===0?{resizeWidth:4096,resizeHeight:2048,resizeQuality:'high'}:{})
   let limit=Math.min(max,i===0?4096:i===1&&(innerWidth<850||earthBoot.state.level===2||earthBoot.state.level!==1&&earthBoot.state.graphics?.tier===2)?4096:8192)
   if(bmp.width>limit){
    // Whole blocks of four, so that it can be packed (texture-pack.js).
    let small=await createImageBitmap(bmp,{resizeWidth:limit,resizeHeight:4*Math.round(bmp.height*limit/bmp.width/4),resizeQuality:'high'})
    bmp.close();bmp=small
   }
   if(gl.isContextLost()){bmp.close();throw Error('Lost flight graphics while preparing maps')}
   gl.activeTexture(gl.TEXTURE0+i)
   const texture=gl.createTexture()
   if(i===4)starAtlas=texture
   gl.bindTexture(gl.TEXTURE_2D,texture)
   // The star map is only ever read at full size. Its mipmaps would
   // hold a third more graphics memory for nothing.
   const flat=i===4
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,flat?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
   if(i!==2&&i!==3&&i!==5)gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
   const {width,height}=bmp
   if(unseen)await pour(gl.TEXTURE0+i,texture,bmp)
   else{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bmp);bmp.close()}
   if(!flat)gl.generateMipmap(gl.TEXTURE_2D)
   // The range holds ground heights, which must stay exact.
   if(i!==2)pack?.swap(gl.TEXTURE_2D,texture,width,height,{unit:i,opaque:true,...(flat?{levels:1,done(t){starAtlas=t}}:{})})
   await earthBoot.delay()
  }
 }
 if(mobile)await upload()
 else await Promise.all([upload(),upload()])
 // Unit 4 can be shared: the globe and sky never draw in the same pass.
 // NASA Blue Marble Next Generation via basemap-data 2.0.0. The existing
 // RGB map remains the source for cloud patterns and nighttime cities.
 // A built world has no photograph. Its own ground cover, below, does it all.
 if(!globalThis.builtWorld)try{
  const data=await earthBoot.download((mobile?'compact/':'')+'earth-color.webp')
  const limit=Math.min(max,mobile?2048:earthBoot.state.level===1?5400:earthBoot.state.level===2?2560:4096)
  const bitmap=await createImageBitmap(new Blob([data],{type:'image/webp'}),{resizeWidth:limit,resizeHeight:limit/2,resizeQuality:'high',colorSpaceConversion:'none'})
  dayAtlas=gl.createTexture()
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,dayAtlas)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  if(unseen)await pour(gl.TEXTURE4,dayAtlas,bitmap)
  else{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);bitmap.close()}
  gl.generateMipmap(gl.TEXTURE_2D)
  if(gl.getError()!==gl.NO_ERROR){gl.deleteTexture(dayAtlas);dayAtlas=null}
  else pack?.swap(gl.TEXTURE_2D,dayAtlas,limit,limit/2,{unit:4,opaque:true,done(t){dayAtlas=t}})
 }catch(error){dayAtlas=null;console.warn('Using climate colours',error)}
 // Make the ground hierarchy available from the first orbital frame.
 await coverDownload.then(async bytes=>{
  if(!bytes)return
  const bmp=await createImageBitmap(bytes instanceof ArrayBuffer?new Blob([bytes],{type:'image/webp'}):bytes,{colorSpaceConversion:'none',premultiplyAlpha:'none'})
  const unit=gl.getParameter(gl.ACTIVE_TEXTURE)
  const tex=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+16);gl.bindTexture(gl.TEXTURE_2D,tex)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  if(unseen)await pour(gl.TEXTURE0+16,tex,bmp)
  else{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bmp);bmp.close()}
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.activeTexture(unit)
  if(gl.getError()===gl.NO_ERROR)coverAtlas=tex
  else gl.deleteTexture(tex)
 }).catch(error=>console.warn('Ground survey unavailable',error))
 const packed=[[3,gl.SHORT,false,16,0],[3,gl.BYTE,true,16,6],[4,gl.UNSIGNED_BYTE,true,16,12],[1,gl.UNSIGNED_BYTE,false,16,9],[1,gl.UNSIGNED_BYTE,false,16,10]]
 const mesh=earthBoot.hull,shipVAO=geometry(mesh,packed),podMesh=globalThis.dropPod?.model(),podVAO=podMesh?geometry(podMesh,packed):null
 if(gl.getError()!==gl.NO_ERROR)throw Error('GPU initialization failed')
 const patch=gl.createTexture()
 gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D_ARRAY,patch)
 gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
 gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
 gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.R16UI,128,128,3)
 // Reuse the masks that were decoded for the surface at boot.
 const coast=alpine.coast(),areas=await habitat.area()
 for(const [unit,w,offset] of [[10,2048,0],[11,1536,2048*1024]]){
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  // Build the mip chain from measured land fractions. The unfiltered
  // level retains the exact collision mask (including its thresholds).
  gl.pixelStorei(gl.UNPACK_ROW_LENGTH,3584)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,w,1024,0,gl.RED,gl.UNSIGNED_BYTE,areas,unit===10?0:2048)
  gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,1024,gl.RED,gl.UNSIGNED_BYTE,coast,offset)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 }
 gl.activeTexture(gl.TEXTURE12);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,768,1024,0,gl.RED,gl.UNSIGNED_BYTE,alpine.islands())
 for(const [unit,name] of [[13,'uplands'],[14,'valleys']]){
  const data=await earthBoot.download(name+(earthBoot.land?'-2':'')+'.webp'+(name==='valleys'?'?v=193':'?v=234'))
  const bmp=await createImageBitmap(new Blob([data],{type:'image/webp'}),{premultiplyAlpha:'none',colorSpaceConversion:'none'})
  const target=unit===13?gl.TEXTURE_2D_ARRAY:gl.TEXTURE_2D
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(target,gl.createTexture())
  if(unit===13){
   gl.texStorage3D(target,10,gl.RGBA8,512,512,4)
   gl.texSubImage3D(target,0,0,0,0,512,512,1,gl.RGBA,gl.UNSIGNED_BYTE,bmp)
  }else gl.texImage2D(target,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bmp)
  bmp.close();gl.generateMipmap(target)
  if(unit===13)await alpine.reliefPyramid((level,n,data,materials)=>{
   gl.texSubImage3D(target,level,0,0,3,n,n,1,gl.RGBA,gl.UNSIGNED_BYTE,alpine.landforms()[level])
   gl.texSubImage3D(target,level,0,0,2,n,n,1,gl.RGBA,gl.UNSIGNED_BYTE,materials)
   gl.texSubImage3D(target,level,0,0,1,n,n,1,gl.RGBA,gl.UNSIGNED_BYTE,data)
  },earthBoot.delay)
  gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  await earthBoot.delay()
 }
 gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 if(typeof earthChart!=='undefined')earthChart.channels(gl,habitat.waterways())
 else gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,2048,1536,0,gl.RED,gl.UNSIGNED_BYTE,habitat.waterways())
 gl.generateMipmap(gl.TEXTURE_2D)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 if(gl.getError()!==gl.NO_ERROR)throw Error('Terrain chart upload failed')
 const cityTex=typeof earthChart!=='undefined'?earthChart.upload(gl,6):null
 const tint=gl.createTexture()
 gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tint)
 gl.texStorage3D(gl.TEXTURE_2D_ARRAY,8,gl.RGBA8,128,128,38)
 const atlas=surfaceAtlas(gl)
 let sentChanges
 gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 const regionalId=[],regionData=new Float32Array(12)
 const surveyId=[-1,-1,-1],names=['survey','detail32','detail8']
 const optical=gl.createTexture()
 gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,optical)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,2,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 const wildlife=gl.createTexture()
 gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,wildlife)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 // Clear from the start. A sheet the browser can't hand over would otherwise
 // read as solid black, over the whole planet.
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
 const sheets=[]
 gl.useProgram(life.prog);gl.uniform1i(gl.getUniformLocation(life.prog,'life'),6)
 let effects=null
 let scale=1,last=0,cost=16,index=0,stalls=0,priorLevel=-1
 // Behind the ground only a strip of the globe shows: from where the ground
 // thins out (alpine.js) up to the horizon, and the sky once that hands over.
 function strip(p,aspect,height){
  const low=-1.05*p.h/Math.max(3000,1.04*p.h),high=p.h>1690?1:.012-Math.sqrt(p.h/3185500)
  let from=height,to=0
  for(let j=0;j<=48;j++)for(let i=-4;i<=4;i++){
   const x=i/4*aspect*p.fov/2,y=(j/24-1)*p.fov/2,up=(p.basis[0][2]*x+p.basis[1][2]*y+p.basis[2][2])/Math.hypot(x,y,1)
   if(up>=low&&up<=high){from=Math.min(from,(j-1)/48*height);to=Math.max(to,(j+1)/48*height)}
  }
  return [Math.max(0,Math.floor(from)),Math.max(0,Math.ceil(Math.min(height,to)-Math.max(0,from)))]
 }
 function render(p,w,h,showHull){
  const now=performance.now(),elapsed=now-last,level=earthBoot.state.level
  sheets.length=0
  // A slow GPU can miss every old 160 ms cutoff. Count sustained misses
  // while flying, excluding tab switches. Keep HUD and star chart native.
  if(level!==priorLevel){scale=1;index=stalls=0;cost=16;priorLevel=level}
  if(!fixedResolution&&(mobile||level!==1)&&last&&elapsed<1600&&!document.hidden&&!globalThis.voyage?.loading){
   cost=mix(cost,Math.min(180,elapsed),.13)
   stalls=elapsed>90?stalls+1:0
   if(stalls>=5||++index>=32){
    const floor=[mobile?(cost>65?.32:.42):cost>65?.5:.68,.62,cost>65?.28:.36][level]
    if(cost>22)scale=Math.max(Math.min(scale,floor),scale*(stalls>=5?.84:cost>40?.89:.94))
    else if(cost<17.3)scale=Math.min(1,scale+.06)
    index=stalls=0
   }
  }else{index=stalls=0}
  last=now
  const pixels=mobile?[700000,1000000,430000]:[2220000,3600000,900000]
  // Behind the finished ground the globe shows only what lies far away, softened
  // by air. Half the pixels are enough for that, and pay for drawing both.
  const behind=typeof alpine!=='undefined'&&alpine.beyond?.(p)>0&&alpine.weight(p)===1
  const target=Math.min(1,Math.sqrt(pixels[level]/(w*h)))*scale*(behind?.7:1)
  const width=Math.round(target*w),height=Math.round(target*h)
  if(!fixedResolution&&(!earthBoot.state.flightSize||gl.canvas.width!==width||gl.canvas.height!==height))
   earthBoot.state.flightSize=width+' × '+height
  if(gl.canvas.width!==width)gl.canvas.width=width
  if(gl.canvas.height!==height)gl.canvas.height=height
  if(!p.body){
   gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,optical)
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,256,2,gl.RGBA,gl.UNSIGNED_BYTE,airProfile.build(p.h))
  }
  gl.viewport(0,0,width,height)
  let aspect=w/h,basis=p.basis.flat(),sky=p.sky.flat()
  const set=({prog,loc},solid=false)=>{
   gl.useProgram(prog)
   if(loc.entryHeat){
    gl.uniform4f(loc.entryHeat,p.skin||290,p.tip||290,p.port||290,p.starboard||290)
    gl.uniform2f(loc.shock,p.glowL||0,p.glowR||0)
   }
   if(loc.snowState){
    const state=globalThis.worldClimate?.snowState?.()
    gl.uniform4f(loc.snowState,state?.[0]||0,state?.[1]||0,+!!state,state?.[2]||0)
   }
   if(loc.terrainTune)gl.uniform4fv(loc.terrainTune,p.tune||[0,0,0,0])
   if(loc.landRecipe)gl.uniform1f(loc.landRecipe,alpine.hydro?.()?.worldLand?.(-1)??0)
   if(loc.riverDrift)gl.uniform1f(loc.riverDrift,alpine.hydro?.()?.riversAge?.(-1)??0)
   if(loc.airLayer)gl.uniform1f(loc.airLayer,+(p.aerial!==false))
   if(loc.enhanced)gl.uniform1f(loc.enhanced,typeof trials!=='undefined'&&trials.classic?0:1)
   if(loc.deckHeight)gl.uniform1f(loc.deckHeight,height)
   if(loc.cloudTime)gl.uniform1f(loc.cloudTime,p.cloudTime??p.time)
   if(loc.deckSamples)gl.uniform1f(loc.deckSamples,level===2||mobile?4:6)
   gl.uniformMatrix3fv(loc.basis,false,basis);gl.uniformMatrix3fv(loc.sky,false,sky)
   gl.uniform4fv(loc.world,p.world);gl.uniform3fv(loc.paint,worldRGB(p.body));gl.uniform4fv(loc.weather,p.weather);gl.uniform3fv(loc.sun,p.sun);gl.uniform4f(loc.state,p.h,p.lat,p.lon,p.time)
   gl.uniform4f(loc.lens,aspect,p.fov,solid?.14:Math.max(.07,p.h*.025),solid?500:16000000+p.h)
   if(loc.lunarChart&&p.body===1){gl.uniform4fv(loc.lunarChart,regolith.chart(p));gl.uniform1f(loc.lunarHidden,typeof alpine!=='undefined'?alpine.solidReach?.(p)||0:0)}
   gl.uniform2f(loc.tile,((p.lon+Math.PI)*R)%163840,((p.lat+Math.PI*.5)*R)%163840)
  }
  gl.clear(gl.DEPTH_BUFFER_BIT)
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE)
  const pose=hullPose(p,aspect)
  set(earth)
  // The craters are drawn into their maps just before the globe needs them.
  if(p.body===1&&typeof regolith!=='undefined'){
   pits??=regolith.maps(gl,[8,32,128,512,2048],6,mobile?512:1024)||{}
   if(pits.update){pits.update(p,p.h*p.fov/gl.canvas.height);gl.uniform4fv(earth.loc['pitGrid[0]'],pits.grid)}
  }
  // Earth and Moon use the same sampler slot, in mutually exclusive passes.
  if(p.body===1||typeof s!=='undefined'&&s?.trip?.to===1)requestMoon()
  const moonSource=typeof lunarSky!=='undefined'&&lunarSky.atlas
  if(p.body===1&&moonSource&&moonSource.naturalWidth>moonWidth){
   moonWidth=moonSource.naturalWidth
   moonAtlas??=gl.createTexture()
   gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,moonAtlas)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,moonSource)
   gl.generateMipmap(gl.TEXTURE_2D)
  }
  const surfaceMap=p.body===1?moonAtlas:dayAtlas
  gl.uniform1f(earth.loc.hasColour,surfaceMap?1:0)
  gl.uniform1f(earth.loc.hasCover,coverAtlas?1:0)
  gl.activeTexture(gl.TEXTURE0+16);gl.bindTexture(gl.TEXTURE_2D,coverAtlas||dayAtlas||starAtlas)
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,surfaceMap||starAtlas)
  if(cityTex)cityTex(earth.loc['riverCentre[0]'],earth.loc.chartHeight,...(p.body?[0,0]:alpine.local(p)),p.body?1e9:p.h)
  if(!p.body){
   const [x,y]=alpine.local(p)
   gl.uniform4f(earth.loc.chartOrigin,x,y,x%8192,y%8192)
  }
  const patchData=typeof alpine!=='undefined'&&alpine.survey?alpine.survey(p):null
  for(let i=0;i<3;i++){
   const page=i?patchData?.children[i-1]:patchData
   const loc=earth.loc[names[i]]
   if(!page){gl.uniform4f(loc,0,0,0,0);continue}
   if(surveyId[i]!==page.id){
    gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D_ARRAY,patch)
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,128,128,1,gl.RED_INTEGER,gl.UNSIGNED_SHORT,page.data)
    gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tint)
    atlas.upload(i,page.color)
    surveyId[i]=page.id
   }
   gl.uniform4f(loc,page.dx,page.dy,page.weight,patchData.eye)
  }
  const pages=alpine.regional?.(p)||[]
  regionData.fill(0)
  for(const [i,page] of pages.entries()){
   if(!page)continue
   regionData.set([page.dx,page.dy,page.step,page.weight],4*i)
   if(regionalId[i]===page.id)continue
   gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tint)
   atlas.upload(35+i,page.color)
   regionalId[i]=page.id
  }
  gl.uniform4fv(earth.loc['regionalPages[0]'],regionData)
  const changes=(p.body||0)===(globalThis.groundId||0)&&globalThis.godMode?.surface?.(p)
  gl.uniform1i(earth.loc.changedCount,changes?.length||0)
  if(changes&&changes!==sentChanges){
   sentChanges=changes
   gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tint)
   const placement=atlas.update(changes)
   if(placement.length)gl.uniform4fv(earth.loc['changed[0]'],placement)
  }
  gl.uniform1f(earth.loc.footprint,showHull&&!p.walk?pose.center[2]*Math.cos(p.pitch)+pose.center[1]*Math.sin(p.pitch):0)
  // Last, because the river charts claim the same slot every frame.
  if(p.body===1)pits?.bind?.()
  if(behind){const [from,rows]=strip(p,aspect,height);gl.enable(gl.SCISSOR_TEST);gl.scissor(0,from,width,rows);showHull=false}
  gl.bindVertexArray(globeVAO);if(typeof costScope!=='undefined'&&costScope.on)costScope.space(gl,'Planet / clouds',()=>gl.drawElements(gl.TRIANGLES,grid.ix.length,gl.UNSIGNED_SHORT,0));else gl.drawElements(gl.TRIANGLES,grid.ix.length,gl.UNSIGNED_SHORT,0)
  gl.bindVertexArray(null);gl.disable(gl.CULL_FACE)
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,starAtlas)
  // Sky fragments behind terrain are rejected before sampling the stars.
  gl.depthFunc(gl.LEQUAL);set(stars);if(typeof costScope!=='undefined'&&costScope.on)costScope.space(gl,'Sky / clouds',()=>gl.drawArrays(gl.TRIANGLES,0,3));else gl.drawArrays(gl.TRIANGLES,0,3);gl.depthFunc(gl.LESS)
  if(behind)gl.disable(gl.SCISSOR_TEST)
  const rig=typeof alpine!=='undefined'&&alpine.flightGiants?.(p,width,height)
  if(rig){
   set(warden)
   gl.bindVertexArray(guardians);gl.bindBuffer(gl.ARRAY_BUFFER,guardianBuffer)
   gl.bufferData(gl.ARRAY_BUFFER,rig,gl.DYNAMIC_DRAW)
   const vertices=rig.byteLength/16
   gl.drawArrays(gl.TRIANGLES,0,vertices)
   gl.bindVertexArray(null)
  }
  const crowd=typeof alpine!=='undefined'&&alpine.distantGiants?.(p,aspect,keepGiant,dropGiant)
  if(crowd?.length){
   set(shade);gl.bindVertexArray(null);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)
   for(const {shade:q,day,show} of crowd){
    gl.uniform3fv(shade.loc.at,q.at);gl.uniformMatrix3fv(shade.loc.turn,false,[...q.long,...q.wide,0,0,0]);gl.uniform2f(shade.loc.veil,(.25+.4*day)*show,0)
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
   }
   gl.depthMask(true);gl.disable(gl.BLEND)
   set(giant)
   for(const q of crowd){
    const own=giantMeshes.get(q.id);if(!own?.count)continue
    gl.uniformMatrix3fv(giant.loc.turn,false,q.turn);gl.uniform3fv(giant.loc.at,q.at)
    // The air is some 8 km deep.
    const air=8000*(1-Math.exp(-p.h/8000))/Math.max(p.h,1)*q.d
    gl.uniform3f(giant.loc.veil,.8*(1-Math.exp(-air/95000)),q.day,q.show)
    gl.bindVertexArray(own.vao)
    // One that fades is drawn into the depth first, so that its far side doesn't show through.
    if(q.show<1){gl.colorMask(false,false,false,false);gl.drawArrays(gl.TRIANGLES,0,own.count);gl.colorMask(true,true,true,true);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND)}
    gl.drawArrays(gl.TRIANGLES,0,own.count)
    if(q.show<1){gl.disable(gl.BLEND);gl.depthFunc(gl.LESS)}
   }
   gl.bindVertexArray(null)
  }
  // Close to the ground this is only the far land, or the sky and the horizon
  // of a world without air. Whatever lives or burns there the ground draws.
  const backdrop=behind||typeof alpine!=='undefined'&&alpine.openSky?.(p)&&alpine.weight(p)===1
  const animals=p.body===0||backdrop?null:habitat.draw(p,width,height)
  function composite(canvas,inverse=0,close=false){
   const lost=!!canvas.getContext?.('2d')?.isContextLost?.()
   sheets.push(canvas.width+'×'+canvas.height+(lost?' lost':''))
   if(lost||!canvas.width||!canvas.height||!Number.isFinite(inverse))return
   if(!inverse)gl.disable(gl.DEPTH_TEST)
   gl.depthMask(false);gl.depthFunc(gl.LEQUAL)
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
   set(life,close);gl.uniform1f(life.loc.cloudInverse,inverse)
   gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,wildlife)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas)
   gl.drawArrays(gl.TRIANGLES,0,3)
   gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST)
   gl.depthMask(true);gl.depthFunc(gl.LESS)
  }
  if(animals)composite(animals)
  if(p.walk&&p.ship&&!p.surfaceCrew&&!backdrop){
   const [x,y,d]=surfaceDelta(p,p.ship.lat,p.ship.lon)
   if(d<130&&d>1.6){
    const ang=p.ship.yaw
    pose.center=toBasis(p.basis,[x,y,1.8-p.h])
    pose.body=[[Math.cos(ang),-Math.sin(ang),0],[Math.sin(ang),Math.cos(ang),0],[0,0,1]].map(a=>toBasis(p.basis,a))
    showHull=pose.center[2]>-3
   }
  }
  // The globe and chase model use separate clipping ranges. Resolve
  // distant plumes against the globe before clearing depth for the ship.
  const banks=behind?null:globalThis.atmosphere?.layer?.(p,width,height)
  if(banks)for(const b of banks)if(!showHull||b.inverse<1/53)composite(b.canvas,b.inverse)
  // Blasts and fires last, as on the ground, so no cloud deck hides them.
  if(globalThis.farEffects&&!p.body&&!behind)(effects??=farEffects.pass(gl,mobile)).draw(p,width,height)
  // The drop pod, or the ship. While the pod is out the ship may be in view too.
  const own=podVAO&&dropPod.out(),parent=own?dropPod.mother(p):null
  if(parent){
   const near=parent.far<450
   gl.clear(gl.DEPTH_BUFFER_BIT);set(hull,true)
   if(!near)gl.uniform4f(hull.loc.lens,aspect,p.fov,2,60000)
   gl.uniform1f(hull.loc.pod,0);gl.uniform2f(hull.loc.drive,0,.08)
   gl.uniform4f(hull.loc.entryHeat,290,290,290,290);gl.uniform2f(hull.loc.shock,0,0)
   gl.uniformMatrix3fv(hull.loc.body,false,parent.body.flat());gl.uniform3fv(hull.loc.center,parent.center)
   gl.bindVertexArray(shipVAO);gl.drawArrays(gl.TRIANGLES,0,mesh.byteLength/16);gl.bindVertexArray(null)
   if(!near)gl.clear(gl.DEPTH_BUFFER_BIT)
  }
  if(showHull){
   if(!parent)gl.clear(gl.DEPTH_BUFFER_BIT)
   set(hull,true);gl.uniform1f(hull.loc.pod,own?1:0)
   gl.uniform2f(hull.loc.drive,p.walk?Math.PI/2:p.nozzle||0,p.walk?0:p.burn||0)
   gl.uniformMatrix3fv(hull.loc.body,false,pose.body.flat());gl.uniform3fv(hull.loc.center,pose.center)
   gl.bindVertexArray(own?podVAO:shipVAO);gl.drawArrays(gl.TRIANGLES,0,(own?podMesh:mesh).byteLength/16);gl.bindVertexArray(null)
   if(banks)for(const b of banks)if(b.inverse>=1/53)composite(b.canvas,b.inverse,true)
  }
 }
 // Still fetching the map of the world in view.
 Object.defineProperty(render,'pending',{get:()=>moonPending})
 // How finely a slow computer can afford to draw.
 Object.defineProperty(render,'scale',{get:()=>scale,set(v){scale=v;index=stalls=0}})
 // What the last picture was made from, for a note about a wrong one. Asking
 // for errors waits for the graphics card, so only a note may do it.
 render.report=p=>{
  const fix=v=>Array.from(v||[],n=>Number.isFinite(n)?+n.toFixed(3):String(n))
  return {size:gl.canvas.width+'×'+gl.canvas.height,weather:fix(p.weather),sun:fix(p.sun),sheets:sheets.slice(),error:gl.getError(),lost:gl.isContextLost()}
 }
 return render
}
