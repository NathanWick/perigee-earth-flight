'use strict'
// The meadow on the graphics card, part of the enhanced look (enhanced.js).
// The engine hands over one cell for each metre of ground: its height, how
// thickly grass stands and the colours of blade and soil (source/sward.h).
// The card makes every blade from its number alone, so a frame uploads only
// the few cells that a walk uncovers. The rules for where grass grows stay in
// the engine, and digging, snow, seasons and fields count as they always did.
globalThis.sward=(()=>{
 const SIDE=128,BLOCK=8,TILE=4,REACH=56,UNIT=19,ROOM=1/(SIDE/BLOCK)
 const wrap=(v,n)=>((v%n)+n)%n
 // Blades for each square metre at a distance, on full settings.
 const thick=d=>d<9?92:92*Math.pow(9/d,1.55)
 function attach(gl,m,attachShader,blastShader){
  if(!m.swardRow)return null
  const program=gl.createProgram()
  attachShader(gl.VERTEX_SHADER,`
   precision highp int;precision highp usampler2D;
   uniform usampler2D field;
   uniform ivec2 tile;       // south-west corner in metres, wrapped
   uniform vec2 corner;      // the same corner from the eye
   uniform float eastRatio,cameraZ,density,close,phaseX;
   uniform vec2 grain;       // corner in the repeating pattern of the wind
   uniform mat3 axes;uniform vec2 focal;uniform vec4 wind;uniform vec3 walker;uniform int segments;
   uniform vec3 sun;uniform vec2 fade;
   ${blastShader}
   ${shadowMaps.shader}
   out vec3 tint_,soil_,ray_;out float up_,shade_,side_;flat out vec2 face_;flat out float tone_;
   uint mixBits(uint h){h^=h>>16;h*=0x7feb352du;h^=h>>15;h*=0x846ca68bu;h^=h>>16;return h;}
   vec3 rgb(uint c){return vec3(c&255u,(c>>8)&255u,(c>>16)&255u)/255.;}
   void main(){
    gl_Position=vec4(2.,2.,2.,1.);
    // Blades stand in tufts: a tuft has a place, and its blades lean out of it.
    uint id=uint(gl_InstanceID),seed=mixBits(uint(tile.x)*73856093u^uint(tile.y)*19349663u^0x51f3u);
    uint a=mixBits(seed+id*2654435761u),b=mixBits(a+0x9e3779b9u),c=mixBits(b+0x7f4a7c15u);
    uint tuft=mixBits(seed^(mixBits(id)%68u)*40503u);
    vec2 r=vec2(a&65535u,a>>16)/65536.,q=vec2(b&65535u,b>>16)/65536.,s=vec2(c&65535u,c>>16)/65536.;
    vec2 heart=vec2(tuft&65535u,tuft>>16)/65536.;
    vec2 at=q.x<.62?heart+(r-.5)*.115:r;at=fract(at)*${TILE}.;
    ivec2 cell=(tile+ivec2(at))&${SIDE-1};
    uvec4 v=texelFetch(field,cell,0);
    float have=float(v.b>>24)/255.;
    // A bare metre next to a green one is reached by a few blades only.
    if(have<=.01||s.x>have*1.25)return;
    // The land between the middles of four cells.
    vec2 f=at-.5;ivec2 k=tile+ivec2(floor(f));f=fract(f);
    float z=mix(mix(uintBitsToFloat(texelFetch(field,k&${SIDE-1},0).r),uintBitsToFloat(texelFetch(field,(k+ivec2(1,0))&${SIDE-1},0).r),f.x),
     mix(uintBitsToFloat(texelFetch(field,(k+ivec2(0,1))&${SIDE-1},0).r),uintBitsToFloat(texelFetch(field,(k+1)&${SIDE-1},0).r),f.x),f.y);
    vec3 foot=vec3((corner.x+at.x)*eastRatio,corner.y+at.y,z-cameraZ-.03);
    float d=length(foot.xy);
    // Each blade has its own rank. It shrinks away before its rank is dropped.
    float rank=float(id)/${(TILE*TILE*92).toFixed(1)},want=d<9.?1.:pow(9./d,1.55);
    float grown=smoothstep(0.,.22,want*density-rank)*(1.-smoothstep(fade.x,fade.y,d+6.*s.y))*close;
    if(grown<=.01)return;
    vec3 centre=transpose(axes)*(foot+vec3(0.,0.,.2));
    if(centre.z<-.4||abs(centre.x)*focal.x>centre.z+1.4*focal.x||abs(centre.y)*focal.y>centre.z+1.4*focal.y)return;
    float tall=uintBitsToFloat(v.g)*(.42+.80*q.y*q.y+.35*s.y)*1.3*grown;
    float turn=6.2831853*s.x*7.,lean=.18+.55*fract(s.y*9.);
    vec2 way=q.x<.62?normalize(r-.5+vec2(1e-4)):vec2(cos(turn),sin(turn));
    way=normalize(way+.7*vec2(cos(turn),sin(turn)));
    float t=float(gl_VertexID>>1)/float(segments);
    // Gusts run across the field as broad waves, with a quick tremble on top.
    vec2 field_=grain+at,run=wind.xy;
    float along=dot(field_,run),gust=.5+.5*sin(along*.245-wind.w*1.9+1.7*sin(dot(field_,vec2(-run.y,run.x))*.0982+wind.w*.31));
    gust=gust*gust*(.45+.55*sin(along*.0982-wind.w*.7));
    float power=wind.z*(.16+.62*max(0.,gust));
    vec2 bend=way*lean+run*power+.055*(.5+wind.z)*vec2(sin(wind.w*5.1+q.y*40.),cos(wind.w*4.3+s.y*40.));
    // Someone walking through presses it aside.
    vec2 away=foot.xy-walker.xy;float gap=length(away),push=(1.-smoothstep(.12,.72,gap))*step(abs(foot.z-walker.z),1.4);
    bend=mix(bend,away/max(gap,.05)*1.7,push);
    float sweep=min(1.25,length(bend));vec2 dir=bend/max(1e-4,length(bend));
    float angle=sweep*t;
    vec3 p=vec3(dir*sin(angle*.9)*t*.82,t*cos(angle*.62))*tall;
    if(shocks>0)p+=bent(blastLean(foot),p.z,t);
    // Farther blades are fewer and wider, so the field stays as full.
    float wide=.0052*(1.+.9*q.y)*(1.+.115*max(0.,d-4.))*(1.-.86*t*t)*min(1.,grown*1.6);
    vec2 across=vec2(-way.y,way.x);
    // Turn thin edges a little to the eye.
    vec2 eye=normalize(foot.xy+vec2(1e-4)),flat_=vec2(-eye.y,eye.x);
    across=normalize(across+flat_*sign(dot(across,flat_)+1e-4)*.55);
    side_=(gl_VertexID&1)==1?1.:-1.;
    vec3 ray=foot+p+vec3(across*wide*side_,0.);
    ray_=ray;up_=t;face_=way;tone_=s.y;
    tint_=rgb(v.b);soil_=rgb(v.a);
    shade_=sunStrength>0.?sunShade(foot+vec3(0.,0.,.12+.6*tall)+sun*.05,vec2(0.))*sunStrength:0.;
    vec3 e=transpose(axes)*ray;
    gl_Position=vec4(e.xy*focal,.1-e.z,e.z);
   }`,program)
  attachShader(gl.FRAGMENT_SHADER,`
   in vec3 tint_,soil_,ray_;in float up_,shade_,side_;flat in vec2 face_;flat in float tone_;
   uniform vec3 sun,ambient,haze;uniform vec4 air;uniform vec4 hearth[4];uniform int fireCount;uniform vec2 fade;
   out vec4 pixel;
   void main(){
    float d=length(ray_);vec3 eye=ray_/max(d,.01);
    vec3 n=normalize(vec3(face_*(gl_FrontFacing?.55:-.55)+vec2(-face_.y,face_.x)*side_*.35,.85));
    float sunny=1.-shade_,k=clamp(dot(n,sun)*.62+.30+.12*n.z,0.,1.)*sunny;
    vec3 leaf=tint_*(.74+.52*tone_);
    leaf=mix(leaf,leaf*vec3(1.22,1.02,.62),smoothstep(.72,1.,tone_)*.7);  // some dry
    // Deep between the blades it is dark, and tips catch the light.
    float deep=mix(.34,1.,smoothstep(0.,.75,up_));
    vec3 light=leaf*(vec3(.40,.50,.60)*deep+k*mix(.55,1.18,up_)*vec3(.80,.64,.42));
    // Sunlight through a thin blade.
    float through=pow(max(0.,dot(eye,sun)),3.)*sunny*up_;
    light+=leaf*leaf*vec3(1.5,1.35,.5)*through*.85;
    light+=vec3(.75,.72,.6)*pow(max(0.,dot(reflect(eye,n),sun)),18.)*.16*sunny*up_;
    light*=ambient;
    // The roots and the far edge of the field take the colour of the ground.
    light=mix(light,soil_*ambient*(1.-vec3(.59,.49,.32)*shade_)*mix(.62,1.05,up_),max((1.-smoothstep(0.,.35,up_))*.45,smoothstep(fade.x*.35,fade.y,d)*.62));
    for(int i=0;i<4;i++){if(i>=fireCount)break;vec3 q=ray_-hearth[i].xyz;float r=dot(q,q),f=max(0.,1.-r/196.);light+=leaf*vec3(.84,.50,.21)*hearth[i].w*(f*f/(1.+r/48.)+.55*f/(1.+.65*r))*(1.-.7*ambient.r);}
    float t=d*air.x;
    vec3 over=max(light-.76,vec3(0.));light=min(light,vec3(.76))+.24*over/(.24+over);
    pixel=vec4(mix(light,haze*ambient,1.-1./(1.+t+t*t)),1.);
   }`,program)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  const names={},at=k=>names[k]??=gl.getUniformLocation(program,k)
  const field=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+UNIT);gl.bindTexture(gl.TEXTURE_2D,field)
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32UI,SIDE,SIDE)
  for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST)
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
  const empty=gl.createVertexArray(),blocks=SIDE/BLOCK
  const keys=new Int32Array(2*blocks*blocks).fill(0x7fffffff),state=new Uint8Array(blocks*blocks) // 0 empty, 1 current, 2 old
  const page=new Uint32Array(4*BLOCK*BLOCK),blank=new Uint32Array(page.length)
  const cells=()=>new Uint32Array(m.memory.buffer,m.swardCells(),4*BLOCK)
  const stats={blades:0,tiles:0,cells:0,ms:0}
  let revision=-1,turn=0,lastCount=0
  function survey(x,y,urgent){
   const began=performance.now(),now=m.worldRevision()
   if(now!==revision){revision=now;for(let i=0;i<state.length;i++)if(state[i]===1)state[i]=2}
   const ci=Math.round(x/BLOCK),cj=Math.round(y/BLOCK),queue=[]
   gl.activeTexture(gl.TEXTURE0+UNIT);gl.bindTexture(gl.TEXTURE_2D,field)
   const put=(k,data)=>gl.texSubImage2D(gl.TEXTURE_2D,0,k%blocks*BLOCK,Math.floor(k/blocks)*BLOCK,BLOCK,BLOCK,gl.RGBA_INTEGER,gl.UNSIGNED_INT,data)
   for(let j=cj-blocks/2;j<cj+blocks/2;j++)for(let i=ci-blocks/2;i<ci+blocks/2;i++){
    const k=wrap(i,blocks)+wrap(j,blocks)*blocks
    if(keys[2*k]!==i||keys[2*k+1]!==j){if(state[k])put(k,blank);keys[2*k]=i;keys[2*k+1]=j;state[k]=0}
    if(state[k]===1)continue
    const d=Math.hypot((i+.5)*BLOCK-x,(j+.5)*BLOCK-y)
    if(d<REACH+BLOCK)queue.push([d+(state[k]?6:0),i,j,k])
   }
   // Seasons, floods and snow change slowly. Look at one block in turn.
   if(!queue.length&&++turn%6===0){const k=turn/6%state.length;if(state[k])queue.push([0,keys[2*k],keys[2*k+1],k])}
   queue.sort((a,b)=>a[0]-b[0])
   const budget=urgent?40:1.1
   for(const [,i,j,k] of queue){
    for(let r=0;r<BLOCK;r++){m.swardRow(i*BLOCK,j*BLOCK+r,BLOCK);page.set(cells(),r*4*BLOCK)}
    put(k,page);state[k]=1;stats.cells+=BLOCK*BLOCK
    if(performance.now()-began>budget)break
   }
   stats.ms=performance.now()-began;stats.waiting=queue.length
  }
  function draw(u,{x,y,h,walker,shocks,shock,level}){
   m.swardLive(1)
   if(h>34)return
   survey(x,y,!lastCount)
   gl.useProgram(program);gl.bindVertexArray(empty)
   const {axes,focal}=u,rich=level===2?.34:level===1?1:.72,z=u.camera[2]
   gl.uniform1i(at('field'),UNIT);gl.uniformMatrix3fv(at('axes'),false,axes);gl.uniform2fv(at('focal'),focal)
   gl.uniform1f(at('eastRatio'),u.east);gl.uniform1f(at('cameraZ'),z);gl.uniform1f(at('density'),rich)
   gl.uniform1f(at('close'),1-Math.max(0,Math.min(1,(h-9)/25)));gl.uniform4fv(at('wind'),u.wind);gl.uniform3fv(at('walker'),walker)
   gl.uniform3fv(at('sun'),u.sun);gl.uniform3fv(at('ambient'),u.ambient);gl.uniform3fv(at('haze'),u.haze);gl.uniform4fv(at('air'),u.air);gl.uniform2f(at('fade'),REACH-18,REACH)
   gl.uniform1i(at('fireCount'),u.fires);if(u.fires)gl.uniform4fv(at('hearth[0]'),u.lights,0,16)
   gl.uniform1i(at('sunMaps'),u.shadows.sunUnit);gl.uniform1i(at('lampMaps'),u.shadows.lampUnit)
   gl.uniform4fv(at('sunFrame[0]'),u.shadows.cameraRows);gl.uniform2fv(at('sunTilt[0]'),u.shadows.slopes);gl.uniform1f(at('sunStrength'),u.strength)
   gl.uniform1i(at('shocks'),shocks||0);if(shocks)gl.uniform4fv(at('shock[0]'),shock)
   gl.disable(gl.CULL_FACE)
   const ti=Math.floor(x/TILE),tj=Math.floor(y/TILE),reach=Math.ceil(REACH/TILE),half=TILE*.72+.6
   stats.blades=stats.tiles=0;let segments=0
   for(let j=tj-reach;j<=tj+reach;j++)for(let i=ti-reach;i<=ti+reach;i++){
    const bi=Math.floor(i*TILE/BLOCK),bj=Math.floor(j*TILE/BLOCK),k=wrap(bi,blocks)+wrap(bj,blocks)*blocks
    if(!state[k]||keys[2*k]!==bi||keys[2*k+1]!==bj)continue
    const e=(i*TILE-x),n=j*TILE-y,a=(e+TILE/2)*u.east,b=n+TILE/2,far=Math.hypot(a,b),near=Math.max(0,far-half)
    if(near>REACH)continue
    // Outside the view, at the height of the ground below the eye.
    const deep=a*axes[6]+b*axes[7]-h*axes[8],room=half+3
    if(deep<-room||Math.abs(a*axes[0]+b*axes[1]-h*axes[2])*focal[0]>Math.max(0,deep)+room*(1+focal[0])||Math.abs(a*axes[3]+b*axes[4]-h*axes[5])*focal[1]>Math.max(0,deep)+room*(1+focal[1]))continue
    const amount=Math.ceil(TILE*TILE*Math.min(92,thick(near))*rich),parts=near<7?4:near<20?2:1
    if(parts!==segments)gl.uniform1i(at('segments'),segments=parts)
    gl.uniform2i(at('tile'),wrap(i*TILE,65536),wrap(j*TILE,65536));gl.uniform2f(at('corner'),e,n)
    // The pattern repeats every 1024 m, too far to notice.
    gl.uniform2f(at('grain'),wrap(i*TILE,1024),wrap(j*TILE,1024))
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,2*parts+2,amount)
    stats.blades+=amount;stats.tiles++
   }
   lastCount=stats.tiles
  }
  return {draw,stats}
 }
 return {attach}
})()
