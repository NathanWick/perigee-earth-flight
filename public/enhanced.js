'use strict'
// The enhanced look and the enhanced graphics work. The player's choice is
// perigee.enhanced: "off", "on", "look" or "gpu". Without one, the look comes on
// by itself where the computer keeps play smooth with it, see frame() below.
//   enhanced.look  soft contact shadows, bounced light, sunlight in the haze,
//                  glow, richer colour, dense grass (sward.js), surface detail
//   enhanced.gpu   work moved from the processor to the graphics card
// With the look off nothing here is built, uploaded or drawn.
globalThis.enhanced=(()=>{
 const KEY='perigee.enhanced',modes=['off','look','gpu','on']
 // mode is the player's choice, null while the computer decides (auto).
 let mode=null,auto=false,compare=false,forced=null;const heard=new Set()
 try{const v=localStorage.getItem(KEY);if(modes.includes(v))mode=v}catch{}
 const tell=()=>{for(const f of heard)f(worn())}
 function set(next){
  mode=modes.includes(next)?next:'off'
  try{localStorage.setItem(KEY,mode)}catch{}
  tell();return mode
 }
 // Can this computer keep up? Smooth play earns the look a try. When play stops
 // being smooth the look comes off, and only if that helped was it to blame. A
 // computer that failed its first try is left alone for a month. One where the
 // look has worked starts with it, and gets three chances in one visit, because
 // a flood or a crowd can be the cause too.
 const AUTO='perigee.enhancedAuto',AGAIN=30*864e5,WINDOW=90,SETTLE=4000
 let proven=false,refused=false,last=0,hold=0,n=0,sum=0,late=0,good=0,bad=0,before=0,strikes=0
 try{const v=localStorage.getItem(AUTO);proven=v==='yes';refused=Date.now()-Number(v?.match(/^no (\d+)$/)?.[1]||0)<AGAIN}catch{}
 const note=v=>{try{localStorage.setItem(AUTO,v)}catch{}}
 const clear=()=>{n=sum=late=0}
 function wear(on,now,rest=SETTLE){auto=on;good=bad=0;clear();hold=now+rest;tell()}
 function blame(now){
  before=0
  if(proven&&++strikes<3){hold=now+strikes*120000;return}
  refused=true;proven=false;note('no '+Date.now());return 'off'
 }
 // Called for every frame. sharp: the full resolution is drawn. able: there is a
 // graphics chip, and neither a phone nor Performance quality rules the look out.
 // Answers 'on' or 'off' when the player should hear about a change.
 function frame(now,playing,sharp,able){
  if(mode!==null)return
  if(!able){if(auto)wear(false,now);before=last=0;return}
  if(proven&&!strikes&&!auto&&!before&&now>=hold)wear(true,now)
  const dt=now-last
  if(!playing||!last||dt<=0||dt>1500){last=playing?now:0;clear();return}
  last=now
  if(now<hold)return
  sum+=dt;late+=dt>21
  if(++n<WINDOW)return
  const mean=sum/n,slow=late>=.4*n,smooth=late<=.1*n&&mean<18.5
  clear()
  if(before){
   if(!slow||mean<.92*before)return blame(now)
   // Just as slow without it. Something else sets the pace.
   before=0;wear(true,now,60000);return
  }
  if(auto){
   // The first time it must also hold the full resolution. Later a dip is
   // left to alpine.js, which raises it again by itself.
   if(!slow&&(sharp||proven)){bad=0;if(!proven&&++good>=4){proven=true;note('yes')}return}
   bad+=slow?4:1
   if(bad>7){wear(false,now,1500);before=mean}
   return
  }
  if(refused)return
  good=smooth&&sharp?good+1:0
  if(good>1){wear(true,now);return proven?undefined:'on'}
 }
 // Frames so slow that the graphics chip itself is in doubt.
 function drop(now){if(mode!==null)set('off');else{wear(false,now);blame(now)}}
 // Reads one small picture a quarter the size of the screen or less, so the
 // cost stays about the same on a large or very sharp screen.
 const MOST=520000,UNITS={photo:20,depth:21,light:22,glow:23,beams:24,mark:25,sky:26,vapor:27,front:28,region:29,noise:30}
 const full='out vec2 uv;void main(){uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(uv*2.-1.,0.,1.);}'
 function pass(gl,m){
  const make=(text,z='0.')=>{
   const p=gl.createProgram()
   for(const [type,src] of [[gl.VERTEX_SHADER,full.replace('0.,1.);}',z+',1.);}')],[gl.FRAGMENT_SHADER,'precision highp sampler2D;precision highp sampler3D;in vec2 uv;\n'+text]]){
    const s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\nprecision highp float;precision highp int;\n'+src);gl.compileShader(s)
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(p,s);gl.deleteShader(s)
   }
   gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
   const at={},f=k=>k in at?at[k]:at[k]=gl.getUniformLocation(p,k)
   gl.useProgram(p);for(const k in UNITS)gl.uniform1i(f(k),UNITS[k])
   return {p,at:f}
  }
  const space=`
   uniform sampler2D photo,depth;uniform vec2 lens;
   // Metres ahead of the eye. Hands and tools sit in the nearest tenth.
   float ahead(float d){return .05/max(d>.9?(d-.9)*10.:d,1e-9);}
   vec3 place(vec2 q,float z){return vec3((q*2.-1.)*lens*z,z);}
   float weave(vec2 q){return fract(52.9829189*fract(dot(floor(q),vec2(.06711056,.00583715))));}`
  const gather=()=>make(`${space}${field}
   uniform mat3 axes;uniform vec3 key;uniform vec3 sun;uniform vec2 size;uniform float contact;
   layout(location=0) out vec4 light;layout(location=1) out vec4 mark;
   void main(){
    float raw=textureLod(depth,uv,0.).r;
    light=vec4(0.,0.,0.,1.);mark=vec4(1.);
    if(raw<=1.7e-6||raw>.9)return;
    float z=ahead(raw);vec3 at=place(uv,z);
    // The flatter neighbour on each side gives the true face at an edge.
    vec2 px=1./vec2(textureSize(depth,0));px=max(px,.75/size);
    vec3 l=place(uv-vec2(px.x,0.),ahead(textureLod(depth,uv-vec2(px.x,0.),0.).r)),r=place(uv+vec2(px.x,0.),ahead(textureLod(depth,uv+vec2(px.x,0.),0.).r));
    vec3 b=place(uv-vec2(0.,px.y),ahead(textureLod(depth,uv-vec2(0.,px.y),0.).r)),t=place(uv+vec2(0.,px.y),ahead(textureLod(depth,uv+vec2(0.,px.y),0.).r));
    vec3 dx=abs(l.z-at.z)<abs(r.z-at.z)?at-l:r-at,dy=abs(b.z-at.z)<abs(t.z-at.z)?at-b:t-at;
    vec3 n=normalize(cross(dy,dx));if(dot(n,at)>0.)n=-n;
    // The shade of the clouds drifts over the land.
    if(air.x>-.95&&home.w+at.z<4000.){
     vec3 way=vec3(dot(vec3(axes[0].x,axes[1].x,axes[2].x),at),dot(vec3(axes[0].y,axes[1].y,axes[2].y),at),dot(vec3(axes[0].z,axes[1].z,axes[2].z),at));
     float rise=(2300.-home.w-way.z)/max(key.z,.16);vec2 g=way.xy+key.xy*rise;
     float have=clamp(.17+.95*(cover(home.xy+g*vec2(home.z,1.))-.22),0.,1.);
     vec3 p=vec3(mod(home.xy,98400.)+g,2300.);
     float broad=textureLod(noise,p/vec3(8200.,8200.,6100.),0.).r*.62+textureLod(noise,p.yxz/vec3(3100.,3100.,2600.)+.37,0.).r*.38;
     mark.g=1.-smoothstep(0.,.16,broad-(1.-have)*.72-.1)*contact;
    }
    float w=weave(gl_FragCoord.xy),reach=clamp(.055*z,.55,9.);
    vec2 span=reach/(z*lens*2.);span=min(span,vec2(.16));
    float dark=0.,sum=0.;vec3 bounce=vec3(0.);
    for(int i=0;i<10;i++){
     float k=(float(i)+w)/10.,a=float(i)*2.3999632+w*6.2831853;
     vec2 q=uv+vec2(cos(a),sin(a))*span*(k*k*.92+.05);
     if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)continue;
     float d=textureLod(depth,q,0.).r;sum+=1.;
     if(d<=1.7e-6||d>.9)continue;
     vec3 v=place(q,ahead(d))-at;float dd=dot(v,v),f=max(0.,1.-dd/(reach*reach*2.2));
     float up=max(0.,dot(v,n)-.012*z*.12-.012)/sqrt(dd+1e-4);
     dark+=up*f;bounce+=textureLod(photo,q,0.).rgb*up*f;
    }
    sum=max(sum,1.);
    light=vec4(sqrt(clamp(bounce/sum*1.6,0.,1.)),clamp(1.-1.55*dark/sum,0.,1.));
    // A short walk toward the sun finds what the shadow maps are too coarse for.
    if(contact>0.&&dot(n,sun)>.02&&z<90.){
     float far=clamp(.03*z,.22,1.6),hit=0.;
     for(int i=0;i<9;i++){
      float k=(float(i)+.35+.65*w)/9.;vec3 p=at+n*.006*z*.2+sun*far*k*k;
      vec2 q=p.xy/(p.z*lens)*.5+.5;if(p.z<.1||q.x<0.||q.y<0.||q.x>1.||q.y>1.)break;
      float d=textureLod(depth,q,0.).r;if(d>.9)continue;
      float gap=p.z-ahead(d);
      if(gap>.004*z+.008&&gap<.25+.02*z){hit=1.-k*.6;break;}
     }
     mark.r=1.-hit*contact*(1.-smoothstep(50.,90.,z));
    }
   }`)
  // The pattern of the search repeats every four pixels. Average it away,
  // but never across the edge of an object.
  const smoothing=make(`${space}
   uniform sampler2D light,mark;
   layout(location=0) out vec4 outLight;layout(location=1) out vec4 outMark;
   void main(){
    ivec2 at=ivec2(gl_FragCoord.xy),most=textureSize(light,0)-1;vec2 size=vec2(most+1);
    float z=ahead(textureLod(depth,uv,0.).r),sum=0.;outLight=vec4(0.);outMark=vec4(0.);
    for(int j=-2;j<2;j++)for(int i=-2;i<2;i++){
     ivec2 q=clamp(at+ivec2(i,j),ivec2(0),most);
     float d=ahead(textureLod(depth,(vec2(q)+.5)/size,0.).r),w=1./(.02+abs(d-z)/max(.3,z)*9.);
     outLight+=texelFetch(light,q,0)*w;outMark+=texelFetch(mark,q,0)*w;sum+=w;
    }
    outLight/=sum;outMark/=sum;
   }`)
  // The everyday clouds as real volumes. Where they hang comes from the same
  // weather map the engine and the view from space read (cloudfield in
  // source/weather-field.h), so a bank stays where it was on the way up.
  const field=`
   uniform sampler2D vapor,front,region;uniform sampler3D noise;
   uniform vec4 home; // east, north, stretch of the chart, height of the eye
   uniform vec3 air;  // cloud cover, rain, seconds
   const float PERIOD=40030174.;
   float cover(vec2 g){
    float u=g.x/PERIOD+.5,v=.5-2.*g.y/PERIOD;u=fract(u);
    float a=(u-148./360.)*4.,b=(v-.1)*3.,w=smoothstep(0.,3.,min(90.*min(a,1.-a),60.*min(b,1.-b)));
    float mass=mix(textureLod(front,vec2(u,v),0.).r,textureLod(region,vec2(a,b),0.).r,w);
    vec2 q=g/PERIOD;
    vec3 bank=textureLod(vapor,vec2(71.*q.x-49.*q.y,37.*q.x+91.*q.y),0.).rgb;
    vec3 billow=textureLod(vapor,vec2(311.*q.x+121.*q.y+.14*(bank.x-.5),-93.*q.x+369.*q.y+.14*(bank.z-.5)),0.).rgb;
    return .69*mass+.31*bank.x+.31*(billow.x-.5)+.56*air.x+.28*air.y;
   }`
  const heaven=make(`${field}
   uniform mat3 axes;uniform vec2 lens;uniform vec3 sun,day,ambient;uniform float flash;
   out vec4 pixel;
   // Sixteen steps in every four by four square, so that square averages evenly.
   float weave(vec2 q){ivec2 i=ivec2(q)&3;int a=(i.x^i.y)&1,b=((i.x^i.y)>>1)&1;return (float(a*8+(i.y&1)*4+b*2+(i.y>>1))+.5)/16.;}
   float have=0.;
   // u is how high in the layer, from the flat base to the tops.
   float thick(vec3 p,float u,bool fine){
    float broad=textureLod(noise,p/vec3(8200.,8200.,6100.),0.).r*.62+textureLod(noise,p.yxz/vec3(3100.,3100.,2600.)+.37,0.).r*.38;
    float round_=smoothstep(0.,.07,u)*smoothstep(1.,.25+.3*have,u);
    float d=broad*(.55+.45*round_)-(1.-have)*.72-.30*u*(1.-.6*have);
    if(d<=-.08)return 0.;
    if(fine){float a=textureLod(noise,p/vec3(1150.,1150.,900.)+vec3(0.,0.,air.z*.0007),0.).r,b=textureLod(noise,p/vec3(390.,390.,330.),0.).r;d-=(.24*(1.-a)+.12*(1.-b))*(1.-.25*u);}
    return clamp(d*5.,0.,1.)*round_;
   }
   void main(){
    vec3 ray=normalize(vec3(dot(vec3(axes[0].x,axes[1].x,axes[2].x),vec3((uv*2.-1.)*lens,1.)),dot(vec3(axes[0].y,axes[1].y,axes[2].y),vec3((uv*2.-1.)*lens,1.)),dot(vec3(axes[0].z,axes[1].z,axes[2].z),vec3((uv*2.-1.)*lens,1.))));
    pixel=vec4(0.);
    if(ray.z<-.02||air.x<-.95)return;
    const float R=6371000.;float h=home.w,b=(R+h)*ray.z;
    // Heights over a round Earth, so a deck comes down to the horizon.
    float lo=b*b+(1800.-h)*(2.*R+1800.+h),hi=b*b+(4600.-h)*(2.*R+4600.+h);
    if(hi<=0.)return;
    lo=h<1800.?sqrt(max(lo,0.))-b:0.;hi=sqrt(hi)-b;
    if(lo>120000.)return;
    hi=min(hi,lo+26000.);
    float dim=1.-smoothstep(38000.,120000.,lo);
    float w=weave(gl_FragCoord.xy),steps=mix(20.,34.,1.-ray.z),stride=(hi-lo)/steps,clear=1.;
    vec2 go=vec2(ray.x*home.z,ray.y);
    float toward=dot(ray,sun),phase=mix(.72,1.,.5+.5*toward)+1.5*pow(max(0.,toward),12.)+3.*pow(max(0.,toward),90.);
    vec3 sum=vec3(0.),key=normalize(vec3(sun.xy,max(sun.z,.09)));
    float c0=cover(home.xy+go*lo),c1=cover(home.xy+go*(lo+min(hi-lo,9000.)));
    for(float i=0.;i<34.;i++){
     if(i>=steps||clear<.03)break;
     float t=lo+stride*(i+w),z=h+t*(ray.z+.5*t*(1.-ray.z*ray.z)/R),u=(z-1800.)/2800.;
     if(u<0.||u>1.)continue;
     have=clamp(.17+.95*(mix(c0,c1,min(1.,(t-lo)/9000.))-.22)+.16*air.y,0.,1.);
     if(have<.04)continue;
     vec3 p=vec3(mod(home.xy,98400.)+ray.xy*t,z);
     float d=thick(p,u,true);
     if(d<=.004)continue;
     // How much cloud stands between here and the sun.
     float over=0.;
     for(int k=0;k<4;k++){float s=110.*pow(2.1,float(k));vec3 q=p+key*s;over+=thick(q,(q.z-1800.)/2800.,false)*s;}
     float lit=exp(-over*.0030)*.74+exp(-over*.00055)*.26,powder=1.-.55*exp(-d*3.5);
     float a=1.-exp(-d*stride*.0052);
     vec3 col=day*lit*powder*phase*1.12+ambient*mix(vec3(.20,.26,.36),vec3(.50,.61,.78),u)*(1.-.45*air.y);
     // Rain clouds are heavy and dark, so what stands before them shows.
     col=mix(col,vec3(dot(col,vec3(.3,.5,.2)))*vec3(.80,1.,1.22),.7*air.y)*(1.-.56*air.y);
     // By night they hold a little of the sky's own light.
     col+=(1.-day.r)*vec3(.010,.014,.036)*(.5+.5*u)+flash*vec3(.5,.6,.8);
     sum+=clear*a*col;clear*=1.-a;
    }
    float alpha=(1.-clear)*dim*smoothstep(-.02,.035,ray.z);
    pixel=vec4(sqrt(clamp(sum/max(1.-clear,.001)*.5,0.,1.)),alpha);
   }`)
  const soften=make(`uniform sampler2D sky;out vec4 pixel;
   void main(){
    ivec2 at=ivec2(gl_FragCoord.xy),most=textureSize(sky,0)-1;vec4 sum=vec4(0.);
    for(int j=-2;j<2;j++)for(int i=-2;i<2;i++){vec4 q=texelFetch(sky,clamp(at+ivec2(i,j),ivec2(0),most),0);sum+=vec4(q.rgb*q.a,q.a);}
    pixel=vec4(sum.rgb/max(sum.a,.001),sum.a/16.);
   }`)
  // Hang the clouds behind everything that is drawn after them. Smoke, dust and
  // funnels leave no depth, so later nothing could tell them from open sky.
  const hang=make(`uniform sampler2D sky;uniform float whole;out vec4 pixel;
   void main(){
    vec4 q=textureLod(sky,uv,0.);vec3 c=min(q.rgb*q.rgb*2.,vec3(1.));
    c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
    pixel=vec4(c,1.)*q.a*whole;
   }`,'3.4e-6-1.')
  const bright=make(`${space}
   layout(location=0) out vec4 pixel;
   void main(){
    vec2 px=1./vec2(textureSize(photo,0));vec3 c=vec3(0.);
    for(int i=0;i<4;i++)c+=textureLod(photo,uv+px*2.*vec2(i&1?1.:-1.,i>1?1.:-1.),0.).rgb*.25;
    float d=textureLod(depth,uv,0.).r,top=max(c.r,max(c.g,c.b));
    // How open the sky is here, for the beams.
    pixel=vec4(c*smoothstep(.70,1.,top)*(d<=1.7e-6?.55:1.),d<2.5e-5?1.:0.);
   }`.replaceAll('i&1?','(i&1)==1?'))
  const beams=make(`uniform sampler2D glow;uniform vec2 from;out vec4 pixel;
   float weave(vec2 q){return fract(52.9829189*fract(dot(floor(q),vec2(.06711056,.00583715))));}
   void main(){
    float w=weave(gl_FragCoord.xy),sum=0.,all=0.;vec2 to=from-uv;to*=min(1.,.75/max(.001,length(to)));
    for(int i=0;i<18;i++){float k=(float(i)+w)/18.,f=1.-.55*k;vec2 q=uv+to*k;sum+=f*((q.x<0.||q.y<0.||q.x>1.||q.y>1.)?1.:textureLod(glow,q,1.).a);all+=f;}
    pixel=vec4(sum/all);
   }`)
  const compose=make(`${space}
   uniform sampler2D light,glow,beams,mark;
   uniform vec3 sun,day;uniform vec4 power;uniform vec2 split;uniform float crisp,level,wet,flat_,clock;
   out vec4 pixel;
   // A soft shoulder and toe. Night stays as light as it was.
   // It keeps the middle where it was: a brighter middle looks washed out.
   float film(float x){float y=.80*x;return mix(mix(clamp(y*(2.51*y+.03)/(y*(2.43*y+.59)+.14),0.,1.),min(x,1.),.45),x*1.06,max(exp(-x*30.),1.-day.r));}
   void main(){
    vec4 src=textureLod(photo,uv,0.);
    if(uv.x<split.x){pixel=src;if(split.y>0.&&abs(uv.x-split.x)*float(textureSize(photo,0).x)<1.5)pixel=vec4(1.);return;}
    vec3 c=src.rgb;vec2 px=1./vec2(textureSize(photo,0));
    float raw=textureLod(depth,uv,0.).r,z=ahead(raw);bool open_=raw<=1.7e-6,hand=raw>.9;
    // Where the globe shows through, the picture holds only its own share of
    // the color. Grade the full color and take the share at the end, or every
    // soft edge turns into a bright line.
    float whole=max(src.a,.004);bool full=src.a>.996;
    // Restore the crispness that smoothing took away.
    // A pixel that stands out from all four beside it is grain: it leans on
    // them, and sharpening leaves it alone. Lines and edges stay.
    if(!open_&&full){
     vec3 e=textureLod(photo,uv+vec2(px.x,0.),0.).rgb,o=textureLod(photo,uv-vec2(px.x,0.),0.).rgb,n=textureLod(photo,uv+vec2(0.,px.y),0.).rgb,k=textureLod(photo,uv-vec2(0.,px.y),0.).rgb,near=e+o+n+k;
     vec4 beside=vec4(dot(e,vec3(.3,.59,.11)),dot(o,vec3(.3,.59,.11)),dot(n,vec3(.3,.59,.11)),dot(k,vec3(.3,.59,.11)));
     float here=dot(c,vec3(.3,.59,.11)),low=min(min(beside.x,beside.y),min(beside.z,beside.w)),high=max(max(beside.x,beside.y),max(beside.z,beside.w));
     // Lamps, stars on water and sparks are meant to stand out.
     float speck=max(here-high,low-here),lone=smoothstep(0.,.045,speck)*(1.-smoothstep(.78,.92,here));
     if(crisp>0.)c=max(vec3(0.),c+clamp((c*4.-near)*.13,-.05,.05)*(1.-smoothstep(-.02,.01,speck)));
     c=mix(c,near*.25,.7*lone);
    }
    if(!full)c=min(c/whole,vec3(1.));
    c=c*c*(c*.305306+.682171)+c*.012523; // to light
    vec3 ray=normalize(vec3((uv*2.-1.)*lens,1.));
    float fade=power.x*flat_;
    if(!open_&&!hand&&fade>0.){
     // Pick the low picture's own surface at the edges of things.
     vec2 size=vec2(textureSize(light,0)),q=uv*size-.5,f=fract(q);ivec2 base=ivec2(floor(q));vec4 l=vec4(0.);vec2 reach=vec2(0.);float sum=0.;
     for(int i=0;i<4;i++){
      ivec2 o=ivec2(i&1,i>>1),t=clamp(base+o,ivec2(0),ivec2(size)-1);
      float d=ahead(textureLod(depth,(vec2(t)+.5)/size,0.).r),w=((o.x==1?f.x:1.-f.x)*(o.y==1?f.y:1.-f.y)+.01)/(.01+abs(d-z)/z);
      l+=texelFetch(light,t,0)*w;reach+=texelFetch(mark,t,0).rg*w;sum+=w;
     }
     l/=sum;c*=mix(vec3(1.),vec3(.44,.50,.62),(1.-reach.x/sum)*fade)*mix(vec3(.60,.67,.78),vec3(1.),mix(1.,reach.y/sum,fade));
     float open=mix(1.,l.a*l.a*.35+l.a*.65,fade);
     // Light that comes off the neighbours keeps their colour.
     vec3 lift=l.rgb*l.rgb;
     c=c*mix(vec3(open),vec3(1.),c*.35)+c*lift*lift*.9*fade;
    }
    float toward=max(0.,dot(ray,sun)),far=open_?5200.:z*length(vec3((uv*2.-1.)*lens,1.));
    float shine=textureLod(beams,uv,0.).r;
    // Sun in the air: a broad warm veil, stronger toward the sun.
    float mie=.045+.50*pow(toward,5.)+1.1*pow(toward,40.);
    float veil=(1.-exp(-far*.00013*(1.+1.5*wet)))*(1.-.65*wet);
    c+=day*mie*veil*mix(.35,1.,shine)*power.y*flat_*.46;
    c+=day*pow(toward,9.)*shine*.11*power.y*(1.-wet);
    // Glow around what is bright.
    vec3 g=vec3(0.);
    for(int i=0;i<4;i++){vec2 o=vec2((i&1)==1?.5:-.5,i>1?.5:-.5);
     g+=.10*textureLod(glow,uv+o*2.*px*level*2.,1.).rgb+.09*textureLod(glow,uv+o*4.*px*level*2.,3.).rgb+.07*textureLod(glow,uv+o*16.*px*level*2.,5.).rgb;}
    c+=g*g*.9*power.z+g*.05*power.z;
    // Leaves in sunlight are deeper and less yellow than plain paint.
    float grey=dot(c,vec3(.2126,.7152,.0722)),green=clamp((c.g-max(c.r*.95,c.b))/max(c.g,.001),0.,1.),w=power.w;
    vec3 graded=mix(c,mix(vec3(grey),c,1.02)*vec3(.92,.92,.93),smoothstep(0.,.3,green));
    // Bend the brightness, and only a little of each colour by itself, so a
    // blue sky stays blue.
    float lum=dot(graded,vec3(.2126,.7152,.0722)),tone=film(lum*.98);
    vec3 each=vec3(film(graded.r*.98),film(graded.g*.98),film(graded.b*.98));
    graded=mix(graded*(tone/max(lum,1e-4)),each,.35);
    graded*=mix(vec3(.93,.98,1.09),vec3(1.03,1.,.95),smoothstep(.01,.36,tone));
    // The veil and the glow take colour away. Give it back.
    graded=max(vec3(0.),mix(vec3(dot(graded,vec3(.2126,.7152,.0722))),graded,1.16));
    c=mix(c,graded,w);
    vec2 v=uv-.5;c*=1.-.26*w*dot(v,v)*1.6;
    c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
    c+=(weave(gl_FragCoord.xy+clock)-.5)/255.;
    // The scene fades over the globe on the way to space.
    pixel=vec4(clamp(c,0.,1.)*(full?1.:step(.004,src.a)*src.a),src.a);
   }`)
  // The weather map: slow masses for the world, a finer one for the region
  // around home, and the billows that both share.
  const maps=m&&m.weatherField?(()=>{
   const data=new Uint8Array(m.memory.buffer,m.weatherField(),896*256+3*65536),out={}
   gl.pixelStorei(gl.UNPACK_ALIGNMENT,1)
   for(const [name,from,a,b,format,inner] of [['front',0,512,256,gl.RED,gl.R8],['region',512*256,384,256,gl.RED,gl.R8],['vapor',896*256,256,256,gl.RGB,gl.RGB8]]){
    out[name]=gl.createTexture();gl.activeTexture(gl.TEXTURE0+UNITS[name]);gl.bindTexture(gl.TEXTURE_2D,out[name])
    gl.texImage2D(gl.TEXTURE_2D,0,inner,a,b,0,format,gl.UNSIGNED_BYTE,data.slice(from,from+a*b*(format===gl.RGB?3:1)))
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,name==='region'?gl.CLAMP_TO_EDGE:gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,name==='vapor'?gl.REPEAT:gl.CLAMP_TO_EDGE)
   }
   gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)
   out.noise=stormKit(gl).noise(UNITS.noise)
   return out
  })():null
  const search=gather()
  const texture=()=>gl.createTexture(),fb=()=>gl.createFramebuffer()
  const t={},f={}
  let W=0,H=0,w=0,h=0,inner=gl.RGBA8
  const hold=(unit,tex)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex)}
  function sheet(name,format,a,b,levels,filter){
   if(t[name])gl.deleteTexture(t[name])
   t[name]=texture();gl.activeTexture(gl.TEXTURE0+UNITS.photo);gl.bindTexture(gl.TEXTURE_2D,t[name]);gl.texStorage2D(gl.TEXTURE_2D,levels,format,a,b)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,levels>1?gl.LINEAR_MIPMAP_NEAREST:filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter)
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
  }
  function frame(name,parts,depthTex){
   f[name]??=fb();gl.bindFramebuffer(gl.FRAMEBUFFER,f[name])
   parts.forEach((p,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t[p],0))
   if(depthTex)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_STENCIL_ATTACHMENT,gl.TEXTURE_2D,t[depthTex],0)
   gl.drawBuffers(parts.map((_,i)=>gl.COLOR_ATTACHMENT0+i))
  }
  function resize(a,b){
   if(a===W&&b===H)return
   W=a;H=b;const k=Math.min(.5,Math.sqrt(MOST/(a*b)));w=Math.max(8,Math.round(a*k));h=Math.max(8,Math.round(b*k))
   sheet('photo',inner,W,H,1,gl.LINEAR);sheet('depth',gl.DEPTH24_STENCIL8,W,H,1,gl.NEAREST)
   for(const n of ['raw','rawMark','light','mark'])sheet(n,gl.RGBA8,w,h,1,gl.LINEAR)
   sheet('glow',gl.RGBA8,w,h,Math.min(7,1+Math.floor(Math.log2(Math.max(w,h)))),gl.LINEAR);sheet('beams',gl.RGBA8,w,h,1,gl.LINEAR);for(const n of ['rough','sky'])sheet(n,gl.RGBA8,w,h,1,gl.LINEAR)
   frame('scene',['photo'],'depth');frame('raw',['raw','rawMark']);frame('light',['light','mark']);frame('glow',['glow']);frame('beams',['beams']);frame('rough',['rough']);frame('sky',['sky'])
   gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  }
  // Take the finished picture and its depth. The visible buffer is only read.
  function copy(a,b,from=null){
   resize(a,b)
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,from);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,f.scene)
   gl.blitFramebuffer(0,0,a,b,0,0,a,b,gl.COLOR_BUFFER_BIT,gl.NEAREST)
   gl.blitFramebuffer(0,0,a,b,0,0,a,b,gl.DEPTH_BUFFER_BIT,gl.NEAREST)
  }
  while(gl.getError()&&!gl.isContextLost());
  // Smoothed edges copy only into the very same format, and a phone's canvas
  // has no alpha.
  let fine=false
  for(const kind of [gl.RGBA8,gl.RGB8]){
   inner=kind;W=H=0;copy(gl.drawingBufferWidth,gl.drawingBufferHeight)
   fine=!gl.getError()&&gl.checkFramebufferStatus(gl.DRAW_FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
   if(fine)break
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  if(!fine)throw Error('The scene cannot be copied')
  const step=(q,target,a,b)=>{gl.useProgram(q.p);gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.viewport(0,0,a,b)}
  const run=()=>gl.drawArrays(gl.TRIANGLES,0,3)
  // What the clouds and the light share.
  function outside(u){
   const s=u.sun
   // Low sun is orange, high sun is nearly white.
   const low=Math.max(0,Math.min(1,(s[2]+.12)/.17)),warm=Math.max(0,1-Math.max(0,s[2])/.55),day=[low*(1-.02*warm),low*(.88-.30*warm),low*(.70-.45*warm)]
   if(maps){hold(UNITS.vapor,maps.vapor);hold(UNITS.front,maps.front);hold(UNITS.region,maps.region);gl.activeTexture(gl.TEXTURE0+UNITS.noise);gl.bindTexture(gl.TEXTURE_3D,maps.noise)}
   return {day,lens:q=>gl.uniform2fv(q.at('lens'),u.lens),
    weather:q=>{gl.uniform4f(q.at('home'),...u.home,u.height);gl.uniform3f(q.at('air'),maps&&u.clouds?u.cover:-1,u.wet,u.clock%4096)}}
  }
  // The clouds. Call it once the solid world stands, before rain, smoke, dust,
  // funnels and blasts. Only the open sky takes them.
  function clouds(a,b,u){
   if(!maps||!u.clouds)return
   resize(a,b)
   const {day,lens,weather}=outside(u)
   gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(false)
   step(heaven,f.rough,w,h);lens(heaven);weather(heaven);gl.uniformMatrix3fv(heaven.at('axes'),false,u.axes)
   gl.uniform3fv(heaven.at('sun'),u.sun);gl.uniform3f(heaven.at('day'),day[0]*1.05,day[1]*1.1,day[2]*1.25);gl.uniform3fv(heaven.at('ambient'),u.ambient.map(v=>v*v));gl.uniform1f(heaven.at('flash'),u.flash||0);run()
   hold(UNITS.sky,t.rough);step(soften,f.sky,w,h);run()
   hold(UNITS.sky,t.sky);step(hang,u.target||null,a,b);gl.uniform1f(hang.at('whole'),u.whole)
   gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.DST_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);run()
   gl.disable(gl.BLEND);gl.depthMask(true)
  }
  // u: lens, axes, sun, ambient, strength of the sun, weather, how near to space
  function draw(a,b,u){
   copy(a,b,u.target||null)
   gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(false)
   hold(UNITS.photo,t.photo);hold(UNITS.depth,t.depth)
   const x=u.axes,s=u.sun,view=[0,3,6].map(k=>x[k]*s[0]+x[k+1]*s[1]+x[k+2]*s[2]),{lens,day,weather}=outside(u)
   if(u.solid>0){
    step(search,f.raw,w,h);lens(search);weather(search);gl.uniformMatrix3fv(search.at('axes'),false,x);gl.uniform3fv(search.at('key'),s);gl.uniform3fv(search.at('sun'),view);gl.uniform2f(search.at('size'),w,h);gl.uniform1f(search.at('contact'),u.strength);run()
    hold(UNITS.light,t.raw);hold(UNITS.mark,t.rawMark)
    step(smoothing,f.light,w,h);lens(smoothing);run()
   }
   step(bright,f.glow,w,h);run()
   hold(UNITS.glow,t.glow);gl.generateMipmap(gl.TEXTURE_2D);hold(UNITS.light,t.light);hold(UNITS.mark,t.mark)
   const from=view[2]>.05?[view[0]/(view[2]*u.lens[0])*.5+.5,view[1]/(view[2]*u.lens[1])*.5+.5]:[9,9]
   step(beams,f.beams,w,h);gl.uniform2f(beams.at('from'),...from);run();hold(UNITS.beams,t.beams)
   step(compose,u.target||null,a,b);lens(compose)
   gl.uniform3f(compose.at('sun'),...view);gl.uniform3f(compose.at('day'),...day)
   gl.uniform4f(compose.at('power'),1,u.near,1,1);gl.uniform1f(compose.at('flat_'),u.solid);gl.uniform1f(compose.at('wet'),u.wet)
   gl.uniform1f(compose.at('crisp'),u.target?0:1);gl.uniform1f(compose.at('level'),a/w);gl.uniform1f(compose.at('clock'),u.clock*60%64)
   gl.uniform2f(compose.at('split'),compare?.5:-1,1)
   run()
   gl.enable(gl.DEPTH_TEST);gl.depthMask(true)
  }
  return {draw,clouds}
 }
 // The speed test wears a look for a moment. The saved choice stays as it is.
 const picked=()=>mode??(auto?'look':'off'),worn=()=>forced??picked()
 return {pass,set,tell,frame,drop,force(v){forced=modes.includes(v)?v:null},cycle(){return set(modes[(modes.indexOf(picked())+1)%4])},listen(f){heard.add(f)},
  get chosen(){return picked()},get automatic(){return mode===null},get judging(){return before>0},get mode(){return worn()},get on(){return worn()!=='off'},
  get look(){return worn()==='on'||worn()==='look'},get gpu(){return worn()==='on'||worn()==='gpu'},
  get compare(){return compare},set compare(v){compare=!!v}}
})()
