// The water surface near the eye, its waves worked out by the graphics card.
// The engine keeps one picture of where the water stands, how deep it is and
// which way it runs, and a list of the squares that are wet. This turns them
// into crests, foam and a clipped shoreline. The sums repeat crest, shore and
// draw in source/water.h: change both together.
globalThis.waterChip=(()=>{
 const UNIT=19
 const work=chipWork.choice({key:'perigee.waterChip',name:'Water',button:'waterMode',note:'Who works out the waves near you'})
 // Goes into the vertex shader of the surface, so water keeps the same light,
 // fog, shadows and lamps in both versions.
 const shader=`
  layout(location=7) in float cell;          // column, row, wet corners
  uniform int swell;                         // 0 nothing, 1 whole squares, 2 shorelines
  uniform highp sampler2D swellMap;
  uniform vec4 swellRing;                    // where the first column stands, metres a step, ring
  uniform ivec2 swellWrap;
  uniform float swellPhase[7];
  uniform vec4 swellFoam,swellStreak,swellAir;     // air: eye height, fade, rain, east ratio
  uniform vec3 swellHaze;
  uniform vec2 swellClock;                   // seconds into the drift of the foam, banks are clipped
  const float TURN=6.283185307;
  float ramp(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
  float swing(float v){v-=TURN*floor(.5+v/TURN);float a=v*(1.27323954-.405284735*abs(v));return a*(.775+.225*abs(a));}
  float grain(ivec2 at){
   uint n=uint(at.x)*0x63641363u+uint(at.y)*0x9e3779b1u;
   n^=n>>16;n*=0x7feb352du;n^=n>>15;n*=0x846ca68bu;n^=n>>16;
   return float(n)/4294967296.;
  }
  float cloudy(vec4 base,vec2 d){
   vec2 q=base.zw+d,f=floor(q);ivec2 at=ivec2(base.xy)+ivec2(f);
   f=q-f;f=f*f*(3.-2.*f);
   return mix(mix(grain(at),grain(at+ivec2(1,0)),f.x),mix(grain(at+ivec2(0,1)),grain(at+1),f.x),f.y);
  }
  struct Wave{vec3 at;vec3 ink;float opacity,z,bed;bool local;vec2 place;vec4 look;}; // look: as titanHide has it on water, for waves.js
  ivec2 swellAt(ivec2 n){return ivec2(2*((n.x+swellWrap.x)%196),(n.y+swellWrap.y)%196+196*int(swellRing.w));}
  vec3 swellEye(vec2 d,float z){
   d.x*=swellAir.w;return vec3(d,z-swellAir.x)*axes;
  }
  // The ground of a dry corner.
  float dryLand(ivec2 n){return texelFetch(swellMap,swellAt(n),0).r;}
  Wave wave(ivec2 n){
   vec4 a=texelFetch(swellMap,swellAt(n),0),b=texelFetch(swellMap,swellAt(n)+ivec2(1,0),0);
   float level=a.x,bed=a.y,edge=a.z,warp=a.w,fade=swellAir.y,rain=swellAir.z;
   int kind=int(b.z);bool wide=(kind&1)!=0,local=(kind&2)!=0;
   vec2 w=vec2(n)*swellRing.z,d=swellRing.xy+w;
   float d2=dot(d,d),far=sqrt(d2),f=fade*ramp(192.,26.,far),band=local?-32.:edge;
   float p=.6*band+swellPhase[1]+.68*swing(dot(w,vec2(.22,.092))+swellPhase[0]);
   float cross=.68*swing(dot(w,vec2(.174,-.35))+swellPhase[2]+warp)+.39*swing(dot(w,vec2(.319,.122))+swellPhase[3]-.68*warp);
   float high=mix(cross,swing(p),ramp(-31.,-7.,band))+.22*swing(dot(w,vec2(.34,.93))+swellPhase[4])+.18*swing(dot(w,vec2(.68,-.56))+swellPhase[5]);
   float run=length(b.xy),streak=0.;
   if(run>.03){
    float age=swellClock.x,other=age<2.?age+2.:age-2.;
    streak=mix(cloudy(swellStreak,.48*(w-b.xy*age)),cloudy(swellStreak,.48*(w-b.xy*other)),ramp(0.,2.,abs(age-2.)));
    high=mix(high,2.*streak-1.,ramp(0.,1.,run)*.84);
   }
   float amp=(wide?${globalThis.waves?'.15':'.34'}:(local?.014:.088)+.14*ramp(.3,3.7,run))*f*(1.+.41*rain);
   float z=level+f*.034+amp*ramp(.02,1.48,bed)*(high+.18*high*high+1.12*ramp(48.,88.,far));
   ${globalThis.waves?`if(edge<0.)z+=(seaHeight(fieldPhase+d,d,swellRing.z,wide?0.:1.)+(wide?.8*seaState.x*${globalThis.waves?.TALL.toFixed(4)}*ramp(48.,88.,far):0.))*f*ramp(.02,1.48,bed);`:''}
   if(edge>0.)z-=edge*.17;
   bool clipped=swellClock.y>0.;
   float breaker=ramp(-18.,-4.,edge)*ramp(.56,1.12,high);
   float spray=clamp(breaker*.92+ramp(-2.1,0.,edge+.61*high)*.87,0.,1.);
   float foam=spray*ramp(.06,.7,run>.33?streak:cloudy(swellFoam,w*vec2(.84,.78)));
   if(clipped){
    if(run>.33&&bed>.001)foam=max(foam,.72*ramp(.33,2.6,run)*ramp(.21,.76,streak));
    foam*=ramp(.025,.31,bed);
   }
   if(local)foam*=ramp(.1,.65,run);
   float drop=swellAir.x-z,glancing=1.-clamp(abs(drop)/sqrt(.01+d2+drop*drop),0.,1.);
   float reflect=glancing*glancing*(.53+.11*high);
   float opacity=clamp(f*ramp(0.,.015,bed)*clamp(.59+ramp(.1,5.,bed)*.52+reflect+foam,0.,1.),0.,1.);
   vec3 ink=mix(vec3(38,193,183),vec3(5,81,125),ramp(.4,11.,bed))*(1.+.104*high);
   ink=mix(ink,vec3(7,99,131),.4*ramp(.24,2.6,bed));
   if(b.w>0.)ink=vec3(mod(b.w,256.),mod(floor(b.w/256.),256.),floor(b.w/65536.))*(1.+.05*high);
   // The pixels mirror the sky and spread the foam themselves (waves.js), unless
   // the eye is under water.
   if(drop<0.||${!globalThis.waves}){
    ink=mix(ink,drop>=0.?mix(vec3(145,199,223),swellHaze,rain):vec3(124,214,220),reflect);
    ink=mix(ink,vec3(242,255,251),foam);
   }
   return Wave(swellEye(d,z-d2/12742000.),clamp(ink,0.,255.),10.+40.*opacity,z,level-bed,local,w,vec4(1.,wide?max(0.,-edge):40.,wide?0.:1.,foam));
  }
  // Where the water of a wet corner ends on the way to a dry one.
  Wave lip(ivec2 wet,ivec2 dry){
   Wave a=wave(wet);
   vec2 d=swellRing.xy+vec2(dry)*swellRing.z;
   float bank=dryLand(dry),deep=max(.012,a.z-a.bed);
   float u=bank<=a.z?.5:min(.92,deep/(deep+bank-a.z));
   if(bank>=a.z&&!a.local){
    float crest=ramp(.32,.86,swing(dot(a.place,vec2(.67,.93))+swellPhase[6]));
    ${globalThis.waves?'a.look.w=max(a.look.w,crest*.8);':'a.ink=mix(a.ink,vec3(237,255,252),crest*.92);'}
   }
   a.at=mix(a.at,swellEye(d,a.z-dot(d,d)/12742000.),u);
   a.bed=mix(a.bed,bank,u);
   return a;
  }
  Wave shoreCorner(ivec2 far,int wet,out float hidden){
   ivec2 at[4]=ivec2[4](far-1,far+ivec2(0,-1),far,far+ivec2(-1,0));
   hidden=0.;
   int from[5],to[5],n=0,id=gl_VertexID,lipA=-1,lipB=-1;
   bool w[4];for(int i=0;i<4;i++)w[i]=((wet>>i)&1)!=0;
   if(w[0]==w[2]&&w[1]==w[3]&&w[0]!=w[1]){
    // Two tongues that only touch across the dry diagonal.
    int part=id/9;id%=9;
    int i=(w[0]?0:1)+2*part;
    from[0]=i;to[0]=i;from[1]=i;to[1]=(i+1)&3;from[2]=i;to[2]=(i+3)&3;
    n=3;lipA=1;lipB=2;if(id>2)id+=6;
   }else for(int i=0,j=3;i<4;j=i++){
    if(w[i]!=w[j]){from[n]=w[i]?i:j;to[n]=w[i]?j:i;if(lipA<0)lipA=n;else lipB=n;n++;}
    if(w[i]){from[n]=i;to[n]=i;n++;}
   }
   if(id<9){
    int fan=id/3,k=id%3;
    if(fan>n-3){hidden=1.;return wave(at[0]);}
    k=k==0?0:fan+k;
    if(from[k]==to[k])return wave(at[from[k]]);
    return lip(at[from[k]],at[to[k]]);
   }
   // The end of a front above a new cut: close its cross section.
   if(id>14||lipB<0){hidden=1.;return wave(at[0]);}
   Wave a=lip(at[from[lipA]],at[to[lipA]]),b=lip(at[from[lipB]],at[to[lipB]]);
   float u=max(0.,a.z-a.bed),v=max(0.,b.z-b.bed);
   if(max(u,v)<=.035||(id<12?u:v)<=0.){hidden=1.;return a;}
   int k=id-9;            // b a low, low foot b
   bool second=k==0||k>3,under=k==2||k==3||k==4;
   Wave r=a;if(second)r=b;
   if(under){
    float deep=second?v:u;
    r.at+=vec3(0.,0.,-deep)*axes;
    r.ink=mix(r.ink,vec3(6,71,105),.86*ramp(.04,1.6,deep));
   }
   return r;
  }
  // One corner of the water: where it is and its colour, as the engine packs it.
  bool swellCorner(out vec3 at,out vec4 ink,out vec4 look){
   int code=int(cell+.5);ivec2 n=ivec2(code&255,(code>>8)&255);
   float hidden=0.;Wave w;
   if(swell==1){
    const ivec2 turn[6]=ivec2[6](ivec2(-1,-1),ivec2(0,-1),ivec2(0,0),ivec2(-1,-1),ivec2(0,0),ivec2(-1,0));
    w=wave(n+turn[gl_VertexID]);
   }else w=shoreCorner(n,(code>>16)&15,hidden);
   look=w.look;at=w.at;ink=vec4(floor(w.ink),floor(w.opacity))/255.;
   return hidden==0.;
  }`
 const main=`if(swell>0){
     vec3 spot;vec4 ink,look;
     bool shown=swellCorner(spot,ink,look);
     point=spot;paint=ink.rgb;receiveSun=ink.a;pelage=vec3(0.);titanHide=${globalThis.waves?'look':'vec4(0.)'};flank=vec2(0.);
     gl_Position=shown?vec4(spot.xy*focal,.1-spot.z,spot.z):vec4(2.,2.,2.,1.);
     return;
    }`
 function attach(gl,m,loc){
  const SIDE=196,view=new Float32Array(m.memory.buffer,m.waterChipView(),90)
  const at=Object.fromEntries(['swell','swellMap','swellRing','swellWrap','swellFoam','swellStreak','swellAir','swellHaze','swellClock'].map(k=>[k,loc(k)]))
  const phase=loc('swellPhase[0]')
  const map=gl.createTexture()
  work.can(chipWork.proven(gl,()=>{
   gl.uniform1i(at.swellMap,UNIT)
   gl.activeTexture(gl.TEXTURE0+UNIT);gl.bindTexture(gl.TEXTURE_2D,map)
   gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,2*SIDE,3*SIDE)
  }))
  for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST)
  const array=gl.createVertexArray(),cells=[gl.createBuffer(),gl.createBuffer()]
  // The attribute has a value of its own while other things are drawn.
  function list(bank,first,count){
   gl.bindBuffer(gl.ARRAY_BUFFER,cells[bank])
   gl.vertexAttribPointer(7,1,gl.UNSIGNED_INT,false,4,4*first)
   gl.drawArraysInstanced(gl.TRIANGLES,0,bank?18:6,count)
  }
  // With the program of the surface in use and its uniforms set.
  function draw(){
   if(!view[0])return false
   gl.activeTexture(gl.TEXTURE0+UNIT);gl.bindTexture(gl.TEXTURE_2D,map)
   gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)
   const [,rings,clipped,fade,wet,z,east,age,r,g,b]=view,ring=k=>view.subarray(12+26*k,38+26*k)
   gl.bindVertexArray(array)
   gl.enableVertexAttribArray(7);gl.vertexAttribDivisor(7,1)
   let last=ring(rings-1)
   const totals=[last[5]+last[6],last[7]+last[8]]
   totals.forEach((n,bank)=>{if(!n)return
    gl.bindBuffer(gl.ARRAY_BUFFER,cells[bank])
    gl.bufferData(gl.ARRAY_BUFFER,new Uint32Array(m.memory.buffer,m.waterChipCells(bank),n),gl.STREAM_DRAW)
   })
   for(let k=0;k<rings;k++){
    const low=ring(k)[9],high=ring(k)[10]
    if(high>=low)gl.texSubImage2D(gl.TEXTURE_2D,0,0,k*SIDE+low,2*SIDE,high-low+1,gl.RGBA,gl.FLOAT,
     new Float32Array(m.memory.buffer,m.waterChipPicture()+(k*SIDE+low)*SIDE*32,(high-low+1)*SIDE*8))
   }
   gl.uniform4f(at.swellAir,z,fade,wet,east);gl.uniform3f(at.swellHaze,r,g,b);gl.uniform2f(at.swellClock,age,clipped)
   for(let k=0;k<rings;k++){
    const v=ring(k)
    gl.uniform4f(at.swellRing,v[1],v[2],v[0],k);gl.uniform2i(at.swellWrap,v[3],v[4])
    gl.uniform1fv(phase,v.subarray(11,18));gl.uniform4fv(at.swellFoam,v.subarray(18,22))
    gl.uniform4f(at.swellStreak,v[22],v[23],v[24],v[25])
    if(v[6]){gl.uniform1i(at.swell,1);list(0,v[5],v[6])}
    if(v[8]){gl.uniform1i(at.swell,2);list(1,v[7],v[8])}
   }
   gl.uniform1i(at.swell,0)
   return true
  }
  return {draw:()=>view[0]>0&&work.draw(gl,draw),wet:()=>view[0]>0}
 }
 return {shader,main,attach,set:work.set,get on(){return work.on}}
})()
