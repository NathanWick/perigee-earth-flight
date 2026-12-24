// Surface detail for the summit guardians, down to a storey or a scale. The
// mesh carries form. This adds relief, seams of light and the depth of air in
// front of a body a kilometre tall. Every octave retires before it is smaller
// than a pixel, so nothing shimmers and distant guardians cost very little.
globalThis.titanShader=`
   float titanHash(vec3 p){
    p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);
    return fract((p.x+p.y)*p.z);
   }
   float titanNoise(vec3 p){
    vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
    return mix(mix(mix(titanHash(i),titanHash(i+vec3(1,0,0)),f.x),mix(titanHash(i+vec3(0,1,0)),titanHash(i+vec3(1,1,0)),f.x),f.y),
     mix(mix(titanHash(i+vec3(0,0,1)),titanHash(i+vec3(1,0,1)),f.x),mix(titanHash(i+vec3(0,1,1)),titanHash(i+vec3(1,1,1)),f.x),f.y),f.z);
   }
   float titanCrease(vec3 p){return 1.-abs(2.*titanNoise(p)-1.);}
   // Distance to the nearest scale center, and that scale's own number.
   vec2 titanScale(vec3 p){
    vec3 i=floor(p-.5);vec2 best=vec2(9.,0.);
    for(int k=0;k<8;k++){
     vec3 c=i+vec3(k&1,(k>>1)&1,k>>2);
     float h=titanHash(c);
     vec3 o=c+.5+.36*(vec3(h,fract(h*57.31),fract(h*113.7))-.5)*2.-p;
     float d=dot(o,o);if(d<best.x)best=vec2(d,h);
    }
    return vec2(sqrt(best.x),best.y);
   }
   vec3 titanSkin(vec3 col,vec4 hide,int family,vec3 rel){
    vec3 p=hide.xyz,dx=dFdx(rel),dy=dFdy(rel);
    float away=length(rel),m=max(.02,max(length(dx),length(dy)));
    vec3 n=cross(dx,dy);n/=max(1.e-9,length(n));if(dot(n,rel)>0.)n=-n;
    float t=immersion.y,night=1.-smoothstep(.28,.85,ambient.r),height=0.,tone=0.;
    vec3 glow=vec3(0.);
    #define SHOW(size) (1.-smoothstep(size*.22,size*.55,m))
    if(family==0){
     float a=SHOW(52.),b=SHOW(19.),c=SHOW(6.5),d=SHOW(1.6);
     float warp=titanNoise(p/96.);
     if(a>0.){float v=titanCrease(p/52.);height+=9.*v*a;tone+=.20*(v-.55)*a;}
     if(b>0.){float v=titanCrease(p/19.+4.*warp);height+=4.4*v*b;tone+=.22*(v-.55)*b;}
     if(c>0.){float v=titanNoise(p/6.5);height+=1.7*v*c;tone+=.24*(v-.5)*c;}
     if(d>0.){float v=titanNoise(p/1.6);height+=.42*v*d;tone+=.20*(v-.5)*d;}
     // Bedding planes. Thick beds stay visible across a valley.
     float bed=fract(p.z/31.+2.3*warp),thin=fract(p.z/7.4+5.*warp);
     tone-=.17*smoothstep(.80,.96,bed)*(1.-smoothstep(.97,1.,bed))*SHOW(26.);
     tone-=.13*smoothstep(.62,.9,thin)*SHOW(7.);
     // Molten seams deep in the chest and throat, breathing slowly.
     float core=smoothstep(330.,520.,hide.w)*(1.-smoothstep(760.,900.,hide.w));
     float seam=abs(titanNoise(p/74.+vec3(3.,7.,1.))-.5)+.35*abs(titanNoise(p/23.)-.5);
     float width=.017+.35*min(.05,m/90.);
     float heat=(1.-smoothstep(width*.35,width,seam))*core*(1.-smoothstep(.62,.86,dot(col,vec3(.4)))),beat=.62+.38*sin(t*.55+p.z*.006);
     glow+=vec3(1.,.30,.06)*heat*beat*(.62+.7*night);
     glow+=vec3(.42,.09,.015)*(1.-smoothstep(width,width*5.,seam))*core*beat*night*.5;
    }else if(family==1){
     float a=SHOW(64.),b=SHOW(27.),c=SHOW(9.),d=SHOW(2.4);
     vec3 q=p*vec3(1.,1.,1.5);
     if(a>0.){float v=titanCrease(p/vec3(120.,120.,34.));height+=8.*v*a;tone+=.22*(v-.6)*a;}
     if(b>0.){vec2 v=titanScale(q/27.);float dome=1.-smoothstep(.12,.62,v.x);height+=5.2*dome*b;tone+=(.34*(dome-.55)+.16*(v.y-.5))*b;}
     if(c>0.){vec2 v=titanScale(q/9.);float dome=1.-smoothstep(.1,.62,v.x);height+=1.5*dome*c;tone+=(.26*(dome-.5)+.10*(v.y-.5))*c;}
     if(d>0.){float v=titanNoise(p/2.4);height+=.4*v*d;tone+=.16*(v-.5)*d;}
     // Living light runs up through the folds toward the head.
     float line=abs(titanNoise(p/vec3(96.,96.,150.)+vec3(5.,1.,2.))-.5),width=.010+.35*min(.04,m/110.);
     float beat=pow(.5+.5*sin(hide.w*.0125-t*1.02),5.);
     float vein=(1.-smoothstep(width*.3,width,line))*smoothstep(180.,520.,hide.w);
     glow+=vec3(.10,.68,.88)*vein*(.10+.9*beat)*(.34+.8*night);
    }else if(family==3){
     // Riveted boiler plate with rust at the seams. Measured on the skin
     // itself, so a small one carries the same marks as a tall one.
     float skin=max(.001,max(length(dFdx(p)),length(dFdy(p)))),k=skin/m;dx*=k;dy*=k;m=skin;
     float hue=max(col.r,max(col.g,col.b))-min(col.r,min(col.g,col.b)),metal=1.-smoothstep(.06,.16,hue);
     float a=SHOW(46.),b=SHOW(15.),c=SHOW(3.2);
     float reach=max(20.,length(p.xy)),turn=atan(p.y,p.x)*reach;
     float course=floor(p.z/68.),low=p.z-course*68.,sheet=reach*1.5708,seam=mod(turn+mod(course,2.)*sheet*.5+40.*sheet,sheet);
     float upright=1.-smoothstep(.55,.8,abs(normalize(cross(dFdx(p),dFdy(p))).z));
     float edge=min(min(low,68.-low),mix(99.,min(seam,sheet-seam),step(40.,reach)))*1.;
     // Each sheet left the rollers a slightly different gray.
     if(a>0.){tone+=(.13*(titanHash(vec3(course,floor((turn+mod(course,2.)*sheet*.5)/sheet),reach>90.?3.:7.))-.5)+.18*(titanNoise(p/vec3(46.,46.,120.))-.5))*a*metal;}
     if(b>0.){
      float line=1.-smoothstep(.8,.8+max(1.2,m),edge);tone-=.42*line*b*metal*upright;
      vec2 at=vec2(mod(turn,17.)-8.5,low-7.);float dome=1.-smoothstep(1.6,3.4,length(at));
      height+=1.5*dome*b*metal*upright;tone+=.16*dome*b*metal*upright;
      // Rust starts under the rivets and runs down with the rain.
      float run=titanNoise(vec3(turn/9.,course*3.,p.z/90.)),worn=titanNoise(p/vec3(60.,60.,44.)+4.);
      float rust=smoothstep(.62,.84,run)*smoothstep(0.,44.,low)*.42+smoothstep(.66,.82,worn)*.5;
      col=mix(col,vec3(.36,.19,.10)*(.45+1.1*dot(col,vec3(.4))),metal*rust*b);
     }
     if(c>0.){float v=titanNoise(p/3.2);tone+=.08*(v-.5)*c;height+=.14*v*c;}
     float rim=1.-abs(dot(n,normalize(rel)));
     col+=surfaceHorizon.rgb*rim*rim*rim*.12*(.4+metal);
    }else{
     // Plating by storeys. The flat sides let windows use a wall's own axes.
     vec3 wall=abs(cross(dFdx(p),dFdy(p)));wall/=max(1.e-9,length(wall));
     float u=wall.x>wall.y?p.y:p.x,upright=1.-smoothstep(.45,.7,wall.z);
     vec2 at=wall.z>.7?p.xy:vec2(u,p.z);
     // Courses of plate, each cut to its own lengths.
     float course=floor(at.y/34.),cut=mix(37.,83.,titanHash(vec3(course,5.,2.)));
     vec2 plate=vec2(floor(at.x/cut+course*.37),course);
     vec2 big=abs(fract(vec2(at.x/cut+course*.37,at.y/34.))-.5)*vec2(cut,34.);
     vec2 small=abs(fract(at/vec2(11.3,8.5))-.5);
     float seam=smoothstep(1.5+1.2*m,.4,min(.5*cut-big.x,17.-big.y))*SHOW(15.);
     float rivet=smoothstep(.5-1.2*m/8.5-.03,.5,max(small.x,small.y))*SHOW(7.);
     float own=titanHash(vec3(plate,3.));
     tone+=.17*(own-.5)-.24*seam-.12*rivet;height-=1.3*seam+.5*rivet;
     float rust=titanNoise(p/vec3(17.,17.,52.))*titanNoise(p/71.+9.);
     tone-=.32*smoothstep(.22,.5,rust);col=mix(col,col*vec3(1.12,.84,.66),.55*smoothstep(.27,.55,rust));
     float fine=SHOW(2.6);if(fine>0.)tone+=.12*(titanNoise(p/2.1)-.5)*fine;
     // Whole districts of the hull are inhabited. Far away their windows
     // merge into a warm haze of the same brightness.
     float district=step(.46,titanHash(vec3(floor(at/vec2(74.,68.)),11.)))*upright;
     vec2 cell=at/vec2(7.4,11.33),id=floor(cell),in2=abs(fract(cell)-.5);
     float show=SHOW(13.);
     float pane=(1.-smoothstep(.24,.24+m/7.4+.02,in2.x))*(1.-smoothstep(.20,.20+m/11.33+.02,in2.y));
     float who=titanHash(vec3(id,29.)),on=step(.44,who)*(.55+.9*fract(who*31.7));
     float light=mix(.115,pane*on,show)*district;
     tone-=.42*pane*district*show*(1.-night);
     glow+=mix(vec3(1.,.70,.33),vec3(.72,.90,1.),step(.83,fract(who*71.3))*show)*light*(.20+1.12*night);
     // Cold sky along every edge that turns away.
     float edge=1.-abs(dot(n,normalize(rel)));
     col+=surfaceHorizon.rgb*edge*edge*edge*.16;
    }
    // Relief lit by the real sun, from the height field's screen slope.
    vec3 r1=cross(dy,n),r2=cross(n,dx);
    float det=dot(dx,r1);
    vec3 grade=sign(det)*(clamp(dFdx(height),-2.*m,2.*m)*r1+clamp(dFdy(height),-2.*m,2.*m)*r2);
    vec3 bent=normalize(abs(det)*n-grade+1.e-9);
    float turn=dot(bent,solarRay)-dot(n,solarRay),sky=bent.z-n.z;
    col*=max(.18,1.+tone+clamp(.95*turn*(1.-night)+.30*sky,-.62,.75));
    // Air is thickest by the ground, so the feet pale before the crown does.
    float reach=away*mix(.00034,.000085,smoothstep(-40.,1050.,hide.w))*(1.+1.1*wet)*(1.-.6*clarity);
    float air=1.-exp(-reach*(1.+.25*reach));
    col=mix(col,surfaceHorizon.rgb,air);
    return col+glow*(1.-.72*air);
   }
   // Soft shadow of a body, two legs and a tail across everything below. Each
   // is a capsule seen along the sun. The penumbra widens with distance.
   float titanEclipse(vec3 q){
    float shade=0.;
    for(int i=0;i<8;i+=4){
     if(i/4>=titanShades)break;
     vec4 body=titanShade[i];
     vec3 mid=body.xyz-q;
     float along=dot(mid,solarRay);
     if(dot(mid,mid)-along*along>2250000.*body.w*body.w)continue;
     for(int j=0;j<4;j++){
      // Hip to head, hip to each foot, hip to tail tip.
      float k=body.w,r=(j==0?232.:j==3?74.:122.)*k;
      vec3 hip=mix(vec3(body.xy,min(titanShade[i+1].z,titanShade[i+2].z)-60.*k),body.xyz,j==3?.58:.47);
      vec3 a=hip-q,b=titanShade[i+j].xyz-hip;
      // Flatten along the sun, then take the distance to the segment.
      float front=max(dot(a,solarRay),dot(a+b,solarRay));if(front<0.)continue;
      vec3 a2=a-solarRay*dot(a,solarRay),b2=b-solarRay*dot(b,solarRay);
      float s=clamp(-dot(a2,b2)/max(1.,dot(b2,b2)),0.,1.);
      float taper=j==3?mix(1.25,.25,s):j==0?mix(.95,.78,s*s):1.;
      float soft=8.+.011*front;
      float lit=smoothstep(r*taper-soft,r*taper+soft,length(a2+b2*s));
      shade=max(shade,1.-lit);
     }
    }
    return shade*smoothstep(.03,.12,solarRay.z)*(1.-.75*wet);
   }`
