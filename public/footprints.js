'use strict'
// Boot prints in snow, sand and bare soil. A print is one texel: where it
// lies in its cell, which way it points, how deep it is and how loosely the
// ground took it. The ground shader works out the rest from those numbers
// and the grain of the place, so no two prints are alike and each costs one
// small upload. They live for this session only and are never saved.
const footprints=(()=>{
 // 256 cells of 0.5 m repeat every 128 m, a whole fraction of the 1024 m
 // ground phase. The four cells nearest to a pixel hold every boot within
 // 25 cm of it, so nothing a boot does may reach further than that.
 // Left and right boots have their own half of the texture, so a pair that
 // stands together never shares a cell.
 const n=256,cell=.5,span=n*cell,reach=44,life=720,most=2400
 // Depth by geology::Material. Grass springs back and rock never gives.
 const give=[0,0,0,0,0,0,.62,.8,1,.55,0,0]
 // How far the edges slump and crumble: dry sand most, damp clay least.
 const slump=[0,0,0,0,0,0,.45,.8,.55,.3,0,0]
 const shader=`
   uniform highp sampler2D boots;
   uniform vec4 bootMarks; // any prints, metres per pixel at 1 m, sunlight, reach
   float bootHash(vec2 p){
    vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
   }
   float bootNoise(vec2 p){
    vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
    return mix(mix(bootHash(i),bootHash(i+vec2(1.,0.)),f.x),mix(bootHash(i+vec2(0.,1.)),bootHash(i+1.),f.x),f.y)-.5;
   }
   // Lumps of about 5 cm, crumbs of 2 cm and grit, in the ground itself.
   vec3 bootGrain(vec2 at,float blur){
    vec2 far=1.-smoothstep(vec2(.008,.003),vec2(.03,.012),vec2(blur));
    // Each layer lies at its own angle, so no grid shows through.
    return vec3(bootNoise(mat2(15.2,11.4,-11.4,15.2)*at),far.x*bootNoise(mat2(49.8,-18.1,18.1,49.8)*at+7.),far.y*bootNoise(mat2(66.,113.,-113.,66.)*at+31.));
   }
   float sole(vec2 q){
    vec2 a=(q-vec2(.005,.062))/vec2(.062,.104),b=(q-vec2(0.,-.106))/vec2(.052,.064);
    float d=(length(a)-1.)*.062,e=(length(b)-1.)*.052;
    float k=max(.045-abs(d-e),0.)/.045;
    // The arch joins the ball of the foot to the heel.
    float arch=length(vec2(q.x-.006,q.y-clamp(q.y,-.1,.04)))-.047;
    return min(min(d,e)-k*k*.011,arch);
   }
   // Height of the pressed ground. The odds are this step's own: how the
   // weight rolled, which edge dug in and how far the boot dragged.
   float pressed(vec2 q,vec3 grain,vec4 odds,float loose,float blur){
    float rough=.35+.65*loose;
    vec2 bent=q+vec2(grain.x,grain.y)*.014*rough;
    float d=sole(bent)+(.022*grain.x+.008*grain.y)*rough;
    float soft=.006+.017*loose+blur;
    // The wall slopes in, and the bed is deepest under heel and ball.
    float bed=smoothstep(soft*.7,-soft*1.7,d);
    float roll=1.+(odds.x-.5)*3.4*q.y+(odds.y-.5)*4.6*q.x-.3*exp(-pow((q.y+.03)/.045,2.));
    float floorAt=-.05*bed*clamp(roll,.45,1.4)+bed*rough*(.011*grain.x+.0045*grain.y+.0016*grain.z);
    // Tread survives only where the ground holds an edge.
    float held=(1.-smoothstep(.25,.75,loose))*smoothstep(-.32,.2,grain.x+.5*odds.z-.2);
    float bars=.0045*held*smoothstep(0.,-.018,d)*sin(q.y*175.+18.*abs(q.x)+4.*grain.x)*(1.-smoothstep(.002,.007,blur));
    // The heel drags in and the toe flicks out: shallow grooves in line.
    float trail=length(vec2(bent.x+(odds.z-.5)*.02,max(0.,abs(bent.y+.02+.03*odds.w)-.15-.075*loose*odds.w)))-.03;
    float drag=-.013*loose*smoothstep(.022+blur,-.02,trail)*(1.-bed);
    // Ground pushed aside piles up unevenly, most beside the dug-in edge.
    float bank=smoothstep(-.006,.014,d)*(1.-smoothstep(.014,.06+.03*loose+blur,d));
    float heap=.0095*bank*clamp(.75+2.1*grain.x+.5*grain.y+(odds.y-.5)*9.*q.x+2.*q.y,0.,2.2);
    // Crumbs land around it, more of them ahead of the toe.
    float crumbs=.0085*rough*smoothstep(.2,.5,grain.y+.45*grain.x)*smoothstep(0.,.02,d)*(1.-smoothstep(.03,.07+.25*max(0.,q.y),d));
    return floorAt+bars+drag+heap+crumbs;
   }
   float blob(vec2 p,vec2 r){return (length(p/r)-1.)*min(r.x,r.y);}
   float stick(vec2 p,vec2 a,vec2 b,float r){
    vec2 u=p-a,v=b-a;return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.))-r;
   }
   // Outline of an animal's foot, one long and toes forward. The numbers
   // are the order of the names in tracks.js.
   float paw(vec2 p,int kind){
    vec2 m=vec2(abs(p.x),p.y);
    if(kind==0||kind==10){ // two toes: pointed in deer, broad in camels
     float wide=kind==0?.17*(1.-.55*smoothstep(-.1,.55,p.y)):.25;
     return blob(m-vec2(kind==0?.2-.06*p.y:.23,0.),vec2(wide,.5));
    }
    if(kind==1)return max(blob(p,vec2(.44,.5)),.17-length(vec2(p.x,(p.y+.52)*.55)));
    if(kind==5)return length(p)-.48;
    if(kind==2||kind==3){ // dogs show claws, cats keep them in
     float d=blob(p-vec2(0.,-.21),kind==2?vec2(.21,.16):vec2(.27,.18));
     d=min(d,min(blob(m-vec2(.11,.25),vec2(.085,.14)),blob(m-vec2(.29,.05),vec2(.085,.13))));
     return kind==2?min(d,min(length(m-vec2(.11,.47))-.022,length(m-vec2(.33,.25))-.02)):d;
    }
    if(kind==4){
     float d=min(blob(p-vec2(0.,-.02),vec2(.38,.17)),blob(p-vec2(.02,-.3),vec2(.24,.17)));
     d=min(d,min(length(p-vec2(0.,.26))-.075,min(length(m-vec2(.17,.23))-.072,length(m-vec2(.33,.15))-.066)));
     return min(d,min(length(p-vec2(0.,.45))-.025,length(m-vec2(.19,.41))-.025));
    }
    if(kind==6||kind==7){ // three toes forward; webbed ones are joined
     float d=min(stick(p,vec2(0.,-.1),vec2(0.,.48),.04),stick(m,vec2(0.,-.1),vec2(.33,.33),.04));
     if(kind==6)return min(d,stick(p,vec2(0.,-.1),vec2(.02,-.45),.032));
     return min(d,max(dot(m-vec2(0.,-.14),vec2(.79,-.61)),p.y-.3-.1*cos(p.x*19.)));
    }
    if(kind==8){
     float d=blob(p-vec2(0.,-.18),vec2(.2,.2));
     d=min(d,min(stick(p,vec2(0.,-.1),vec2(0.,.46),.05),stick(m,vec2(.05,-.1),vec2(.21,.38),.048)));
     return min(d,stick(m,vec2(.1,-.2),vec2(.39,.06),.045));
    }
    // A hare lands its long hind feet ahead of its front ones.
    return min(blob(m-vec2(.17,.2),vec2(.08,.28)),min(blob(p-vec2(.03,-.2),vec2(.06,.09)),blob(p-vec2(-.03,-.42),vec2(.06,.09))));
   }
   float trodden(vec2 q,vec3 grain,vec4 odds,float loose,float blur,vec4 make){
    int kind=int(mod(make.x,16.));
    float size=make.y,small=clamp(.12+size/.2,0.,1.),rough=.35+.65*loose;
    // Small, quick animals put a left and a right foot in one mark.
    if(make.x>=32.){float k=q.y>0.?1.:-1.;q-=vec2(k*(.16*make.z+.06*size),k*make.z*.5);}
    vec2 bent=q+grain.xy*.014*rough*small;
    float d=paw(bent/size,kind)*size+(.02*grain.x+.008*grain.y)*rough*small;
    float soft=(.004+.011*loose)*small+blur;
    float bed=smoothstep(soft*.8,-soft,d);
    float roll=clamp(1.+(odds.x-.5)*1.6*q.y/size+(odds.y-.5)*1.2*q.x/size,.55,1.35);
    float bank=smoothstep(-.004,.01*small,d)*(1.-smoothstep(.012*small,(.04+.03*loose)*small+blur,d));
    return small*(-.05*bed*roll+bed*rough*.011*grain.x+.008*bank*clamp(.75+2.*grain.x+(odds.z-.5),0.,2.));
   }
   vec3 bootPrints(vec3 col,vec2 ground,vec3 ray,float dist){
    float blur=dist*bootMarks.y/sqrt(max(.03,abs(ray.z)/max(.01,dist)));
    float shown=(1.-smoothstep(bootMarks.w*.7,bootMarks.w,dist))*min(1.,.16/(.06+blur));
    vec2 at=ground/${cell.toFixed(1)},base=floor(at-.5),sunward=sunSlope/max(.001,length(sunSlope));
    // Four heights: here, a little east, a little north and toward the sun.
    float e=max(.004,blur*.5),reachSun=.022+blur*.5;
    vec4 h=vec4(0.);
    vec3 g0=vec3(0.),g1=g0,g2=g0,g3=g0;
    bool found=false;
    // Boots first, then animals: bootMarks.x says which there are.
    int last=bootMarks.x>1.5?12:8;
    for(int i=mod(bootMarks.x,2.)>.5?0:8;i<last;i++){
     vec2 id=base+vec2(i&1,(i>>1)&1);
     ivec2 texel=ivec2(mod(id,${n}.));
     vec4 mark=texelFetch(boots,texel+ivec2(0,(i>>2)*${n}),0);
     if(mark.a==0.)continue;
     vec2 d=(at-id-mark.xy)*${cell.toFixed(1)};
     if(dot(d,d)>.06)continue;
     float turn=mark.z*6.2831853*255./256.,c=cos(turn),s=sin(turn),side=i<4?-1.:1.;
     bool beast=i>7;vec4 make=vec4(0.);
     if(beast){make=floor(texelFetch(boots,texel+ivec2(0,${3*n}),0)*255.+.5)*vec4(1.,.0025,.0025,1.);side=make.x>=16.&&make.x<32.||make.x>=48.?1.:-1.;}
     float code=floor(mark.a*255.+.5),loose=mod(code,8.)/7.,deep=floor(code/8.)/31.;
     mat2 frame=mat2(c*side,s,-s*side,c);
     float aside=abs(dot(d,vec2(c,-s)));
     if(!beast&&aside>.15)continue;
     bool first=!found;
     if(first){
      found=true;
      g0=bootGrain(ground,blur);g1=bootGrain(ground+vec2(e,0.),blur);
      g2=bootGrain(ground+vec2(0.,e),blur);g3=bootGrain(ground+sunward*reachSun,blur);
     }
     vec2 seed=floor(mark.xy*255.+.5)+vec2(mark.z*91.,side*17.);
     vec4 odds=vec4(bootHash(seed),bootHash(seed+37.),bootHash(seed+71.),bootHash(seed+113.));
     vec4 one;
     vec2 q0=frame*d,q1=frame*(d+vec2(e,0.)),q2=frame*(d+vec2(0.,e)),q3=frame*(d+sunward*reachSun);
     if(beast)one=vec4(trodden(q0,g0,odds,loose,blur,make),trodden(q1,g1,odds,loose,blur,make),
      trodden(q2,g2,odds,loose,blur,make),trodden(q3,g3,odds,loose,blur,make))*deep;
     else one=vec4(pressed(q0,g0,odds,loose,blur),pressed(q1,g1,odds,loose,blur),
      pressed(q2,g2,odds,loose,blur),pressed(q3,g3,odds,loose,blur))*deep;
     // A later boot flattens the bank of an earlier one, never adds to it.
     one*=(1.-smoothstep(.2,.243,length(d)))*(beast?1.:1.-smoothstep(.115,.15,aside));
     h=first?one:mix(max(h,one),min(h,one),smoothstep(vec4(-.001),vec4(-.01),min(h,one)));
    }
    if(!found||h==vec4(0.))return col;
    vec2 slope=(h.yz-h.x)/e;
    float light=clamp((1.-dot(slope,sunSlope))/sqrt(1.+dot(slope,slope)),.3,1.4);
    // The near wall shades the bed, by how high the sun stands.
    float shade=smoothstep(0.,.024,h.w-h.x-reachSun/max(.35,length(sunSlope)));
    float pit=smoothstep(.002,-.05,h.x),pale=smoothstep(.42,.8,min(col.r,min(col.g,col.b)));
    // Packed ground is a little darker. Snow in shadow takes the sky's blue.
    vec3 tint=mix(vec3(.76,.72,.69),vec3(.7,.78,.88),pale);
    vec3 dim=mix(vec3(.72,.71,.73),vec3(.74,.82,.93),pale);
    // Without sun only the depth of the hole shows.
    tint*=mix(.72,1.,bootMarks.z);
    vec3 made=col*mix(vec3(1.),tint,pit)*mix(vec3(1.),dim,shade*bootMarks.z)*mix(1.,light,.6*bootMarks.z);
    return mix(col,made,shown);
   }`
 const wrap=(v,m)=>((v%m)+m)%m
 const slot=(x,y,side)=>wrap(Math.floor(x/cell),n)+(wrap(Math.floor(y/cell),n)+(side>0?n:0))*n
 // Every step falls a little out of line. A fixed series, so a walk repeats.
 let steps=0
 const stray=k=>{const v=Math.sin(++steps*12.9898+k*78.233)*43758.5453;return 2*(v-Math.floor(v))-1}
 // Below the two halves for boots lie the animals' prints, one texel for
 // the place and one for the foot. tracks.js fills those.
 const data=new Uint8Array(n*n*16),owner=new Array(n*n*2).fill(null)
 let marks=[],dirty=new Set(),place=null,centre=null,clock=0,cursor=0,last=null,crew=new Map()
 const near=(p,x,y)=>Math.max(Math.abs(p.x-x),Math.abs(p.y-y))<span/2-1
 function encode(p){
  const age=(clock-p.born)/life,deep=p.deep*Math.max(0,Math.min(1,(1-age)*3))
  // Five bits of depth and three of looseness. Weather softens the edges.
  const i=p.slot*4,strength=Math.round(31*Math.min(1,deep))
  const a=strength?strength*8+Math.round(7*Math.min(1,p.loose+.45*age)):0
  if(data[i+3]===a&&owner[p.slot]===p)return
  owner[p.slot]=p
  data[i]=Math.min(255,wrap(p.x/cell,1)*255);data[i+1]=Math.min(255,wrap(p.y/cell,1)*255)
  data[i+2]=Math.round(wrap(p.yaw/(2*Math.PI),1)*256)&255;data[i+3]=a
  dirty.add(p.slot)
 }
 function wipe(p){
  if(owner[p.slot]!==p)return
  owner[p.slot]=null;data[p.slot*4+3]=0;dirty.add(p.slot)
 }
 function reset(){
  for(const p of marks)wipe(p)
  marks=[];last=null;centre=null;cursor=0;steps=0;crew.clear()
 }
 // Far from the village a single-precision address is metres wide. Use the
 // engine's exact height there, as walking does.
 const far=(m,x,y)=>!!m.walkHeight&&Math.max(Math.abs(x),Math.abs(y))>=524288
 const ground=(m,x,y)=>far(m,x,y)?m.walkHeight(x,y):m.elevation(x,y)
 const soil=(m,x,y,z)=>m.surfaceMaterial(x,y,(far(m,x,y)?m.elevation(x,y):z)-.055)
 // How far a boot sinks here. Zero on floors, rock, grass and under water.
 function depth(m,x,y,z,barren){
  if(Math.abs(ground(m,x,y)-z)>.12||m.waterDepth(x,y)>.02)return 0
  const kind=soil(m,x,y,z)
  // Airless ground is dust over rock.
  return barren&&kind>0&&kind<10?.8:give[kind]||0
 }
 function press(m,x,y,z,yaw,side,barren,speed=0){
  const toe=.09+.07*stray(1),along=.022*stray(2),across=.014*stray(3)
  x+=Math.sin(yaw)*along+Math.cos(yaw)*across;y+=Math.cos(yaw)*along-Math.sin(yaw)*across
  const deep=depth(m,x,y,z,barren)*(.93+.07*stray(4))
  if(!deep)return false
  // Moon dust packs like flour and keeps the tread. Speed tears any print.
  const loose=Math.max(0,Math.min(1,(barren?.12:slump[soil(m,x,y,z)]||0)+.3*Math.min(1,Math.max(0,speed-3.5)/8)+.12*stray(5)))
  const p={x,y,z:ground(m,x,y),yaw:yaw+side*toe,side,deep,loose,barren,born:clock,slot:slot(x,y,side)}
  const old=owner[p.slot]
  if(old&&Math.hypot(old.x-x,old.y-y)<cell*1.5){wipe(old);marks.splice(marks.indexOf(old),1)}
  marks.push(p)
  if(marks.length>most)wipe(marks.shift())
  if(!centre||near(p,...centre))encode(p)
  return true
 }
 // The same boot has just left its print in this cell. Don't trade it for
 // one a hand's width away.
 const trodden=(x,y,side)=>{const p=owner[slot(x,y,side)];return !!p&&Math.hypot(p.x-x,p.y-y)<cell*1.5&&clock-p.born<8}
 // Match footwork() in alpine.js: the planted boot passes under the hips
 // at each whole half-turn of the stride, when the step is heard. However
 // slow the walk, each one counts. Coming to rest sets both boots down.
 function walk(m,q,x,y,z,barren){
  const on=q.walk&&!q.rover&&!q.riding&&!q.swim&&!q.climb&&!q.falling&&!q.wings&&!q.gliding&&!q.skydive&&!q.trip&&!q.exitHop&&!q.skid&&!(q.jump>0)
  const now={x,y,stride:q.stride||0,on,jump:q.jump>0,fall:q.jv,gone:0}
  const was=last;last=now
  if(!on||!was||Math.hypot(x-was.x,y-was.y)>12)return
  const yaw=q.yaw-(q.third?q.walkOrbit||0:0)+(q.hips||0),r=[Math.cos(yaw),-Math.sin(yaw)],wide=globalThis.bootWidth?.(q)??(q.third?.125:.169)
  const plant=(u,v,k,landing=false)=>{
   const a=u+r[0]*k*wide,b=v+r[1]*k*wide,floor=ground(m,a,b)
   if(!press(m,a,b,floor+(z-ground(m,x,y)),yaw,k,barren,landing?0:q.v)||!barren)return
   globalThis.bootDust?.press(a,b,floor,yaw,landing?Math.max(1.5,-(was.fall||0)):q.v||0,landing,q.time)
  }
  if(was.jump){plant(x,y,-1,true);plant(x,y,1,true);return}
  if(!was.on)return
  // Metres since both boots last stood together.
  now.gone=was.gone+Math.hypot(x-was.x,y-was.y)
  if(!(q.v>0)){if(now.gone>.25){for(const k of [-1,1])if(!trodden(x+r[0]*k*wide,y+r[1]*k*wide,k))plant(x,y,k);now.gone=0}return}
  const a=was.stride/Math.PI,b=now.stride/Math.PI
  for(let i=Math.floor(a)+1;i<=Math.floor(b)&&i<a+8;i++){
   const t=(i-a)/(b-a)
   plant(was.x+(x-was.x)*t,was.y+(y-was.y)*t,i%2?1:-1)
  }
 }
 // Other players send a place and a heading, so pace their steps by distance.
 function friends(m,x,y,list,barren){
  const seen=new Set()
  for(const f of list){
   seen.add(f.id)
   const old=crew.get(f.id),d=old?Math.hypot(f.x-old.x,f.y-old.y):0
   if(!old||d>12||!f.foot||Math.hypot(f.x-x,f.y-y)>reach){crew.set(f.id,{...f,k:1});continue}
   const pace=f.v<3.2?.7+.71*Math.min(1,f.v/3.2):Math.min(2.6,Math.max(1.41,f.v*.23))
   if(d<pace)continue
   const k=-old.k,u=f.x+Math.cos(f.yaw)*k*.125,v=f.y-Math.sin(f.yaw)*k*.125
   if(f.lift<.12)press(m,u,v,ground(m,u,v),f.yaw,k,barren,f.v)
   crew.set(f.id,{...f,k})
  }
  for(const id of crew.keys())if(!seen.has(id))crew.delete(id)
 }
 // Once per game step. `where` names the world, so prints never follow the
 // player into another save, room or planet.
 function step(m,q,x,y,z,dt,where,rain=0,list=[]){
  if(where!==place){reset();place=where}
  const barren=!!q.body
  // Falling snow and rain fill prints in sooner.
  clock+=dt*(1+3*rain)
  walk(m,q,x,y,z,barren)
  friends(m,x,y,list,barren)
  if(!marks.length)return
  if(!centre||Math.hypot(x-centre[0],y-centre[1])>3){
   centre=[x,y]
   for(const p of marks)if(!near(p,x,y))wipe(p)
   for(const p of marks)if(near(p,x,y))encode(p)
  }
  // Look at one print per frame. It goes when it is old, or when digging,
  // building, water or a thaw has changed the ground under it.
  cursor=(cursor+1)%marks.length
  const p=marks[cursor]
  if(clock-p.born>life||near(p,x,y)&&!depth(m,p.x,p.y,p.z,p.barren)){wipe(p);marks.splice(cursor,1)}
  else if(near(p,x,y)&&owner[p.slot]===p)encode(p)
 }
 function attach(gl,loc,unit){
  const texture=gl.createTexture(),at=loc('bootMarks')
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,n,4*n,0,gl.RGBA,gl.UNSIGNED_BYTE,data)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
  gl.uniform1i(loc('boots'),unit)
  dirty.clear()
  // Every shown print is drawn from the same uniforms, so none costs more.
  return (p,pixels,sun)=>{
   const wild=globalThis.tracks,show=(marks.length?1:0)+(wild?.visible?2:0)
   const open=p.walk&&!p.mirror&&!p.tune&&p.h<60&&(p.body||0)===(globalThis.groundId||0)
   gl.uniform4f(at,open?show:0,p.fov/pixels,Math.max(0,Math.min(1,(sun+.03)/.13)),reach)
   if(wild?.fresh()){
    gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,2*n,n,2*n,gl.RGBA,gl.UNSIGNED_BYTE,data.subarray(n*n*8))
   }
   if(!dirty.size)return
   gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture)
   if(dirty.size>48)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,n,2*n,gl.RGBA,gl.UNSIGNED_BYTE,data.subarray(0,n*n*8))
   else for(const k of dirty)gl.texSubImage2D(gl.TEXTURE_2D,0,k%n,Math.floor(k/n),1,1,gl.RGBA,gl.UNSIGNED_BYTE,data.subarray(k*4,k*4+4))
   dirty.clear()
  }
 }
 return {shader,attach,step,reset,get count(){return marks.length},get marks(){return marks},data,n,cell,life,reach}
})()
if(typeof globalThis!=='undefined')globalThis.footprints=footprints
