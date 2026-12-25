// The tools in a player's hands, and the hands of the first-person view, drawn
// by the graphics card. The engine sculpts every tool (source/toolkit.h) and
// says each frame where one is held; the hand is the finer copy that God mode
// uses too (public/divine.js), bent by the bones of the engine's own hand.
// This file gives them their matter: grain in the wood, hammer marks and a
// honed edge on the steel, the turns of a leather wrap, pores in the skin.
globalThis.tools=(()=>{
 const noise=`
   float toolHash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
   float toolNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(toolHash(i),toolHash(i+vec3(1,0,0)),f.x),mix(toolHash(i+vec3(0,1,0)),toolHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(toolHash(i+vec3(0,0,1)),toolHash(i+vec3(1,0,1)),f.x),mix(toolHash(i+vec3(0,1,1)),toolHash(i+1.),f.x),f.y),f.z);}
   // Fine marks fade before they are smaller than a pixel.
   float toolFine(vec3 p,vec3 k){vec3 q=p*k,w=fwidth(q);return (toolNoise(q)-.5)*(1.-smoothstep(.35,.9,max(w.x,max(w.y,w.z))));}
   // Lean the normal by a height in metres, given where the surface is.
   vec3 toolBump(vec3 at,vec3 n,float high){
    vec3 a=dFdx(at),b=dFdy(at),r=cross(b,n),s=cross(n,a);float det=dot(a,r);
    vec3 g=sign(det)*(dFdx(high)*r+dFdy(high)*s);
    return normalize(abs(det)*n-g);
   }
   // The same for grain so fine that neighbouring pixels disagree: the slope
   // is known on the part itself, and the part says how it lies in the world.
   vec3 toolGrain(vec3 at,vec3 own,vec3 n,vec3 slope){
    vec3 u=dFdx(at),v=dFdy(at);float p=dot(slope,dFdx(own)),q=dot(slope,dFdy(own)),aa=dot(u,u),bb=dot(v,v),ab=dot(u,v),det=aa*bb-ab*ab;
    if(det<1e-24)return n;
    vec3 g=(u*(p*bb-q*ab)+v*(q*aa-p*ab))/det;float steep=length(g);
    return normalize(n-g*min(1.,1.2/max(steep,.001)));
   }
   vec3 toolSlope(vec3 q,float k){float e=.35,a=toolNoise(q);return k*(vec3(toolNoise(q+vec3(e,0,0)),toolNoise(q+vec3(0,e,0)),toolNoise(q+vec3(0,0,e)))-a)/e;}
   float toolSeen(vec3 p,float k){vec3 w=fwidth(p)*k;return 1.-smoothstep(.3,.9,max(w.x,max(w.y,w.z)));}`
 // The land's own shade is deep blue. Close to the eye that turns skin purple
 // and steel to plastic, so what is held keeps more of its colour.
 const calm=`
   vec3 toolShade(vec3 c){return mix(c,vec3(dot(c,vec3(.3333)))*vec3(1.03,1.,.96),.62);}
   vec3 toolDim(float shadow){return 1.-vec3(.47,.44,.38)*shadow;}`
 // Skin and sleeve. `rest` is a point of the open hand in centimetres. God mode
 // draws its hands with the same lines until its own light takes over.
 const skin=`${noise}${calm}
   vec3 handInk(int kind,vec3 rest,vec3 at,vec3 detail,float shade,vec3 look[8],inout vec3 n,out float gloss,out float soft){
    vec3 col;gloss=.0;soft=0.;
    if(kind==0){
     float nail=smoothstep(.46,.54,detail.y),palm=detail.z;
     col=mix(mix(mix(look[0],look[3],palm),look[1],detail.x),look[2],nail);
     col*=vec3(.95,.885,.85);
     // Blood shows in patches, a little more towards the fingertips.
     float patch_=toolNoise(rest*.55+3.)*.6+toolNoise(rest*1.7)*.4-.5,tan_=toolNoise(rest*.21+9.)-.5;
     vec3 warm=mix(vec3(1.),vec3(1.04,.93,.90),clamp(.5+patch_*1.6,0.,1.));
     col*=mix(vec3(1.),warm*(1.+.10*tan_),1.-nail);
     // Pores and the small diamonds between them, deeper creases in the palm.
     float weave=toolFine(rest,vec3(13.,9.,13.))+.6*toolFine(rest,vec3(27.,21.,27.));
     float crease=smoothstep(.10,.0,abs(toolNoise(vec3(rest.x*1.3,rest.y*.55,rest.z*1.3)+17.)-.5))*palm;
     n=toolBump(at,n,-.00014*crease*(1.-nail));
     vec3 slope=toolSlope(rest*vec3(13.,9.,13.),.11)*toolSeen(rest,13.)+toolSlope(rest*vec3(27.,21.,27.),.08)*toolSeen(rest,27.);
     n=toolGrain(at*100.,rest,n,slope*(1.-nail));
     col*=1.+(1.-nail)*(.10*weave-.10*crease);
     // Light passes through skin, so a fold is warm before it is dark.
     col*=mix(vec3(.72,.46,.40),vec3(1.),shade);
     gloss=mix(.16+.10*toolNoise(rest*2.3),.75,nail);soft=1.-nail;
    }else{
     col=look[3+kind];
     // Woven cloth, with the seams the outfit gives it.
     vec2 q=vec2(atan(rest.x,rest.z)*7.639437,rest.y*2.6)*4.;vec2 w=vec2(length(fwidth(rest.xz))*30.6/max(1.,length(rest.xz)),fwidth(q.y));float seen=1.-smoothstep(.3,.9,max(w.x,w.y));
     float thread=(sin(q.x*3.1416+3.1416*floor(q.y))*.5+.5)*seen,fold=toolNoise(vec3(rest.x*.32,rest.y*.22+.3*rest.x,rest.z*.32))-.5;
     n=toolBump(at,n,.00012*thread+.0045*fold);col*=.86+.10*thread+.07*fold;col*=.45+.55*shade;gloss=.05;
    }
    return col;
   }
   // The engine's light on skin, reddened where it fades, with a soft shine.
   vec3 handLight(vec3 col,vec3 n,vec3 view,vec3 sun,vec3 up,vec3 fall[3],float shadow,float gloss,float soft,float shade){
    float face=dot(n,sun),lift=dot(n,up),k=clamp(face*.78+.2+lift*.18,0.,1.);
    vec3 bleed=soft*vec3(.075,.012,.0)*smoothstep(-.35,.05,face)*smoothstep(.55,.1,face);
    vec3 dim=toolDim(shadow);
    vec3 light=(col*(toolShade(fall[1])+fall[2]*(k*mix(.72,1.,shade)+bleed)))*dim+fall[0];
    vec3 h=normalize(sun+view);float nh=max(dot(n,h),0.),rim=pow(1.-max(dot(n,view),0.),4.);
    float shine=pow(nh,mix(14.,90.,gloss))*(.10+.75*gloss)*clamp(face*3.+.2,0.,1.)*(1.-shadow);
    return light+shade*(shine*fall[2]*vec3(.55,.52,.46)+rim*fall[1]*(.05+.35*gloss*max(0.,lift+.4)));
   }`
 const lighting=`
   uniform vec3 fall[3];             // what a colour has at least, keeps in shade and gains in light
   vec3 toolSky(vec3 r,float rough){
    vec3 low=vec3(.19,.18,.145),high=haze*vec3(.62,.72,.86),even=mix(low,haze,.62);
    float w=.05+.8*rough;vec3 c=mix(mix(low*.75,haze*.62,smoothstep(-1.,.05,r.z)),haze,smoothstep(-w,w,r.z));c=mix(c,high,smoothstep(0.,.9,r.z)*(1.-.5*rough));c*=1.+.35*(1.-rough)*exp(-60.*(r.z-.12)*(r.z-.12));
    // Trees, clouds and hills all around break a mirror up.
    c*=mix(1.,.62+.76*toolNoise(r*vec3(3.1,3.1,1.7)+5.),1.-.7*rough);
    return mix(c,even,rough*rough*.8);
   }`

 function attach(gl,m,compile){
  if(!m.toolChip||!globalThis.treeline||!globalThis.shadowMaps)return null
  const make=(vertex,fragment)=>{
   const p=gl.createProgram();compile(gl.VERTEX_SHADER,vertex,p);compile(gl.FRAGMENT_SHADER,fragment,p);gl.linkProgram(p)
   if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
   const at={};return {program:p,at:k=>k in at?at[k]:at[k]=gl.getUniformLocation(p,k)}
  }
  const shared=`${shadowMaps.shader}${treeline.lighting}`
  // A point in the axes of the camera goes to the screen like all others.
  const place=`
   uniform mat3 axes;uniform vec2 focal;uniform float lens;
   vec4 screen(vec3 v){return vec4(v.xy*lens*focal,.1-v.z,v.z);}`
  const body=make(`
   layout(location=0) in vec3 pos;layout(location=1) in vec4 facing;layout(location=2) in vec4 paint;
   layout(location=3) in vec4 rest;layout(location=4) in uvec4 kind;
   uniform vec3 X,Y,Z,at_,dyes[2];
   ${shared}${place}
   out vec3 ray,normal_,own_,glow_,col_;out vec2 mist_;out float ao_,wear_;flat out int matter_;flat out float part_;
   void main(){
    vec3 v=X*pos.x+Y*pos.y+Z*pos.z+at_;ray=axes*v;gl_Position=screen(v);
    normal_=axes*(X*facing.x/dot(X,X)+Y*facing.y/dot(Y,Y)+Z*facing.z/dot(Z,Z));
    int dye=int(kind.x)>>4;matter_=int(kind.x)&15;part_=float(kind.y);
    col_=dye>0?dyes[dye-1]:paint.rgb;wear_=paint.a;ao_=facing.w;own_=rest.xyz*2.;
    glow_=fires(ray);mist_=mist(ray);
   }`,`
   precision highp int;
   in vec3 ray,normal_,own_,glow_,col_;in vec2 mist_;in float ao_,wear_;flat in int matter_;flat in float part_;
   ${shared}${noise}${lighting}${calm}
   uniform float haste;
   uniform vec4 metal_;              // the grade of the player's own tool: colour, and how much of it shows
   uniform vec2 care_;               // cut stone instead of metal, and how worn it is
   out vec4 pixel;
   void main(){
    vec3 n=normalize(normal_),v=normalize(-ray),col=col_,p=own_;
    float rough=.5,metal=0.,high=0.,glint=.04,ao=ao_;
    vec3 seed=vec3(part_*3.7,part_*1.9,0.),slope=vec3(0.);
    if(matter_==1){
     // Long fibres with year rings: the shaft was split from beside the heart.
     vec3 q=p+seed*.1;float wander=toolNoise(vec3(q.xy*24.,q.z*3.1))-.5;
     float ring=length(q.xy*vec2(1.,.55)+vec2(.021,.034)+.010*wander)*260.;
     float year=fract(ring),late=smoothstep(.35,.92,year)*(1.-smoothstep(.92,1.,year));
     float even=1.-smoothstep(.3,.8,fwidth(ring));late=mix(.36,late,even);
     float fibre=toolFine(q,vec3(620.,620.,16.)),pore=smoothstep(.70,.86,toolNoise(q*vec3(900.,900.,48.)))*(1.-smoothstep(.3,.9,max(fwidth(q.x),fwidth(q.y))*900.));
     float figure=toolNoise(vec3(q.xy*30.,q.z*7.));
     col*=mix(vec3(1.13,1.10,1.02),vec3(.66,.55,.45),late*.62)*(.88+.26*figure)*(1.+.34*fibre);
     col=mix(col,col*vec3(.42,.36,.32),pore*.7);
     // Hands leave it dark and smooth, knocks leave it pale.
     col=mix(col,vec3(dot(col,vec3(.3,.55,.15)))*vec3(1.28,1.10,.86),.45*wear_);
     high=-.00012*late*even;slope=toolSlope(q*vec3(620.,620.,16.),.10)*vec3(1.,1.,.03)*toolSeen(p.xyx,620.);rough=mix(.42,.62,fibre+.5);glint=.045;
    }else if(matter_==2){
     // Ground and honed. The lines run the way the stone did.
     float line=toolFine(p+seed,vec3(130.,130.,1500.))+.5*toolFine(p+seed,vec3(60.,60.,3400.));
     float cloud=toolNoise(p*38.+seed),nick=smoothstep(.86,.96,toolNoise(p*150.+seed));
     col*=.90+.16*cloud+.22*line;col=mix(col,vec3(.98),.30*wear_);col*=1.-.30*nick*(1.-wear_*.5);
     slope=toolSlope(vec3(p.xy*130.,p.z*1500.)+seed,.07)*vec3(.1,.1,1.)*toolSeen(p.zzz,1500.);rough=mix(.34,.17,wear_)+.10*cloud+.10*nick;metal=1.;
    }else if(matter_==8){
     // From the forge: shallow hammer marks under dark scale, worn bright on
     // the corners.
     float dent=toolNoise(p*92.+seed)*.65+toolNoise(p*41.+seed)*.9,scale_=toolNoise(p*330.+seed),grit=toolFine(p,vec3(900.));
     float rubbed=smoothstep(.42,.86,wear_+.34*(scale_-.5)+.16*(dent-.8));
     col=mix(col*(.72+.36*scale_+.10*dent),mix(vec3(.60,.63,.65),col*1.7,.35),rubbed);
     float rust=smoothstep(.66,.84,toolNoise(p*58.+seed+4.))*(1.-rubbed)*smoothstep(.45,.70,scale_);
     col=mix(col,vec3(.33,.20,.13),.42*rust);
     slope=toolSlope(p*92.+seed,.055)+toolSlope(p*41.+seed,.05)+toolSlope(p*330.+seed,.10)*toolSeen(p,330.);rough=mix(.52,.28,rubbed)+.22*rust+.08*(scale_-.5);metal=mix(.62,1.,rubbed)-.5*rust;
    }else if(matter_==3){
     // One strip wound around, each turn over the edge of the last.
     float turn=atan(p.y,p.x)/6.2831853,t=p.z*62.+turn,band=fract(t);
     float w=fwidth(p.z)*62.,lap=smoothstep(0.,.10+w,band)*(1.-smoothstep(.90-w,1.,band));
     float hide=toolFine(p+seed,vec3(420.))+.6*toolFine(p+seed,vec3(900.)),stain=toolNoise(p*47.+seed);
     col*=(.55+.45*lap)*(.80+.36*stain)*(1.+.40*hide);
     high=.00055*lap*(.7+.3*band);slope=toolSlope(p*420.+seed,.22)*toolSeen(p,420.);rough=.50+.16*stain;glint=.05;ao*=.62+.38*lap;
     col+=.05*smoothstep(.62,.9,band)*lap*vec3(.9,.6,.4);
    }else if(matter_==4){
     float line=toolFine(p+seed,vec3(120.,120.,1300.)),cloud=toolNoise(p*52.+seed),spot=toolNoise(p*170.+seed);
     col=mix(col*vec3(.66,.60,.52),col*1.10,clamp(.35+.6*cloud+.55*wear_,0.,1.))*(1.+.16*line);
     slope=toolSlope(vec3(p.xy*120.,p.z*1300.)+seed,.05)*vec3(.1,.1,1.)*toolSeen(p.zzz,1300.);rough=mix(.40,.20,clamp(cloud*.6+wear_,0.,1.))+.10*spot;metal=1.;
    }else if(matter_==5){
     float stipple=toolFine(p,vec3(620.));col*=1.+.20*stipple;slope=toolSlope(p*620.,.18)*toolSeen(p,620.);rough=.56;glint=.045;
     col=mix(col,col*1.5+.03,.35*wear_);
    }else if(matter_==6){
     float pulse=.86+.14*sin(p.z*46.-haste*6.);
     pixel=finish(col*(.92+.45*pow(max(dot(n,v),0.),1.5))*pulse+vec3(.16)*pow(max(dot(n,v),0.),3.),mist_);return;
    }else if(matter_==7){
     rough=.06;glint=.10;col*=.30+.35*max(dot(n,v),0.);col+=.55*col_*pow(1.-max(dot(n,v),0.),2.);
    }else if(matter_==9){
     // Zinc freezes in flowers, each turned its own way.
     vec3 q=vec3(p.xy*46.,p.z*46.),i=floor(q);float near=9.,tone=0.;
     for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 o=i+vec3(a,b,c);float h=toolHash(o),d=length(o+.15+.7*vec3(h,toolHash(o+7.),toolHash(o+13.))-q);if(d<near){near=d;tone=toolHash(o+29.);}}
     float dull=toolNoise(p*24.+seed);
     col*=.80+.22*tone+.14*dull;col=mix(col,vec3(.90,.92,.94),.35*wear_);
     slope=toolSlope(p*34.+seed,.06);rough=.34+.16*tone+.10*dull;metal=.8;
    }else if(matter_==10){
     float turn=atan(p.y,p.x)*3.,strand=sin(p.z*1500.+turn*2.),w=fwidth(p.z)*1500.;strand*=1.-smoothstep(1.,3.,w);
     float lint=toolNoise(p*340.+seed);col*=.82+.16*strand+.26*lint;high=.00022*strand;slope=toolSlope(p*340.+seed,.25)*toolSeen(p,340.);rough=.85;glint=.02;
    }else if(matter_==11){
     high=.0010*sin(p.x*31.+haste*2.6)*sin(p.y*27.-haste*2.1);rough=.05;glint=.06;col*=.62;
    }else{
     // Paint over metal, rubbed off where it is handled.
     float chip=toolNoise(p*150.+seed),dust=toolNoise(p*31.+seed),grit=toolFine(p,vec3(700.));
     float bare=smoothstep(.60,.72,wear_+.42*(chip-.5));
     col*=.92+.14*dust+.10*grit;col=mix(col,vec3(.62,.65,.67),bare);slope=toolSlope(p*700.,.05)*toolSeen(p,700.);rough=mix(.36,.27,bare)+.10*dust;metal=.85*bare;glint=.05;
    }
    if(matter_==8||matter_==2){
     // A better grade is another metal, or a gem with flat faces.
     float light_=dot(col,vec3(.3,.55,.15));
     col=mix(col,metal_.rgb*(matter_==2?.62+.75*light_:.50+1.15*light_),metal_.a);
     rough=mix(rough,rough*.8,metal_.a);
     if(care_.x>.5){
      vec3 side=normalize(cross(dFdx(ray),dFdy(ray)));if(dot(side,v)<0.)side=-side;
      vec3 q=p*38.+seed,i=floor(q),cell=i;float near=9.;
      for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 o=i+vec3(a,b,c);float d=length(o+vec3(toolHash(o),toolHash(o+7.),toolHash(o+13.))-q);if(d<near){near=d;cell=o;}}
      vec3 turn_=vec3(toolHash(cell+2.),toolHash(cell+3.),toolHash(cell+9.))-.5;
      n=normalize(side+.55*turn_);slope=vec3(0.);high=0.;rough=.09;metal=.25;glint=.17;
      float deep=pow(1.-max(dot(n,v),0.),2.);col=metal_.rgb*mix(vec3(.42,.55,.66),vec3(1.12),toolHash(cell+17.))+.30*deep;
     }
     // Wear: dull, scratched and chipped, and what can rust does.
     if(care_.y>0.){
      float w=care_.y,spot=toolNoise(p*61.+seed+2.),fine_=toolNoise(p*240.+seed),mark=toolFine(p+seed,vec3(90.,90.,900.));
      float eaten=smoothstep(1.02-.62*w,1.12-.52*w,spot*.75+fine_*.35)*(1.-.75*care_.x);
      vec3 crust=mix(vec3(.36,.19,.10),vec3(.25,.42,.35),metal_.a*step(metal_.b,metal_.r*.5));
      col=mix(col,crust*(.7+.6*fine_),eaten);col*=1.-w*(.22+.30*mark);
      rough=mix(rough,.62,w*mix(.55,1.,eaten));metal*=1.-.8*eaten;slope+=toolSlope(p*240.+seed,.16*w)*toolSeen(p,240.);
     }
    }
    n=toolBump(ray,n,high);if(dot(slope,slope)>0.)n=toolGrain(ray,p,n,slope);if(dot(n,v)<0.)n=normalize(n-v*dot(n,v)*1.02);
    float shadow=sunStrength>0.?sunStrength*sunShade(ray+n*.02,vec2(0.)):0.;
    float face=dot(n,sun),k=clamp(face*.78+.2+n.z*.18,0.,1.),nv=max(dot(n,v),.02);
    vec3 dim=toolDim(shadow),still_=toolShade(fall[1]);
    vec3 plain=(col*(still_*mix(.45,1.,ao)+fall[2]*k*mix(.7,1.,ao))+fall[0])*dim;
    // Metal has no colour of its own but that of what it mirrors.
    vec3 h=normalize(sun+v),r=reflect(-v,n),f0=mix(vec3(glint),col,metal);
    float a=rough*rough,nh=max(dot(n,h),0.),d=nh*nh*(a*a-1.)+1.,spread=a*a/(3.1416*d*d);
    vec3 fresnel=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);
    vec3 shine=fresnel*(spread*.25/max(.12,mix(nv,1.,a)))*max(face,0.)*min(fall[2]*2.2,2.6)*(1.-shadow);
    vec3 room=toolSky(r,rough)*fresnel*mix(.35,1.,ao)*(1.-.52*shadow)*(still_+fall[2]*.45)*1.12;
    vec3 light=(mix(plain,plain*.24,metal)+min(shine,vec3(2.2))*ao+room)*ambient+col*glow_*(1.+.8*metal);
    pixel=finish(light,mist_);
   }`)
  // ------------------------------------------------------------- the hands
  const hand=make(`
   layout(location=0) in vec4 a;layout(location=1) in vec4 n;layout(location=3) in vec4 mask;layout(location=4) in uvec4 bone;layout(location=5) in vec4 weight;
   uniform mat4 bones[17];uniform vec4 pivots[16];
   ${shared}${place}
   out vec3 ray,normal_,rest_,detail_,glow_;out vec2 mist_;out float shade_;flat out int kind_;
   void main(){
    vec3 rest=a.xyz*.002;rest_=rest;kind_=int(a.w);
    mat4 q=bones[bone.x]*weight.x+bones[bone.y]*weight.y+bones[bone.z]*weight.z+bones[bone.w]*weight.w;
    vec3 at=(q*vec4(rest,1.)).xyz,way=mat3(q)*n.xyz;
    // Mixing two bones pulls the skin in at a bend. Keep its distance from the joint.
    vec3 joint=pivots[int(mask.w*255.+.5)].xyz,centre=(q*vec4(joint,1.)).xyz,arm=at-centre;
    if(kind_==0)at=centre+arm*(length(rest-joint)/max(.001,length(arm)));
    vec3 v=vec3(at.xy,-at.z)*.01;ray=axes*v;normal_=axes*vec3(way.xy,-way.z);
    detail_=mask.xyz;shade_=n.w;gl_Position=screen(v);glow_=fires(ray);mist_=mist(ray);
   }`,`
   precision highp int;
   in vec3 ray,normal_,rest_,detail_,glow_;in vec2 mist_;in float shade_;flat in int kind_;
   uniform vec3 look[8];
   ${shared}${skin}${lighting}
   out vec4 pixel;
   void main(){
    vec3 n=normalize(normal_),v=normalize(-ray);float gloss,soft;
    vec3 col=handInk(kind_,rest_,ray,detail_,shade_,look,n,gloss,soft);
    if(dot(n,v)<0.)n=normalize(n-v*dot(n,v)*1.02);
    float shadow=sunStrength>0.?sunStrength*sunShade(ray+n*.02,vec2(0.)):0.;
    pixel=finish(handLight(col,n,v,sun,vec3(0.,0.,1.),fall,shadow,gloss,soft,shade_)*ambient+col*glow_,mist_);
   }`)

  // -------------------------------------------------------------- the models
  const models=[],SIZE=32
  // Thirty-two bytes a corner: place, normal and hollow, colour and wear, where
  // it sits on its part, and what it is made of.
  function model(id){
   if(models[id])return models[id]
   const [n,corners]=new Int32Array(m.memory.buffer,m.toolModel(id),2),from=new Float32Array(m.memory.buffer,m.toolPoints(),16*n)
   const raw=new ArrayBuffer(n*SIZE),f=new Float32Array(raw),i8=new Int8Array(raw),u8=new Uint8Array(raw),i16=new Int16Array(raw)
   const byte=v=>Math.round(Math.max(0,Math.min(1,v))*255)
   for(let i=0;i<n;i++){
    const o=i*16,b=i*SIZE
    for(let k=0;k<3;k++){f[i*8+k]=from[o+k];i8[b+12+k]=Math.round(from[o+4+k]*127);u8[b+16+k]=byte(from[o+8+k]/255);i16[i*16+10+k]=Math.round(Math.max(-1,Math.min(1,from[o+12+k]/2))*32767)}
    i8[b+15]=Math.round(from[o+3]*127);u8[b+19]=byte(from[o+11]);u8[b+28]=from[o+7];u8[b+29]=from[o+15]
   }
   const array=gl.createVertexArray();gl.bindVertexArray(array)
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,raw,gl.STATIC_DRAW)
   for(let k=0;k<5;k++)gl.enableVertexAttribArray(k)
   gl.vertexAttribPointer(0,3,gl.FLOAT,false,SIZE,0);gl.vertexAttribPointer(1,4,gl.BYTE,true,SIZE,12);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,SIZE,16)
   gl.vertexAttribPointer(3,4,gl.SHORT,true,SIZE,20);gl.vertexAttribIPointer(4,4,gl.UNSIGNED_BYTE,SIZE,28)
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(m.memory.buffer,m.toolFaces(),corners).slice(),gl.STATIC_DRAW)
   gl.bindVertexArray(null)
   return models[id]={array,corners}
  }
  let palm=null,asked=false
  function lend(){
   const mesh=globalThis.divine?.mesh;if(!mesh?.joints)return null
   const array=gl.createVertexArray();gl.bindVertexArray(array)
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW)
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW)
   for(const i of [0,1,3,4,5])gl.enableVertexAttribArray(i)
   gl.vertexAttribPointer(0,4,gl.SHORT,false,28,0);gl.vertexAttribPointer(1,4,gl.BYTE,true,28,8);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,true,28,16)
   gl.vertexAttribIPointer(4,4,gl.UNSIGNED_BYTE,28,20);gl.vertexAttribPointer(5,4,gl.UNSIGNED_BYTE,true,28,24)
   gl.bindVertexArray(null)
   return {array,count:mesh.count,pivots:new Float32Array([0,0,0,0,...mesh.joints.flatMap(j=>[...j.at,0])])}
  }
  // ---------------------------------------------------------------- drawing
  function lights(q,u){
   const at=q.at
   gl.useProgram(q.program)
   gl.uniformMatrix3fv(at('axes'),false,u.axes);gl.uniform2fv(at('focal'),u.focal)
   gl.uniform3fv(at('sun'),u.sun);gl.uniform3fv(at('ambient'),u.ambient);gl.uniform3fv(at('haze'),u.haze);gl.uniform4fv(at('air'),u.air);gl.uniform2fv(at('handoff'),u.handoff)
   gl.uniform1i(at('fireCount'),u.fires);if(u.fires)gl.uniform4fv(at('hearth[0]'),u.lights,0,16)
   gl.uniform1i(at('sunMaps'),u.shadows.sunUnit);gl.uniform1i(at('lampMaps'),u.shadows.lampUnit)
   gl.uniform4fv(at('sunFrame[0]'),u.shadows.cameraRows);gl.uniform2fv(at('sunTilt[0]'),u.shadows.slopes);gl.uniform1f(at('sunStrength'),u.strength)
  }
  const stats={tools:0,hands:0}
  // How dark the hands stand in shadow, read back once when God mode takes
  // them over on its own layer, which has no shadow maps.
  let latest=null,meter=null
  function shade(){
   const u=latest;if(!u||gl.isContextLost())return null
   if(!(u.strength>0))return {shadow:0,ambient:Array.from(u.ambient)}
   const kept=[gl.FRAMEBUFFER_BINDING,gl.CURRENT_PROGRAM,gl.VERTEX_ARRAY_BINDING,gl.VIEWPORT,gl.TEXTURE_BINDING_2D,gl.COLOR_WRITEMASK].map(k=>gl.getParameter(k)),flags=[gl.SCISSOR_TEST,gl.DEPTH_TEST,gl.BLEND,gl.CULL_FACE].map(k=>[k,gl.isEnabled(k)])
   if(!meter){
    const probe=make(`uniform mat3 axes;out vec3 ray;void main(){gl_PointSize=1.;gl_Position=vec4(0.,0.,0.,1.);ray=axes*vec3(.08,-.22,.45);}`,`in vec3 ray;${shared}out vec4 pixel;void main(){pixel=vec4(sunStrength*sunShade(ray,vec2(0.)));}`)
    meter={probe,array:gl.createVertexArray(),frame:gl.createFramebuffer(),image:gl.createTexture()}
    gl.bindTexture(gl.TEXTURE_2D,meter.image);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,1,1)
    gl.bindFramebuffer(gl.FRAMEBUFFER,meter.frame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,meter.image,0)
   }
   gl.bindFramebuffer(gl.FRAMEBUFFER,meter.frame);gl.viewport(0,0,1,1);for(const [k] of flags)gl.disable(k);gl.colorMask(true,true,true,true)
   lights(meter.probe,u);gl.bindVertexArray(meter.array);gl.drawArrays(gl.POINTS,0,1)
   const seen=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,seen)
   gl.bindFramebuffer(gl.FRAMEBUFFER,kept[0]);gl.useProgram(kept[1]);gl.bindVertexArray(kept[2]);gl.viewport(...kept[3]);gl.bindTexture(gl.TEXTURE_2D,kept[4]);gl.colorMask(...kept[5])
   for(const [k,on] of flags)if(on)gl.enable(k)
   return {shadow:seen[0]/255,ambient:Array.from(u.ambient)}
  }
  globalThis.tools.shade=shade
  // Grade and wear show on the player's own tools, by the numbers of the models
  // in source/toolkit.h. Friends keep the plain ones: nobody sends theirs.
  const graded={0:'axe',1:'axe',2:'pick',6:'sword',7:'sword',18:'sword'}
  let looks={}
  // Seen from behind, the player holds the graded tool nearest to the camera.
  function ownTool(q){
   looks={}
   let best=-1,least=64
   for(let o=0;o<q.length;o+=24){
    const tool=graded[q[o+3]];if(!tool)continue
    looks[q[o+3]]??=globalThis.toolCare?.look(tool)||null
    const d=q[o+12]**2+q[o+13]**2+q[o+14]**2
    if(!q[o+7]&&d<least){least=d;best=o}
   }
   return typeof s!=='undefined'&&s.third?best:-1
  }
  // What the engine posed this frame. Returns whether another program ran.
  function draw(u){
   const n=m.toolPosed(),palms=new Float32Array(m.memory.buffer,m.toolPalms(),2*276)
   stats.tools=n;stats.hands=palms[0]+palms[276]
   if(!n&&!stats.hands)return false
   latest=stats.hands?u:null
   const own=new Float32Array(m.memory.buffer,m.heldHands(),36),fall=own.slice(3,12)
   gl.disable(gl.CULL_FACE)
   const range=near=>near?gl.depthRange(.9,1):gl.depthRange(0,1)
   if(n){
    lights(body,u);const at=body.at,q=new Float32Array(m.memory.buffer,m.toolPoses(),24*n)
    gl.uniform3fv(at('fall[0]'),fall);gl.uniform1f(at('haste'),u.clock||0)
    const mine=ownTool(q)
    for(let o=0;o<q.length;o+=24){
     const {array,corners}=model(q[o+3]);gl.bindVertexArray(array);range(q[o+7])
     gl.uniform3f(at('X'),q[o],q[o+1],q[o+2]);gl.uniform3f(at('Y'),q[o+4],q[o+5],q[o+6]);gl.uniform3f(at('Z'),q[o+8],q[o+9],q[o+10]);gl.uniform1f(at('lens'),q[o+11])
     const kept=q[o+7]||o===mine?looks[q[o+3]]:null
     gl.uniform4f(at('metal_'),...(kept?.colour||[0,0,0]),kept?.tint||0);gl.uniform2f(at('care_'),kept?.gem||0,kept?.worn||0)
     gl.uniform3f(at('at_'),q[o+12],q[o+13],q[o+14]);gl.uniform3fv(at('dyes[0]'),Array.from(q.subarray(o+16,o+22),v=>v/255))
     gl.drawElements(gl.TRIANGLES,corners,gl.UNSIGNED_SHORT,0)
    }
   }
   if(stats.hands){
    lights(hand,u);const at=hand.at
    gl.uniform3fv(at('fall[0]'),fall);gl.uniform3fv(at('look[0]'),own.slice(12,36));gl.uniform4fv(at('pivots[0]'),palm.pivots);gl.bindVertexArray(palm.array)
    for(const o of [0,276])if(palms[o]){
     range(palms[o+2]);gl.uniform1f(at('lens'),palms[o+1]);gl.uniformMatrix4fv(at('bones[0]'),false,palms.subarray(o+4,o+276))
     gl.drawElements(gl.TRIANGLES,palm.count,gl.UNSIGNED_SHORT,0)
    }
   }
   gl.depthRange(0,1);gl.bindVertexArray(null)
   return true
  }
  // Which of them the engine may leave to the card in the frame that follows.
  function ready(){
   // Phones keep the engine's own hands and save the download.
   if(!palm){if(!asked&&!globalThis.earthBoot?.state?.mobile){asked=true;globalThis.divine?.load()}palm=lend()}
   m.toolChip(palm?3:1)
  }
  return {draw,ready,stats,model}
 }
 return {attach,skin}
})()
