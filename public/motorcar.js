// How passenger cars look. The engine (source/motorcar.h) makes the curved
// bodies from a few numbers a style. Everything finer than a panel is worked
// out here for each pixel: shut lines, handles, lamps, grille, wheel spokes,
// the seats behind the glass, and the street mirrored in the paint.
globalThis.motorcar=(()=>{
 const styles=['sedan','hatchback','coupe','wagon','city car','SUV','pickup','van']
 // The same outlines and weights where the engine is not asked, such as for a
 // vehicle that somebody drives. source/test-street-cars.mjs compares them.
 const bodies=[[2.35,.92,1.44,1.42,-1.38,.335,.21,1500],[2.12,.9,1.47,1.29,-1.26,.325,.2,1300],[2.28,.93,1.31,1.38,-1.32,.345,.17,1550],
  [2.34,.925,1.5,1.41,-1.36,.345,.23,1600],[1.84,.83,1.52,1.17,-1.15,.295,.19,1050],[2.38,.96,1.74,1.42,-1.4,.375,.29,2000],
  [2.5,.96,1.8,1.6,-1.42,.385,.34,2200],[2.48,.97,1.96,1.62,-1.48,.345,.24,2300]].map(([half,wide,high,front,rear,tyre,sill,mass])=>({half,wide,high,front,rear,tyre,sill,mass}))
 const cells=26 // numbers of a style that the shader reads
 const turning=`
  // Pitch and roll of a car that somebody drives, packed in twelve bits each.
  vec2 motorTilt(float w){return w==0.?vec2(0.):(vec2(mod(w,4096.),floor(w/4096.))-2048.)*(3.14159265/2047.);}
  vec3 motorLean(vec3 p,vec2 t){
   float c=cos(t.y),s=sin(t.y);p=vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);
   c=cos(t.x);s=sin(t.x);return vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z);
  }
  vec3 motorTurn(vec3 p,float heading){float c=cos(heading),s=sin(heading);return vec3(-s*p.x+c*p.y,c*p.x+s*p.y,p.z);}
 `
 const vertex=`
  layout(location=8) in vec4 dress;
  out vec4 trimmed;flat out float turned,dented;flat out vec2 tilted;
  // The body is metres long already. Wrecks fold away from the side they were hit on.
  vec3 motorPlace(vec3 p,vec3 half_,uint pattern,float heading){
   float k=0.;
   if(pattern>=16u){
    int way=int(pattern>>4u)-1;
    vec2 to=way==0?vec2(1,0):way==1?vec2(0,1):way==2?vec2(-1,0):vec2(0,-1);
    float c=cos(heading),s=sin(heading);
    vec2 push=vec2(dot(to,vec2(-s,c)),dot(to,vec2(c,s))); // forward, right
    float side=dot(p.xy/half_.xy,push),deep=smoothstep(.35,-1.,side);
    if(dress.x<2.5||dress.x>4.5){
     vec3 q=p*vec3(5.1,7.3,6.7);
     float fold=sin(q.x+q.y*1.3)+.7*sin(q.y*2.1-q.z*1.7+q.x*.6);
     p.xy+=push*(.62*deep+.05*fold*deep);
     float up=clamp((p.z+half_.z*.1)/half_.z,0.,1.);
     p.z-=up*half_.z*(.22+.24*deep)+.05*fold*deep;
    }else p.xy+=push*.34*deep;
    k=.35+.65*deep;
   }
   dented=k;
   return p;
  }
  ${turning}
 `
 const fragment=`
  in vec4 trimmed;flat in float turned,dented;flat in vec2 tilted;
  uniform vec4 motorSpecs[${styles.length*7}];
  float mh(float n){return fract(sin(n*12.9898)*43758.5453);}
  float inkLine(float d,float w,float px){return (1.-smoothstep(w-.5*px,w+.5*px+.0005,abs(d)))*min(1.,2.*w/max(px,.0001));}
  float inside(float d,float px){return 1.-smoothstep(-.5*px,.5*px+.0005,d);}
  float slot(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
  vec3 motorUpright(vec3 p,vec2 t){
   float c=cos(t.x),s=sin(t.x);p=vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x);
   c=cos(t.y);s=sin(t.y);return vec3(p.x,c*p.y+s*p.z,c*p.z-s*p.y);
  }
  // What stands around a street: sky, a skyline and the road.
  vec3 streetView(vec3 r,vec3 sky,float seed){
   float around=atan(r.y,r.x),roof=.13+.10*sin(around*3.+seed)+.07*sin(around*7.+seed*2.);
   vec3 up=mix(sky*1.04,mix(sky,vec3(.30,.50,.80),.75),clamp(r.z*1.5,0.,1.));
   vec3 wall=mix(vec3(.23,.22,.21),vec3(.36,.33,.30),.5+.5*sin(around*11.+seed));
   vec3 low=mix(vec3(.15,.15,.16),vec3(.25,.25,.26),smoothstep(0.,-.35,r.z));
   vec3 c=mix(wall,up,smoothstep(roof-.03,roof+.03,r.z));
   return mix(low,c,smoothstep(-.05,.03,r.z));
  }
  // Returns the colour under the light. shine: share mirrored head-on,
  // strength of the coat, how tight the glint is. own: light of its own.
  vec3 motorSkin(vec3 P,vec3 N,vec3 D,int style,vec3 paint,float seed,float px,out vec3 shine,out vec3 own){
   vec4 a=motorSpecs[style*7],b=motorSpecs[style*7+1],c=motorSpecs[style*7+2],d=motorSpecs[style*7+3],e=motorSpecs[style*7+4],f=motorSpecs[style*7+5],g=motorSpecs[style*7+6];
   float L=a.x,W=a.y,H=a.z,front=a.w,rear=b.x,tyre=b.y,sill=b.z;
   float cowl=c.y,rf=c.z,rr=c.w,back=d.x,belt=d.y,roofW=d.z,bowed=d.w;
   float dA=e.x,dB=e.y,dC=e.z,lampZ=e.w,tailZ=f.x;int look=int(f.y+.5);
   bool two=(look&1)!=0,clad=(look&2)!=0,blind=(look&4)!=0,bed=(look&8)!=0,tall=(look&16)!=0;
   float part=trimmed.x,y=abs(P.y),near=1.-smoothstep(.02,.07,px);
   shine=vec3(.045,1.,1.);own=vec3(0.);
   const vec3 plastic=vec3(.045,.047,.05);
   vec3 col=paint;
   if(part<.5){
    float arch=tyre+.055,well=min(length(P.xz-vec2(front,tyre)),length(P.xz-vec2(rear,tyre)));
    bool flank=abs(N.y)>.55;
    float seam=0.,edgeZ=mix(d.w,1.,0.);
    if(flank&&near>0.){
     // Doors. The rear one is cut around the wheel.
     float foot=sill+.085,last=two?dB:max(dC,rear+sqrt(max(0.,(arch+.075)*(arch+.075)-(P.z-tyre)*(P.z-tyre))));
     float run=step(foot,P.z);
     seam=max(inkLine(P.x-dA,.0035,px),inkLine(P.x-last,.0035,px))*run;
     if(!two)seam=max(seam,inkLine(P.x-dB,.0035,px)*run);
     seam=max(seam,inkLine(P.z-foot,.0035,px)*step(last,P.x)*step(P.x,dA));
     // Bumper joints and the fuel flap.
     seam=max(seam,.7*inkLine(P.x-(front+arch+.10),.0025,px)*step(P.z,lampZ-.07));
     seam=max(seam,.7*inkLine(P.x-(rear-arch-.10),.0025,px)*step(P.z,tailZ-.1));
     if(P.y>0.)seam=max(seam,.7*inkLine(slot(P.xz-vec2(rear-.02,tyre+arch+.13),vec2(.075),.02),.0025,px));
     // Handles, with the shadow they throw.
     for(int k=0;k<2;k++){
      if(k==1&&two)break;
      float hx=k==0?dB+.14:max(dC,rear+.1)+.17,hz=b.w+(two?-.01:0.);
      vec2 q=P.xz-vec2(hx,g.y);
      float bar=inside(slot(q,vec2(.092,.013),.012),px),cup=inside(slot(q+vec2(0,.006),vec2(.105,.027),.024),px);
      col=mix(col,paint*.42,cup*near);col=mix(col,mix(paint*1.12,vec3(.75),step(.6,mh(seed+9.))),bar*near);
     }
    }
    if(N.z>.35&&near>0.){
     if(P.x>cowl-.1){ // bonnet
      float line=W*.80-.05*(P.x-cowl);
      seam=max(seam,inkLine(y-line,.003,px)*step(P.x,L-.17));
      seam=max(seam,inkLine(P.x-(L-.17-.22*(P.y*P.y)),.003,px)*step(y,line));
     }else if(P.x<back&&!bed)seam=max(seam,inkLine(y-W*.77,.003,px));
    }
    {float q=P.x+bowed*P.y*P.y/(belt*belt)-cowl;if(N.z>.5&&abs(q)<.055&&y<W*.84){col=plastic;shine=vec3(.03,.4,.1);}} // scuttle under the wipers
    // The pickup's bed wears a soft cover.
    if(bed&&P.x<back+.02&&N.z>.6&&y<W-.115&&P.x>-L+.09){
     col=vec3(.05)*(1.+.25*sin(P.x*8.));shine=vec3(.03,.35,.2);
     if(near>0.)col*=1.-.5*max(inkLine(y-(W-.135),.004,px),inkLine(P.x+L-.12,.004,px));
    }else if(bed&&P.x<back+.05&&P.x>back-.02&&N.z>.6)col=plastic;
    if(bed&&flank)seam=max(seam,inkLine(P.x-back+.03,.005,px)*step(sill+.1,P.z));
    // Black skirts, and arches on the taller ones.
    float skirt=sill+(clad||tall?.10:.045);
    float dark=inside(P.z-skirt,px);
    if(clad||tall)dark=max(dark,inside(well-arch-.055,px));
    if(dark>0.){col=mix(col,plastic,dark);shine=mix(shine,vec3(.035,.35,.15),dark);}
    // ------------------------------------------------ the face
    float bow=P.x-(L-.62);
    if(bow>0.&&N.z<.96){
     float lampIn=W*.50,lampOut=W*1.1,slant=(y-W*.72)*.11;
     float high=tall?.085:.060;
     float box=slot(vec2(y-(lampIn+lampOut)*.5,P.z-lampZ-slant),vec2((lampOut-lampIn)*.5,high),.035);
     box=max(box,(L-.42)-P.x+(P.z-lampZ)*.4);
     float lens=inside(box,px);
     // Grille between the lamps, intake under the bumper.
     float style_=mh(seed+3.),gw=W*(style_>.66?.44:.36)+.05*(P.z-lampZ),gz=lampZ-(style_>.33?.07:.02),gh=style_>.33?.115:.05;
     float grid=slot(vec2(y,P.z-gz),vec2(gw,gh),.03),mouth=slot(vec2(y,P.z-sill-.135),vec2(W*.62,.062),.04);
     float mesh=min(grid,mouth);
     float hole=inside(mesh,px);
     vec3 slats=mix(vec3(.018),vec3(.10),(style_>.5?step(.62,fract(P.z*24.)):step(.55,fract(P.z*30.))*step(.35,fract(P.y*22.)))*near);
     col=mix(col,slats,hole);shine=mix(shine,vec3(.03,.4,.2),hole);
     float ring=inkLine(grid-.008,.007,px);
     vec3 metal=style_>.25?vec3(.66,.68,.70):plastic;
     col=mix(col,metal,ring);if(style_>.25)shine=mix(shine,vec3(.55,1.,.5),ring);
     // Fog lamps and a badge.
     float badge=length(vec2(y,(P.z-gz-gh*.35)*1.15))-.045;
     col=mix(col,vec3(.72,.74,.76),inside(badge,px)*step(bow,9.));
     // The plate.
     vec2 q=vec2(P.y,P.z-sill-.24);float plate=inside(slot(q,vec2(.155,.078),.012),px);
     col=mix(col,vec3(.80,.82,.80),plate);
     if(plate>.5&&near>0.){vec2 t=vec2((q.x+.13)/.26*7.,(q.y+.03)/.065);if(t.x>0.&&t.x<7.&&t.y>0.&&t.y<1.)col=mix(col,vec3(.08,.12,.3),near*step(.22,fract(t.x))*step(.3,mh(floor(t.x)*3.1+floor(fract(t.x)*4.)+floor(t.y*5.)*7.7+seed)));}
     if(lens>0.){
      // Clear cover over a dark housing, two round projectors and a light bar.
      vec2 u=vec2(y,P.z-lampZ-slant);
      vec3 pot=vec3(.10,.105,.115)+.12*max(0.,D.z);
      for(int k=0;k<2;k++){
       float r=length(u-vec2(W*(.67+.155*float(k)),-.004)+N.yz*.0)/(high*.62);
       pot=mix(pot,mix(vec3(.95,.97,1.),vec3(.34,.38,.44),smoothstep(0.,.75,r))*(.75+.25*sin(r*9.)),1.-smoothstep(.92,1.02,r));
       pot=mix(pot,vec3(.72),smoothstep(.98,1.03,r)*(1.-smoothstep(1.12,1.18,r)));
      }
      pot=mix(pot,vec3(.98,.99,1.),inkLine(box+.015,.004,px)*step(0.,-u.y));
      own+=vec3(1.,.95,.82)*lens*info.y*(.12+1.2*night); // lit while it drives
      col=mix(col,pot,lens);shine=mix(shine,vec3(.06,1.,1.),lens);seam*=1.-lens;
     }
     seam=max(seam,.8*inkLine(box-.002,.003,px));
    }
    // ------------------------------------------------ the tail
    float aft=-P.x-(L-.55);
    if(aft>0.&&N.z<.9){
     float lampIn=tall?W*.74:W*.42,high=tall?.17:.062,mid=tailZ-(tall?.08:0.);
     float box=slot(vec2(y-(lampIn+W*1.15)*.5,P.z-mid),vec2((W*1.15-lampIn)*.5,high),.03);
     box=max(box,P.x+L-.30-(P.z-mid)*.3);
     float strip=mh(seed+3.)>.6&&!tall&&!bed?slot(vec2(y,P.z-mid-.02),vec2(W*.5,.014),.01):1.;
     box=min(box,strip);
     float lens=inside(box,px);
     float smile=slot(vec2(y,P.z-sill-.07),vec2(W*.66,.075),.03);
     col=mix(col,plastic,inside(smile,px));
     vec2 q=vec2(P.y,P.z-(bed||tall?sill+.27:mid-.13));float plate=inside(slot(q,vec2(.155,.078),.012),px);
     col=mix(col,plastic*2.,inside(slot(q,vec2(.20,.10),.03),px)*.6);
     col=mix(col,vec3(.80,.82,.80),plate);
     if(plate>.5&&near>0.){vec2 t=vec2((q.x+.13)/.26*7.,(q.y+.03)/.065);if(t.x>0.&&t.x<7.&&t.y>0.&&t.y<1.)col=mix(col,vec3(.08,.12,.3),near*step(.22,fract(t.x))*step(.3,mh(floor(t.x)*3.1+floor(fract(t.x)*4.)+floor(t.y*5.)*7.7+seed)));}
     // Boot lid or tailgate.
     float lid=max(y-W*.71,sill+.33-P.z);
     seam=max(seam,.9*inkLine(lid,.003,px)*(1.-lens));
     col=mix(col,vec3(.70,.72,.74),inside(length(vec2(y,P.z-mid-(bed||tall?-.05:.045))*vec2(1.,1.3))-.036,px));
     if(lens>0.){
      vec2 u=vec2(y,P.z-mid);
      float rib=.82+.18*sin((tall?u.y:u.x)*150.)*near;
      vec3 red=vec3(.46,.018,.022)*rib;
      float bar=inkLine(tall?u.x-W*.86:u.y-.012,tall?.018:.012,px);
      red=mix(red,vec3(.86,.12,.10),bar);
      // The reversing lamp is clear.
      if(strip>0.)red=mix(red,vec3(.74,.72,.70),inside(slot(u-vec2(W*(tall?.86:.56),tall?-.10:-.028),vec2(tall?.05:.06,.017),.01),px));
      own+=vec3(.95,.05,.03)*lens*max(info.y*.4*night,info.z*.8); // brighter when it brakes
      col=mix(col,red,lens);shine=mix(shine,vec3(.06,1.,1.),lens);seam*=1.-lens;
     }
     seam=max(seam,.8*inkLine(box-.002,.003,px));
    }
    // The gap is dark, and the edge below it catches the sky.
    col*=1.-.82*seam*mix(1.,.0,smoothstep(.03,.08,px));shine.y*=1.-.8*seam;
    col*=1.-.45*exp(-max(0.,well-arch)*42.);
   }else if(part<1.5){
    // ------------------------------------------------ glass and roof
    float u=trimmed.y,edge=trimmed.z,up=trimmed.w,frame=0.;
    bool wind=edge<.02&&u>rf-.05,aft=edge<.02&&u<rr+.05,pane=false;
    float cut=1.;
    if(wind)cut=max(edge+.052,rf+.015-u);
    else if(aft)cut=bed?max(edge+.10,u-rr+.02):max(edge+(tall?.085:.075),u-rr-.0);
    else if(edge>.0){
     float pillar=mix(.040,.056,smoothstep(rf-.25,rf+.1,u)),quarter=tall||clad?rr+.02:rr-.10;
     cut=max(pillar-edge,.028-up);
     cut=max(cut,mix(.04,.13+max(0.,rr-u)*.08,smoothstep(rr+.42,rr+.05,u))-edge);
     cut=max(cut,(two&&!bed?back+.42:bed?back+.16:back+.30)-u);
     if(blind)cut=max(cut,dB+.03-u);
     // Pillars between the doors are glossy black.
     float post=min(abs(u-dB)-.040,two?9.:abs(u-dC)-.022);
     frame=max(cut,-post);
     if(cut<0.&&post<0.){cut=1.;col=vec3(.02);shine=vec3(.05,.9,1.);}
    }else cut=1.;
    float hole=inside(cut,px);
    // A bright strip or black rubber around the side glass.
    float band=inkLine(cut-.010,.010,px)*step(.0,1.-float(frame>0.&&cut>.5));
    if(cut<.5){vec3 lace=edge>.02&&mh(seed+5.)>.55?vec3(.62,.64,.66):vec3(.022);col=mix(col,lace,band);}
    if(edge<-.12&&u<rf&&u>rr&&near>0.){
     // Some have a glass roof, taller ones carry rails.
     if(mh(seed+7.)>.62&&!blind&&!bed){float sheet=slot(vec2(u-(rf+rr)*.5,edge+roofW),vec2((rf-rr)*.5-.12,roofW-.16),.06);if(sheet<0.){col=vec3(.02);shine=vec3(.05,1.,1.);}}
    }
    if((clad||tall)&&!bed&&!blind&&abs(edge+.075)<.02&&u<rf-.12&&u>rr+.12){col=vec3(.09);shine.y=.5;}
    if(hole>.0){
     // Look through to the seats, or right through to the far side.
     vec3 q=P;float t=9.;
     float wall=(roofW+.08)*sign(D.y),far=D.y!=0.?(wall-q.y)/D.y:9.;
     float lid=D.z>0.?(H-.07-q.z)/D.z:9.,floor_=D.z<0.?(curveBelt(d,g)-.28-q.z)/D.z:9.;
     float ends=D.x>0.?(rf+.45-q.x)/D.x:D.x<0.?(rr-.35-q.x)/D.x:9.;
     t=min(min(far,lid),min(floor_,ends));
     vec3 hit=q+D*max(t,0.);
     bool out_=(t==far||t==ends)&&hit.z>g.y+.10&&!blind;
     vec3 room=vec3(.035,.036,.04);
     vec3 seen=out_?mix(vec3(.30,.31,.32),vec3(.42,.45,.48),clamp((hit.z-g.y)*2.,0.,1.))*.55:room*(1.+.8*clamp(hit.z-g.y+.3,0.,1.));
     float best=t;
     for(int k=0;k<2;k++){
      if(two&&k==1&&bed)break;
      float sx=k==0?dB+.16:max(rr+.02,dC+.22);if(bed&&k==1)sx=back+.3;
      float s=(sx-q.x)/D.x;if(D.x==0.||s<0.||s>best)continue;
      vec3 h=q+D*s;float hy=abs(h.y);
      float seat=slot(vec2(hy-.37,h.z-g.y+.13),vec2(k==0?.235:.30,.20),.09),rest=slot(vec2(hy-.37,h.z-g.y-.155),vec2(.115,.075),.05);
      if(min(seat,rest)<0.){best=s;seen=mix(vec3(.085,.083,.08),vec3(.17,.145,.115),step(.75,mh(seed+11.)))*(D.x<0.?.75:1.);}
     }
     if(wind&&P.z<g.y+.10)seen=mix(seen,vec3(.05),.6);
     float tint=aft||edge>0.&&u<dB?.62:.92;
     own=seen*tint;col=mix(col,vec3(0.),hole);own*=hole;
     shine=mix(shine,vec3(.075,1.15,1.),hole);
    }
   }else if(part<2.5){col=vec3(.018);shine=vec3(0.);}
   else if(part<3.5){
    // Tyre: blocks on the tread, a raised band on the wall.
    float r=length(trimmed.yz)*.70;col=vec3(.030,.031,.033);
    if(near>0.){float t=atan(trimmed.y,trimmed.z);col*=abs(N.y)<.4?1.-.45*step(.55,fract(t*13.+sign(N.y)*2.*P.y))*near:1.+.25*inkLine(r-.86,.012,px)*near;}
    shine=vec3(.02,.22,.05);
   }else if(part<4.5){
    // Wheel: spokes, the disc and caliper between them, nuts and a cap.
    float r=length(trimmed.yz),t=atan(trimmed.y,trimmed.z)+mh(seed+2.)*6.;
    float n=5.+floor(mh(seed+4.)*3.)*(mh(seed+6.)>.5?1.:2.),turn=6.2831853/n,ap=px/(tyre*.7);
    float m=abs(mod(t,turn)-turn*.5)*r,wide=mix(.13,.19-.006*n,r)*(1.+.25*smoothstep(.75,1.,r));
    bool twin=mh(seed+8.)>.55;if(twin)wide*=1.25;
    vec3 alloy=mix(vec3(.50,.51,.53),vec3(.07,.072,.078),step(.7,mh(seed+1.)));
    float bar=inside(m-wide,ap);if(twin)bar*=1.-inside(m-wide*.30,ap)*step(.36,r);
    bar=max(max(bar,inside(r-.27,ap)),1.-inside(r-.90,ap));
    vec3 disc=r<.62?vec3(.21,.205,.20)*(.8+.2*sin(r*90.)*near):vec3(.02);
    if(r>.30&&r<.66&&abs(mod(atan(trimmed.y,trimmed.z)+4.71,6.2831853)-3.14159)<.42)disc=mix(vec3(.10),vec3(.45,.04,.03),step(.8,mh(seed+12.)));
    col=mix(disc*.7,alloy*(.78+.22*smoothstep(wide,wide*.4,m)),bar);
    if(near>0.){float nut=length(vec2(r-.19,(mod(t,1.2566)-.6283)*r))-.024;col=mix(col,vec3(.05),inside(nut,ap)*near);col=mix(col,vec3(.08),inside(r-.105,ap));}
    col*=.72+.28*smoothstep(1.,.86,r);
    shine=bar>.5?vec3(.18,.8,.3):vec3(.02,.2,.1);
   }else{
    // Mirror: glass behind, paint or black in front.
    if(trimmed.y<-.15){col=vec3(.02);shine=vec3(.75,1.,1.);}
    else if(trimmed.w<-.25||mh(seed+10.)>.7)col=plastic;
   }
   return col;
  }
 `.replace(/curveBelt\(d,g\)/g,'g.y')
 // [half, wide, high, front | rear, tyre, sill, handle | nose+tail, cowl, roofFront, roofRear |
 //  back, belt, roofWide, bowed | doorA, doorB, doorC, lampZ | tailZ, look, -, - | -, belt height, -, -]
 function specs(m){
  const out=new Float32Array(styles.length*28)
  for(let i=0;i<styles.length;i++){
   const q=new Float32Array(m.memory.buffer,m.motorSpec(i),24+16+12)
   const [half,wide,high,front,rear,tyre,sill,nose,tail,cowl,roofFront,roofRear,back,belt,roofWide,bowed,doorA,doorB,doorC,lampZ,tailZ,look]=q
   // Height of the glass line at the middle of the doors.
   let line=0;for(let k=0;k<7;k++){const a=22+k*2;if(q[a]<=0&&q[a+2]>0)line=q[a+1]+(q[a+3]-q[a+1])*-q[a]/(q[a+2]-q[a])}
   out.set([half,wide,high,front,rear,tyre,sill,line-.13,0,cowl,roofFront,roofRear,back,belt,roofWide,bowed,doorA,doorB,doorC,lampZ,tailZ,look,0,0,0,line,0,0],i*28)
  }
  return out
 }
 // Corners as the city's unit solids: x, y and z run from -1 to 1 in a box.
 function solid(m,style,detail){
  const p=m.motorMesh(style,detail)>>2,w=new Int32Array(m.memory.buffer),n=w[p]
  const f=new Float32Array(m.memory.buffer,w[p+2],n*10).slice()
  const [half,wide,high]=new Float32Array(m.memory.buffer,m.motorSpec(style),3)
  for(let i=0;i<f.length;i+=10){
   f[i]/=half;f[i+1]/=wide;f[i+2]=f[i+2]*2/high-1
   const l=Math.hypot(f[i+3],f[i+4],f[i+5])||1
   f[i+3]*=half/l;f[i+4]*=wide/l;f[i+5]*=high/2/l
  }
  return f
 }
 const pack=(pitch,roll)=>{const n=[pitch,roll].map(a=>Math.max(0,Math.min(4095,Math.round(a*2047/Math.PI)+2048)));return n[0]===2048&&n[1]===2048?0:n[0]+4096*n[1]}
 return {styles,bodies,pack,turning,vertex,fragment,specs,solid}
})()
