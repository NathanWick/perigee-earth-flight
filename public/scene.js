// Local positions are measured in metres from the sub-camera point. Keeping
// the planet centre out of the projection matrix preserves near-ground detail.
const shaders = {
 common:`#version 300 es
 precision highp float;
 precision highp int;
 const float R=6371000., PI=3.14159265359;
 uniform vec4 world;
 uniform vec3 paint;
 uniform vec4 state; // altitude, lat, lon, simulation time
 uniform vec4 lens; // aspect, full sensor height at unit distance, near, far
 uniform mat3 basis, sky;
 uniform vec3 sun;
 uniform highp sampler2D worldMap, basin, rockMap, noiseMap, milky;
 uniform vec2 tile;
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
 uniform float deckSamples;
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
  return c>0.?root-b:-b-root;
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
 float regionalWeight(float h){return smoothstep(38000.,117000.,h);}
 uniform vec4 weather; // cover bias, precipitation, electric activity, sun flash
 vec3 weatherPath(vec3 color,vec3 d,float farT){
  if(weather.x<-.95||(world.x>.5&&world.x!=11.))return color;
  float h=state.x;
  if(h>=380000.||(h>=10500.&&d.z>=0.))return color;
  float close=1.-smoothstep(40000.,380000.,h);
  if(world.x==0.){
   close*=1.-regionalWeight(h);
   if(close<=0.)return color;
  }
  float rain=weather.y;
  vec2 wind=vec2(-16.,-5.)*state.w;
  vec2 speed=d.xy/vec2(max(.12,cos(state.y)),1.);
  vec2 here=(state.zy*R+wind)/96000.;
  float start=(h>=1800.&&h<=5700.)?0.:shell(h>5700.?5700.:1800.,d.z,h);
  float last=shell(h>5700.||(h>=1800.&&d.z<0.)?1800.:5700.,d.z,h);
  // A grazing ray can miss the inner deck completely and leave via
  // the far side of the outer shell. Keep that path through the cloud.
  if(start>=0.&&h>=1800.&&last<0.){
   float b=(R+h)*d.z;
   last=sqrt(max(0.,b*b+(5700.-h)*(2.*R+5700.+h)))-b;
  }
  float end=start<0.?-1.:min(min(farT,530000.),last);
  float slope=d.z+.5*(start+end)*(1.-d.z*d.z)/(R+h);
  // Thin ice clouds at a separate altitude and wind speed. Their
  // parallax and solar illumination differ from those of low clouds.
  float cirrus=shell(10500.,d.z,h);
  if(cirrus>0.&&cirrus<min(520000.,farT)){
   vec2 uv=(state.zy*R+speed*cirrus+1.7*wind)/96000.;
   float ice=textureLod(vapor,mat2(.49,-.89,.89,.49)*uv*vec2(.43,2.8),clamp(log2(1.+cirrus/29000.),0.,5.)).b;
   float sunTop=dot(normalize(vec3(0.,0.,R+h)+d*cirrus),sun);
   float haze=smoothstep(.48,.81,ice)*(.26+.12*rain)*close*(1.-smoothstep(290000.,520000.,cirrus));
   color=mix(color,daylightAt(sunTop+.05)*vec3(.95,.966,1.),haze);
  }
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
   float region=frontMap.r;
   vec2 weatherGeo=state.zy+(speed*middle+wind)/R;
   float transition=world.x==0.?smoothstep(8000.,52000.,middle):0.;
   if(transition>0.){
    vec2 onSphere=geoAt(normalize(vec3(0.,0.,R+h)+d*middle))+wind/R;
    weatherGeo=mix(weatherGeo,onSphere,transition);
   }
   float synoptic=sampleGlobe(weatherGeo,max(0.,log2(max(1.,middle/70000.)))).r;
   region=mix(region,synoptic,.57+.32*smoothstep(8000.,180000.,middle));
   vec2 warp=(frontMap.rb-.5)*.115;
   float stratus=smoothstep(.35,.74,frontMap.b);
   float fade=close*(1.-smoothstep(170000.,530000.,middle));
   float side=smoothstep(-.7,.65,-d.z);
   float scatter=pow(max(0.,dot(d,sun)),8.);
   vec3 sum=vec3(0.);
   float trans=1.;
   float bias=mix(.29,.69,smoothstep(18000.,145000.,middle))*(region-.35)+weather.x;
   float len=end-start;
   // The deck gets thinner in screen space with distance. Collapse the
   // sample spread smoothly at range while retaining the same weather.
   float spread=1.-smoothstep(11000.,125000.,middle);
   // Shallow rays cross many texels per pixel. Filter the far deck
   // before the density threshold, especially at reduced resolution.
   float footprint=clamp(log2(max(1.,middle*.000027/(.115+abs(slope)))),0.,5.5);
   float horizon=smoothstep(70000.,205000.,middle);
   bias=mix(bias,.12+weather.x,.54*horizon);
   // Draw close billows inside the same large fronts visible in orbit.
   // Don't fill every long oblique ray with a uniform white blanket.
   if(transition>0.){
    float mass=.69*synoptic+.31*banksAt(weatherGeo,footprint).r;
    float cover=mass+.56*weather.x;
    bias=mix(bias,.54*(cover-.54)+.22*weather.x,transition);
    fade*=mix(1.,smoothstep(.05,.66,cover)*.97,transition);
   }
   // When the depth spread contracts to zero the six samples are
   // identical. Fold them into one evaluation of Beer-Lambert opacity.
   float slices=spread==0.?1.:deckSamples;
   float opticalStep=min(2.1,len*.000182)*6./slices;
   for(int i=0;i<6;i++){
    if(float(i)>=slices)break;
    float k=(float(i)+.5)/slices;
    float t=mix(middle,start+k*len,spread);
    float z=clamp((h+t*(d.z+.5*t*(1.-d.z*d.z)/(R+h))-1800.)/3900.,0.,1.);
    vec2 raw=here+speed*(t/96000.);
    vec2 uv=raw+warp+vec2(.029,-.011)*(z-.5);
    vec3 plume=textureLod(vapor,rotate*raw*vec2(1.37,.68)+warp*.45,footprint+.4).rgb;
    vec3 front=textureLod(vapor,uv,footprint).rgb;
    float curls=textureLod(vapor,uv*5.+vec2(.08*z,.025*z+state.w*.00032),footprint+1.2).b;
    float shape=mix(front.r,plume.r,.23+.38*stratus)+bias+.24*(curls-.48)+.14*(front.b-.5);
    shape+=.09*(frontMap.g-.5);
    float tower=smoothstep(.26,.78,plume.b+.32*(frontMap.r-.5));
    float center=mix(.35+.24*tower,.63,stratus)+.12*(front.b-.5);
    float edge=abs(z-center)*mix(1.62-.94*tower,1.92,stratus);
    shape+=.24*(curls-.48)*(z+.22)+.19*(tower-.5);
    float density=smoothstep(.39-.12*horizon,.71+.12*horizon,shape-.98*edge*edge)*smoothstep(0.,.11,min(z,1.-z));
    if(density<.002)continue;
    float opacity=1.-exp(-opticalStep*density);
    float lit=clamp(mix(front.g,plume.g,.35)*.64+.28*z+.2*curls+.15*side,0.,1.);
    float blocker=textureLod(vapor,uv+sun.xy*.021,footprint+.65).r;
    float occlusion=smoothstep(.34,.79,blocker+bias)*(1.-z);
    lit=clamp(lit+.24*(front.r-blocker)+.12*z-.36*occlusion,0.,1.);
    vec3 cloud=mix(vec3(.33,.438,.583),vec3(1.,.988,.963),lit);
    cloud+=vec3(.31,.24,.165)*scatter*(1.-density)*(1.-occlusion);
    cloud+=vec3(.3,.19,.085)*scatter*(1.2-lit);
    cloud*=1.-rain*(.53-.31*z);
    cloud+=weather.w*.54;
    sum+=trans*opacity*cloud;
    trans*=1.-opacity;
    if(trans<.02)break;
   }
   float haze=1.-exp(-min(56000.,middle)*(.000006+.000032*exp(-h/4600.)));
   sum=mix(sum,vec3(.69,.795,.917)*(1.-trans)*(1.-.41*rain),haze);
   float mu=dot(normalize(vec3(0.,0.,R+h)+d*middle),sun);
   sum*=daylightAt(mu+.026);
   color=mix(color,color*trans+sum,fade);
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
  vec3 stars=mix(vec3(.014,.022,.052),textureLod(milky,uv,world.x==0.?4.:0.).rgb,border);
  if(world.x==0.)stars=vec3(.009,.017,.042)+min(stars*.20,vec3(.035,.045,.067));
  float elev=clamp(above,0.,1.);
  vec3 skyTint=mix(vec3(.76,.855,.953),vec3(.046,.24,.51),pow(elev,.51));
  float rim=exp(-max(0.,above)*95.*max(1.,h/4000000.));
  if(world.x==1.||world.x==3.)air*=.05;
  if(world.x>0.&&world.x!=11.)skyTint=mix(skyTint,paint,.57);
  float daylight=smoothstep(-.17,.24,sun.z);
  skyTint=mix(vec3(.03,.065,.155),skyTint,daylight);
  skyTint+=vec3(.62,.21,.056)*exp(-abs(sun.z)*9.-elev*5.)*(.2+.8*max(dot(sun,d),0.));
  vec3 c=mix(stars,skyTint,air)+stars*(1.-daylight)*air*.47;
  c+=(1.-air)*vec3(.16,.52,1.)*(rim+.25*exp(-elev*23.*max(1.,h/4000000.)));
  c+=(1.-air)*vec3(.66,.52,.33)*rim*rim;
  float glow=pow(max(0.,dot(d,sun)),12.);
  c+=air*vec3(.28,.155,.057)*glow;
  if(world.x==0.){
   vec4 path=columnAt(above*.5*pow(1.+h/R,2.),.75);
   float mu=dot(normalize(vec3(0.,0.,1.)+d*path.a),sun);
   vec3 high=rayAir(stars,d,path,mu,1.);
   c=mix(c,high,smoothstep(1500.,24500.,h));
   float disc=1.-smoothstep(.00425,.0058,length(d-sun));
   c+=disc*vec3(1.14,1.04,.91)*(.26+.74*path.rgb);
  }
  if(world.x==9.)c=stars+paint*(1.3*exp(-abs(above)*16.*max(1.,h/6000000.))+.12*exp(-abs(above)*4.*max(1.,h/6000000.)));
  frag=vec4(weatherPath(c,d,600000.),1.);
 }`,
 earthVS:`
 layout(location=0)in vec3 disk; // azimuth unit vector, normalized ring
 out vec3 local;
 out vec2 coord;
 out vec2 offset;
 out vec3 radial;
 // The difference of two geodetic coordinates, evaluated in the tangent
 // frame to retain the fractional texel when the camera is metres away.
 vec2 deltaGeo(vec3 n){
  float sl=sin(state.y),cl=cos(state.y);
  float x=n.z*cl-n.y*sl,y=n.z*sl+n.y*cl;
  float a=length(vec2(x,n.x));
  float dl=atan(n.x,x);
  float dp=atan(y*cl-a*sl,a*cl+y*sl);
  vec2 close=vec2(n.x/max(.0001,cl),n.y);
  return mix(close,vec2(dl,dp),smoothstep(.00002,.0004,length(n.xy)));
 }
 float elevation(vec2 point){
  vec2 q=point/80.-.5,t=fract(q);ivec2 i=ivec2(floor(q));
  float a=texelFetch(rockMap,i&2047,0).r,b=texelFetch(rockMap,(i+ivec2(1,0))&2047,0).r;
  float c=texelFetch(rockMap,(i+ivec2(0,1))&2047,0).r,d=texelFetch(rockMap,(i+1)&2047,0).r;
  return mix(mix(a,b,t.x),mix(c,d,t.x),t.y);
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
  float start=max(28.,.54*h);
  float arc=start*(exp(disk.z*log(1.+extent/start))-1.);
  float angle=arc/R;
  radial=vec3(disk.xy*sin(angle),cos(angle));
  vec2 dg=deltaGeo(radial);
  coord=state.zy+dg;
  offset=tile+dg*R;
  float ht=0.,ground=0.;
  if(state.x<550000.){
  float shore=smoothstep(.355,.557,sampleGlobe(coord,0.).g);
  float lod=max(0.,log2(max(1.,arc/4400.)));
  ht=heightAt(offset,coord,shore,lod);
  ground=heightAt(tile,state.zy,smoothstep(.355,.557,sampleGlobe(state.zy,0.).g),0.);
  float amplitude=1.-smoothstep(120000.,550000.,h);
  ht*=amplitude;
  // The orbital eye follows the reference sphere. Don't heave the whole
  // planet up and down with individual summits under a fast-moving craft.
  ground*=amplitude*(world.x==0.?1.-smoothstep(7500.,92000.,h):1.);
  ht=mix(ground,ht,max(smoothstep(25.,106.,h),smoothstep(34.,112.,arc)));
  }
  float drop=sin(.5*angle);
  local=vec3(radial.xy*(R+ht),ht-h-ground-2.*(R+ht)*drop*drop);
  gl_Position=project(transpose(basis)*local);
 }`,
 earthFS:`
 uniform float footprint;
 in vec3 local;
 in vec2 coord,offset;
 in vec3 radial;
 out vec4 frag;
 // Sample a wind-advected spherical layer between the orbital atlas and
 // the close cloud marcher. Filter by ground footprint before thresholding.
 vec3 regionalSky(vec3 base,vec3 v,vec2 geo,float scale,float mapLod,float day,float haze,float orbital){
  float h=state.x;
  float t=shell(3750.,-v.z,h);
  vec2 flow=vec2(-16.,-5.)*state.w/R;
  vec2 cloudGeo=geoAt(normalize(vec3(0.,0.,R+h)-v*t))+flow;
  float cover=sampleGlobe(cloudGeo,mapLod).r;
  float lod=clamp(log2(max(1.,scale*R/110.)),0.,7.);
  // Integer longitude periods keep the field continuous at the date line.
  vec2 uv=cloudGeo/(2.*PI);
  vec3 banks=banksAt(cloudGeo,lod);
  vec3 billow=textureLod(vapor,mat2(311.,-93.,121.,369.)*uv+.14*(banks.rb-.5),lod).rgb;
  float mass=.69*cover+.31*banks.r+.31*(billow.r-.5);
  float mask=smoothstep(.14,.88,mass+weather.x*.56);
  float light=clamp(.32+.46*billow.g+.22*banks.g+.15*billow.r,0.,1.);
  vec3 cloud=mix(vec3(.38,.506,.68),vec3(1.,.997,.987),light);
  cloud*=mix(vec3(.09,.15,.27),vec3(1.),day)*(1.-.39*weather.y);
  // Ground cloud shadows use the displaced sub-solar point, not the camera.
  vec2 shadow=geo+flow+sun.xy*3750./(R*max(.18,sun.z)*vec2(max(.13,cos(geo.y)),1.));
  float shade=sampleGlobe(shadow,mapLod).r;
  vec3 shaded=base*(1.-.24*day*smoothstep(.16,.83,shade+weather.x*.56));
  vec3 layer=mix(shaded,cloud,mask*.93);
  float farView=smoothstep(220000.,530000.,h);
  return mix(layer,base+mix(vec3(.055,.096,.16),vec3(.95,.96,.99),day)*orbital*(.66+.28*haze),farView);
 }
 void main(){
  vec3 n=normalize(radial),v=normalize(-local);
  float facing=max(0.,dot(n,v));
  float distanceM=length(local);
  vec2 geo=coord;
  // Keep one spherical projection across the entire orbital approach.
  // Only use interpolated coordinates for sub-texel precision up close.
  if(world.x==0.&&state.x>8000.){
   vec2 delta=geoAt(n)-coord;
   delta.x-=2.*PI*round(delta.x/(2.*PI));
   geo=coord+delta*smoothstep(8000.,36000.,state.x);
  }
  vec2 gx=dFdx(geo),gy=dFdy(geo);
  gx.x-=2.*PI*round(gx.x/(2.*PI));gy.x-=2.*PI*round(gy.x/(2.*PI));
  float mapScale=max(length(gx),length(gy));
  float mapLod=max(0.,log2(max(.000001,mapScale)*3500.));
  vec3 map=sampleGlobe(geo,mapLod);
  if(world.x==9.){
   vec2 uv=mapUV(coord)*vec2(13.,6.5)+vec2(state.w*.004,world.y);
   float cell=textureLod(vapor,uv,1.).r;
   float fire=textureLod(noiseMap,uv*2.+cell*.15,1.).r;
   float hot=smoothstep(.18,.85,cell*.65+fire*.62);
   frag=vec4(mix(paint*.78,vec3(1.45,1.17,.93),hot)+.19*(1.-facing),1.);return;
  }
  if(world.x>=5.&&world.x<=8.){
   vec2 uv=mapUV(coord)*vec2(3.,10.)+vec2(state.w*.003,world.y);
   float var=textureLod(vapor,uv,1.5).r;
   float band=sin(147.*coord.y+var*3.)*.17+sin(65.*coord.y+var)*.12;
   frag=vec4(mix(paint,vec3(.98,.94,.85),.25+band+.18*var)*(.38+.65*facing),1.);return;
  }
  float land=smoothstep(.355,.557,map.g);
  float mu=dot(n,sun);
  float day=smoothstep(-.065,.095,mu);
  float haze=exp(-facing*4.7);
  float cloud=weather.x<-.95?0.:map.r;
  float light=max(0.,map.b-.033)*(1.-.8*cloud)*(1.-day*.995);
  vec3 sea=mix(vec3(.01,.05,.133),vec3(.022,.25,.396),day);
  vec3 base=mix(sea,mix(vec3(.044,.092,.17),vec3(.235,.317,.247),day)*(.78+map.g*.46),land);
  base+=vec3(1.58,.97,.42)*light;
  float fine=1.-smoothstep(14000.,285000.,state.x);
  if(world.x==0.){
   // Keep kilometre-scale geology tied to geography. Close ground tiles
   // and their sub-metre grain are too small to resolve from orbit.
   fine=1.-smoothstep(18000.,112000.,state.x);
   float strength=smoothstep(21000.,98000.,state.x)*(1.-smoothstep(225000.,550000.,state.x));
   if(strength>0.){
    vec2 region=mat2(53.,19.,-21.,64.)*(geo/(2.*PI));
    float lod=max(0.,log2(max(1.,mapScale*21500.)));
    vec3 ridge=textureLod(rockMap,region,lod).rgb;
    vec3 folds=textureLod(rockMap,mat2(191.,-63.,72.,178.)*(geo/(2.*PI))+.11*ridge.rb,lod+1.8).rgb;
    float upland=smoothstep(.61,.92,map.g+.12*(ridge.r-.35));
    float stone=smoothstep(.27,.78,ridge.b*.62+folds.b*.38)*upland;
    vec3 hills=mix(vec3(.195,.296,.177),vec3(.50,.454,.359),stone);
    hills*=.66+.26*ridge.g+.19*folds.g+.22*upland;
    float snow=smoothstep(.74,.94,ridge.r*.68+folds.r*.32+.17*upland);
    hills=mix(hills,vec3(.86,.904,.951),snow);
    vec3 ocean=mix(vec3(.015,.115,.262),vec3(.049,.335,.403),smoothstep(.05,.38,map.g));
    base=mix(base,mix(ocean,hills,land),strength*day);
   }
  }
  if(fine>0.){
  vec3 rock=texture(rockMap,offset/163840.).rgb;
  // The fine noise atlas repeats every few kilometres. Drop its contrast
  // as the projected grain becomes subpixel to avoid a distant grid.
  vec3 grain=mix(texture(noiseMap,offset*(.45/2048.)).rgb,vec3(.5),smoothstep(2000.,29000.,distanceM));
  vec3 closeGrain=mix(texture(noiseMap,offset*(18./2048.)).rgb,vec3(.5),smoothstep(200.,2750.,distanceM));
  vec3 norm=normalize(cross(dFdx(local),dFdy(local)));
  if(dot(norm,n)<0.)norm=-norm;
  float bright=.40+rock.g*.54+.29*max(0.,dot(norm,sun));
  float stony=smoothstep(.12,.57,rock.b+.12*(grain.r-.5));
  vec3 hill=mix(vec3(.235,.323,.176),vec3(.495,.47,.43),stony);
  hill=mix(hill,vec3(.90,.94,1.),smoothstep(.70,.89,rock.r+grain.g*.055));
  hill=hill*bright+vec3(.039,.064,.097)+.18*(grain.r-.45)+.15*(closeGrain.g-.5);
  vec2 waterUV=offset*(92./163840.)+state.w*vec2(.003,-.002);
  vec3 wave=texture(noiseMap,waterUV).rgb+texture(noiseMap,waterUV*2.5-state.w*.009).rgb-1.;
  vec3 ocean=mix(vec3(.018,.138,.252),vec3(.085,.38,.45),.5+.26*wave.r+.22*wave.g);
  ocean+=vec3(.32,.39,.45)*pow(1.-max(0.,dot(v,normalize(n+.073*wave))),4.);
  vec3 canyon=mix(ocean,hill,land);
  // Integrate an exponential density profile. High empty space contributes
  // no extra fog just because the camera is a long way from the ground.
  float column=8150.*(1.-exp(-state.x/8150.))*distanceM/max(1.,state.x);
  float air=1.-exp(-min(150000.,column)*.000022-distanceM*.000083*exp(-state.x/2200.));
  vec2 flow=(coord*R+vec2(-16.,-5.)*state.w+vec2(-1870.,3640.))/96000.;
  float cover=textureLod(vapor,flow,max(1.,log2(max(1.,mapScale*100000.)))).r+weather.x;
  canyon*=1.-.23*smoothstep(.43,.7,cover)-.26*weather.y;
  canyon=mix(canyon,vec3(.65,.776,.905)*(1.-.3*weather.y),air);
  base=mix(base,canyon*mix(vec3(.14,.21,.36),vec3(1.),day),fine);
  }
  vec3 cloudColor=mix(vec3(.055,.096,.16),vec3(.95,.96,.99),day);
  float distant=smoothstep(34000.,345000.,state.x);
  float orbitCloud=weather.x<-.95?0.:sampleGlobe(geo+vec2(-16.,-5.)*state.w/R,max(0.,log2(max(.000001,mapScale)*3500.))).r;
  if(world.x==0.&&weather.x>=-.95&&state.x>38000.&&state.x<530000.){
   base=mix(base,regionalSky(base,v,geo,mapScale,mapLod,day,haze,orbitCloud),regionalWeight(state.x));
  }else if(world.x!=0.||state.x>=530000.)base+=cloudColor*orbitCloud*(.66+.28*haze)*distant;
  if(world.x==0.){
   vec3 H=normalize(sun+v+vec3(.00001));
   float gloss=pow(max(0.,dot(H,n)),235.);
   float fresnel=.12+.88*pow(1.-facing,4.);
   vec3 gold=mix(vec3(1.65,.52,.095),vec3(1.28,1.13,.86),smoothstep(.01,.31,mu));
   base+=gold*gloss*(.26+fresnel)*smoothstep(-.012,.028,mu)*(1.-land)*(1.-orbitCloud*.89);
   vec4 path=columnAt(facing,.25);
   base=rayAir(base,-v,path,mu,smoothstep(3500.,34000.,state.x));
  }
  float scatter=exp(-facing*3.35)*(1.-fine)*step(.5,world.x);
  base=mix(base,vec3(.076,.365,.79),scatter);
  base+=vec3(.76,.57,.34)*exp(-facing*facing*135.)*(1.-fine)*step(.5,world.x);
  if(world.x>.5){
   vec2 uv=mapUV(coord)*vec2(6.,3.)+world.y*vec2(.123,.031);
   vec3 stone=textureLod(rockMap,uv,1.).rgb;
   float value=dot(base,vec3(.27,.60,.13));
   vec3 terrain=mix(vec3(.06,.045,.06),paint,clamp(value*2.2,.05,1.15));
   vec3 orbit=paint*(.28+.72*facing)*(.55+.66*stone.g+.32*stone.r);
   base=mix(orbit,terrain,fine)*mix(vec3(.13,.21,.4),vec3(1.),day);
   base+=vec3(.3,.33,.37)*exp(-facing*9.)*(1.-fine);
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
  frag=vec4(weatherPath(base,-v,distanceM),1.);
 }`,
 hullVS:`
 layout(location=0)in vec3 pos;layout(location=1)in vec3 normal;
 layout(location=2)in vec4 albedo;layout(location=3)in float gear;
 uniform mat3 body;
 uniform vec3 center;
 out vec3 N,P;out vec4 material;
 void main(){
  vec3 pt=pos*.00025;
  if(gear>.5){
   float extend=1.-smoothstep(35.,136.,state.x);
   if(extend==0.){gl_Position=vec4(2.,2.,2.,1.);return;}
   pt.z*=extend;
   pt.x*=mix(.72,1.,extend);
  }
  N=body*normal;P=body*pt+center;material=albedo;
  if(albedo.b>albedo.r&&albedo.a>.01){
   float hot=smoothstep(6.,16.,state.x);
   material.rgb*=.11+.89*hot;material.a*=hot;
  }
  gl_Position=project(P);
 }`,
 hullFS:`
 in vec3 N,P;in vec4 material;out vec4 frag;
 void main(){
  vec3 n=normalize(N),v=normalize(-P);
  vec3 key=normalize(transpose(basis)*sun+vec3(-.2,.64,-.33));
  float beam=max(0.,dot(n,key));
  vec3 env=vec3(.19,.265,.42)+vec3(.41,.45,.54)*max(n.y,0.)+vec3(.14,.23,.38)*max(n.x,0.);
  vec3 lighting=env+vec3(.74,.51,.28)*beam;
  vec3 c=material.rgb*lighting;
  c+=vec3(.6,.8,1.)*(.29*pow(1.-max(dot(n,v),0.),4.)+.4*pow(max(0.,dot(reflect(-key,n),v)),28.));
  c+=material.rgb*material.a*2.4;
  frag=vec4(c,1.);
 }`
}
shaders.lifeVS=shaders.skyVS
shaders.lifeFS=`
 uniform highp sampler2D life;
 in vec3 ray;out vec4 frag;
 void main(){
  vec2 uv=ray.xy/vec2(lens.x*lens.y,-lens.y)+.5;
  frag=texture(life,uv);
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
async function buildRenderer(gl){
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
  for(let key of ['basis','sun','sky','lens','tile','state','body','center','footprint','deckSamples','weather','world','paint'])loc[key]=gl.getUniformLocation(prog,key)
  ;['worldMap','basin','rockMap','noiseMap','milky','vapor'].forEach((key,i)=>gl.uniform1i(gl.getUniformLocation(prog,key),i))
  gl.uniform1i(gl.getUniformLocation(prog,'airDepth'),7)
  return {prog,loc}
 }
 const earth=program('earth'),stars=program('sky'),hull=program('hull'),life=program('life')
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
 const mobile=earthBoot.state.mobile
 const files=['earth','basin','range','relief','galaxy','vapor']
 // Two in flight, yield between uploads and avoid decoding every large map at once.
 let next=0
 async function upload(){
  while(next<files.length){
   const i=next++,name=files[i]
   let blob=new Blob([await earthBoot.download((mobile?'compact/':'')+name+'.webp')],{type:'image/webp'}),bmp=await createImageBitmap(blob)
   let limit=Math.min(max,i===0?4096:i===1&&(innerWidth<850||earthBoot.state.level===2)?4096:8192)
   if(bmp.width>limit){
    let small=await createImageBitmap(bmp,{resizeWidth:limit,resizeHeight:Math.round(bmp.height*limit/bmp.width),resizeQuality:'high'})
    bmp.close();bmp=small
   }
   if(gl.isContextLost()){bmp.close();throw Error('Lost flight graphics while preparing maps')}
   gl.activeTexture(gl.TEXTURE0+i)
   gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
   if(i!==2&&i!==3&&i!==5)gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bmp);bmp.close()
   gl.generateMipmap(gl.TEXTURE_2D)
   await earthBoot.delay()
  }
 }
 if(mobile)await upload()
 else await Promise.all([upload(),upload()])
 const mesh=earthBoot.hull,shipVAO=geometry(mesh,[[3,gl.SHORT,false,16,0],[3,gl.BYTE,true,16,6],[4,gl.UNSIGNED_BYTE,true,16,12],[1,gl.UNSIGNED_BYTE,false,16,9]])
 if(gl.getError()!==gl.NO_ERROR)throw Error('GPU initialization failed')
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
 gl.useProgram(life.prog);gl.uniform1i(gl.getUniformLocation(life.prog,'life'),6)
 let scale=1,last=0,cost=16,index=0,stalls=0
 return function render(p,w,h,showHull){
  const now=performance.now(),elapsed=now-last,level=earthBoot.state.level
  // A slow GPU can miss every old 160 ms cutoff. Count sustained misses
  // while flying, excluding tab switches. Keep HUD and star chart native.
  if(last&&elapsed<1600&&!document.hidden){
   cost=mix(cost,Math.min(180,elapsed),.13)
   stalls=elapsed>90?stalls+1:0
   if(stalls>=5||++index>=32){
    const floor=[cost>65?.32:.42,.62,cost>65?.28:.36][level]
    if(cost>22)scale=Math.max(floor,scale*(stalls>=5?.68:cost>40?.82:.92))
    else if(cost<17.3)scale=Math.min(1,scale+.06)
    index=stalls=0
   }
  }else{index=stalls=0}
  last=now
  const pixels=mobile?[700000,1000000,430000]:[2220000,3000000,900000]
  const target=Math.min(1,Math.sqrt(pixels[level]/(w*h)))*scale
  const width=Math.round(target*w),height=Math.round(target*h)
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
   if(loc.deckSamples)gl.uniform1f(loc.deckSamples,scale<.405?3:6)
   gl.uniformMatrix3fv(loc.basis,false,basis);gl.uniformMatrix3fv(loc.sky,false,sky)
   gl.uniform4fv(loc.world,p.world);gl.uniform3fv(loc.paint,worldRGB(p.body));gl.uniform4fv(loc.weather,p.weather);gl.uniform3fv(loc.sun,p.sun);gl.uniform4f(loc.state,p.h,p.lat,p.lon,p.time)
   gl.uniform4f(loc.lens,aspect,p.fov,solid?.14:Math.max(.07,p.h*.025),solid?500:16000000+p.h)
   gl.uniform2f(loc.tile,((p.lon+Math.PI)*R)%163840,((p.lat+Math.PI*.5)*R)%163840)
  }
  gl.clear(gl.DEPTH_BUFFER_BIT)
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE)
  const pose=hullPose(p,aspect)
  set(earth)
  gl.uniform1f(earth.loc.footprint,showHull&&!p.walk?pose.center[2]*Math.cos(p.pitch)+pose.center[1]*Math.sin(p.pitch):0)
  gl.bindVertexArray(globeVAO);if(typeof costScope!=='undefined'&&costScope.on)costScope.space(gl,'Planet / clouds',()=>gl.drawElements(gl.TRIANGLES,grid.ix.length,gl.UNSIGNED_SHORT,0));else gl.drawElements(gl.TRIANGLES,grid.ix.length,gl.UNSIGNED_SHORT,0)
  gl.bindVertexArray(null);gl.disable(gl.CULL_FACE)
  // Sky fragments behind terrain are rejected before sampling the stars.
  gl.depthFunc(gl.LEQUAL);set(stars);if(typeof costScope!=='undefined'&&costScope.on)costScope.space(gl,'Sky / clouds',()=>gl.drawArrays(gl.TRIANGLES,0,3));else gl.drawArrays(gl.TRIANGLES,0,3);gl.depthFunc(gl.LESS)
  const animals=p.body===0?null:habitat.draw(p,width,height)
  if(animals){
   gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
   set(life);gl.activeTexture(gl.TEXTURE6)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,animals)
   gl.drawArrays(gl.TRIANGLES,0,3)
   gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST)
  }
  if(p.walk&&p.ship){
   const [x,y,d]=surfaceDelta(p,p.ship.lat,p.ship.lon)
   if(d<130&&d>1.6){
    const ang=p.ship.yaw
    pose.center=toBasis(p.basis,[x,y,1.8-p.h])
    pose.body=[[Math.cos(ang),-Math.sin(ang),0],[Math.sin(ang),Math.cos(ang),0],[0,0,1]].map(a=>toBasis(p.basis,a))
    showHull=pose.center[2]>-3
   }
  }
  if(showHull){
   gl.clear(gl.DEPTH_BUFFER_BIT);set(hull,true)
   gl.uniformMatrix3fv(hull.loc.body,false,pose.body.flat());gl.uniform3fv(hull.loc.center,pose.center)
   gl.bindVertexArray(shipVAO);gl.drawArrays(gl.TRIANGLES,0,mesh.byteLength/16);gl.bindVertexArray(null)
  }
 }
}
