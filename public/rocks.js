// Every loose rock, boulder and chip, drawn by the graphics card.
//
// The engine makes the shapes (source/boulders.h), because a boot has to meet
// the same surface that the eye sees. This file asks it which rocks lie in a
// square of the map, keeps those squares on the card until the world itself
// changes, and dresses the stone: grain, cracks, lichen, snow. A shape has
// five levels that share one list of points. While a rock shrinks on the
// screen its finest points slide onto the edges of the next level, so the
// exchange itself changes nothing.
globalThis.rocks=(()=>{
 const KINDS=4,FIRST=7 // sheets behind the seven barks of trees.js
 // One square metre and a half of stone, painted once. Red is height, green and
 // blue the slope, alpha a second mineral.
 const paint=`
  precision highp int;uniform int kind;uniform sampler2D draft;in vec2 uv;out vec4 pixel;
  float hash(ivec2 p,int k){uint n=uint(p.x)*374761393u^uint(p.y)*668265263u^uint(k)*2147483647u;n=(n^(n>>13u))*1274126177u;n=(n^(n>>15u))*2246822519u;return float((n^(n>>16u))>>8u)/16777216.;}
  ivec2 wrap(ivec2 p,ivec2 size){return ((p%size)+size)%size;}
  float noise(vec2 p,ivec2 size,int k){p*=vec2(size);ivec2 i=ivec2(floor(p));vec2 f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(wrap(i,size),k),hash(wrap(i+ivec2(1,0),size),k),f.x),mix(hash(wrap(i+ivec2(0,1),size),k),hash(wrap(i+1,size),k),f.x),f.y);}
  // Distance to the seam between two cells, the cell's number, and its middle.
  vec3 cells(vec2 p,ivec2 size,int k){p*=vec2(size);ivec2 at=ivec2(floor(p));float one=9.,two=9.;ivec2 own=at;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ivec2 c=at+ivec2(i,j),w=wrap(c,size);float d=length(vec2(c)+.1+.8*vec2(hash(w,k),hash(w,k+1))-p);if(d<one){two=one;one=d;own=w;}else if(d<two)two=d;}return vec3(two-one,hash(own,k+2),one);}
  float cloud(vec2 p,int s,int k){return .5*noise(p,ivec2(s),k)+.27*noise(p,ivec2(2*s),k+1)+.15*noise(p,ivec2(4*s),k+2)+.08*noise(p,ivec2(8*s),k+3);}
  // A hairline that wanders and stops now and then.
  float crack(vec2 p,ivec2 size,int k,float wide){vec2 q=p+.05*(vec2(cloud(p,5,k+20),cloud(p,5,k+30))-.5);float open=smoothstep(.42,.62,noise(p,ivec2(5),k+40));return (1.-smoothstep(0.,wide,cells(q,size,k).x))*open;}
  vec2 stone(vec2 p){
   float broad=cloud(p,4,1),rough=cloud(p,14,5),grit=noise(p,ivec2(170),9),fine=noise(p,ivec2(90),10);
   if(kind==0){
    // Granite: crystals of three minerals, worn into shallow bowls.
    vec3 grain=cells(p,ivec2(44),11),large=cells(p+.4,ivec2(21),14);
    float dark=smoothstep(.76,.80,grain.y),light=smoothstep(.70,.78,large.y)*smoothstep(.02,.15,large.x);
    vec3 slab=cells(p+.05*(vec2(cloud(p,6,24),cloud(p,6,28))-.5),ivec2(4),20);
    float h=.30+.30*broad+.26*rough+.03*slab.y*smoothstep(0.,.3,slab.x)+.05*grain.y*smoothstep(0.,.4,grain.x)+.03*light+.02*grit;
    return vec2(h,clamp(.5+.22*light-.30*dark+.5*(broad-.5),0.,1.));
   }
   if(kind==1){
    // Old and rounded: pitted by rain.
    vec3 pit=cells(p+.03*rough,ivec2(21),50),small_=cells(p,ivec2(47),54);
    float hole=smoothstep(.34,.08,pit.z)*step(.45,pit.y)+.5*smoothstep(.36,.12,small_.z)*step(.55,small_.y);
    return vec2(vec4(.36+.46*broad+.26*rough+.01*fine-.16*hole-.10*crack(p,ivec2(2),57,.03)).x,clamp(.5+.5*(broad-.5)+.06*(grit-.5)-.2*hole,0.,1.));
   }
   if(kind==2){
    // Laid down in beds. Hard ones stand out and break off in steps.
    float y=p.y*13.+.9*(cloud(p,2,60)-.5);int bed=int(floor(y));float f=fract(y),n=hash(wrap(ivec2(bed,3),ivec2(13,9)),61);
    float chip=noise(vec2(p.x,.1+float(wrap(ivec2(bed),ivec2(13)).x)/13.),ivec2(19,13),62);
    float edge=smoothstep(0.,.12+.2*chip,f)*smoothstep(1.,.90,f),lamina=noise(p,ivec2(9,120),63);
    return vec2(.22+.26*edge*(.5+.5*n)+.28*rough+.08*lamina+.01*grit-.12*crack(p.yx,ivec2(3),66,.03),clamp(.2+.6*n+.25*(lamina-.5),0.,1.));
   }
   // Broken lately: flat scars that meet in edges.
   vec2 q=p+.03*(vec2(cloud(p,9,70),cloud(p,9,74))-.5);vec3 scar=cells(q,ivec2(5),78),chip=cells(q+.2,ivec2(13),82);
   vec2 lean=vec2(hash(ivec2(int(scar.y*999.),1),90),hash(ivec2(int(scar.y*999.),2),90))-.5;
   return vec2(.30+.36*scar.y+.46*dot(fract(q*5.)-.5,lean)*smoothstep(0.,.3,scar.x)+.12*chip.y*smoothstep(0.,.12,chip.x)+.14*rough+.01*grit-.26*(1.-smoothstep(0.,.035,scar.x)),clamp(.35+.4*chip.y+.2*(fine-.5),0.,1.));
  }
  void main(){
   if(kind>=0){vec2 h=stone(uv);float fine=clamp(h.x,0.,1.)*255.;pixel=vec4(floor(fine)/255.,fract(fine),h.y,1.);return;}
   ivec2 at=ivec2(gl_FragCoord.xy),size=textureSize(draft,0);
   #define high(o) dot(texelFetch(draft,wrap(at+o,size),0).rg,vec2(1.,1./255.))
   vec2 slope=vec2(high(ivec2(-1,0))-high(ivec2(1,0)),high(ivec2(0,-1))-high(ivec2(0,1)))*9.*float(size.x)/512.;
   pixel=vec4(high(ivec2(0)),.502+.498*clamp(slope,-1.,1.),texelFetch(draft,at,0).b);
  }`
 // The fine surface of each of the engine's shapes, painted once on a sheet of
 // its own: which way it faces and how it bends. The rule is `radius` in
 // source/boulders.h, step for step, with finer breaks that no mesh could
 // carry. So a rock of eighty triangles shows the same faces, edges and cracks
 // as one of five thousand. Games bake a sculpted rock the same way.
 const carving=`
  precision highp int;in vec2 uv;out vec4 pixel;
  uniform vec4 cuts[84],seam,scale,stretch,facts;uniform highp uint id;
  uint hash(uint n){n^=n>>16;n*=0x7feb352du;n^=n>>15;n*=0x846ca68bu;return n^(n>>16);}
  float rand1(uint n){return float(hash(n)>>8)*(1./16777216.);}
  float knot(ivec3 p,uint k){return rand1(hash(uint(p.x)*0x63641363u+uint(p.y)*0x9e3779b1u)^hash(uint(p.z)*0x9e3779b1u+k));}
  float lattice(vec3 p,uint k){
   ivec3 i=ivec3(floor(p));vec3 f=fract(p);f=f*f*(3.-2.*f);
   #define at(a,b,c) knot(i+ivec3(a,b,c),k)
   return mix(mix(mix(at(0,0,0),at(1,0,0),f.x),mix(at(0,1,0),at(1,1,0),f.x),f.y),mix(mix(at(0,0,1),at(1,0,1),f.x),mix(at(0,1,1),at(1,1,1),f.x),f.y),f.z)*2.-1.;
  }
  float scars(vec3 p,uint k){
   ivec3 i=ivec3(floor(p));vec3 f=fract(p);float best=9.;
   for(int c=-1;c<=1;c++)for(int b=-1;b<=1;b++)for(int a=-1;a<=1;a++){
    ivec3 e=i+ivec3(a,b,c);uint h=hash(uint(e.x)*0x63641363u+uint(e.y)*0x9e3779b1u)^hash(uint(e.z)*0x9e3779b1u+k);
    vec3 q=f-vec3(a,b,c)-vec3(rand1(h),rand1(h+1u),rand1(h+2u));
    best=min(best,.6*dot(q,q)+.55*dot(q,vec3(rand1(h+3u),rand1(h+4u),rand1(h+5u))*2.-1.)+.3*rand1(h+6u));
   }
   return best;
  }
  float sm(float a,float b,float x){return smoothstep(0.,1.,(x-a)/(b-a));}
  vec3 surface(vec3 d){
   int n=int(facts.x),sharp=int(facts.y),family=int(facts.z);bool round_=family==1;
   float worn=scale.w,keen=1.-.7*worn,first=0.,second=0.,sum=0.;float away[28];
   for(int i=0;i<n;i++)first=max(first,dot(cuts[3*i].xyz,d)/cuts[3*i].w);
   vec3 p=d/first;
   float turns=scars(p*1.5,id+90u),notch=scars(p*4.1,id+91u),ragged=.75*(turns-.15)+.22*(notch-.15)+.012*lattice(p*15.,id+21u);
   first=0.;
   for(int i=0;i<n;i++){
    vec4 c=cuts[3*i],run=cuts[3*i+1];
    away[i]=c.w*(1.-cuts[3*i+2].x*keen*sm(0.,.045,dot(p,run.xyz)-run.w+ragged));
    float q=dot(c.xyz,d)/away[i];if(q>first){second=first;first=q;}else second=max(second,q);
   }
   for(int i=0;i<n;i++){float q=dot(cuts[3*i].xyz,d)/(away[i]*first);if(q<=.3)continue;for(int k=0;k<sharp;k++)q*=q;sum+=q;}
   for(int k=0;k<sharp;k++)sum=sqrt(sum);
   float r=1./(first*sum);
   if(worn>0.){
    float soft=0.;for(int i=0;i<n;i++){float q=dot(cuts[3*i].xyz,d)/cuts[3*i].w;if(q<=0.)continue;q*=q;soft+=q*q;}
    r=mix(r,1.18/sqrt(sqrt(soft)),worn*.8);
   }
   p=d*r;
   float edge=sm(.74,.97,second/first);
   r*=1.+keen*(round_?.24:family==2?.07+.07*edge:.15+.12*edge)*(min(.30,scars(p*(round_?1.5:2.1),id+7u))-.20)-(round_?.03:.012)*lattice(p*1.7,id+13u);
   if(!round_&&(id&1u)==1u){
    float gap=abs(dot(p,seam.xyz)-seam.w+.5*(turns-.15)+.16*(notch-.15));
    r*=1.-.045*keen*sm(.028,.004,gap);
   }
   if(family==2){
    float bed=(p.z+.10*p.x+.02*lattice(p*2.3,id+11u))*8.5+40.,k=floor(bed),f=bed-k;
    float here=rand1(id+700u+uint(int(k))),next=rand1(id+701u+uint(int(k)));
    r*=1.-.115*keen*mix(here,next,sm(.86,1.,f))*sm(.90,.45,d.z)-.03*keen*sm(.10,0.,min(f,1.-f))*sm(.9,.45,d.z);
   }
   // From here on only the eye can tell: smaller scars along the edges, the
   // roughness of the break, and hairlines.
   r*=1.+keen*(round_?.014:.020+.030*edge)*(min(.32,scars(p*6.3,id+31u))-.2)+.0022*lattice(p*24.,id+33u)+.0011*lattice(p*53.,id+37u);
   if(round_)r*=1.-.004*sm(.30,.75,lattice(p*13.,id+43u));
   else{
    float hair=abs(dot(p,seam.yzx)-.3*seam.w+.4*(turns-.15)-.3*(notch-.15));
    r*=1.-.007*keen*sm(.012,.002,hair)*sm(.0,.3,lattice(p*1.9,id+49u));
   }
   return (d*r*stretch.xyz+vec3(0,0,.06))*scale.xyz;
  }
  void main(){
   vec2 e=uv*2.-1.;float q=min(dot(e,e),.985);e*=sqrt(q/max(1e-9,dot(e,e)));
   vec3 d=vec3(2.*sqrt(1.-q)*e,1.-2.*q),a=normalize(cross(d,abs(d.z)<.9?vec3(0,0,1):vec3(1,0,0))),b=cross(d,a);
   const float near=.006,wide=.034;
   vec3 p=surface(d),x0=surface(normalize(d-a*near)),x1=surface(normalize(d+a*near)),y0=surface(normalize(d-b*near)),y1=surface(normalize(d+b*near));
   vec3 n=normalize(cross(x1-x0,y1-y0));if(dot(n,d)<0.)n=-n;
   vec3 far=.25*(surface(normalize(d-a*wide))+surface(normalize(d+a*wide))+surface(normalize(d-b*wide))+surface(normalize(d+b*wide)));
   float bend=.42*dot(p-.25*(x0+x1+y0+y1),n)/near+.55*dot(p-far,n)/wide-.015;
   pixel=vec4(n*.5+.5,clamp(.5+1.1*bend,.02,1.));
  }`
 // How stone looks at a point, seen from the three sides it could face. Also
 // worn by bare rock faces and ore beds in alpine.js. `n` leaves with the grain.
 const ink=sheet=>`
   vec4 stoneInk(vec3 p,vec3 dx,vec3 dy,float id,inout vec3 n,float rough){
    // Two sides only mix where they meet, so most points need one look.
    vec3 w=abs(n);w=max(w-.78*max(w.x,max(w.y,w.z)),0.);w/=w.x+w.y+w.z;
    vec4 t=vec4(0.);vec3 lean=vec3(0.);
    if(w.x>.01){vec4 s=textureGrad(${sheet},vec3(p.yz,id),dx.yz,dy.yz);t+=w.x*s;lean.yz+=w.x*(s.gb-.502);}
    if(w.y>.01){vec4 s=textureGrad(${sheet},vec3(p.xz+.37,id),dx.xz,dy.xz);t+=w.y*s;lean.xz+=w.y*(s.gb-.502);}
    if(w.z>.01){vec4 s=textureGrad(${sheet},vec3(p.xy+.71,id),dx.xy,dy.xy);t+=w.z*s;lean.xy+=w.z*(s.gb-.502);}
    n=normalize(n+rough*(lean-n*dot(lean,n)));
    return t;
   }
   // The same with one even blur, for ground that fills the screen.
   vec4 stoneInk(vec3 p,float lod,float id,inout vec3 n,float rough){
    vec3 w=abs(n);w=max(w-.78*max(w.x,max(w.y,w.z)),0.);w/=w.x+w.y+w.z;
    vec4 t=vec4(0.);vec3 lean=vec3(0.);
    if(w.x>.01){vec4 s=textureLod(${sheet},vec3(p.yz,id),lod);t+=w.x*s;lean.yz+=w.x*(s.gb-.502);}
    if(w.y>.01){vec4 s=textureLod(${sheet},vec3(p.xz+.37,id),lod);t+=w.y*s;lean.xz+=w.y*(s.gb-.502);}
    if(w.z>.01){vec4 s=textureLod(${sheet},vec3(p.xy+.71,id),lod);t+=w.z*s;lean.xy+=w.z*(s.gb-.502);}
    n=normalize(n+rough*(lean-n*dot(lean,n)));
    return t;
   }
   float stoneHash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
   float stoneCloud(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(stoneHash(i),stoneHash(i+vec3(1,0,0)),f.x),mix(stoneHash(i+vec3(0,1,0)),stoneHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(stoneHash(i+vec3(0,0,1)),stoneHash(i+vec3(1,0,1)),f.x),mix(stoneHash(i+vec3(0,1,1)),stoneHash(i+1.),f.x),f.y),f.z);}`

 // `grown` is the tree renderer. Its sheet has room for the stone, and the
 // light on a rock is the light on the trunk beside it.
 function attach(gl,m,compile,grown,small){
  if(!grown||!m.boulderFill||!grown.barkSheet)return null
  const make=(vertex,fragment)=>{
   const p=gl.createProgram();compile(gl.VERTEX_SHADER,vertex,p);compile(gl.FRAGMENT_SHADER,fragment,p);gl.linkProgram(p)
   if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
   const at={};return {program:p,at:k=>k in at?at[k]:at[k]=gl.getUniformLocation(p,k)}
  }
  const BARK=grown.bark,SPARE=18
  {
   const running=gl.getParameter(gl.CURRENT_PROGRAM),press=make('out vec2 uv;void main(){vec2 at=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);uv=at;gl_Position=vec4(2.*at-1.,0.,1.);}',paint)
   const n=small?256:512,frame=gl.createFramebuffer(),sheet=gl.createFramebuffer(),blank=gl.createVertexArray(),view=gl.getParameter(gl.VIEWPORT);gl.bindVertexArray(blank)
   const set=[gl.DEPTH_TEST,gl.BLEND,gl.CULL_FACE,gl.STENCIL_TEST,gl.SCISSOR_TEST].filter(k=>gl.isEnabled(k));set.forEach(k=>gl.disable(k));gl.useProgram(press.program);gl.viewport(0,0,n,n)
   const draft=gl.createTexture();gl.activeTexture(gl.TEXTURE0+SPARE);gl.bindTexture(gl.TEXTURE_2D,draft);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,n,n)
   for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST)
   gl.bindFramebuffer(gl.FRAMEBUFFER,sheet);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,draft,0)
   gl.uniform1i(press.at('draft'),SPARE)
   for(let i=0;i<KINDS;i++){
    gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,sheet);gl.uniform1i(press.at('kind'),i);gl.drawArrays(gl.TRIANGLES,0,3)
    gl.bindTexture(gl.TEXTURE_2D,draft);gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,grown.barkSheet,0,FIRST+i);gl.uniform1i(press.at('kind'),-1);gl.drawArrays(gl.TRIANGLES,0,3)
   }
   gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindVertexArray(null);set.forEach(k=>gl.enable(k));gl.viewport(...view)
   gl.deleteTexture(draft);gl.deleteFramebuffer(sheet);gl.deleteFramebuffer(frame);gl.deleteVertexArray(blank);gl.useProgram(running);gl.deleteProgram(press.program)
   gl.activeTexture(gl.TEXTURE0+BARK);gl.bindTexture(gl.TEXTURE_2D_ARRAY,grown.barkSheet);gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
  }
  const body=make(`
   layout(std140) uniform Smallest{vec4 seeds[288];}; // the coarsest level of every shape
   layout(location=0) in vec4 pos; // the point, and the level that adds it
   layout(location=1) in vec4 rest; // where it lies in the coarser level
   layout(location=2) in vec4 facing;
   layout(location=3) in vec4 calm; // its normal there
   layout(location=4) in vec4 siteA; // place, width
   layout(location=5) in vec4 siteB; // height, turn, slope
   layout(location=6) in vec4 siteC; // shape, colours, snow
   layout(location=7) in vec4 siteD; // kind, reach, number
   uniform vec2 corner,focal,rimStep;uniform float eastRatio,cameraZ,pixels,scale,shape;uniform vec3 step_; // level, its lower size, its upper size
   uniform mat3 axes,hold;uniform bool held;
   ${shadowMaps.shader}${treeline.lighting}
   uniform vec4 frames[24];
   out vec3 ray,normal_,at_,own_,glow_,cast_;out vec2 mist_;out float shade_,size_,foot_;flat out vec3 base_,top_,soil_;flat out vec4 pose_;flat out vec2 form_;flat out float snow_,kind_,seed_,shape_;
   void main(){
    gl_Position=vec4(2.,2.,2.,1.);
        vec3 stem=vec3((corner+siteA.xy)*vec2(eastRatio,1.),siteA.z-cameraZ);float wide=siteA.w,far=length(stem);
    size_=wide*pixels/max(.3,far);
    // The nearer ones are drawn from a finer level.
    if(size_>=step_.z)return;
    float end=siteD.y*scale,grow=held?1.:(1.-smoothstep(end*.72,end,length(stem.xy)))*smoothstep(.55,1.3,size_);
    if(grow<=0.)return;
    if(!held){vec3 eye=transpose(axes)*stem;float room=wide*2.4;if(eye.z<-room||abs(eye.x)*focal.x>eye.z+room*(1.+focal.x)||abs(eye.y)*focal.y>eye.z+room*(1.+focal.y))return;}
    float t=pos.w*32767.>=step_.x-.5&&step_.x>.5?1.-smoothstep(step_.y,step_.y*1.7,size_):0.;
    vec4 place_=vec4(pos.xyz,1.),way=facing;
    if(shape<0.){int k=2*(gl_VertexID+12*int(siteC.x));place_=seeds[k];way=seeds[k+1];}
    vec3 q=(shape<0.?place_.xyz:mix(pos.xyz,rest.xyz,t))*3.99988;int own=int(siteC.x);
    cast_=(q/frames[2*own].xyz-vec3(0,0,.06))/frames[2*own+1].xyz;foot_=q.z*siteB.x;shape_=siteC.x;
    vec3 n=normalize(shape<0.?way.xyz:mix(facing.xyz,calm.xyz,t)),form=vec3(wide,wide,siteB.x)*grow;
    q*=form;n=normalize(n/form);own_=n;form_=form.xz;pose_=vec4(cos(siteB.y),sin(siteB.y),siteB.zw);
    int earth=int(siteD.w+.5);soil_=vec3(earth&31,(earth>>5)&63,(earth>>11)&31)/vec3(31.,63.,31.);at_=q/1.5+siteD.z*vec3(7.,3.,5.);
    shade_=shape<0.?way.w:mix(facing.w,calm.w,t);
    vec3 p;
    if(held){p=hold*q;n=normalize(hold*n);}
    else{
     float c=cos(siteB.y),s=sin(siteB.y);mat2 turn=mat2(c,s,-s,c);
     p=vec3(turn*q.xy,q.z);n.xy=turn*n.xy;p.z+=dot(siteB.zw,p.xy);n=normalize(vec3(n.xy-n.z*siteB.zw,n.z));
    }
    p.x*=eastRatio;ray=stem+p;normal_=n;glow_=fires(ray);mist_=mist(ray);
    base_=tint(siteC.y);top_=tint(siteC.z);snow_=siteC.w;kind_=siteD.x;seed_=siteD.z;
    vec3 v=transpose(axes)*ray;gl_Position=vec4(v.xy*focal,.1-v.z,v.z);
    if(rimStep.x>0.){float a=float(gl_InstanceID)*.7853982;gl_Position.xy+=vec2(cos(a),sin(a))*rimStep*gl_Position.w;}
   }`,`
   precision highp int;
   in vec3 ray,normal_,at_,own_,glow_,cast_;in vec2 mist_;in float shade_,size_,foot_;flat in vec3 base_,top_,soil_;flat in vec4 pose_;flat in vec2 form_;flat in float snow_,kind_,seed_,shape_;
   uniform highp sampler2DArray barks,carved;uniform vec4 rimInk;uniform mat3 hold;uniform bool held;
   ${shadowMaps.shader}${treeline.lighting}${ink('barks')}
   out vec4 pixel;
   void main(){
    if(rimInk.a>0.){pixel=rimInk;return;}
    vec3 smooth_=normalize(normal_),own=normalize(own_);
    // The carved surface of this shape, whatever the mesh has room for.
    vec3 d=normalize(cast_);
    vec4 cut=texture(carved,vec3(.5+.5*d.xy/sqrt(2.*(1.+max(d.z,-.96))),shape_));
    float carved_=step(.01,cut.a),bend=mix(0.,(cut.a-.5)*2.,carved_);
    if(carved_>0.)own=normalize(normalize(cut.rgb*2.-1.)/form_.xxy);
    float edge=max(0.,bend),deep=max(0.,-bend),close=smoothstep(5.,22.,size_),calm=1.-min(1.,2.*abs(bend));
    // Broad colour first: a warm and a cool side of the same stone.
    float patch_=stoneCloud(at_*1.7+9.*seed_),fleck=.5;
    vec3 col=mix(base_,top_,smoothstep(.1,.9,own.z));
    col*=mix(vec3(.84,.86,.90),vec3(1.13,1.05,.94),smoothstep(.15,.85,patch_));
    if(close>0.){
     vec4 t=stoneInk(at_*1.6,1.2*dFdx(at_),1.2*dFdy(at_),${FIRST}.+kind_,own,.85*close);
     fleck=stoneCloud(at_*9.+4.*seed_);
     vec3 mineral=kind_<.5?mix(vec3(.80,.81,.84),vec3(1.16,1.12,1.06),t.a):mix(vec3(.90,.91,.93),vec3(1.09,1.07,1.02),t.a);
     col*=mix(vec3(1.),mineral*(.70+.58*t.r),close);
    }
    // Worn edges are bare and light. Dirt stays in cracks and corners.
    col=mix(col,col*1.30+.03,0.75*smoothstep(.10,.60,edge+.20*(fleck-.5)*close));
    float dirt=smoothstep(.08,.75,deep);
    col=mix(col,mix(col,soil_,.35)*.45,.70*dirt);
    // Lichen grows in crusts on quiet faces under the open sky. Their rims
    // fray, or they look like spots of paint.
    float frayed=close>0.?stoneCloud(at_*27.+11.*seed_):.5,crust=.44*patch_+.28*fleck+.28*frayed,sky=smoothstep(-.05,.55,own.z)*calm;
    col=mix(col,vec3(.60,.62,.50)*(.70+.5*fleck),.50*sky*smoothstep(.55,.62,crust)*close);
    col=mix(col,vec3(.66,.47,.20),.42*sky*smoothstep(.63,.71,stoneCloud(at_*6.+30.*seed_)*.50+.20*fleck+.30*frayed)*close);
    // Earth lies on the flat parts and is splashed up around the foot.
    float splash=1.-smoothstep(.0,.05+.24*form_.y,foot_-.26*(patch_-.35)*form_.y-.05*fleck);
    col=mix(col,soil_*(.80+.3*fleck),clamp(.60*splash+.16*smoothstep(.55,.95,own.z)*(1.-edge),0.,1.));
    // Turn the carved side the way the stone lies.
    vec3 n=own;
    if(held)n=normalize(hold*n);
    else{n.xy=mat2(pose_.x,pose_.y,-pose_.y,pose_.x)*n.xy;n=normalize(vec3(n.xy-n.z*pose_.zw,n.z));}
    float open=shade_*(1.-.55*dirt);
    float cover=snow_*smoothstep(.42,.70,n.z+.10*(fleck-.5)-.25*deep);
    col=mix(col,vec3(.90,.93,.97),cover);
    // Every flat side catches the sky in its own way, so faces stay apart
    // even without a sun.
    float key=dot(n,normalize(vec3(sun.xy+.001,.9)));col*=mix(.62,1.20,smoothstep(-.35,.95,key));
    // The lit earth shines up at the undersides.
    vec3 bounce=col*soil_*ambient*(.5-.5*n.z)*.42*(.35+.65*open);
    float shade=sunStrength>0.?.84*sunStrength*sunShade(ray+smooth_*.05+sun*.04,-smooth_.xy/max(.25,abs(smooth_.z))):0.;
    pixel=finish(lit(col,n,shade,clamp(mix(.30,1.,open),0.,1.),0.,glow_)+bounce,mist_);
   }`)

  // ------------------------------------------------------------- the shapes
  const smallest=gl.createBuffer(),SLOT=3
  gl.uniformBlockBinding(body.program,gl.getUniformBlockIndex(body.program,'Smallest'),SLOT)
  const LEVELS=5,shapes=m.boulderShapes(),order=gl.createBuffer(),spans=[],models=[]
  let edition=null
  function shape(){
   const now=m.boulderEdition();if(now===edition)return
   const at=m.boulderModels(),size=m.boulderBytes()
   if(edition===null){
    for(let l=0;l<=LEVELS;l++)spans.push(m.boulderSpan(l))
    gl.bindVertexArray(null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,order);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(m.memory.buffer,m.boulderFaces(),spans[LEVELS]).slice(),gl.STATIC_DRAW)
    for(let i=0;i<shapes;i++)models.push(gl.createBuffer())
   }
   edition=now;measure()
   models.forEach((b,i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(m.memory.buffer,at+i*size,size-4).slice(),gl.STATIC_DRAW)})
   const table=new Float32Array(4*2*12*shapes)
   for(let s=0;s<shapes;s++)for(let v=0;v<12;v++){
    const o=at+s*size+v*24,p=new Int16Array(m.memory.buffer,o,3),n=new Int8Array(m.memory.buffer,o+16,4),k=8*(v+12*s)
    for(let i=0;i<3;i++)table[k+i]=p[i]/32767;for(let i=0;i<4;i++)table[k+4+i]=n[i]/127
   }
   gl.bindBuffer(gl.UNIFORM_BUFFER,smallest);gl.bufferData(gl.UNIFORM_BUFFER,table,gl.STATIC_DRAW);gl.bindBuffer(gl.UNIFORM_BUFFER,null)
  }
  // ------------------------------------------------------- the fine surface
  const CARVED=18,FINE=small?256:512,carver=make('out vec2 uv;void main(){vec2 at=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);uv=at;gl_Position=vec4(2.*at-1.,0.,1.);}',carving)
  const carved=gl.createTexture(),chisel=gl.createFramebuffer(),plain=gl.createVertexArray(),frames=new Float32Array(8*shapes),uncut=[]
  gl.activeTexture(gl.TEXTURE0+CARVED);gl.bindTexture(gl.TEXTURE_2D_ARRAY,carved);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.log2(FINE)+1,gl.RGBA8,FINE,FINE,shapes)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  {const ext=gl.getExtension('EXT_texture_filter_anisotropic');if(ext)gl.texParameterf(gl.TEXTURE_2D_ARRAY,ext.TEXTURE_MAX_ANISOTROPY_EXT,small?2:4)}
  function measure(){
   const at=m.boulderCarvings(),size=m.boulderCarvingBytes();uncut.length=0
   for(let i=0;i<shapes;i++){const v=new Float32Array(m.memory.buffer,at+i*size,352);frames.set(v.subarray(340,343),8*i);frames.set(v.subarray(344,347),8*i+4);uncut.push(i)}
  }
  // One shape a frame, so that nothing stops while they are made.
  function carve(){
   const i=uncut.shift(),v=new Float32Array(m.memory.buffer,m.boulderCarvings()+i*m.boulderCarvingBytes(),353),at=carver.at
   const target=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),view=gl.getParameter(gl.VIEWPORT),set=[gl.DEPTH_TEST,gl.BLEND,gl.CULL_FACE,gl.STENCIL_TEST,gl.SCISSOR_TEST].filter(k=>gl.isEnabled(k)),mask=gl.getParameter(gl.COLOR_WRITEMASK)
   set.forEach(k=>gl.disable(k));gl.colorMask(true,true,true,true);gl.useProgram(carver.program);gl.bindVertexArray(plain)
   gl.uniform4fv(at('cuts[0]'),v.subarray(0,336));gl.uniform4fv(at('seam'),v.subarray(336,340));gl.uniform4fv(at('scale'),v.subarray(340,344));gl.uniform4fv(at('stretch'),v.subarray(344,348));gl.uniform4fv(at('facts'),v.subarray(348,352))
   gl.uniform1ui(at('id'),new Uint32Array(v.buffer,v.byteOffset+1408,1)[0])
   gl.activeTexture(gl.TEXTURE0+CARVED);gl.bindTexture(gl.TEXTURE_2D_ARRAY,carved)
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,chisel);gl.framebufferTextureLayer(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,carved,0,i);gl.viewport(0,0,FINE,FINE);gl.drawArrays(gl.TRIANGLES,0,3)
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,target);gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
   gl.viewport(...view);gl.colorMask(...mask);set.forEach(k=>gl.enable(k));gl.bindVertexArray(null)
  }
  const SITE=64
  function places(buffer,offset,divisor=1){
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
   for(let k=0;k<4;k++){gl.enableVertexAttribArray(4+k);gl.vertexAttribPointer(4+k,4,gl.FLOAT,false,SITE,offset*SITE+16*k);gl.vertexAttribDivisor(4+k,divisor)}
  }
  function points(i){
   gl.bindBuffer(gl.ARRAY_BUFFER,models[i])
   for(let k=0;k<4;k++)gl.enableVertexAttribArray(k)
   gl.vertexAttribPointer(0,4,gl.SHORT,true,24,0);gl.vertexAttribPointer(1,4,gl.SHORT,true,24,8)
   gl.vertexAttribPointer(2,4,gl.BYTE,true,24,16);gl.vertexAttribPointer(3,4,gl.BYTE,true,24,20)
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,order)
  }
  const stream=gl.createBuffer(),arrays=[]
  function bench(i){
   if(!arrays[i]){arrays[i]=gl.createVertexArray();gl.bindVertexArray(arrays[i]);points(i)}
   gl.bindVertexArray(arrays[i])
  }

  // ------------------------------------------------------ squares of the map
  const stats={rocks:0,near:0,triangles:0,draws:0,squares:0,waiting:0,gather:0}
  const spans_=[0,1,2].map(k=>m.boulderSquare(k)),depth=[560,300,52]
  const squares=new Map(),wanted=[]
  let home=null,lastStamp=null,stamp=0
  const nearest=(q,x,y)=>Math.hypot(Math.max(q.west-x,0,x-q.west-q.wide),Math.max(q.south-y,0,y-q.south-q.wide))
  const drop=q=>{if(q.array)gl.deleteVertexArray(q.array);if(q.buffer)gl.deleteBuffer(q.buffer)}
  function fill(q){
   const n=m.boulderFill(q.layer,q.i,q.j),raw=new Float32Array(m.memory.buffer,m.boulderSites(),16*n),old=q.data,fresh=new Float32Array(16*n)
   // Those seen from farthest come first, so a far square is drawn only so far.
   const order=Array.from({length:n},(_,k)=>k).sort((a,b)=>raw[b*16+13]-raw[a*16+13]||a-b)
   order.forEach((k,i)=>fresh.set(raw.subarray(k*16,k*16+16),i*16))
   q.stamp=lastStamp
   if(old?.length===fresh.length&&old.every((v,k)=>v===fresh[k]))return false
   const data=fresh;q.low=1e9;q.high=-1e9;q.radius=0
   for(let k=0;k<data.length;k+=16){q.low=Math.min(q.low,data[k+2]);q.high=Math.max(q.high,data[k+2]+data[k+4]);q.radius=Math.max(q.radius,data[k+3])}
   drop(q);q.array=q.buffer=null;q.data=data;q.count=n;stamp++
   if(n){q.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,q.buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)}
   return true
  }
  // Keep every square in reach and a border beyond it, the nearest first.
  // Returns whether anything changed that could be on the screen.
  function tend(x,y,far,urgent){
   shape()
   const began=performance.now(),now=m.boulderStamp(),moved=!home||Math.hypot(x-home[0],y-home[1])>10||home[2]!==far
   if(moved){
    home=[x,y,far]
    for(let layer=0;layer<3;layer++){
     const side=spans_[layer],reach=depth[layer]*(layer<2?far:1)+side*.35
     for(let j=Math.floor((y-reach)/side);j<=Math.floor((y+reach)/side);j++)for(let i=Math.floor((x-reach)/side);i<=Math.floor((x+reach)/side);i++){
      const west=i*side,south=j*side
      if(Math.max(west-x,0,x-west-side)**2+Math.max(south-y,0,y-south-side)**2>reach*reach)continue
      const key=layer+','+i+','+j
      if(!squares.has(key))squares.set(key,{layer,i,j,west,south,wide:side,stamp:null,count:0})
     }
    }
    for(const [key,q] of squares)if(nearest(q,x,y)>depth[q.layer]*far+2*q.wide){drop(q);squares.delete(key)}
   }
   if(now!==lastStamp||moved){
    lastStamp=now;wanted.length=0
    for(const q of squares.values())if(q.stamp!==now){q.away=nearest(q,x,y);wanted.push(q)}
    wanted.sort((a,b)=>b.away-a.away)
   }
   let changed=false
   while(wanted.length){
    const q=wanted[wanted.length-1]
    if(!urgent&&q.away>25&&performance.now()-began>1.2)break
    wanted.pop();if(q.stamp!==lastStamp&&fill(q))changed=true
   }
   stats.waiting=wanted.length;stats.squares=squares.size;stats.gather=performance.now()-began
   return changed
  }

  // ---------------------------------------------------------------- drawing
  // Pixels across half a rock at which each level takes over from the coarser.
  const steps=(small?[0,9,34,110,340]:[0,7,20,60,190])
  let detail=1
  const batch=new Float32Array(16*6000)
  // Farther than this a rock is less than a dot on a screen this size.
  const span=u=>Math.min(u.reach,u.pixels/336)
  function lights(u){
   const at=body.at
   gl.useProgram(body.program);gl.bindBufferBase(gl.UNIFORM_BUFFER,SLOT,smallest)
   gl.uniformMatrix3fv(at('axes'),false,u.axes);gl.uniform2fv(at('focal'),u.focal);gl.uniform1f(at('eastRatio'),u.east);gl.uniform1f(at('cameraZ'),u.camera[2])
   gl.uniform3fv(at('sun'),u.sun);gl.uniform3fv(at('ambient'),u.ambient);gl.uniform3fv(at('haze'),u.haze);gl.uniform4fv(at('air'),u.air);gl.uniform2fv(at('handoff'),u.handoff)
   gl.uniform1i(at('fireCount'),u.fires);if(u.fires)gl.uniform4fv(at('hearth[0]'),u.lights,0,16)
   gl.uniform1i(at('sunMaps'),u.shadows.sunUnit);gl.uniform1i(at('lampMaps'),u.shadows.lampUnit)
   gl.uniform4fv(at('sunFrame[0]'),u.shadows.cameraRows);gl.uniform2fv(at('sunTilt[0]'),u.shadows.slopes);gl.uniform1f(at('sunStrength'),u.strength)
   gl.uniform1i(at('barks'),BARK);gl.uniform1i(at('carved'),CARVED);gl.uniform4fv(at('frames[0]'),frames);gl.activeTexture(gl.TEXTURE0+CARVED);gl.bindTexture(gl.TEXTURE_2D_ARRAY,carved)
   gl.uniform1f(at('pixels'),u.pixels);gl.uniform1f(at('scale'),span(u));gl.uniform1i(at('held'),0)
   gl.uniform2f(at('corner'),0,0);gl.uniform2f(at('rimStep'),0,0);gl.uniform4f(at('rimInk'),0,0,0,0)
  }
  const level=l=>gl.uniform3f(body.at('step_'),l,steps[l]*detail,l===LEVELS-1?1e9:steps[l+1]*detail*1.01)
  function draw(u){
   shape();if(uncut.length)carve();lights(u)
   const [x,y,z]=u.camera,b=u.axes,tx=1/u.focal[0],ty=1/u.focal[1],K=u.pixels,far=span(u),at=body.at
   stats.rocks=stats.near=stats.triangles=stats.draws=0
   const seen=(cx,cy,cz,r)=>{const dx=cx*u.east,X=b[0]*dx+b[1]*cy+b[2]*cz,Y=b[3]*dx+b[4]*cy+b[5]*cz,Z=b[6]*dx+b[7]*cy+b[8]*cz;return Z>-r&&Math.abs(X)<Z*tx+r*Math.hypot(1,tx)&&Math.abs(Y)<Z*ty+r*Math.hypot(1,ty)}
   gl.disable(gl.CULL_FACE)
   const first=steps[1]*detail,limit=1.4*K/first,lists=new Map(),row=[]
   for(const q of squares.values()){
    if(!q.count)continue
    q.near=nearest(q,x,y);if(q.near>depth[q.layer]*(q.layer<2?far:1))continue
    // Bound the largest projected rock before walking the sites or sending
    // the square to the GPU. The vertex shader fades to zero at .55 pixels.
    const gap=Math.max(0,z-q.high,q.low-z)
    if(q.radius*K<.54*gap)continue
    if(!seen(q.west+q.wide/2-x,q.south+q.wide/2-y,(q.low+q.high)/2-z,Math.hypot(q.wide*.71+2,(q.high-q.low)/2+2)))continue
    // How many of them can still be seen from here.
    let lo=0,hi=q.count;while(lo<hi){const k=lo+hi>>1;if(q.data[k*16+13]*far>q.near)lo=k+1;else hi=k}
    if(!(q.shown=lo))continue
    row.push(q)
   }
   row.sort((a,b)=>a.near-b.near)
   let count=0
   for(const q of row){
    if(q.near>limit)break
    const d=q.data
    for(let o=0;o<d.length;o+=16){
     const dx=q.west+d[o]-x,dy=q.south+d[o+1]-y,dz=d[o+2]-z,s=d[o+3]*K/Math.max(.3,Math.hypot(dx*u.east,dy,dz))
     if(s<first||count>=6000||!seen(dx,dy,dz,d[o+3]*2))continue
     let l=1;while(l<LEVELS-1&&s>=steps[l+1]*detail)l++
     const key=l*100+d[o+8];let list=lists.get(key);if(!list)lists.set(key,list=[]);list.push(q,o);count++
    }
   }
   stats.near=count
   if(count){
    let n=0;const runs=[]
    for(const [key,l] of [...lists].sort((a,b)=>b[0]-a[0])){
     const from=n;for(let k=0;k<l.length;k+=2){const q=l[k],o=l[k+1];batch.set(q.data.subarray(o,o+16),n*16);batch[n*16]=q.west+q.data[o]-x;batch[n*16+1]=q.south+q.data[o+1]-y;n++}
     runs.push([Math.floor(key/100),key%100,from,n-from])
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,stream);gl.bufferData(gl.ARRAY_BUFFER,batch.subarray(0,n*16),gl.STREAM_DRAW)
    for(const [l,s,from,n] of runs){
     bench(s);places(stream,from);gl.uniform1f(at('shape'),s);gl.uniform3f(at('step_'),l,steps[l]*detail,1e9)
     const size=spans[l+1]-spans[l];gl.drawElementsInstanced(gl.TRIANGLES,size,gl.UNSIGNED_SHORT,spans[l]*2,n)
     stats.triangles+=size/3*n;stats.draws++
    }
   }
   // Everything smaller than a few pixels, straight from its square.
   gl.uniform3f(at('step_'),0,0,first);gl.uniform1f(at('shape'),-1);gl.bindBufferBase(gl.UNIFORM_BUFFER,SLOT,smallest)
   for(const q of row){
    gl.uniform2f(at('corner'),q.west-x,q.south-y)
    if(!q.array){q.array=gl.createVertexArray();gl.bindVertexArray(q.array);points(0);places(q.buffer,0)}
    gl.bindVertexArray(q.array);gl.drawElementsInstanced(gl.TRIANGLES,60,gl.UNSIGNED_SHORT,0,q.shown);stats.draws++
    stats.rocks+=q.shown
   }
   const goal=stats.triangles>(small?90000:360000)?Math.min(2.5,detail*Math.sqrt(stats.triangles/(small?90000:360000))):1
   detail+=(goal-detail)*.06;gl.bindVertexArray(null)
  }
  // Rocks in somebody's arms, in the air or set down, in the pose they have.
  const bare=16|34<<5|14<<11 // the earth it was lifted from has rubbed off
  function one(o,c,u,l,copies=1){
   const at=body.at,site=[c[o],c[o+1],c[o+2]+u.camera[2],c[o+3],c[o+7],0,0,0,c[o+11],c[o+16],c[o+17],0,c[o+18],1e6,c[o+15],bare]
   bench(c[o+11]);gl.bindBuffer(gl.ARRAY_BUFFER,stream);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(site),gl.STREAM_DRAW);places(stream,0,copies)
   gl.uniform1i(at('held'),1);gl.uniform1f(at('shape'),c[o+11])
   gl.uniformMatrix3fv(at('hold'),false,[c[o+4],c[o+5],c[o+6],c[o+8],c[o+9],c[o+10],c[o+12],c[o+13],c[o+14]])
   gl.uniform3f(at('step_'),l,steps[l],1e9);gl.drawElementsInstanced(gl.TRIANGLES,spans[l+1]-spans[l],gl.UNSIGNED_SHORT,spans[l]*2,copies)
  }
  const poses=()=>new Float32Array(m.memory.buffer,m.boulderHeld(),20*m.boulderHands())
  const levelAt=(s)=>{let l=1;while(l<LEVELS-1&&s>=steps[l+1])l++;return l}
  const heldLevel=(c,o,u)=>levelAt(c[o+3]*u.pixels/Math.max(.3,Math.hypot(c[o],c[o+1],c[o+2])))
  function drawHeld(u){
   const n=m.boulderHands();if(!n)return false
   shape();lights(u);const c=poses()
   for(let o=0;o<n*20;o+=20)one(o,c,u,heldLevel(c,o,u))
   gl.bindVertexArray(null);return true
  }
  function outline(u,w,h,unit){
   const [x,y]=u.camera,at=m.boulderTarget(),n=m.boulderHands(),c=poses(),list=[]
   for(let o=0;o<n*20;o+=20)if(c[o+19])list.push(['held',o])
   if(!list.length&&at){
    const [tx,ty]=new Float32Array(m.memory.buffer,at,2)
    for(const q of squares.values())if(q.count&&q.layer<2&&nearest(q,tx,ty)<=2)for(let o=0;o<q.data.length;o+=16)if(!(q.data[o+15]>=65536)&&Math.hypot(q.west+q.data[o]-tx,q.south+q.data[o+1]-ty)<.05)list.push(['rock',q,o])
   }
   if(!list.length)return false
   lights(u)
   const pass=(ink,step,copies)=>{
    gl.uniform4f(body.at('rimInk'),...ink);gl.uniform2f(body.at('rimStep'),step/w,step/h)
    for(const [kind,a,o] of list){
     if(kind==='held'){one(a,c,u,heldLevel(c,a,u),copies);continue}
     const site=a.data.slice(o,o+16);site[0]+=a.west-x;site[1]+=a.south-y
     const s=site[3]*u.pixels/Math.max(.3,Math.hypot(site[0],site[1],site[2]-u.camera[2])),l=levelAt(s)
     bench(site[8]);gl.bindBuffer(gl.ARRAY_BUFFER,stream);gl.bufferData(gl.ARRAY_BUFFER,site,gl.STREAM_DRAW);places(stream,0,copies)
     gl.uniform1i(body.at('held'),0);gl.uniform1f(body.at('shape'),site[8]);gl.uniform3f(body.at('step_'),l,steps[l]*detail,1e9)
     gl.drawElementsInstanced(gl.TRIANGLES,spans[l+1]-spans[l],gl.UNSIGNED_SHORT,spans[l]*2,copies)
    }
   }
   gl.enable(gl.STENCIL_TEST);gl.clear(gl.STENCIL_BUFFER_BIT);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
   gl.stencilFunc(gl.EQUAL,0,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.INCR)
   pass([.42,.96,.85,.05],0,1);pass([.62,1,.91,.88],2.8*unit,8);pass([.01,.13,.16,.42],4.6*unit,8)
   gl.disable(gl.BLEND);gl.disable(gl.STENCIL_TEST);gl.depthMask(true);gl.uniform4f(body.at('rimInk'),0,0,0,0);gl.bindVertexArray(null)
   return true
  }
  m.boulderOn(1)
  return globalThis.boulders={draw,drawHeld,outline,tend,stats,squares}
 }
 return {attach,layers:KINDS,first:FIRST,ink:ink('crowns')}
})()
