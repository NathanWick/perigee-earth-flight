// The God mode hands: the player's own human hands (source/human-hand.mjs) in
// a finer mesh, skinned and lit in their own small WebGL layer beneath the
// God mode panels. The mesh is a left hand seen from behind. The right hand
// mirrors it. `form` runs from the hands exactly as the game last showed them
// in first person (0) to the god's (1): the same skin and sleeves, with a
// little light of their own and ribbons of energy that never stop circling.
globalThis.divine=(()=>{
 const toggle=$('divineHands')
 try{toggle.checked=localStorage.getItem('perigee.hands')!=='off'}catch{}
 toggle.onchange=()=>{try{localStorage.setItem('perigee.hands',toggle.checked?'on':'off')}catch{}}
 const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
 const layer=document.createElement('canvas')
 layer.id='divineArms';layer.hidden=true;layer.setAttribute('aria-hidden','true')
 $('godPan').after(layer)
 // The layer covers the lower part of the view, where the arms reach in.
 const cover=.78,BONES=17,DEG=Math.PI/180
 let start=-20,action='',dx=0,dy=0,lastInput=-10,last=0,shown=0,drawn=false
 let sign='',signAt=0,nextSign=0,signs=0,surge=0,sunk=0
 let gl=null,kit=null,mesh=null,failed=false
 const held={},now=()=>performance.now()/1000
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t

 async function load(){
  if(mesh||failed)return
  mesh='loading'
  try{
   const r=await fetch('./divine-hand.bin?v=339')
   if(!r.ok)throw Error('Hands: '+r.status)
   const bytes=await new Response((await r.blob()).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
   const head=new Uint32Array(bytes,0,2),joints=[]
   const f=new Float32Array(bytes,8,15*9),from=8+f.byteLength
   for(let i=0;i<15;i++)joints.push({at:[...f.slice(i*9,i*9+3)],side:[...f.slice(i*9+3,i*9+6)],up:[...f.slice(i*9+6,i*9+9)]})
   // Undo the byte-wise differences written by source/divine-hand.mjs.
   const [count,corners]=head,raw=new Uint8Array(bytes,from),vertices=new Uint8Array(count*28),indices=new Uint16Array(corners)
   for(let k=0;k<28;k++)for(let i=0,v=0;i<count;i++)vertices[i*28+k]=v=v+raw[k*count+i]&255
   for(let i=0,v=0,o=count*28;i<corners;i++)indices[i]=v=v+raw[o+i]+raw[o+corners+i]*256&65535
   mesh={joints,vertices,indices,count:corners}
  }catch(e){mesh=null;failed=true;console.warn(e)}
 }

 const vertexSource=`#version 300 es
 layout(location=0) in vec4 a;layout(location=1) in vec4 n;
 layout(location=3) in vec4 mask;layout(location=4) in uvec4 bone;layout(location=5) in vec4 weight;
 uniform mat4 bones[${BONES}];uniform vec4 pivots[16];uniform vec4 lens;
 out vec3 at,normal,rest;out vec3 detail;out float shade;flat out int kind;
 void main(){
  rest=a.xyz*.002;kind=int(a.w);
  mat4 m=bones[bone.x]*weight.x+bones[bone.y]*weight.y+bones[bone.z]*weight.z+bones[bone.w]*weight.w;
  at=(m*vec4(rest,1)).xyz;normal=mat3(m)*n.xyz;
  // Mixing two bones pulls the skin in at a bend. Keep its distance from the joint.
  vec3 joint=pivots[int(mask.w*255.+.5)].xyz,centre=(m*vec4(joint,1)).xyz,arm=at-centre;
  if(kind==0)at=centre+arm*(length(rest-joint)/max(.001,length(arm)));
  detail=mask.xyz;shade=n.w;
  float w=-at.z;
  gl_Position=vec4(at.x*lens.x,at.y*lens.y+lens.z*w,w*1.002-4.,w);
 }`
 const pixelSource=`#version 300 es
 precision highp float;
 in vec3 at,normal,rest;in vec3 detail;in float shade;flat in int kind;
 uniform vec3 sun,sunTint,sky,ground,glow,look[8],fall[3],own[2];uniform vec4 power;uniform float side,form,time;
 out vec4 color;
 uniform vec4 dusk;uniform float fine;
 ${globalThis.tools?.skin||''}
 float hash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float noise(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
   mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
 }
 void main(){
  vec3 N=normalize(normal),V=normalize(-at),paint;
  // The change runs up the arm from the fingertips.
  float grown=smoothstep(0.,14.,rest.y-mix(24.,-46.,form)),nail=0.;
  if(kind==0){
   // Skin, paler in the palm, with blood at the joints, tips and pads.
   nail=smoothstep(.46,.54,detail.y);
   paint=mix(mix(mix(look[0],look[3],detail.z),look[1],detail.x),look[2],nail);
   float close=1.-smoothstep(.02,.08,length(fwidth(rest)));
   paint*=1.+grown*(1.-nail)*(.05*(noise(rest*1.1+side*9.)-.5)+.05*close*(noise(rest*9.)-.5));
   paint*=mix(vec3(.80,.60,.54),vec3(1),shade);
  }else paint=look[3+kind];
  // First, the light of the game itself (sheen in source/earth.cpp).
  float l=clamp(dot(N,own[0])*.78+.2+dot(N,own[1])*.18,0.,1.)*(kind==0?mix(.72,1.,shade):1.);
  vec3 plain=paint*mix(fall[1],fall[2],l)+fall[0];
  ${globalThis.tools?.skin?`// The card draws the player's hands finer than that (public/tools.js).
  if(fine>0.){
   vec3 n=N;float gloss,soft;vec3 col=handInk(kind,rest,at*.01,detail,shade,look,n,gloss,soft);
   if(dot(n,V)<0.)n=normalize(n-V*dot(n,V)*1.02);
   plain=handLight(col,n,V,own[0],own[1],fall,dusk.w,gloss,soft,shade)*dusk.rgb;
   vec3 over=max(plain-.76,vec3(0.));plain=min(plain,vec3(.76))+.24*over/(.24+over);
  }`:''}
  // Then the finer light of these hands: soft on skin, with a faint sheen.
  if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.02);
  vec3 base=pow(paint,vec3(2.2)),H=normalize(sun+V);
  float raw=dot(N,sun),facing=max(dot(N,V),0.),ao=shade*shade,skin=kind==0?1.:0.;
  vec3 key=mix(vec3(max(raw,0.)),max(vec3(0),(vec3(raw)+vec3(.42,.22,.16))/vec3(1.42,1.22,1.16)),skin);
  vec3 fill=mix(ground,sky,clamp(N.y*.55+N.z*.35+.35,0.,1.));
  float rough=mix(mix(.8,.5,skin),.24,nail),s=rough*rough,nh=max(dot(N,H),0.),D=s*s/(3.14*pow(nh*nh*(s*s-1.)+1.,2.));
  vec3 light=base*(key*sunTint*.60+fill*1.1*mix(1.,ao,.8));
  light+=min(D*.04*.25/max(.15,facing*.6+.2),2.)*max(raw,0.)*sunTint*ao;
  light+=sky*pow(1.-facing,4.)*.22*ao;
  // The light within: along the outline, in the nails, and a warm swell that
  // runs down to the fingers with every cast.
  float pulse=exp(-pow((rest.y-power.y)*.14,2.)),edge=pow(1.-facing,2.6);
  // Deep skin takes less of it, so it stays brown instead of turning orange.
  vec3 warm=glow*mix(1.,clamp(dot(base,vec3(.3,.6,.1))*2.2,.25,1.),skin);
  light+=warm*skin*(edge*(.14+.30*power.x)+nail*(.05+.10*power.x)+pulse*power.z*.16+.05*power.w);
  light+=glow*(kind==4?.10+.35*power.x+.5*pulse*power.z:0.);
  light+=base*glow*max(dot(N,normalize(vec3(-.15*side,-.35,-.75))),0.)*(power.x*.4+power.w*1.4);
  // Bring it into range by brightness, not per colour, which would push skin
  // towards orange. Only highlights lose colour.
  float L=max(dot(light,vec3(.2126,.7152,.0722)),1e-4),T=L*(2.51*L+.03)/(L*(2.43*L+.59)+.14);
  light=mix(light*T/L,vec3(T),.10*skin+smoothstep(.55,1.,T)*.45);
  color=vec4(mix(plain,pow(clamp(light,0.,1.),vec3(1./2.2)),grown),1);
 }`
 const emberSource=`#version 300 es
 layout(location=0) in vec4 a;uniform vec4 lens;uniform float size;out float life;
 void main(){life=a.w;float w=-a.z;gl_Position=vec4(a.x*lens.x,a.y*lens.y+lens.z*w,w*1.002-4.,w);gl_PointSize=size/w*(.5+life);}`
 const sparkSource=`#version 300 es
 precision mediump float;in float life;uniform vec3 glow;out vec4 color;
 void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.2)*life;color=vec4(mix(glow,vec3(1),smoothstep(.45,1.,a))*a,a*.25);}`

 // Ribbons of energy circle each hand for as long as it is in view. Each one
 // is a comet: a bright head on a tilted, slowly turning orbit with a long tail.
 const STEPS=56,RIBBONS=7
 const flowSource=`#version 300 es
 uniform vec4 frame[4],lens;uniform float time,side,force,gather;
 out vec2 uv;out float bright;
 vec3 path(float n,float a){
  float k=n*2.399,big=step(n,4.5);
  // Five rings around the palm and fingers, two that climb the forearm.
  vec3 c=mix(vec3(.4,-7.+9.*fract(a*.07+n*.5),.0),vec3(.3,7.+2.2*sin(k*1.7),.1),big);
  float r=mix(5.4,7.6+1.5*sin(k*2.3)+.5*sin(time*.9+k),big);r=mix(r,3.1+.5*n,gather*big);
  c=mix(c,vec3(.6,8.2,-5.2),gather*big);
  float tilt=mix(.22,.45+.55*sin(k+time*.17),big),turn=k+time*.23;
  vec3 p=vec3(cos(a)*r,sin(a)*r*.42,sin(a)*r);
  float ct=cos(tilt),st=sin(tilt);p=vec3(p.x*ct-p.y*st,p.x*st+p.y*ct,p.z);
  float cu=cos(turn),su=sin(turn);p=vec3(p.x*cu-p.z*su,p.y,p.x*su+p.z*cu);
  return c+p+.35*vec3(sin(a*3.+k),cos(a*2.+k),sin(a*2.6-k));
 }
 vec3 world(vec3 p){return (frame[0]*p.x+frame[1]*p.y+frame[2]*p.z+frame[3]).xyz;}
 void main(){
  float n=float(gl_InstanceID),s=float(gl_VertexID/2)/float(${STEPS-1}),edge=float(gl_VertexID&1)*2.-1.;
  float pace=(1.5+.35*sin(n*4.1))*(1.+force*1.4),way=mod(n,2.)<.5?1.:-1.;
  float a=way*(time*pace+n*1.9)-way*(1.-s)*(3.1+.6*sin(n*3.));
  vec3 p=world(path(n,a)),q=world(path(n,a+way*.04)),along=normalize(q-p);
  vec3 wide=normalize(cross(along,normalize(p)));
  p+=wide*edge*(.3+.3*force)*(.35+1.3*smoothstep(0.,.9,s)*smoothstep(1.,.96,s));
  uv=vec2(s,edge);bright=(.8+.3*sin(n*5.+time*1.3))*(.9+force);
  float w=-p.z;gl_Position=vec4(p.x*lens.x,p.y*lens.y+lens.z*w,w*1.002-4.,w);
 }`
 const flowPixels=`#version 300 es
 precision mediump float;in vec2 uv;in float bright;uniform vec3 glow;uniform float form;out vec4 color;
 void main(){
  float tail=uv.x*uv.x,core=exp(-uv.y*uv.y*7.),halo=1.-uv.y*uv.y;
  float a=tail*(core*.55+halo*.18)*bright*form*smoothstep(1.,.97,uv.x);
  color=vec4(mix(glow,vec3(1),core*tail*.7)*a,min(1.,a*.85));
 }`
 function program(vs,fs){
  const p=gl.createProgram()
  for(const [type,text] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);gl.attachShader(p,s)
  }
  gl.linkProgram(p)
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())
   throw Error('Hands: '+gl.getProgramInfoLog(p)+gl.getAttachedShaders(p).map(s=>gl.getShaderInfoLog(s)).join('\n'))
  const at={}
  for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i--;){const n=gl.getActiveUniform(p,i).name.replace('[0]','');at[n]=gl.getUniformLocation(p,n)}
  return {p,at}
 }
 let dusk=null
 const embers=new Float32Array(2*44*4)
 function build(){
  gl??=layer.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'})
  if(!gl){failed=true;return}
  try{
   const skin=program(vertexSource,pixelSource),spark=program(emberSource,sparkSource),flow=program(flowSource,flowPixels)
   const body=gl.createVertexArray();gl.bindVertexArray(body)
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW)
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW)
   for(const i of [0,1,3,4,5])gl.enableVertexAttribArray(i)
   gl.vertexAttribPointer(0,4,gl.SHORT,false,28,0);gl.vertexAttribPointer(1,4,gl.BYTE,true,28,8)
   gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,true,28,16)
   gl.vertexAttribIPointer(4,4,gl.UNSIGNED_BYTE,28,20);gl.vertexAttribPointer(5,4,gl.UNSIGNED_BYTE,true,28,24)
   const dots=gl.createVertexArray(),buffer=gl.createBuffer();gl.bindVertexArray(dots)
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,embers.byteLength,gl.DYNAMIC_DRAW)
   gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0)
   gl.bindVertexArray(null)
   kit={skin,spark,flow,body,dots,buffer,none:gl.createVertexArray()}
  }catch(e){failed=true;console.warn(e)}
 }
 layer.addEventListener('webglcontextlost',e=>{e.preventDefault();kit=null})

 // Column-major 4 × 4 matrices.
 function times(a,b){
  const o=new Float32Array(16)
  for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3]
  return o
 }
 const move4=(x,y,z)=>new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1])
 // Turn by an angle around an axis that passes through a point.
 function turn(axis,angle,at=[0,0,0]){
  const [x,y,z]=axis,c=Math.cos(angle),s=Math.sin(angle),k=1-c
  const m=new Float32Array([c+x*x*k,y*x*k+z*s,z*x*k-y*s,0, x*y*k-z*s,c+y*y*k,z*y*k+x*s,0, x*z*k+y*s,y*z*k-x*s,c+z*z*k,0, 0,0,0,1])
  for(let r=0;r<3;r++)m[12+r]=at[r]-m[r]*at[0]-m[4+r]*at[1]-m[8+r]*at[2]
  return m
 }

 // The part of a matrix that turns, back to square axes that keep its mirror.
 function square(m){
  const len=(i)=>{const n=Math.hypot(m[i],m[i+1],m[i+2])||1;for(let r=0;r<3;r++)m[i+r]/=n}
  len(4);const d=m[8]*m[4]+m[9]*m[5]+m[10]*m[6];for(let r=0;r<3;r++)m[8+r]-=d*m[4+r];len(8)
  const c=[m[5]*m[10]-m[6]*m[9],m[6]*m[8]-m[4]*m[10],m[4]*m[9]-m[5]*m[8]],way=c[0]*m[0]+c[1]*m[1]+c[2]*m[2]<0?-1:1
  for(let r=0;r<3;r++)m[r]=c[r]*way
  return m
 }
 // Turns of a bone in the axes of the one before it.
 function relative(p,b){
  const o=new Float32Array(16)
  for(let c=0;c<3;c++)for(let r=0;r<3;r++)o[c*4+r]=p[r*4]*b[c*4]+p[r*4+1]*b[c*4+1]+p[r*4+2]*b[c*4+2]
  o[15]=1;return o
 }
 // Every joint turns from one pose to the other, so the hand never tears.
 function between(from,to,t){
  const out=new Float32Array(BONES*16),one=(a,i)=>square(a.slice(i*16,i*16+16)),lerp=(a,b)=>square(a.map((v,i)=>mix(v,b[i],t)))
  const set=(i,parent,joint)=>{
   const m=lerp(relative(one(from,parent),one(from,i)),relative(one(to,parent),one(to,i)))
   for(let r=0;r<3;r++)m[12+r]=joint[r]-m[r]*joint[0]-m[4+r]*joint[1]-m[8+r]*joint[2]
   out.set(times(out.subarray(parent*16,parent*16+16),m),i*16)
  }
  out.set(lerp(one(from,1),one(to,1)),16)
  set(0,1,[0,0,0])
  for(let i=2;i<BONES;i++)set(i,(i-2)%3?i-1:1,mesh.joints[i-2].at)
  return out
 }

 // Where each hand goes for a power. Lengths are centimetres in front of the
 // eye. u runs 0 to 1 through a cast, wave rises and falls with it.
 function gesture(power,lead,side,u,wave,pulse){
  const g={curl:.05,thumb:.1,spread:.05,wrist:-.12,lift:0,reach:0,push:0,pitch:0,roll:0,yaw:0,point:0,pinch:0,glow:[1,.55,.16],heat:.3}
  const swing=Math.sin(2*Math.PI*u)
  switch(power){
   case 'Dig':g.curl=.26+wave*.7;g.lift=5*wave;g.pitch=-.35*wave;g.push=3*wave;g.glow=[1,.5,.14];break
   case 'Fill':g.curl=.1;g.lift=8*wave;g.pitch=.4*wave;g.spread=.16;g.glow=[.3,1,.66];break
   case 'Level':g.curl=.03;g.roll=-.18;g.pitch=-.28;g.lift=2-4*wave;g.reach=5*wave;g.spread=.1;g.glow=[.36,.75,1];break
   case 'Clear':g.reach=side*9*swing;g.yaw=.4*swing*side;g.curl=.12;g.spread=.12;g.glow=[.62,1,.36];break
   case 'Scorch':g.curl=.55+.45*wave;g.lift=4*wave;g.pinch=.2;g.glow=[1,.24,.05];g.heat=.62;break
   case 'River':g.point=lead?1:0;g.reach=lead?5*swing:0;g.push=lead?3:0;g.glow=[.14,.72,1];g.heat=.42;break
   case 'Garden':g.curl=.24;g.roll=.35;g.lift=5*wave;g.spread=.12;g.glow=[.5,1,.3];break
   case 'Meteor':if(lead){g.lift=11*Math.sin(Math.PI*Math.min(1,u*1.7))-7*pulse;g.curl=.3+.75*wave;g.push=7*pulse;g.pitch=.35*wave-.6*pulse}else g.curl=.45;g.glow=[1,.38,.08];g.heat=.45;break
   case 'Meteor shower':g.lift=9*wave;g.spread=.1+.18*wave;g.curl=.5-.45*wave;g.pitch=.35*wave;g.glow=[1,.4,.1];g.heat=.45;break
   case 'Nuclear burst':g.curl=.72-.68*pulse;g.push=6*pulse;g.lift=5*wave;g.spread=.05+.2*pulse;g.glow=[1,.78,.42];g.heat=.7;break
   case 'Volcano':g.curl=.95;g.lift=(lead?12:7)*wave;g.pitch=.3*wave;g.glow=[1,.26,.04];g.heat=.75;break
   case 'Earthquake':g.curl=.96;g.lift=8*wave-9*pulse;g.push=5*pulse;g.pitch=-.3*pulse;g.reach=.6*Math.sin(64*u)*pulse;g.glow=[1,.55,.2];g.heat=.5;break
   case 'Hurricane':case 'Tornado':g.curl=.34;g.spread=.14;g.reach=4*Math.sin(4*Math.PI*u)*wave;g.lift=wave*(5+3*Math.cos(4*Math.PI*u));g.yaw=.4*swing;g.glow=[.62,.86,1];break
   case 'Tsunami':g.curl=.08;g.lift=8*wave;g.push=9*wave;g.pitch=.45*wave;g.spread=.14;g.glow=[.12,.62,1];g.heat=.48;break
   case 'Forest fire':case 'Fire':g.curl=lead?.5-.42*wave:.35;g.pinch=lead?.5-.5*wave:0;g.lift=5*wave;g.push=lead?6*wave:0;g.glow=[1,.32,.05];g.heat=.7;break
   case 'Avalanche':case 'Mudslide':case 'Haboob':g.curl=.06;g.reach=side*10*swing;g.yaw=.35*swing*side;g.spread=.16;g.glow=[1,.66,.3];break
  }
  return g
 }

 // Left alone for a while, a god shows what these hands are. Each sign adds to
 // the resting pose and fades back into it. `e` swells and dies with the sign.
 const SIGN=3.6
 function omen(g,lead,side,q,e){
  const beat=Math.exp(-(((q-.55)/.09)**2))
  if(sign==='gather'){
   // One palm turns up and draws all the light in the air into it.
   if(lead){g.roll+=2.5*e;g.curl=mix(g.curl,.36,e);g.thumb=mix(g.thumb,.3,e);g.lift+=6*e+1.5*Math.sin(q*9)*e;g.reach+=3*e;g.pitch-=.25*e;g.gather=e}
   else g.curl=mix(g.curl,.3,e)
  }else if(sign==='clench'){
   // Both fists close on the power, then burst open.
   const shut=smooth(.05,.42,q)*(1-smooth(.52,.6,q)),open=smooth(.52,.62,q)*(1-smooth(.75,1,q))
   g.curl=mix(g.curl,1,shut)-.12*open;g.thumb=mix(g.thumb,.75,shut);g.spread+=.24*open;g.lift+=5*shut+7*open;g.push-=2*shut;g.reach+=.25*Math.sin(q*170)*shut;g.gather=shut
  }else if(sign==='rise'){
   // The whole world, lifted.
   g.lift+=9*e;g.reach-=3.5*e;g.spread+=.2*e;g.curl=mix(g.curl,.02,e);g.yaw+=.35*side*e;g.pitch+=.3*e
  }else if(sign==='ripple'){
   g.ripple=e;g.lift+=3*e;g.wrist+=.3*Math.sin(q*13)*e
  }
  g.heat+=.45*e+.8*beat
 }
 const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}

 function cast(name){action=name;start=now();sign='';nextSign=start+9;globalThis.instruments?.buzz('pump');globalThis.signals?.report('power',()=>({name}))}
 function move(x,y){dx=x;dy=y;lastInput=now()}
 // God mode brackets each frame, so the layer clears whenever nothing drew.
 function begin(){drawn=false;load()}
 function hide(){layer.hidden=true;shown=0}
 function end(){if(!drawn&&!layer.hidden)hide()}
 // The player's hands as the game last drew them, and the colours they have
 // now (heldHands in source/camp.h). Without a surface, light skin and the
 // plain suit.
 const plain=[0,0,0, .5,.6,.73, 1.21,1.17,1.11, .95,.74,.64, .93,.67,.57, .96,.79,.71, .96,.77,.69, .15,.26,.33, .53,.66,.69, .07,.14,.21, .93,.5,.24]
 function worn(){
  const m=typeof alpine==='undefined'?null:alpine.hydro?.()
  if(!m?.heldHands)return {look:plain}
  const v=new Float32Array(m.memory.buffer,m.heldHands(),48+2*273)
  return {look:v.slice(3,36),half:v[0],flying:!!v[2],hands:[48,321].map(o=>v[0]&&v[o]?v.slice(o+1,o+273):null)}
 }

 // `form` is explained above. `away` lowers the hands out of view, and `rest`
 // keeps them low while a menu is open. `flying` tells where the player's own
 // hands are: held out ahead in the suit, or hanging low on foot.
 function draw(p,name,tilt,{form=1,away=false,rest=false,flying=false}={}){
  if(!toggle.checked||failed||!mesh?.joints)return
  if(gl?.isContextLost())return
  if(!kit){build();if(!kit)return}
  drawn=true
  const quiet=still?.matches,t=quiet?0:now(),age=now()-start,dt=clamp(now()-last,0,.1);last=now()
  const u=quiet||age<0?1:Math.min(1,age/.95),power=u<1?action:name
  const wave=Math.sin(Math.PI*u),pulse=Math.exp(-(((u-.56)/.13)**2))*(u<1?1:0)
  const ease=quiet?1:1-Math.exp(-dt*13),shift=quiet?0:Math.max(0,1-3*(now()-lastInput))
  // The player's own hands are already up when they start to change.
  if(layer.hidden){nextSign=now()+7;if(form<1)shown=1}
  shown=quiet?+!away:clamp(shown+dt*(away?-3.4:2.6))
  sunk=mix(sunk,+rest,ease)
  if(away&&!shown){layer.hidden=true;return}
  const arrive=1-(1-shown)**3

  // Phones and slower machines shade fewer pixels.
  const light=globalThis.earthBoot?.state?.mobile||globalThis.earthBoot?.state?.level>1
  const density=Math.min(devicePixelRatio||1,light?1:1.6,2000/innerWidth),w=Math.round(innerWidth*density),h=Math.round(innerHeight*cover*density)
  if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
  layer.hidden=false
  // One lens for the whole view, then shifted onto the part this layer covers.
  const near=.5,aspect=innerWidth/innerHeight,self=worn(),turned=smooth(0,1,form)
  // Hands that were in view a moment ago keep their place and their lens.
  const kept=form<1&&self.hands&&self.flying===flying?self.hands:[null,null]
  const open=kept[0]||kept[1]?mix(self.half,near,turned):near,lens=[1/(open*aspect),1/open/cover,1/cover-1,0]
  // A tall screen holds the arms further out so that both still fit.
  const depth=48*clamp(1.05/aspect,1,1.9),wide=near*aspect*depth
  // Stay clear of the panels, but close enough together on a wide screen.
  const room=Math.min(innerWidth*.5,innerHeight*.62),centre=clamp(room/innerWidth*2,0,.62)*wide*.72

  // Sun and sky in the space of this camera.
  const daylight=clamp((p.sun?.[2]??.5)*2.4+.22),storm=clamp(p.weather?.[3]||0,0,1),b=p.basis
  let sun=[.35,.75,.55],ownLight=[.35,.75,.55,0,1,0]
  if(p.sun&&b){
   const dot=a=>a[0]*p.sun[0]+a[1]*p.sun[1]+a[2]*p.sun[2]
   ownLight=[dot(b[0]),dot(b[1]),-dot(b[2]),b[0][2],b[1][2],-b[2][2]]
   // Keep some light on the backs of the hands wherever the sun stands.
   sun=[dot(b[0])*.8+.12,dot(b[1])*.55+.62,-dot(b[2])*.5+.5]
  }
  const n=Math.hypot(...sun)||1;sun=sun.map(v=>v/n)
  const blast=globalThis.worldEvents?.watchingBlast?1.5:0,bright=daylight*(1-.45*storm),low=clamp(1-Math.abs((p.sun?.[2]??1)-.05)*4)
  const tint=[mix(.2,1.62,bright)+blast,mix(.25,1.6-.45*low,bright)+blast,mix(.42,1.55-.8*low,bright)+blast*.8]

  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.enable(gl.CULL_FACE)
  const {skin,spark}=kit;let glow
  gl.useProgram(skin.p);gl.bindVertexArray(kit.body)
  gl.uniform4fv(skin.at.lens,lens);gl.uniform3fv(skin.at.sun,sun);gl.uniform3fv(skin.at.sunTint,tint)
  gl.uniform3f(skin.at.sky,mix(.06,.27,bright),mix(.08,.31,bright),mix(.14,.38,bright))
  gl.uniform3fv(skin.at.fall,self.look.slice(0,9));gl.uniform3fv(skin.at.look,self.look.slice(9,33))
  gl.uniform3fv(skin.at.own,ownLight);gl.uniform4fv(skin.at.pivots,[0,0,0,0,...mesh.joints.flatMap(j=>[...j.at,0])]);gl.uniform1f(skin.at.form,form);
  // The light on the hands is measured once, as they start to change.
  if(form>=1)dusk=null;else dusk??=globalThis.tools?.shade?.()||{}
  gl.uniform1f(skin.at.fine,dusk?.ambient?1:0);gl.uniform4fv(skin.at.dusk,[...(dusk?.ambient||[1,1,1]),dusk?.shadow||0]);gl.uniform1f(skin.at.time,t%1000)
  gl.uniform3f(skin.at.ground,mix(.03,.13,bright),mix(.03,.105,bright),mix(.045,.085,bright))
  // Now and then, with nothing else to do, a sign.
  const calm=!quiet&&form===1&&!away&&u===1&&now()-lastInput>1.2
  if(!calm){sign='';nextSign=Math.max(nextSign,now()+6)}
  else if(!sign&&now()>nextSign){sign=['gather','rise','clench','ripple'][signs++%4];signAt=now()}
  let q=0,swell=0
  if(sign){
   q=(now()-signAt)/SIGN;swell=smooth(0,.3,q)*(1-smooth(.68,1,q))
   if(q>=1){sign='';swell=0;nextSign=now()+9+(signs*37%8)}
  }
  surge=mix(surge,Math.min(1,wave*.9+swell*.75+(1-form)*form*3.2),ease)
  const frames=[]
  for(const side of [-1,1]){
   const goal=gesture(power,side>0,side,u,wave,pulse)
   goal.gather=goal.ripple=0
   if(sign)omen(goal,side>0,side,q,swell)
   const g=held[side]||={...goal,glow:[...goal.glow]}
   for(const k in goal){
    if(k==='glow')for(let i=0;i<3;i++)g.glow[i]=mix(g.glow[i],goal.glow[i],ease)
    else g[k]=mix(g[k],goal[k],ease)
   }
   const breathe=Math.sin(t*1.25+side*.7),sway=Math.sin(t*.83+side*1.9)
   // A person's hands are smaller and lower than a god's.
   const before=kept[side>0?1:0],mortal=before?0:1-turned
   const x=side*(centre*mix(1,flying?1.2:.75,mortal)-g.reach-.35*sway)+dx*shift*1.1
   const y=-near*depth*(.79+(flying?.42:1)*mortal)+g.lift*(1-mortal)+.45*breathe-dy*shift*.7-26*(1-arrive)-5*sunk
   const z=-depth*(1+.75*mortal)-g.push
   // Fingers reach up and into the world. The backs of the hands face us.
   let arm=times(move4(x,y,z),turn([0,0,1],side*(.2+g.yaw*.6+(flying?.42*mortal:0))-dx*shift*.05))
   arm=times(arm,turn([1,0,0],-(24*DEG)-.6*mortal+g.pitch*.8+tilt*.06+.015*breathe))
   if(side>0)arm=times(arm,new Float32Array([-1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]))
   arm=times(arm,turn([0,1,0],-.16-g.roll))
   let bones=new Float32Array(BONES*16);const J=mesh.joints
   const wrist=times(arm,turn([1,0,0],-g.wrist*.8+.02*breathe))
   bones.set(arm,0);bones.set(wrist,16)
   for(let f=0;f<5;f++){
    let m=wrist
    const roll=g.ripple*.55*(.5+.5*Math.sin(q*22-f*1.1))
    const lag=roll+.035*Math.sin(t*1.3+f*.9+side)+.05*shift*(dy+Math.abs(dx))
    const own=f===4?g.thumb+g.curl*.5:mix(g.curl+lag+(f-1)*.035,f===0?.02:.98,g.point)
    for(let k=0;k<3;k++){
     const j=J[f*3+k]
     if(!k&&f<4)m=times(m,turn(j.up,(f-1.4)*-(g.spread-.05)*(1-own*.8),j.at))
     let bend=f===4?own*[.35,.55,.75][k]+g.pinch*[.3,.3,.4][k]:own*[1.22,1.55,1][k]+[.08,.13,.08][k]+(f<2?g.pinch*.35:0)
     m=times(m,turn(j.side,-bend,j.at))
     bones.set(m,(2+f*3+k)*16)
    }
   }
   if(before)bones=between(before,bones,turned)
   glow=g.glow
   gl.frontFace(side>0?gl.CW:gl.CCW)
   gl.uniformMatrix4fv(skin.at.bones,false,bones)
   gl.uniform1f(skin.at.side,side);gl.uniform3fv(skin.at.glow,glow)
   // Steady heat, the crest running down the arm, its strength, the flash.
   gl.uniform4f(skin.at.power,g.heat*(.82+.18*Math.sin(t*2.1+side))+wave*.55,mix(-24,20,clamp(u/.6)),wave*2.2,pulse+wave*.25)
   gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0)
   frames.push([side,bones.slice(16,32),g.gather])
   // Embers rise off the knuckles and stream out as the power leaves.
   for(let i=0;i<44;i++){
    const o=((side>0?44:0)+i)*4,q=(t*(.35+.3*((i*.37)%1))+i*.618)%1,k=2+(i%5)*3+(i%3),s=J[k-2].at
    const l=[s[0]+Math.sin(i*7)*1.2,s[1]+Math.cos(i*5)*1.2,s[2]+1+q*2],v=bones.subarray(k*16,k*16+16)
    for(let r=0;r<3;r++)embers[o+r]=v[r]*l[0]+v[4+r]*l[1]+v[8+r]*l[2]+v[12+r]
    embers[o]+=Math.sin(i+t*2)*q*1.6;embers[o+1]+=q*(4+9*wave);embers[o+2]-=q*6*wave
    embers[o+3]=quiet?0:form*Math.sin(q*Math.PI)*(i<12+32*wave?.2+g.heat*.3+wave*.4:0)
   }
  }
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)
  gl.useProgram(spark.p);gl.bindVertexArray(kit.dots);gl.bindBuffer(gl.ARRAY_BUFFER,kit.buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,embers)
  gl.uniform4fv(spark.at.lens,lens);gl.uniform1f(spark.at.size,h*.62);gl.uniform3fv(spark.at.glow,glow)
  gl.drawArrays(gl.POINTS,0,88)
  const {flow}=kit
  gl.useProgram(flow.p);gl.bindVertexArray(kit.none);gl.disable(gl.CULL_FACE)
  gl.uniform4fv(flow.at.lens,lens);gl.uniform3fv(flow.at.glow,glow);gl.uniform1f(flow.at.time,quiet?4:t%1000)
  gl.uniform1f(flow.at.force,surge);gl.uniform1f(flow.at.form,smooth(.1,.8,form)*arrive)
  for(const [side,wrist,gather] of frames){
   gl.uniform4fv(flow.at.frame,wrist);gl.uniform1f(flow.at.side,side);gl.uniform1f(flow.at.gather,gather)
   gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,2*STEPS,light?4:RIBBONS)
  }
  gl.depthMask(true);gl.bindVertexArray(null)
 }
 // Fetch the mesh once the game has settled, so the first change has hands.
 if(!globalThis.earthBoot?.state?.mobile)globalThis.setTimeout?.(load,9000)
 return {cast,move,draw,begin,end,hide,load,get mesh(){return mesh},omen(name){sign=name;signAt=now();signs++},get sign(){return sign}}
})()
