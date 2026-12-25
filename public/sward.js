'use strict'
// Grass, meadows and prairies on the graphics card. A field is one thing with
// a few facts for each patch of ground: height, thickness, dryness, seed heads,
// flowers and colour. The engine works them out from the place and the date
// (source/sward.h). The card makes every blade from its number alone, so no
// blade is ever listed, stored or looked at one by one, and a frame uploads
// only the few patches that a walk uncovers.
globalThis.sward=(()=>{
 const SIDE=128,BLOCK=8,TILE=4,blocks=SIDE/BLOCK,tiles=SIDE/TILE,PRESS=256
 // Three sizes of patch: 1 m around the player, 4 m beyond it and 8 m out to
 // the far edge.
 // Grass starts between the first pair of distances and ends in the second.
 const LEVELS=[{size:1,from:-2,open:-1,shut:36,end:54,most:66},{size:4,from:34,open:50,shut:165,end:235,most:12},{size:8,from:150,open:190,shut:370,end:490,most:1}]
 // Both hold whole numbers, so no other program may read a flat or layered
 // picture from these units.
 const FIELD=31,TREAD=30,REACH=LEVELS[2].end
 const wrap=(v,n)=>((v%n)+n)%n
 // Blades for each square metre at a distance, on full settings.
 const thick=d=>d<9?66:d<56?66*(9/d)**1.37:5.4*(56/d)**1.65
 const KEY='perigee.grass',modes=['full','light','simple']
 let mode='full'
 try{const v=localStorage.getItem(KEY);if(modes.includes(v))mode=v}catch{}
 const heard=new Set()
 function set(v){mode=modes.includes(v)?v:'full';try{mode==='full'?localStorage.removeItem(KEY):localStorage.setItem(KEY,mode)}catch{}for(const f of heard)f(mode);return mode}
 // What a game makes of the grass while it runs, as shares of the usual. It
 // grows and shrinks to the new size over a second.
 const wish={tall:1,thick:1},cut={tall:1,thick:1}
 let cutAt=0
 function trim(q){wish.tall=q?.tall??1;wish.thick=q?.thick??1}
 function shear(now){
  const k=1-Math.exp(-Math.min(.2,Math.max(0,now-cutAt))*4);cutAt=now
  for(const n of ['tall','thick'])cut[n]=Math.abs(wish[n]-cut[n])<.004?wish[n]:cut[n]+(wish[n]-cut[n])*k
 }
 // Where someone has walked or driven, the field lies flat for a while. One
 // number for each half metre says when it stands up again.
 const tread=(()=>{
  const until=new Uint16Array(2*PRESS*PRESS),dirty=new Set()
  let clock=0
  // Quarter seconds, never zero, which means untouched.
  const stamp=t=>(Math.floor(t*4)%65535)+1
  const left=k=>until[2*k]?wrap(until[2*k]-stamp(clock),65535):0
  function press(x,y,r,yaw,life){
   const lo=Math.floor((x-r)*2),hi=Math.floor((x+r)*2),end=stamp(clock+life),way=Math.round(wrap(yaw/(2*Math.PI),1)*65535)
   for(let j=Math.floor((y-r)*2);j<=Math.floor((y+r)*2);j++)for(let i=lo;i<=hi;i++){
    if(Math.hypot((i+.5)/2-x,(j+.5)/2-y)>r+.2)continue
    const row=wrap(j,PRESS),k=wrap(i,PRESS)+row*PRESS,now=left(k)
    if(now>life*4+4&&now<32768)continue
    until[2*k]=end;until[2*k+1]=way;dirty.add(row)
   }
  }
  // Ground that comes into reach takes the place of ground left behind.
  function clear(i,j){
   for(let b=0;b<BLOCK*2;b++){const row=wrap(j*BLOCK*2+b,PRESS),a=2*(wrap(i*BLOCK*2,PRESS)+row*PRESS)
    if(until.subarray(a,a+BLOCK*4).some(v=>v)){until.fill(0,a,a+BLOCK*4);dirty.add(row)}}
  }
  let sweep=0
  function tick(t){
   if(Math.abs(t-clock)>20){if(clock)until.fill(0);for(let r=0;r<PRESS;r++)dirty.add(r)}
   clock=t
   sweep=(sweep+1)%PRESS
   for(let k=sweep*PRESS;k<(sweep+1)*PRESS;k++)if(until[2*k]&&left(k)>32768){until[2*k]=0;dirty.add(sweep)}
  }
  return {until,dirty,press,clear,tick,stamp,flat:(x,y)=>{const v=left(wrap(Math.floor(x*2),PRESS)+wrap(Math.floor(y*2),PRESS)*PRESS);return v<32768?v/4:0}}
 })()
 // Whatever has an outline and touches the ground presses the field: people,
 // animals, giants and vehicles alike.
 let walked=0
 function trample(m,x,y,time,feet){
  if(Math.abs(time-walked)<.12)return
  walked=time
  if(feet)tread.press(x,y,.24,feet.yaw,45)
  for(const o of globalThis.things?.around?.(x,y,48,['item'])||[]){
   if(!Number.isFinite(o.x+o.y)||o.bone)continue
   const h=o.hull
   if(h){
    // Two wheel tracks along the body.
    if(h.bottom(0,0)>m.terrainLevel(h.x,h.y)+.8)continue
    const yaw=Math.atan2(h.sin,h.cos)
    for(const side of [-1,1])for(let a=-h.length*.8;a<=h.length*.8;a+=.5){
     tread.press(h.x+h.sin*a+h.cos*side*h.width*.78,h.y+h.cos*a-h.sin*side*h.width*.78,.12,yaw,200)
    }
   }else if(o.r>.12&&o.z<m.terrainLevel(o.x,o.y)+.5)tread.press(o.x,o.y,Math.min(1.6,o.r*.7),Math.atan2(o.velocity?.[0]||0,o.velocity?.[1]||1),o.r>.6?90:40)
  }
 }
 function attach(gl,m,attachShader,blastShader){
  if(!m.swardRow||gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS)<32||gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)<6)return null
  const common=`
   precision highp int;precision highp usampler2D;precision highp usampler2DArray;
   uniform usampler2DArray field;uniform usampler2D treads;
   in ivec3 bunch;           // tile, counted from the middle one, and its first plant here
   uniform ivec2 middle;     // number of the middle tile on the map, wrapped
   uniform vec2 origin;      // its south-west corner, in metres from the eye
   ivec2 tile;vec2 corner;
   uniform float size,eastRatio,cameraZ,density,trimmed,close,most,now,pixel;uniform int level;
   vec2 grain;               // corner in the repeating pattern of the wind
   uniform mat3 axes;uniform vec2 focal;uniform vec4 wind,fade;uniform vec3 walker;
   uniform vec3 sun;
   ${blastShader}
   ${shadowMaps.shader}
   uint mixBits(uint h){h^=h>>16;h*=0x7feb352du;h^=h>>15;h*=0x846ca68bu;h^=h>>16;return h;}
   vec2 pair(uint h){return vec2(h&65535u,h>>16)/65536.;}
   vec3 rgb(uint c){return vec3(c&255u,(c>>8)&255u,(c>>16)&255u)/255.;}
   vec4 four(uint c){return vec4(c&255u,(c>>8)&255u,(c>>16)&255u,c>>24)/255.;}
   void place(){
    tile=(middle+bunch.xy)&65535;corner=origin+vec2(bunch.xy)*size*${TILE}.;
    // The pattern of the wind repeats every 1024 m, too far to notice.
    grain=vec2((tile*int(size)*${TILE})&1023);
   }
   uvec4 cellAt(ivec2 k){return texelFetch(field,ivec3(k&${SIDE-1},level),0);}
   float thick(float d){return d<9.?66.:d<56.?66.*pow(9./d,1.37):5.4*pow(56./d,1.65);}
   // The land between the middles of four patches.
   float land(vec2 at){
    vec2 f=at-.5;ivec2 k=tile*${TILE}+ivec2(floor(f));f=fract(f);
    return mix(mix(uintBitsToFloat(cellAt(k).r),uintBitsToFloat(cellAt(k+ivec2(1,0)).r),f.x),
     mix(uintBitsToFloat(cellAt(k+ivec2(0,1)).r),uintBitsToFloat(cellAt(k+1).r),f.x),f.y);
   }
   // How flat it lies here and which way, from the last who came through.
   vec3 trodden(vec2 at){
    if(level>0)return vec3(0.);
    vec2 g=(vec2(tile*${TILE})+at)*2.-.5,f=fract(g);ivec2 k=ivec2(floor(g));vec3 sum=vec3(0.);
    for(int i=0;i<4;i++){
     ivec2 o=ivec2(i&1,i>>1);uvec2 v=texelFetch(treads,(k+o)&${PRESS-1},0).rg;if(v.r==0u)continue;
     float rest=mod(float(v.r)-now,65535.);if(rest>32768.)continue;
     float w=(o.x==1?f.x:1.-f.x)*(o.y==1?f.y:1.-f.y)*smoothstep(0.,110.,rest),a=float(v.g)*9.58752e-5;
     sum+=w*vec3(1.,sin(a),cos(a));
    }
    return sum;
   }
   // Gusts cross the field as broad waves, with a quick tremble on top.
   vec2 breeze(vec2 at,vec2 q){
    vec2 p=grain+at*size,run=wind.xy;
    float along=dot(p,run),gust=.5+.5*sin(along*.245-wind.w*1.9+1.7*sin(dot(p,vec2(-run.y,run.x))*.0982+wind.w*.31));
    gust=gust*gust*(.45+.55*sin(along*.0982-wind.w*.7));
    return run*wind.z*(.16+.62*max(0.,gust))+.055*(.5+wind.z)*vec2(sin(wind.w*5.1+q.x*40.),cos(wind.w*4.3+q.y*40.));
   }
   bool unseen(vec3 foot){
    vec3 c=transpose(axes)*(foot+vec3(0.,0.,.3));
    return c.z<-.6||abs(c.x)*focal.x>c.z+1.6*focal.x||abs(c.y)*focal.y>c.z+1.6*focal.y;
   }
   float ends(float d){return smoothstep(fade.x,fade.y,d)*(1.-smoothstep(fade.z,fade.w,d));}`
  const light=`
   uniform vec3 sun,ambient,haze;uniform vec4 air;uniform vec4 hearth[4];uniform int fireCount;
   vec3 finish(vec3 light,vec3 leaf,vec3 ray,float d){
    for(int i=0;i<4;i++){if(i>=fireCount)break;vec3 q=ray-hearth[i].xyz;float r=dot(q,q),f=max(0.,1.-r/196.);light+=leaf*vec3(.84,.50,.21)*hearth[i].w*(f*f/(1.+r/48.)+.55*f/(1.+.65*r))*(1.-.7*ambient.r);}
    float t=d*air.x;
    vec3 over=max(light-.76,vec3(0.));light=min(light,vec3(.76))+.24*over/(.24+over);
    return mix(light,haze*ambient,1.-1./(1.+t+t*t));
   }`
  const build=(vertex,fragment)=>{
   const p=gl.createProgram()
   attachShader(gl.VERTEX_SHADER,common+vertex,p);attachShader(gl.FRAGMENT_SHADER,light+fragment,p);gl.bindAttribLocation(p,0,'bunch');gl.linkProgram(p)
   if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
   const names={};return {p,at:k=>k in names?names[k]:names[k]=gl.getUniformLocation(p,k)}
  }
  const blades=build(`
   uniform int segments;
   out vec3 tint_,soil_,ray_;out float up_,shade_,side_;flat out vec2 face_;flat out float tone_,tall_;
   void main(){
    gl_Position=vec4(2.,2.,2.,1.);
    place();
    // Blades stand in tufts: a tuft has a place, and its blades lean out of it.
    int corners=2*segments+1,corner_=gl_VertexID%corners;
    uint id=uint(bunch.z+gl_VertexID/corners),seed=mixBits(uint(tile.x)*73856093u^uint(tile.y)*19349663u^uint(0x51f3+level));
    uint a=mixBits(seed+id*2654435761u),b=mixBits(a+0x9e3779b9u),c=mixBits(b+0x7f4a7c15u),e=mixBits(c+0x3c6ef372u);
    vec2 r=pair(a),q=pair(b),s=pair(c),o=pair(e),heart=pair(mixBits(seed^(mixBits(id)%68u)*40503u));
    vec2 at=fract(q.x<.62?heart+(r-.5)*.115:r)*${TILE}.;
    uvec4 v=cellAt(tile*${TILE}+ivec2(at));
    float have=float(v.b>>24)/255.;
    if(have<=.01)return;
    vec4 facts=four(v.g); // height, dryness, seed heads, bloom
    vec3 foot=vec3((corner.x+at.x*size)*eastRatio,corner.y+at.y*size,land(at)-cameraZ);
    float d=length(foot);
    foot.z-=.03+min(.26,.0016*max(0.,d-30.));
    // Each blade has its own rank. It shrinks away before its rank is dropped.
    // Thin ground gives out sooner.
    float rank=float(id)/(${TILE*TILE}.*size*size*most*min(1.,have*1.25));
    float grown=smoothstep(0.,.3,1.-rank*most/(thick(d)*density))*ends(d+(6.*s.y-3.)*size)*close;
    if(grown<=.01||unseen(foot))return;
    vec3 flat_=trodden(at);
    // Some stems carry seed. They stand above the leaves.
    float head=step(o.x,facts.b*.34);
    float tall=facts.r*1.275*trimmed*(.52+.55*q.y*q.y+.35*s.y)*1.12*grown*(1.+.22*head);
    // In the distance one blade stands for a tuft, tall enough to be seen.
    tall=max(tall,1.7*d*pixel*grown*(.45+.55*facts.r)*mix(.5,1.,trimmed)*(.6+.8*s.y)*smoothstep(50.,140.,d));
    float turn=6.2831853*fract(s.x*7.),lean=mix(.18+.55*fract(s.y*9.),.16,head);
    vec2 way=q.x<.62?normalize(r-.5+vec2(1e-4)):vec2(cos(turn),sin(turn));
    way=normalize(way+.7*vec2(cos(turn),sin(turn)));
    float t=float(corner_>>1)/float(segments);
    // Tall grass gives more to the wind than a short lawn.
    vec2 bend=way*lean+breeze(at,vec2(q.y,s.y))*(.55+1.1*min(1.,facts.r));
    if(flat_.x>.01)bend=mix(bend,normalize(flat_.yz+way*.55)*1.62,min(.94,flat_.x));
    // Someone walking through presses it aside.
    vec2 away=foot.xy-walker.xy;float gap=length(away),push=(1.-smoothstep(.12,.72,gap))*step(abs(foot.z-walker.z),1.4);
    bend=mix(bend,away/max(gap,.05)*1.7,push);
    float sweep=min(1.5,length(bend));vec2 dir=bend/max(1e-4,length(bend));
    float angle=sweep*t;
    vec3 p=vec3(dir*sin(angle*.9)*t*.82,t*cos(angle*.78))*tall;
    p.z*=1.-.78*min(1.,flat_.x);
    if(shocks>0)p+=bent(blastLean(foot),p.z,t);
    // Farther blades are fewer and wider, so the field stays as full.
    float shape=head>.5&&segments>2?(t<.6?.42:t<.9?1.75:.1):1.-.86*t*t;
    float wide=(.0042+.0024*min(1.,facts.r))*(1.+.9*q.y)*(1.+.115*max(0.,d-4.))*shape*min(1.,grown*1.6);
    // Never thinner than the picture can show, or the distance would look mown.
    wide=max(wide,.62*d*pixel*min(1.,grown*1.6)*(shape>.2?1.:.4))*(segments==1?1.14:1.);
    vec2 across=vec2(-way.y,way.x);
    // Turn thin edges a little to the eye.
    vec2 eye=normalize(foot.xy+vec2(1e-4)),edge=vec2(-eye.y,eye.x);
    across=normalize(across+edge*sign(dot(across,edge)+1e-4)*.55);
    side_=corner_==2*segments?0.:(corner_&1)==1?1.:-1.;
    vec3 ray=foot+p+vec3(across*wide*side_,0.);
    ray_=ray;up_=t;face_=way;tone_=s.y;tall_=min(1.,tall);
    soil_=rgb(v.a);tint_=rgb(v.b);
    // Single dry leaves in a green field, single green ones in a dry field.
    float straw=step(o.y,facts.g*.42)+head*.6;
    tint_=mix(tint_,vec3(.76,.70,.56)*(.42+.72*length(tint_)),min(.6,straw*.42));
    // Far flowers are only a touch of colour on the tips.
    if(level>0&&t>.5&&o.x>1.-.10*facts.a)tint_=o.y<.4?vec3(.95,.93,.82):o.y<.7?vec3(.96,.80,.22):vec3(.58,.47,.86);
    shade_=sunStrength>0.?sunShade(foot+vec3(0.,0.,.12+.6*tall)+sun*.05,vec2(0.))*sunStrength:0.;
    vec3 w=transpose(axes)*ray;
    gl_Position=vec4(w.xy*focal,.1-w.z,w.z);
   }`,`
   in vec3 tint_,soil_,ray_;in float up_,shade_,side_;flat in vec2 face_;flat in float tone_,tall_;
   uniform vec2 far;
   out vec4 pixel;
   void main(){
    float d=length(ray_);vec3 eye=ray_/max(d,.01);
    // A field is lit as one soft surface. Single blades only shade it lightly.
    vec3 n=normalize(vec3(face_*(gl_FrontFacing?.28:-.28)+vec2(-face_.y,face_.x)*side_*.18,.95));
    float sunny=1.-shade_,k=clamp(max(0.,dot(n,sun))*.62+.44*max(0.,sun.z)+.03,0.,1.)*sunny;
    vec3 leaf=tint_*(.91+.18*tone_);
    // Deep between the blades it is a little darker, and tips catch the light.
    float deep=mix(mix(.80,.62,tall_),1.,smoothstep(0.,.75,up_));
    vec3 light=leaf*(vec3(.50,.60,.73)*deep+k*mix(.82,1.05,up_)*vec3(.80,.66,.46));
    // Sunlight through a thin blade.
    float through=pow(max(0.,dot(eye,sun)),3.)*sunny*up_;
    light+=leaf*leaf*vec3(1.5,1.35,.5)*through*.4;
    light+=vec3(.75,.72,.6)*pow(max(0.,dot(reflect(eye,n),sun)),18.)*.05*sunny*up_;
    light*=ambient;
    // The roots and the far edge of the field take the colour of the ground.
    light=mix(light,soil_*ambient*(1.-vec3(.59,.49,.32)*shade_)*mix(.72,1.1,up_),max((1.-smoothstep(0.,.35,up_))*.40,smoothstep(far.x,far.y,d)*.7));
    pixel=vec4(finish(light,leaf,ray_,d),1.);
   }`)
  // A flower is a stem of six corners, then petals of three and an eye.
  const PETALS=6,CORNERS=9+3*PETALS
  const flowers=build(`
   out vec3 tint_,ray_;out float shade_;
   void main(){
    gl_Position=vec4(2.,2.,2.,1.);
    place();
    uint id=uint(bunch.z+gl_VertexID/${CORNERS}),seed=mixBits(uint(tile.x)*83492791u^uint(tile.y)*19349663u^0x9d17u);
    uint a=mixBits(seed+id*2654435761u),b=mixBits(a+0x9e3779b9u),c=mixBits(b+0x7f4a7c15u);
    // Kinds keep company: a drift of a few steps is mostly one of them.
    vec2 r=pair(a),q=pair(b),s=pair(c),heart=pair(mixBits(seed^(id%7u)*40503u));
    vec2 at=fract(q.x<.7?heart+(r-.5)*.24:r)*${TILE}.;
    uvec4 v=cellAt(tile*${TILE}+ivec2(at));vec4 facts=four(v.g);
    if(s.x>facts.a*float(v.b>>24)/255.)return;
    vec3 foot=vec3((corner.x+at.x*size)*eastRatio,corner.y+at.y*size,land(at)-cameraZ-.03);
    float d=length(foot),rank=float(id)/float(${TILE*TILE}*5);
    float grown=smoothstep(0.,.25,1.25-d/40.-rank)*close*smoothstep(0.,.3,facts.a);
    if(grown<=.02||unseen(foot))return;
    vec3 flat_=trodden(at);
    vec2 p0=grain+at*size;
    float herd=sin(p0.x*.147+2.*sin(p0.y*.0982))+sin(p0.y*.1964+1.3*sin(p0.x*.0736)+2.);
    int kind=int(floor(fract(.08+.31*herd+.22*(q.y-.5)+(s.y>.8?s.y*3.:0.))*6.));
    float tall=max(.12,facts.r*1.275*trimmed*(.95+.55*q.y)+.04)*(.7+.3*grown);
    float turn=6.2831853*s.y;
    vec2 bend=vec2(cos(turn),sin(turn))*.13+breeze(at,q)*(.5+.8*min(1.,facts.r));
    bend=mix(bend,flat_.yz*1.5,min(.94,flat_.x));
    vec2 away=foot.xy-walker.xy;float gap=length(away),push=(1.-smoothstep(.12,.72,gap))*step(abs(foot.z-walker.z),1.4);
    bend=mix(bend,away/max(gap,.05)*1.6,push);
    vec3 top=vec3(bend*.62,max(.12,1.-.21*dot(bend,bend))*(1.-.7*min(1.,flat_.x)))*tall;
    if(shocks>0)top+=bent(blastLean(foot),top.z,1.);
    float k=grown*(.8+.5*q.y)*(1.+.02*d);vec3 p;
    vec2 eye=normalize(foot.xy+vec2(1e-4)),edge=vec2(-eye.y,eye.x);
    // The face of a flower looks up and a little to one side.
    vec3 face=normalize(vec3(vec2(cos(turn),sin(turn))*.45-eye*.35,.8)),along=normalize(vec3(face.z,0.,-face.x)),over=cross(face,along);
    int i=gl_VertexID%${CORNERS};
    if(i<6){
     int j=i<3?i:i-2;float t=j>1?1.:0.; // two triangles from four corners
     p=top*t+vec3(edge*((j&1)==1?.0035:-.0035)*(1.+.08*d),0.);tint_=rgb(v.b)*(.55+.35*t);
    }else if(i<9){
     float g=float(i-6)*2.0943951;p=top+(along*cos(g)+over*sin(g)+face*.5)*(kind==1?.008:.011)*k;tint_=kind==0?vec3(.96,.74,.16):kind==1?vec3(.86,.62,.10):kind==3?vec3(.16,.12,.12):vec3(.93,.85,.52);
    }else{
     int n=(i-9)/3,j=(i-9)%3;float g=turn+float(n)*${(Math.PI*2/PETALS).toFixed(6)};
     vec3 out_=along*cos(g)+over*sin(g),side=over*cos(g)-along*sin(g);
     bool spire=kind==2;  // lupine: its flowers climb the stem
     float reach=(kind==0?.030:kind==1?.020:kind==3?.027:.025)*k,broad=(kind==0?.010:kind==3?.0145:.013)*k,lift=kind==3?.55:kind==1?.45:.20;
     vec3 from=spire?top*(1.-.055*float(n)):top;
     if(spire){reach=(.012+.0035*float(n))*k;broad=.011*k;lift=.7;}
     p=from+(j==0?vec3(0.):out_*reach+side*(j==1?broad:-broad)+face*lift*reach);
     tint_=kind==0?vec3(.97,.96,.90):kind==1?vec3(.97,.82,.16):kind==2?vec3(.45,.36,.80):kind==3?vec3(.90,.25,.12):kind==4?vec3(.36,.50,.92):vec3(.90,.62,.80);
     tint_*=j==0?.72:.92+.16*float(n&1);
    }
    vec3 ray=foot+p;ray_=ray;
    shade_=sunStrength>0.?sunShade(foot+vec3(0.,0.,tall)+sun*.05,vec2(0.))*sunStrength:0.;
    vec3 w=transpose(axes)*ray;
    gl_Position=vec4(w.xy*focal,.1-w.z,w.z);
   }`,`
   in vec3 tint_,ray_;in float shade_;out vec4 pixel;
   void main(){
    float d=length(ray_);
    vec3 light=tint_*(vec3(.50,.60,.73)+(1.-shade_)*(.55+.45*max(0.,sun.z))*vec3(.71,.57,.38))*ambient;
    pixel=vec4(finish(light,tint_,ray_,d),1.);
   }`)
  const field=gl.createTexture(),pressed=gl.createTexture()
  const plain=(kind,texture,unit)=>{
   gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(kind,texture)
   for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(kind,k,gl.NEAREST)
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(kind,k,gl.CLAMP_TO_EDGE)
  }
  plain(gl.TEXTURE_2D_ARRAY,field,FIELD);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA32UI,SIDE,SIDE,LEVELS.length)
  plain(gl.TEXTURE_2D,pressed,TREAD);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RG16UI,PRESS,PRESS)
  for(let j=0;j<PRESS;j++)tread.dirty.add(j)
  // The whole field is a handful of draws. Each lists bunches of plants, and a
  // bunch is only a tile and a number, so a prairie of 200,000 blades is a list
  // of 50 kB and never a draw for each patch. A bunch may run past the last
  // blade of its tile: the rank of those blades hides them.
  const BUNCH=32,POSY=16
  const roll=gl.createBuffer()
  const sheet=list=>{
   const array=gl.createVertexArray();gl.bindVertexArray(array)
   gl.bindBuffer(gl.ARRAY_BUFFER,roll);gl.enableVertexAttribArray(0);gl.vertexAttribDivisor(0,1)
   if(list){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(list),gl.STATIC_DRAW)}
   return array
  }
  // Blades of 1, 2 or 4 pieces, each ending in a point.
  const sheets=Object.fromEntries([1,2,4].map(parts=>{
   const list=[]
   for(let b=0;b<BUNCH;b++)for(let i=0;i<parts;i++){const c=b*(2*parts+1)+2*i;list.push(c,c+1,c+2);if(i<parts-1)list.push(c+2,c+1,c+3)}
   return [parts,sheet(list)]
  })),posies=sheet()
  gl.bindVertexArray(null)
  // What to draw this frame: a level, the pieces of a blade (0 for flowers) and its bunches.
  const lots=[[0,4],[0,2],[0,1],[1,1],[2,1],[0,0]].map(([level,parts])=>({level,parts,n:0,at:0,list:new Int16Array(4096)}))
  let packed=new Int16Array(16384)
  function gather(lot,i,j,amount,each){
   for(let k=0;k<amount;k+=each){
    if(lot.n+4>lot.list.length){const more=new Int16Array(lot.list.length*2);more.set(lot.list);lot.list=more}
    lot.list[lot.n++]=i;lot.list[lot.n++]=j;lot.list[lot.n++]=k;lot.n++
   }
  }
  const maps=LEVELS.map(()=>({keys:new Int32Array(2*blocks*blocks).fill(0x7fffffff),state:new Uint8Array(blocks*blocks), // 0 empty, 1 current, 2 old
   ground:new Float32Array(tiles*tiles),cover:new Uint8Array(tiles*tiles),bloom:new Uint8Array(tiles*tiles),turn:0}))
  const page=new Uint32Array(4*BLOCK*BLOCK),heights=new Float32Array(page.buffer),blank=new Uint32Array(page.length)
  const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
  // Cards that draw in tiles (Macs, phones) time the whole picture, never one
  // part of it.
  const tiled=/apple|adreno|mali|powervr/i.test(gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||gl.RENDERER)||'')
  const stats={blades:0,flowers:0,tiles:0,cells:0,ms:0,share:timer&&!tiled?.6:1,gpu:0,waiting:0}
  let revision=-1,fresh=true
  // Read patches from the engine, nearest first, for a small part of a frame.
  function survey(x,y,urgent){
   const began=performance.now(),now=m.swardStamp(),queue=[]
   if(now!==revision){revision=now;for(const q of maps)for(let i=0;i<q.state.length;i++)if(q.state[i]===1)q.state[i]=2}
   gl.activeTexture(gl.TEXTURE0+FIELD);gl.bindTexture(gl.TEXTURE_2D_ARRAY,field)
   const put=(l,k,data)=>gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,k%blocks*BLOCK,Math.floor(k/blocks)*BLOCK,l,BLOCK,BLOCK,1,gl.RGBA_INTEGER,gl.UNSIGNED_INT,data)
   for(let l=0;l<LEVELS.length;l++){
    const q=maps[l],{size,end,from}=LEVELS[l],span=BLOCK*size,ci=Math.round(x/span),cj=Math.round(y/span)
    let idle=true
    for(let j=cj-blocks/2;j<cj+blocks/2;j++)for(let i=ci-blocks/2;i<ci+blocks/2;i++){
     const k=wrap(i,blocks)+wrap(j,blocks)*blocks
     if(q.keys[2*k]!==i||q.keys[2*k+1]!==j){
      if(q.state[k])put(l,k,blank)
      if(!l)tread.clear(i,j)
      q.keys[2*k]=i;q.keys[2*k+1]=j;q.state[k]=0
      for(let b=0;b<4;b++)q.cover[wrap(i*2+(b&1),tiles)+wrap(j*2+(b>>1),tiles)*tiles]=0
     }
     if(q.state[k]===1)continue
     const d=Math.hypot((i+.5)*span-x,(j+.5)*span-y)
     if(d<end+span&&d>from-span*1.5){queue.push([d+(q.state[k]?8*size:0),l,i,j,k]);idle=false}
    }
    // Seasons, floods, snow and the drawn land change slowly. Look again at one block in turn.
    if(idle&&++q.turn%5===0){const k=q.turn/5%q.state.length;if(q.state[k])queue.push([1e4,l,q.keys[2*k],q.keys[2*k+1],k])}
   }
   queue.sort((a,b)=>a[0]-b[0])
   const budget=urgent?60:.9
   for(const [,l,i,j,k] of queue){
    const q=maps[l],{size}=LEVELS[l]
    for(let r=0;r<BLOCK;r++){m.swardRow(i*BLOCK,j*BLOCK+r,BLOCK,size);page.set(new Uint32Array(m.memory.buffer,m.swardCells(),4*BLOCK),r*4*BLOCK)}
    put(l,k,page);q.state[k]=1;stats.cells+=BLOCK*BLOCK
    for(let b=0;b<4;b++){
     let z=0,most=0,bloom=0
     for(let c=0;c<TILE*TILE;c++){const a=4*((b&1)*TILE+c%TILE+((b>>1)*TILE+(c>>2))*BLOCK);z+=heights[a];most=Math.max(most,page[a+2]>>>24);bloom=Math.max(bloom,page[a+1]>>>24)}
     const at=wrap(i*2+(b&1),tiles)+wrap(j*2+(b>>1),tiles)*tiles
     q.ground[at]=z/(TILE*TILE);q.cover[at]=most;q.bloom[at]=bloom
    }
    if(performance.now()-began>budget)break
   }
   stats.waiting=queue.length
  }
  // Where the browser can time the card, the field pays for itself: past its
  // allowance it thins out a little at a time, and fills in again when it can.
  // On a card in tiles the clock says nothing about the grass and is left alone:
  // there only the steps of the automatic graphics thin the field. Any other
  // clock has to prove itself: the first time it is over, half the blades must
  // cost clearly less.
  const ALLOW=2.4e6
  let open=null,waiting=[],frame=0,read=0,trial=null,trust=tiled?-1:0
  function clockIn(){
   if(!timer||trust<0||globalThis.rainTrial?.busy||waiting.length>3||++frame%8)return
   open=gl.createQuery();gl.beginQuery(timer.TIME_ELAPSED_EXT,open)
  }
  function clockOut(){
   if(open){gl.endQuery(timer.TIME_ELAPSED_EXT);waiting.push(open);open=null}
   if(waiting.length&&gl.getQueryParameter(waiting[0],gl.QUERY_RESULT_AVAILABLE)){
    const q=waiting.shift(),bad=gl.getParameter(timer.GPU_DISJOINT_EXT),ns=gl.getQueryParameter(q,gl.QUERY_RESULT);gl.deleteQuery(q)
    if(!bad){stats.gpu+=(ns-stats.gpu)*(stats.gpu?.2:1);govern()}
   }
  }
  function govern(){
   if(++read<12)return
   if(!trust){
    if(!trial){if(stats.gpu>ALLOW){trial={share:stats.share,gpu:stats.gpu};stats.share*=.5;stats.gpu=read=0;return}}
    else{trust=stats.gpu<.8*trial.gpu?1:-1;if(trust<0)stats.share=1;trial=null;return}
   }
   if(stats.gpu>ALLOW)stats.share=Math.max(.2,stats.share*.96);else if(stats.gpu<.7*ALLOW)stats.share=Math.min(1,stats.share+.01)
  }
  function common_(q,u,o,rich){
   const {at}=q
   gl.useProgram(q.p)
   gl.uniform1i(at('field'),FIELD);gl.uniform1i(at('treads'),TREAD);gl.uniformMatrix3fv(at('axes'),false,u.axes);gl.uniform2fv(at('focal'),u.focal)
   gl.uniform1f(at('eastRatio'),u.east);gl.uniform1f(at('cameraZ'),u.camera[2]);gl.uniform1f(at('density'),rich);gl.uniform1f(at('trimmed'),cut.tall);gl.uniform1f(at('pixel'),2/(u.focal[1]*(o.tall||720)));gl.uniform1f(at('now'),tread.stamp(o.time))
   gl.uniform4fv(at('wind'),u.wind);gl.uniform3fv(at('walker'),o.walker)
   gl.uniform3fv(at('sun'),u.sun);gl.uniform3fv(at('ambient'),u.ambient);gl.uniform3fv(at('haze'),u.haze);gl.uniform4fv(at('air'),u.air)
   gl.uniform1i(at('fireCount'),u.fires);if(u.fires)gl.uniform4fv(at('hearth[0]'),u.lights,0,16)
   gl.uniform1i(at('sunMaps'),u.shadows.sunUnit);gl.uniform1i(at('lampMaps'),u.shadows.lampUnit)
   gl.uniform4fv(at('sunFrame[0]'),u.shadows.cameraRows);gl.uniform2fv(at('sunTilt[0]'),u.shadows.slopes);gl.uniform1f(at('sunStrength'),u.strength)
   gl.uniform1i(at('shocks'),o.shocks||0);if(o.shocks)gl.uniform4fv(at('shock[0]'),o.shock)
  }
  // Shares for the picture quality, the automatic graphics steps and the setting.
  const richness=level=>(level===2?.34:level===1?1:.8)*[1,.6,.35][globalThis.earthBoot?.state.graphics?.tier||0]*(mode==='light'?.45:1)
  function draw(u,o){
   const {x,y,h}=o,began=performance.now()
   m.swardTrim?.(wish.tall,wish.thick);shear(performance.now()/1000)
   if(mode==='simple'){m.swardLive(0);return}
   m.swardLive(1)
   stats.blades=stats.flowers=stats.tiles=stats.hidden=0
   if(h>200)return
   tread.tick(o.time)
   if(h<12)trample(m,x,y,o.time,o.feet)
   survey(x,y,fresh);fresh=false
   gl.activeTexture(gl.TEXTURE0+TREAD);gl.bindTexture(gl.TEXTURE_2D,pressed)
   if(tread.dirty.size>40){gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,PRESS,PRESS,gl.RG_INTEGER,gl.UNSIGNED_SHORT,tread.until);tread.dirty.clear()}
   for(const r of tread.dirty)gl.texSubImage2D(gl.TEXTURE_2D,0,0,r,PRESS,1,gl.RG_INTEGER,gl.UNSIGNED_SHORT,tread.until,r*PRESS*2)
   tread.dirty.clear()
   const {axes,focal}=u,rich=richness(o.level)*stats.share*cut.thick,z=u.camera[2],reach=o.level===2?130:REACH
   for(const lot of lots)lot.n=0
   const closeness=l=>1-Math.max(0,Math.min(1,l>1?(h-90)/110:l?(h-50)/60:(h-20)/30))
   for(let l=0;l<LEVELS.length;l++){
    const q=maps[l],{size,from,end,most}=LEVELS[l],span=TILE*size,half=span*.72+.6,last=l?Math.min(end,reach):end
    if(closeness(l)<=0||from>=last)continue
    const ti=Math.floor(x/span),tj=Math.floor(y/span),wide=Math.ceil(last/span)
    for(let j=tj-wide;j<=tj+wide;j++)for(let i=ti-wide;i<=ti+wide;i++){
     const bi=i>>1,bj=j>>1,k=wrap(bi,blocks)+wrap(bj,blocks)*blocks
     if(!q.state[k]||q.keys[2*k]!==bi||q.keys[2*k+1]!==bj)continue
     const t=wrap(i,tiles)+wrap(j,tiles)*tiles
     if(q.cover[t]<3)continue
     const e=i*span-x,n=j*span-y,a=(e+span/2)*u.east,b=n+span/2,c=q.ground[t]-z,away=Math.hypot(a,b),near=Math.hypot(Math.max(0,away-half),Math.max(0,Math.abs(c)-half*.5))
     if(near>last||away+half<from)continue
     // Outside the view.
     const deep=a*axes[6]+b*axes[7]+c*axes[8],room=half*1.25+1.5
     if(deep<-room||Math.abs(a*axes[0]+b*axes[1]+c*axes[2])*focal[0]>Math.max(0,deep)+room*(1+focal[0])||Math.abs(a*axes[3]+b*axes[4]+c*axes[5])*focal[1]>Math.max(0,deep)+room*(1+focal[1]))continue
     // Behind a hill (source/hiding.h).
     if(l&&m.hidden?.(i*span+span/2,j*span+span/2,q.ground[t]+3,half)){stats.hidden++;continue}
     // As many blades as the nearest edge of the patch can show.
     const edge=Math.hypot(Math.max(0,Math.abs(a)-span*.5),Math.max(0,Math.abs(b)-span*.5))
     const amount=Math.ceil(span*span*Math.min(most,thick(Math.max(edge,from))*rich)*Math.min(1,q.cover[t]/204))
     if(amount<1)continue
     gather(lots[l?l+2:near<8?0:near<20?1:2],i-ti,j-tj,amount,BUNCH)
     stats.blades+=amount;stats.tiles++
     if(!l&&h<20&&q.bloom[t]>12&&near<44){
      const amount=Math.ceil(TILE*TILE*5*Math.min(1,1.25-near/40)*Math.min(1,.3+rich))
      if(amount>0){gather(lots[5],i-ti,j-tj,amount,POSY);stats.flowers+=amount}
     }
    }
   }
   let whole=0
   for(const lot of lots){lot.at=whole;whole+=lot.n}
   if(!whole)return
   if(packed.length<whole)packed=new Int16Array(whole*2)
   for(const lot of lots)packed.set(lot.list.subarray(0,lot.n),lot.at)
   gl.bindBuffer(gl.ARRAY_BUFFER,roll);gl.bufferData(gl.ARRAY_BUFFER,packed.subarray(0,whole),gl.STREAM_DRAW)
   gl.disable(gl.CULL_FACE);clockIn()
   let q=null
   stats.draws=0
   for(const {level:l,parts,n,at:first} of lots){
    if(!n)continue
    const {size,from,open:begin,shut,end,most}=LEVELS[l],span=TILE*size,last=l?Math.min(end,reach):end,ti=Math.floor(x/span),tj=Math.floor(y/span)
    if(q!==(parts?blades:flowers))common_(q=parts?blades:flowers,u,o,rich)
    const {at}=q
    gl.uniform1i(at('level'),l);gl.uniform1f(at('size'),size)
    gl.uniform2i(at('middle'),wrap(ti,65536),wrap(tj,65536));gl.uniform2f(at('origin'),ti*span-x,tj*span-y)
    gl.bindVertexArray(parts?sheets[parts]:posies)
    // Where a lot starts in the list belongs to the pointer.
    gl.vertexAttribIPointer(0,3,gl.SHORT,8,first*2)
    if(parts){
     gl.uniform2f(at('far'),reach*.35,reach*.95);gl.uniform1i(at('segments'),parts);gl.uniform1f(at('most'),most);gl.uniform1f(at('close'),closeness(l))
     gl.uniform4f(at('fade'),from,begin,l?Math.min(shut,last*.75):shut,last)
     gl.drawElementsInstanced(gl.TRIANGLES,BUNCH*(6*parts-3),gl.UNSIGNED_SHORT,0,n/4)
    }else{
     gl.uniform1f(at('close'),1-Math.max(0,h-8)/12)
     gl.drawArraysInstanced(gl.TRIANGLES,0,CORNERS*POSY,n/4)
    }
    stats.draws++
   }
   clockOut()
   stats.ms+=(performance.now()-began-stats.ms)*.1
  }
  api.stats=stats;api.rush=()=>fresh=true
  return {draw,stats}
 }
 const api={attach,set,trim,tread,thick,modes,get mode(){return mode},listen(f){heard.add(f)}}
 return api
})()
