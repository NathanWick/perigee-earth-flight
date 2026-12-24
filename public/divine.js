// The God mode hands: one sculpted mesh (source/divine-hand.mjs), skinned and
// lit in its own small WebGL layer beneath the God mode panels. The mesh is a
// left hand seen from behind. The right hand mirrors it. The flesh is half
// light: the world shows through it, stars drift inside it, and ribbons of
// energy never stop circling. `form` runs from the player's own bare hands (0)
// to the god's (1), and the change burns from the fingertips to the elbows.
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
   const r=await fetch('./divine-hand.bin?v=285')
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
 layout(location=0) in vec4 a;layout(location=1) in vec4 n;layout(location=2) in vec2 uv;
 layout(location=3) in vec4 mask;layout(location=4) in uvec4 bone;layout(location=5) in vec4 weight;
 uniform mat4 bones[${BONES}];uniform vec4 lens;
 out vec3 at,normal,rest;out vec2 st;out vec4 detail;out float shade;flat out int kind;
 void main(){
  rest=a.xyz*.001;
  mat4 m=bones[bone.x]*weight.x+bones[bone.y]*weight.y+bones[bone.z]*weight.z+bones[bone.w]*weight.w;
  at=(m*vec4(rest,1)).xyz;normal=mat3(m)*n.xyz;
  st=uv*.005;detail=mask;shade=n.w;kind=int(a.w);
  float w=-at.z;
  gl_Position=vec4(at.x*lens.x,at.y*lens.y+lens.z*w,w*1.002-4.,w);
 }`
 const pixelSource=`#version 300 es
 precision highp float;
 in vec3 at,normal,rest;in vec2 st;in vec4 detail;in float shade;flat in int kind;
 uniform vec3 sun,sunTint,sky,ground,glow,mortal;uniform vec4 power;uniform float side,form,time;
 out vec4 color;
 float hash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float noise(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
   mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
 }
 float fbm(vec3 p){return noise(p)*.55+noise(p*2.1+7.)*.3+noise(p*4.3+3.)*.15;}
 float line(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
 // Distance to the nearest border between fractured cells.
 float crack(vec2 p){
  vec2 i=floor(p),f=fract(p);float a=9.,b=9.;
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){
   vec2 g=vec2(x,y);vec3 k=vec3(i+g,4.);
   float d=length(g+vec2(hash(k),hash(k+9.))-f);
   if(d<a){b=a;a=d;}else b=min(b,d);
  }
  return b-a;
 }
 // Old wounds: a healed groove with raised, uneven edges.
 float scar(vec2 p,vec2 a,vec2 b,float w){return line(p+.09*vec2(noise(vec3(p*2.,1)),noise(vec3(p*2.,5)))-.045,a,b)/w;}
 // Straight chisel marks around a stave, a different mark on every row.
 float runes(vec2 p){
  float row=floor(p.y/1.35);vec2 q=vec2(p.x,(fract(p.y/1.35)-.5)*1.35);
  int k=int(mod(row,6.)+6.)%6;float d=line(q,vec2(k==3?.0:-.2,-.45),vec2(k==3?.0:-.2,.45));
  if(k==0){d=min(d,line(q,vec2(-.2,.4),vec2(.28,.12)));d=min(d,line(q,vec2(-.2,.08),vec2(.28,-.2)));}
  if(k==1){d=min(d,line(q,vec2(-.2,.4),vec2(.26,.05)));d=min(d,line(q,vec2(.26,.05),vec2(.26,-.45)));}
  if(k==2){d=min(d,line(q,vec2(-.2,.12),vec2(.3,.42)));d=min(d,line(q,vec2(-.2,-.05),vec2(.3,-.42)));}
  if(k==3){d=min(d,line(q,vec2(-.3,.2),vec2(.3,.2)));d=min(d,line(q,vec2(-.3,-.2),vec2(.3,-.2)));}
  if(k==4){d=min(d,line(q,vec2(.24,-.45),vec2(.24,.45)));d=min(d,line(q,vec2(-.2,.2),vec2(.24,-.2)));}
  if(k==5){d=min(d,line(q,vec2(-.2,.42),vec2(.24,.2)));d=min(d,line(q,vec2(.24,.2),vec2(-.2,-.02)));d=min(d,line(q,vec2(-.2,-.02),vec2(.28,-.45)));}
  return d;
 }
 void main(){
  vec3 N=normalize(normal),V=normalize(-at),base;
  float h=0.,rough,metal=0.,fire=0.,ao=shade*shade,through=0.;
  vec3 seed=rest+vec3(side*31.,0,0);
  bool finger=st.y>15.;
  float close=1.-smoothstep(.03,.1,length(fwidth(rest)));
  if(kind==0){
   float back=smoothstep(-.2,.7,rest.z),grain=fbm(seed*5.5),broad=fbm(seed*.55);
   // Weathered skin: ruddy joints, dark creases, grime in the hollows.
   base=mix(vec3(.225,.105,.06),vec3(.37,.2,.12),smoothstep(.25,.75,broad));
   base=mix(base,vec3(.4,.13,.08),detail.x*.4);
   base=mix(base,vec3(.27,.17,.14),detail.z*.3);
   base*=.72+.5*grain;
   // Ash and soil stay in the folds and between the tendons.
   base=mix(base,vec3(.075,.05,.038),smoothstep(.92,.45,shade)*.5+.42*smoothstep(.56,.8,fbm(seed*1.15+11.)));
   float pores=mix(.5,noise(seed*17.),close);
   h+=.02*grain*close+.007*pores+.012*noise(vec3(seed.x*2.,seed.y*7.5,seed.z*2.));
   if(finger){
    // Folds gather over every knuckle.
    float fold=sin(st.y*13.+4.5*noise(seed*1.7));
    fold=smoothstep(.35,1.,fold);
    base*=1.-.34*fold*detail.x*(.4+.9*noise(seed*3.1));
   }
   if(rest.z>-.4&&!finger||finger){
    vec2 p=rest.xy*vec2(1,1);float s=9.;
    if(!finger){
     s=min(scar(p,vec2(-2.9,5.6),vec2(1.3,2.5),.085),scar(p,vec2(1.9,4.9),vec2(4.6,3.3),.07));
     s=min(s,scar(p,vec2(-3.,-22.),vec2(2.6,-18.6),.2));
    }else s=min(scar(p,vec2(.35,10.9),vec2(1.7,12.7),.07),scar(p,vec2(-3.3,11.2),vec2(-1.6,10.),.07));
    float cut=1.-smoothstep(.5,1.1,s),lip=smoothstep(2.6,1.2,s)*smoothstep(.7,1.2,s);
    base=mix(base,vec3(.5,.29,.21),cut*.7*back);base=mix(base,vec3(.3,.1,.07),lip*.2*back);
    h+=.018*lip*back*close;
   }
   rough=.58-.12*grain+.1*pores;through=1.;
   float plate=smoothstep(.485,.53,detail.y);
   if(plate>0.){
    base=mix(base,vec3(.46,.29,.21)*(.88+.16*noise(vec3(st.x*9.,st.y*.8,side))),plate);
    float rim=smoothstep(.62,.5,detail.y)*plate;base*=1.-.35*rim;
    h=mix(h,.006*noise(vec3(st.x*16.,st.y*.6,2)),plate);rough=mix(rough,.36,plate);
   }
   // Power splits the skin along the veins and between the plates of muscle.
   vec2 q=rest.xy*vec2(.62,.5);
   q+=.42*vec2(noise(seed*1.3),noise(seed*1.3+20.));
   float rift=crack(q),live=smoothstep(.3,.6,fbm(seed*.8+3.));
   float pulse=exp(-pow((rest.y-power.y)*.16,2.)),charge=power.x+pulse*power.z;
   float blood=smoothstep(.25,1.,detail.z)*(.55+.6*noise(seed*1.6));
   // Veins carry it first. The skin only fractures under a real load.
   float open=smoothstep(.45,1.3,charge)*live*mix(.3,1.,back)*(1.-plate),soft=length(fwidth(q));
   float gap=smoothstep(.015+.06*open+soft,.0,rift)*step(.01,open);
   fire=blood*blood*charge*.95*back+open*(gap*1.9+.28*smoothstep(.3,0.,rift));
   base*=1.-.6*gap*open;
  }else if(kind==1){
   // Worn leather, dark in the overlaps and rubbed pale along its edges.
   float grain=fbm(vec3(st*vec2(1.1,2.2),rest.y*.5)),fibre=noise(vec3(st.x*.9,st.y*13.,2.)),hide=noise(vec3(st*9.,1.));
   base=mix(vec3(.045,.022,.013),vec3(.2,.098,.05),smoothstep(.2,.8,grain));
   base*=.75+.4*fibre;base*=.86+.28*hide*close;
   base=mix(base,vec3(.36,.22,.13),detail.x*.5*smoothstep(.35,.7,fbm(rest*3.)));
   h=.05*grain+.025*fibre*close;rough=.52+.2*grain;
  }else{
   float wear=fbm(rest*1.7),brush=noise(vec3(st.x*8.,st.y*.7,4.));
   metal=1.;
   if(kind==2){
    base=mix(vec3(.085,.08,.078),vec3(.3,.285,.27),smoothstep(.35,.95,wear)*.7+.3*brush*close);rough=.4+.2*wear;
    h=.03*fbm(rest*4.)+.05*noise(rest*1.4);
    float plate=smoothstep(1.55,1.45,abs(st.x)),d=runes(vec2(st.x,rest.y));
    float cut=smoothstep(.13,.05,d)*step(abs(st.x),.6);
    float band=abs(abs(st.x)-1.05);cut=max(cut,smoothstep(.07,.03,band));
    // Hammered chevrons away from the plate.
    float v=abs(fract(rest.y*.42+abs(fract(st.x*.21)-.5)*1.1)-.5);cut=max(cut,(1.-plate)*smoothstep(.09,.05,v)*.8);
    base*=1.-.8*cut;
    fire=step(abs(st.x),.6)*smoothstep(.12,.03,d)*(.35+power.x*1.4+power.z*exp(-pow((rest.y-power.y)*.16,2.)))*1.5;
   }else{
    base=mix(vec3(.3,.17,.07),vec3(.78,.52,.23),smoothstep(.3,.7,wear));
    base=mix(base,vec3(.13,.2,.16),.5*smoothstep(.55,.8,fbm(rest*2.9+4.)));rough=.34+.25*wear;
    float knot=sin(st.x*3.1)*.13;float weave=abs(fract(st.x*.5+knot)-.5);
    h=.03*wear;base*=1.-.6*smoothstep(.1,.04,abs(weave-.25));
   }
  }
  // The change runs up the arm as a ragged, burning edge.
  float front=rest.y+3.2*noise(seed*.8)+1.3*noise(seed*2.6)-mix(22.,-40.,form)-2.2;
  float holy=smoothstep(0.,1.7,front),burn=exp(-front*front*.55)*smoothstep(0.,.05,form)*smoothstep(1.,.95,form);
  float claw=kind==0?smoothstep(.485,.53,detail.y):0.;
  base=mix(mortal*(.8+.3*noise(seed*1.4)+.1*noise(seed*9.))*mix(1.,1.12,claw),base,holy);
  metal*=holy;through=max(through,1.-holy);rough=mix(.62,rough,holy);h*=mix(.35,1.,holy);
  // Bend the normal by the slope of the surface detail.
  vec3 X=dFdx(at),Y=dFdy(at),R1=cross(Y,N),R2=cross(N,X);float det=dot(X,R1);
  vec3 slope=sign(det)*(dFdx(h)*R1+dFdy(h)*R2);
  N=normalize(abs(det)*N-slope*1.5);
  if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.02);
  float facing=max(dot(N,V),0.),fres=pow(1.-facing,4.);
  vec3 H=normalize(sun+V);float raw=dot(N,sun),lit=max(raw,0.),s=rough*rough;
  // Blood warms the edge of the light on skin.
  vec3 key=through>0.?max(vec3(0),(vec3(raw)+vec3(.2,.06,.03))/vec3(1.2,1.06,1.03)):vec3(lit);
  float nh=max(dot(N,H),0.),D=s*s/(3.14*pow(nh*nh*(s*s-1.)+1.,2.));
  vec3 F0=mix(vec3(.04),base,metal),F=F0+(1.-F0)*pow(1.-max(dot(V,H),0.),5.);
  vec3 spec=min(D*F*.25/max(.12,facing*.6+.2),vec3(5.))*lit;
  float up=N.y*.55+N.z*.35+.35;vec3 fill=mix(ground,sky,clamp(up,0.,1.));
  vec3 R=reflect(-V,N);vec3 room=mix(ground*.6,sky*1.25,smoothstep(-.35,.55,R.y))+sunTint*pow(max(dot(R,sun),0.),mix(60.,6.,rough))*.35;
  vec3 light=base*(1.-metal)*(key*sunTint+fill*ao)+spec*sunTint*mix(.6,1.,ao)+room*F*ao*mix(.35,1.1,metal);
  light+=room*fres*.35*ao*(1.-metal);
  // The gathered power also lights the arms from the world below.
  float under=max(dot(N,normalize(vec3(-.15*side,-.35,-.75))),0.)+.35*fres;
  light+=(base+.04)*glow*under*(power.x*1.1+power.w*2.2);
  vec3 hot=mix(glow*glow,vec3(1),clamp(fire*.16-.12,0.,.6));
  light=mix(light,light*.2,clamp(fire*1.7*holy,0.,1.))+hot*fire*1.25*holy;
  float body=1.;
  if(kind==0){
   // Under the skin lies a sky: drifting light, and stars that keep still
   // while the hand moves across them.
   vec2 deep=at.xy/at.z*vec2(26.)+N.xy*1.5;
   float mist=fbm(vec3(deep*.42,time*.07)),veil=fbm(vec3(deep*.9+7.,time*.11));
   vec2 cell=floor(deep*1.7),off=fract(deep*1.7)-.5;float seedy=hash(vec3(cell,3.));
   vec2 spot=vec2(hash(vec3(cell,7.)),hash(vec3(cell,11.)))-.5;
   float star=step(.45,seedy)*exp(-dot(off-spot*.7,off-spot*.7)*(60.+190.*seedy))*(.55+.45*sin(time*(1.+3.*seedy)+seedy*40.));
   vec3 night=mix(vec3(.012,.03,.13),vec3(.1,.025,.21),smoothstep(.3,.7,veil))+glow*glow*.42*smoothstep(.45,.72,mist);
   float edge=pow(1.-facing,2.2),inner=holy*(1.-claw);
   light=mix(light,light*.32+night+star*vec3(2.2,2.3,2.6),.88*inner);
   light+=inner*(mix(glow,vec3(1),.25)*edge*1.7);
   // Nails like cut crystal, lit from the root.
   float root=smoothstep(.0,1.,noise(vec3(st.x*5.,st.y*.8-time*.5,side))),glint=pow(max(dot(N,H),0.),60.);
   light=mix(light,mix(glow*glow*.35,glow*1.15+.06,.25+.6*root)*(.75+.35*lit)+edge*(glow*.6+.3)+glint*vec3(3.),holy*claw*.92);
   body=mix(1.,clamp(.84+.16*edge+fire*.5+star*.4+claw*.2,0.,.98),holy);
  }else body=mix(1.,.93,holy);
  vec3 flame=mix(glow,vec3(1),.55);
  light=mix(light,light*.25,burn*.8)+flame*burn*2.6;body=max(body,burn);
  light=light*(2.51*light+.03)/(light*(2.43*light+.59)+.14);
  color=vec4(pow(clamp(light,0.,1.),vec3(1./2.2))*body,body);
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
  float a=tail*(core*.9+halo*.35)*bright*form*smoothstep(1.,.97,uv.x);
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
 const embers=new Float32Array(2*44*4)
 function build(){
  gl??=layer.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'})
  if(!gl){failed=true;return}
  try{
   const skin=program(vertexSource,pixelSource),spark=program(emberSource,sparkSource),flow=program(flowSource,flowPixels)
   const body=gl.createVertexArray();gl.bindVertexArray(body)
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW)
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW)
   for(let i=0;i<6;i++)gl.enableVertexAttribArray(i)
   gl.vertexAttribPointer(0,4,gl.SHORT,false,28,0);gl.vertexAttribPointer(1,4,gl.BYTE,true,28,8)
   gl.vertexAttribPointer(2,2,gl.SHORT,false,28,12);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,true,28,16)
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
   case 'Tornado':g.curl=.34;g.spread=.14;g.reach=4*Math.sin(4*Math.PI*u)*wave;g.lift=wave*(5+3*Math.cos(4*Math.PI*u));g.yaw=.4*swing;g.glow=[.62,.86,1];break
   case 'Tsunami':g.curl=.08;g.lift=8*wave;g.push=9*wave;g.pitch=.45*wave;g.spread=.14;g.glow=[.12,.62,1];g.heat=.48;break
   case 'Forest fire':case 'Fire':g.curl=lead?.5-.42*wave:.35;g.pinch=lead?.5-.5*wave:0;g.lift=5*wave;g.push=lead?6*wave:0;g.glow=[1,.32,.05];g.heat=.7;break
   case 'Haboob':g.curl=.06;g.reach=side*10*swing;g.yaw=.35*swing*side;g.spread=.16;g.glow=[1,.66,.3];break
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

 function cast(name){action=name;start=now();sign='';nextSign=start+9;globalThis.instruments?.buzz('pump')}
 function move(x,y){dx=x;dy=y;lastInput=now()}
 // God mode brackets each frame, so the layer clears whenever nothing drew.
 function begin(){drawn=false;load()}
 function hide(){layer.hidden=true;shown=0}
 function end(){if(!drawn&&!layer.hidden)hide()}
 // The player's skin, as chosen under Settings.
 const tones=[[.95,.74,.64],[.97,.84,.77],[.95,.74,.64],[.85,.63,.47],[.73,.5,.33],[.54,.32,.22],[.37,.23,.16]].map(c=>c.map(v=>v**2.2))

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
  const near=.5,aspect=innerWidth/innerHeight,lens=[1/(near*aspect),1/near/cover,1/cover-1,0]
  // A tall screen holds the arms further out so that both still fit.
  const depth=48*clamp(1.05/aspect,1,1.9),wide=near*aspect*depth
  // Stay clear of the panels, but close enough together on a wide screen.
  const room=Math.min(innerWidth*.5,innerHeight*.62),centre=clamp(room/innerWidth*2,0,.62)*wide*.72

  // Sun and sky in the space of this camera.
  const daylight=clamp((p.sun?.[2]??.5)*2.4+.22),storm=clamp(p.weather?.[3]||0,0,1),b=p.basis
  let sun=[.35,.75,.55]
  if(p.sun&&b){
   const dot=a=>a[0]*p.sun[0]+a[1]*p.sun[1]+a[2]*p.sun[2]
   // Keep some light on the backs of the hands wherever the sun stands.
   sun=[dot(b[0])*.8+.12,dot(b[1])*.55+.62,-dot(b[2])*.5+.5]
  }
  const n=Math.hypot(...sun)||1;sun=sun.map(v=>v/n)
  const blast=globalThis.worldEvents?.watchingBlast?1.5:0,bright=daylight*(1-.45*storm),low=clamp(1-Math.abs((p.sun?.[2]??1)-.05)*4)
  const tint=[mix(.2,1.75,bright)+blast,mix(.25,1.6-.45*low,bright)+blast,mix(.42,1.42-.75*low,bright)+blast*.8]

  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.enable(gl.CULL_FACE)
  const {skin,spark}=kit;let glow
  gl.useProgram(skin.p);gl.bindVertexArray(kit.body)
  gl.uniform4fv(skin.at.lens,lens);gl.uniform3fv(skin.at.sun,sun);gl.uniform3fv(skin.at.sunTint,tint)
  gl.uniform3f(skin.at.sky,mix(.06,.27,bright),mix(.08,.31,bright),mix(.14,.38,bright))
  gl.uniform3fv(skin.at.mortal,tones[globalThis.pilotSkin||0]||tones[0]);gl.uniform1f(skin.at.form,form);gl.uniform1f(skin.at.time,t%1000)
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
   const mortal=1-smooth(0,1,form)
   const x=side*(centre*mix(1,flying?1.2:.75,mortal)-g.reach-.35*sway)+dx*shift*1.1
   const y=-near*depth*(.79+(flying?.42:1)*mortal)+g.lift*(1-mortal)+.45*breathe-dy*shift*.7-26*(1-arrive)-5*sunk
   const z=-depth*(1+.75*mortal)-g.push
   // Fingers reach up and into the world. The backs of the hands face us.
   let arm=times(move4(x,y,z),turn([0,0,1],side*(.2+g.yaw*.6+(flying?.42*mortal:0))-dx*shift*.05))
   arm=times(arm,turn([1,0,0],-(24*DEG)-.6*mortal+g.pitch*.8+tilt*.06+.015*breathe))
   if(side>0)arm=times(arm,new Float32Array([-1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]))
   arm=times(arm,turn([0,1,0],-.16-g.roll))
   const bones=new Float32Array(BONES*16),J=mesh.joints
   const wrist=times(arm,turn([1,0,0],-g.wrist*.8+.02*breathe,[0,.3,0]))
   bones.set(arm,0);bones.set(wrist,16)
   for(let f=0;f<5;f++){
    let m=wrist
    const roll=g.ripple*.55*(.5+.5*Math.sin(q*22-f*1.1))
    const lag=roll+.035*Math.sin(t*1.3+f*.9+side)+.05*shift*(dy+Math.abs(dx))
    const own=f===4?g.thumb+g.curl*.5:mix(g.curl+lag+(f-1)*.035,f===0?.02:.98,g.point)
    for(let k=0;k<3;k++){
     const j=J[f*3+k]
     if(!k&&f<4)m=times(m,turn(j.up,(f-1.4)*-g.spread*(1-own*.8),j.at))
     let bend=f===4?own*[.35,.55,.75][k]+g.pinch*[.3,.3,.4][k]:own*[1.36,1.78,1.15][k]-[.2,.33,.2][k]+(f<2?g.pinch*.35:0)
     m=times(m,turn(j.side,-bend,j.at))
     bones.set(m,(2+f*3+k)*16)
    }
   }
   glow=g.glow
   gl.frontFace(side>0?gl.CW:gl.CCW)
   gl.uniformMatrix4fv(skin.at.bones,false,bones)
   gl.uniform1f(skin.at.side,side);gl.uniform3fv(skin.at.glow,glow)
   // Steady heat, the crest running down the arm, its strength, the flash.
   gl.uniform4f(skin.at.power,g.heat*(.82+.18*Math.sin(t*2.1+side))+wave*.55,mix(-24,20,clamp(u/.6)),wave*2.2,pulse+wave*.25)
   gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0)
   frames.push([side,wrist,g.gather])
   // Embers rise off the knuckles and stream out as the power leaves.
   for(let i=0;i<44;i++){
    const o=((side>0?44:0)+i)*4,q=(t*(.35+.3*((i*.37)%1))+i*.618)%1,k=2+(i%5)*3+(i%3),s=J[k-2].at
    const l=[s[0]+Math.sin(i*7)*1.2,s[1]+Math.cos(i*5)*1.2,s[2]+1+q*2],v=bones.subarray(k*16,k*16+16)
    for(let r=0;r<3;r++)embers[o+r]=v[r]*l[0]+v[4+r]*l[1]+v[8+r]*l[2]+v[12+r]
    embers[o]+=Math.sin(i+t*2)*q*1.6;embers[o+1]+=q*(4+9*wave);embers[o+2]-=q*6*wave
    embers[o+3]=quiet?0:form*Math.sin(q*Math.PI)*(i<12+32*wave?.35+g.heat*.5+wave*.4:0)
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
 return {cast,move,draw,begin,end,hide,omen(name){sign=name;signAt=now();signs++},get sign(){return sign}}
})()
