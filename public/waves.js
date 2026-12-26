// How all water looks: waves, light, foam and what moves through it. The sea,
// rivers, ponds and floods are one surface with one shader, from a boot's
// length away up to where the globe takes over.
//
// Two small pictures are drawn before every frame:
//  layer 0  a tile of open water: slope, height and breaking crests, as a sum
//           of waves that each run at the speed their length gives them in
//           deep water. It repeats, and the shader reads it at three sizes.
//  layer 1  a map of what stirs the water near the eye: wake, bow wave and the
//           white rim around a hull. Empty and free when nothing does.
// Nothing here moves water. Level, depth and current come from the engine
// (source/water.h, wetEdgeOf in earth.cpp), saves know nothing of it, and the
// waves that rock a boat are its own (afloat.js).
//
// Anything that moves in water calls `waves.stir(id,{...})` once a frame. No
// kind of thing is named here.
globalThis.waves=(()=>{
 const UNIT=8,COUNT=44,TAU=2*Math.PI
 // The tile lies turned and scaled on a square of 1024 m by whole numbers, so
 // it has no seam where the camera's own place wraps around.
 const turns={long:[2,-1],wide:[8,-3],near:[59,-21],lace:[61,97]}
 const metres=k=>1024/Math.hypot(...turns[k]),SPAN=metres('wide')
 const mod=(v,n)=>v-n*Math.floor(v/n),sat=v=>Math.max(0,Math.min(1,v)),ease=(a,b,v)=>{const t=sat((v-a)/(b-a));return t*t*(3-2*t)}
 // Waves of the tile: whole windings across it, spread evenly over lengths and
 // directions. The wind picks how high each one is.
 const train=(()=>{
  const list=[],seen=new Set
  for(let i=0;list.length<COUNT;i++){
   const long=2.2*Math.pow(15,(i*.618034)%1),way=i*2.399963,x=Math.round(long*Math.cos(way)),y=Math.round(long*Math.sin(way)),key=x+','+y
   if(seen.has(key)||Math.hypot(x,y)<2)continue
   seen.add(key)
   const n=Math.hypot(x,y),[a,b]=turns.wide,s=Math.hypot(a,b)
   // Its course on the map, how fast it turns over and how high it stands.
   list.push({x,y,n,east:(a*x+b*y)/s/n,north:(-b*x+a*y)/s/n,pace:Math.sqrt(9.81*TAU*n/SPAN),high:Math.pow(n,-1.55),start:(i*1.7)%TAU})
  }
  return list
 })()
 const SLOPE=.17 // steepness of a fresh sea, root mean square, at a chop of 1
 const share=(w,wind)=>.10+.95*Math.pow(Math.max(0,.5+.5*(w.east*wind[0]+w.north*wind[1])),2.2)
 const size=(()=>{ // metres of height per unit of `high`, over all directions
  let sum=0;for(const w of train)sum+=(w.high*w.n*TAU/SPAN*.33)**2*.5
  return SLOPE/Math.sqrt(sum)
 })()
 const TALL=2.6*size*Math.sqrt(train.reduce((n,w)=>n+(w.high*.33)**2*.5,0))
 const turn=k=>{const [a,b]=turns[k];return `mat2(${a}.,${b}.,${-b}.,${a}.)/1024.`}
 // A slope of the tile, back on the map.
 const back=k=>{const [a,b]=turns[k],s=Math.hypot(a,b);return `mat2(${(a/s).toFixed(6)},${(-b/s).toFixed(6)},${(b/s).toFixed(6)},${(a/s).toFixed(6)})`}
 const common=`
  uniform mediump sampler2DArray waveTile;
  uniform vec4 seaState;   // chop, share of breaking crests, wind east and north
  uniform vec2 seaDrift;   // how far the small ripples have run
  uniform vec4 wakeMap;    // west and south edge from the eye, 1 / width, on`
 // The near surface really rises and falls with the same waves (water-chip.js).
 const vertex=`${common}
  float seaHeight(vec2 place,vec2 rel,float cellSize,float calm){
   float h=(textureLod(waveTile,vec3(${turn('wide')}*place,0.),max(0.,log2(cellSize*float(textureSize(waveTile,0).x)/${SPAN.toFixed(3)}))).b*2.-1.)*${TALL.toFixed(4)}*seaState.x*(1.-.9*calm);
   if(wakeMap.w>0.){
    vec2 uv=(rel-wakeMap.xy)*wakeMap.z;
    if(all(greaterThan(uv,vec2(.01)))&&all(lessThan(uv,vec2(.99)))){
     vec4 stirred=textureLod(waveTile,vec3(uv,1.),0.);
     h=h*(1.-stirred.b)+.55*stirred.g*(1.-stirred.b);
    }
   }
   return h;
  }`
 const fragment=`${common}
  struct Sea{vec3 n;float high,foam,rough;};
  // place: metres on the wrapped map; rel: from the eye; pixel: metres a pixel
  // covers; shore: metres to the bank; calm: 1 on inland water; white: foam
  // that the current makes.
  Sea seaAt(vec2 place,vec2 rel,float pixel,float shore,float calm,float white,float t){
   float chop=seaState.x*mix(1.,.62,calm),open=1.-calm;
   vec4 wide=texture(waveTile,vec3(${turn('wide')}*place,0.)),near=texture(waveTile,vec3(${turn('near')}*(place-seaDrift),0.)),
    far;
   // Gusts and slicks, larger than any wave.
   vec3 air=texture(grass,mat2(3.,1.,-1.,3.)*place/1024.+vec2(t*.0016,0.)).rgb;
   vec2 bent=place+90.*(texture(grass,place.yx/1024.).rg-.45);float gust=air.g;
   far=texture(waveTile,vec3(${turn('long')}*bent,0.));
   gust=mix(.62,1.38,smoothstep(.25,.68,gust));
   float roam=smoothstep(.8,9.,pixel);
   // Seen from high up a repeated tile would show as a pattern. There the
   // longer waves take over, bent by the gusts, and the short ones only glitter.
   vec2 slope=${back('wide')}*(wide.rg*2.-1.)*mix(1.,.10,calm)*(1.-.75*smoothstep(1.2,7.,pixel))+${back('near')}*(near.rg*2.-1.)*mix(.62,.62,calm)*gust+${back('long')}*(far.rg*2.-1.)*roam*open*1.3*gust*(1.-.7*smoothstep(12.,60.,pixel));
   slope*=.75*chop;
   float high=(wide.b*2.-1.)*open;
   vec2 stirred=vec2(0.);
   if(wakeMap.w>0.){
    vec2 uv=(rel-wakeMap.xy)*wakeMap.z;
    if(all(greaterThan(uv,vec2(.01)))&&all(lessThan(uv,vec2(.99)))){
     vec4 w=textureLod(waveTile,vec3(uv,1.),0.);
     float e=1./float(textureSize(waveTile,0).x);
     stirred=w.rg;
     slope+=vec2(w.g-textureLod(waveTile,vec3(uv+vec2(e,0.),1.),0.).g,w.g-textureLod(waveTile,vec3(uv+vec2(0.,e),1.),0.).g)*.55*wakeMap.z/e;
    }
   }
   // Foam is a net of threads that closes as there is more of it.
   vec3 net3=texture(grass,${turn('lace')}*(place-.35*seaDrift)+.35*slope).rgb;
   float net=texture(waveTile,vec3(${turn('lace')}*(place.yx-.35*seaDrift)+.05*slope,0.)).b;
   net=clamp(1.-3.*abs(net+.5*near.b-.75),0.,1.)*.55+.75*smoothstep(.22,.72,net3.g);
   float crest=min(1.,1.5*wide.a)*(1.-calm)*smoothstep(.72,1.2,gust*(.55+.9*far.b))*seaState.y;
   float surf=0.;
   if(calm<.5&&shore<16.){
    float line=sin(shore*.62+t*1.15+5.*far.b+3.*wide.b);
    surf=smoothstep(.35,1.,line)*(1.-smoothstep(4.,16.,shore))*.75;
    surf=max(surf,.85*(1.-smoothstep(.3,2.6,shore+.8*line)));
   }
   float amount=max(max(crest,surf),max(stirred.x,white));
   float foam=amount*smoothstep(1.-amount,1.35-.6*amount,mix(net,.55+.4*air.r*air.b/max(.05,air.g),smoothstep(.12,1.6,pixel)));
   // From high up the threads of a wake run together into one pale track.
   foam=max(foam,.85*smoothstep(.04,.6,stirred.x)*smoothstep(.2,.9,pixel));
   // Waves too small for a pixel still spread the light.
   float lost=smoothstep(.4,18.,pixel)*open+.64*smoothstep(.05,2.2,pixel);
   float steep=${(SLOPE*.75/.75).toFixed(3)}*chop;
   return Sea(normalize(vec3(-slope,1.)),high,clamp(foam,0.,1.),.0011+steep*steep*lost);
  }
  // The sky as water sees it.
  vec3 seaSky(vec3 r,vec3 sun,float rain){
   float up=clamp(r.z,0.,1.);
   vec3 clear=mix(vec3(.70,.83,.92),vec3(.21,.44,.70),pow(up,.55));
   vec3 sky=mix(clear,mix(vec3(.60,.66,.71),vec3(.40,.46,.52),up),rain);
   float low=1.-smoothstep(.05,.5,sun.z);
   return sky+vec3(.55,.27,.08)*low*(1.-rain)*smoothstep(-.12,.05,sun.z)*pow(max(0.,dot(r,sun)),6.);
  }
  // body: the water's own colour, already in the light of the day.
  vec3 seaLit(vec3 body,Sea w,vec3 ray,vec3 light,float rain,out float mirror){
   vec3 r=reflect(ray,w.n);r.z=abs(r.z);
   float face=max(.0,dot(w.n,-ray)),wideness=sqrt(w.rough);
   mirror=.02+.98*pow(1.-face,5.*exp(-2.69*wideness))/(1.+22.7*wideness*w.rough);
   // Sun on the near side of a wave, light through its top, shade behind it.
   float toward=dot(w.n.xy,solarRay.xy)/max(.35,solarRay.z+.25);
   vec3 col=body*clamp(.80+.95*toward,.35,1.5);
   col+=light*vec3(.015,.115,.105)*max(0.,w.high)*(.5+.5*max(0.,dot(ray.xy,solarRay.xy)))*(1.-.6*rain);
   col=mix(col,seaSky(r,solarRay,rain)*light,mirror);
   // The path of the sun, as wide as the water is rough.
   vec3 h=normalize(solarRay-ray);
   float hz=max(.02,h.z),d=dot(w.n,h),tilt=(1.-d*d)/max(.0001,d*d);
   float glint=exp(-tilt/(2.*w.rough))/(w.rough*40.)*(.04+mirror)*smoothstep(-.01,.16,solarRay.z);
   col+=vec3(1.,.90,.72)*min(1.6,glint)*(1.-rain)*light;
   vec3 white=light*(vec3(.86,.95,.97)*(.86+.3*toward));
   return mix(col,white,w.foam*.92);
  }`
 // -- what stirs the water ----------------------------------------------------
 const KEEP=24,movers=new Map
 // How much a hull stirs the water: its speed against the square root of its
 // length, as with real ships. A long one gets some more, or it would show nothing.
 const push=(speed,long)=>speed<.25?0:sat(.15+speed/(.95*Math.sqrt(Math.max(.6,long))))
 // One moving thing for this frame. x, y: metres on the map; yaw: where it
 // points, from east to north; long, wide: half its length and width at the
 // water; go: its speed through the water, east and north.
 function stir(id,q){
  let a=movers.get(id)
  if(!a||Math.hypot(q.x-a.x,q.y-a.y)>60)movers.set(id,a={trail:[]})
  Object.assign(a,q);a.fresh=true
 }
 function follow(now){
  for(const [id,a] of movers){
   const speed=Math.hypot(...a.go||[0,0])
   if(a.fresh)a.speed=speed;else a.speed=0
   const last=a.trail[0],step=Math.max(.8,.22*a.long)
   if(last&&(now<last.at||now-last.at>4&&!a.fresh))a.trail.length=0
   // The mark of a hull starts at its stern and stays where it was made.
   const c=Math.cos(a.yaw),s=Math.sin(a.yaw),ahead=(a.go?.[0]||0)*c+(a.go?.[1]||0)*s>=0?1:-1
   if(a.fresh&&(!last||Math.hypot(a.x-last.x,a.y-last.y)>step)&&speed>.25)
    a.trail.unshift({x:a.x,y:a.y,c:c*ahead,s:s*ahead,at:now,force:push(speed,a.long)})
   while(a.trail.length&&(now-a.trail.at(-1).at>KEEP||a.trail.length>40))a.trail.pop()
   if(!a.fresh&&!a.trail.length)movers.delete(id)
  }
 }
 // Corners for the map: x, y, then what its shader needs to know of the place.
 function corners(west,south,width,now){
  const out=[],put=(x,y,a,b,l,w,kind,force)=>out.push((x-west)/width,(y-south)/width,a,b,l,w,kind,force)
  const band=(p,q,kind)=>{ // two cross sections: [x1,y1,x2,y2,age,force]
   for(const [r,side] of [[p,0],[p,1],[q,0],[q,0],[p,1],[q,1]])put(r[2*side],r[2*side+1],side*2-1,r[4],0,0,kind,r[5])
  }
  for(const a of movers.values()){
   const {long:l,wide:w}=a,reach=2.5+.12*l,c=Math.cos(a.yaw),s=Math.sin(a.yaw),spot=(f,r)=>[a.x+f*c+r*s,a.y+f*s-r*c]
   const force=push(a.speed||0,l)
   if(a.fresh){
    const F=l+reach,R=w+reach
    for(const [f,r] of [[-F,-R],[F,-R],[F,R],[-F,-R],[F,R],[-F,R]])put(...spot(f,r),f,r,l,w,2,force)
   }
   if(a.trail.length<2)continue
   const here={x:a.x,y:a.y,c:a.trail[0].c,s:a.trail[0].s,at:now,force:a.fresh?a.trail[0].force:0}
   let run=0,prev,before=here
   for(const p of [here,...a.trail]){
    run+=Math.hypot(p.x-before.x,p.y-before.y);before=p
    const age=sat((now-p.at)/KEEP),stern=.86*l,half=.8*w+.07*run+.4*(now-p.at)**.5,x=p.x-p.c*stern,y=p.y-p.s*stern
    // Arms of the wake: 19.5 degrees either side of the course, from the bow.
    const bow=.85*l,out=w*.9+.354*run,thick=.35+.035*run+.08*w
    const line=(side,at)=>[p.x+p.c*bow-side*p.s*at,p.y+p.s*bow+side*p.c*at]
    const now_={mid:[x-p.s*half,y+p.c*half,x+p.s*half,y-p.c*half,age,p.force],arms:[-1,1].map(k=>[...line(k,out-thick),...line(k,out+thick),age,p.force])}
    if(prev){band(prev.mid,now_.mid,0);now_.arms.forEach((q,i)=>band(prev.arms[i],q,1))}
    prev=now_
   }
  }
  return out
 }
 // -- drawing -----------------------------------------------------------------
 function attach(gl,program,small){
  const SIDE=small?128:256,at=k=>gl.getUniformLocation(program,k),spots={state:at('seaState'),drift:at('seaDrift'),wake:at('wakeMap')}
  const make=(vs,fs)=>{
   const p=gl.createProgram()
   for(const [type,text] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
    const s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+text);gl.compileShader(s)
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(p,s);gl.deleteShader(s)
   }
   gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
   return p
  }
  const sum=make('out vec2 uv;void main(){uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(uv*2.-1.,0.,1.);}',`
   in vec2 uv;uniform vec4 wave[${COUNT}];out vec4 tile;
   void main(){
    float h=0.,bend=0.;vec2 g=vec2(0.);
    for(int i=0;i<${COUNT};i++){
     vec4 w=wave[i];float a=6.2831853*dot(w.xy,uv)+w.z,s=sin(a),k=length(w.xy)*${(TAU/SPAN).toFixed(8)};
     // Narrow tops and wide troughs, as water has them.
     float e=w.w*exp(.85*(s-1.));
     h+=e-w.w*.49;g+=w.xy*(${(TAU/SPAN).toFixed(8)}*.85*e*cos(a));bend+=e*k*k*s;
    }
    float high=h/${TALL.toFixed(4)};
    tile=vec4(.5+.5*g/.75,.5+.5*high,smoothstep(.05,.24,bend)*smoothstep(-.05,.45,high));
   }`)
  const mark=make('layout(location=0) in vec2 spot;layout(location=1) in vec4 side;layout(location=2) in vec2 kind;out vec4 q;flat out float what;out float force;void main(){q=side;what=kind.x;force=kind.y;gl_Position=vec4(spot*2.-1.,0.,1.);}',`
   in vec4 q;flat in float what;in float force;out vec4 stirred;
   void main(){
    float white=0.,high=0.,hull=0.;
    if(what<.5){ // the churned path behind it
     float rim=1.-smoothstep(.72,1.,abs(q.x)),old=1.-q.y;
     white=force*rim*old*(.78+.22*smoothstep(.25,.8,abs(q.x)));
    }else if(what<1.5){ // an arm of its wake
     float old=1.-q.y;
     high=force*old*exp(-4.5*q.x*q.x);white=high*old*(.45+.5*old);
    }else{ // the rim of the hull and its bow wave
     vec2 d=abs(q.xy)-q.zw;float out_=length(max(d,0.))+min(0.,max(d.x,d.y));
     float bow=smoothstep(-.1,1.,q.x/q.z);
     hull=1.-smoothstep(-.3,.9,out_);
     white=exp(-max(out_,0.)/(.5+2.4*force*(.35+bow)))*(.55+.45*force);
     high=force*bow*exp(-max(out_,0.)/1.2);
    }
    stirred=vec4(white,high,hull,1.);
   }`)
  const table=gl.getUniformLocation(sum,'wave[0]'),rows=new Float32Array(4*COUNT)
  const tile=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+UNIT);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tile)
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.log2(SIDE)+1,gl.RGBA8,SIDE,SIDE,2)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  const fine=gl.getExtension('EXT_texture_filter_anisotropic')
  if(fine&&!small)gl.texParameterf(gl.TEXTURE_2D_ARRAY,fine.TEXTURE_MAX_ANISOTROPY_EXT,4)
  const rooms=[0,1].map(i=>{
   const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f)
   gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,tile,0,i);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);return f
  })
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  const array=gl.createVertexArray(),store=gl.createBuffer()
  gl.bindVertexArray(array);gl.bindBuffer(gl.ARRAY_BUFFER,store)
  ;[[0,2,0],[1,4,8],[2,2,24]].forEach(([i,n,from])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,from)})
  gl.bindVertexArray(null)
  gl.useProgram(program);gl.uniform1i(at('waveTile'),UNIT)
  let drift=[0,0],before=null,chop=.5,dirty=false
  // x, y: the camera on the map; time in seconds; wind: east, north and
  // strength as in breeze.leaves; rain 0 to 1; east: the chart's own ratio.
  function draw({x,y,h,time,wind,rain}){
   const dt=before===null?0:Math.max(0,Math.min(.25,time-before));before=time
   const goal=Math.min(1.8,.36+.5*wind[2]+.45*rain);chop+=(goal-chop)*(dt?1-Math.exp(-dt/6):1)
   drift=drift.map((v,i)=>mod(v+dt*(.5+.9*Math.min(1.5,wind[2]))*wind[i],1024))
   follow(time)
   train.forEach((w,i)=>rows.set([w.x,w.y,mod(w.start-w.pace*time,TAU),w.high*size*share(w,wind)*1.35],4*i))
   const room=gl.getParameter(gl.VIEWPORT)
   gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.viewport(0,0,SIDE,SIDE)
   gl.useProgram(sum);gl.uniform4fv(table,rows);gl.bindVertexArray(null)
   gl.bindFramebuffer(gl.FRAMEBUFFER,rooms[0]);gl.drawArrays(gl.TRIANGLES,0,3)
   let map=[0,0,0,0]
   if(movers.size||dirty){
    // The map follows the eye and widens as it climbs.
    const width=Math.max(160,Math.min(1600,1.4*h+130)),grid=width/SIDE
    let cx=x,cy=y,best=1e9
    for(const a of movers.values()){const d=Math.hypot(a.x-x,a.y-y);if(d<best){best=d;cx=x+(a.x-x)*Math.min(1,.35*width/Math.max(1,d));cy=y+(a.y-y)*Math.min(1,.35*width/Math.max(1,d))}}
    if(best<4000){const a=[...movers.values()].find(a=>Math.hypot(a.x-x,a.y-y)===best);if(best>.35*width){cx=a.x;cy=a.y}}
    const west=Math.floor((cx-width/2)/grid)*grid,south=Math.floor((cy-width/2)/grid)*grid,list=corners(west,south,width,time)
    gl.bindFramebuffer(gl.FRAMEBUFFER,rooms[1]);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT)
    dirty=list.length>0
    if(dirty){
     gl.useProgram(mark);gl.bindVertexArray(array);gl.bindBuffer(gl.ARRAY_BUFFER,store)
     gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(list),gl.STREAM_DRAW)
     gl.enable(gl.BLEND);gl.blendEquation(gl.MAX);gl.drawArrays(gl.TRIANGLES,0,list.length/8);gl.blendEquation(gl.FUNC_ADD);gl.disable(gl.BLEND)
     map=[west-x,south-y,1/width,1]
    }
   }
   if(dt)for(const a of movers.values())a.fresh=false // a paused game keeps its marks
   gl.activeTexture(gl.TEXTURE0+UNIT);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tile);gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
   gl.enable(gl.DEPTH_TEST);gl.viewport(...room);gl.useProgram(program)
   gl.uniform4f(spots.state,chop,ease(.42,1.15,chop),wind[0],wind[1]);gl.uniform2f(spots.drift,...drift);gl.uniform4f(spots.wake,...map)
  }
  return {draw,get chop(){return chop}}
 }
 return {vertex,fragment,attach,stir,movers,corners,follow,train,share,SPAN,TALL,size}
})()
