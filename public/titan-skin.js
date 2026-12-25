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
   // How far it is to the crack between two cells, and the number of the cell.
   vec2 titanCrack(vec3 p){
    vec3 i=floor(p-.5);float a=9.,b=9.,id=0.;
    for(int k=0;k<8;k++){
     vec3 c=i+vec3(k&1,(k>>1)&1,k>>2);
     float h=titanHash(c);
     vec3 o=c+.5+.4*(vec3(h,fract(h*57.31),fract(h*113.7))-.5)*2.-p;
     float d=length(o);if(d<a){b=a;a=d;id=h;}else b=min(b,d);
    }
    return vec2(b-a,id);
   }
   // A crack is drawn over at least two pixels, however it lies to the eye,
   // or its edge would climb like stairs. 1 is beside it, 0 its middle.
   float titanBank(float far,float wide,float pixel){return smoothstep(0.,wide+2.*min(fwidth(far),2.*pixel),far);}
   // The color of a kind that has no joints here, from its place on the skin.
   vec3 titanPaint(int family,vec4 hide,vec3 rel){
    vec3 col=hide.xyz/255.;float t=immersion.y;
    ${globalThis.titanKinds?.paints||''}
    return col;
   }
   // hide is the place on the limb, then the height over the feet right now.
   // tall is the height this spot has on a body at rest.
   vec3 titanSkin(vec3 col,vec4 hide,float tall,int family,vec3 rel){
    vec3 p=hide.xyz,dx=dFdx(rel),dy=dFdy(rel);
    float away=length(rel),m=max(.02,max(length(dx),length(dy)));
    vec3 n=cross(dx,dy);n/=max(1.e-9,length(n));if(dot(n,rel)>0.)n=-n;
    float t=immersion.y,night=1.-smoothstep(.28,.85,ambient.r),height=0.,tone=0.;
    float gloss=0.,polish=40.,fur=0.; // how much it mirrors, how sharply, and how much of it is hair
    vec3 glow=vec3(0.),tilt=vec3(0.); // tilt: how a whole face lies, without an edge between two of them
    #define SHOW(size) (1.-smoothstep(size*.22,size*.55,m))
    // How much of the ground a player walks on shows here.
    float yard=SHOW(9.)*(1.-smoothstep(260.,420.,away)),pace=SHOW(2.2);
    if(family>3){${globalThis.titanKinds?.skins||''}}
    else if(family==0){
     float a=SHOW(52.),b=SHOW(19.),c=SHOW(6.5),d=SHOW(1.6);
     float warp=titanNoise(p/96.);
     if(a>0.){float v=titanCrease(p/52.);height+=9.*v*a;tone+=.20*(v-.55)*a;}
     if(b>0.){float v=titanCrease(p/19.+4.*warp);height+=4.4*v*b;tone+=.22*(v-.55)*b;}
     // It broke into blocks, and the blocks into smaller ones. Each face lies
     // its own way and catches its own light, and the gaps between are dark.
     vec3 q=p+9.*(warp-.5);
     float blocks=SHOW(30.),chips=SHOW(8.);
     if(blocks>0.){
      vec2 v=titanCrack(q/vec3(46.,46.,31.));vec3 way=vec3(v.y,fract(v.y*57.31),fract(v.y*113.7))-.5;
      float open=smoothstep(.46,.70,titanNoise(q/57.+21.)),side=titanBank(v.x,.03,m/31.),gap=1.-titanBank(v.x,.012+.034*open,m/31.);way*=side;
      tilt+=way*1.15*blocks*(1.-gap*open);tone+=(.20*side*(fract(v.y*31.7)-.5)-(.05+.40*open)*gap)*blocks;
      // No two blocks have quite the same stone in them.
      col*=mix(vec3(1.),mix(vec3(1.13,1.01,.86),vec3(.88,.97,1.08),fract(v.y*73.3)),.62*blocks*side);
     }
     if(chips>0.){
      vec2 v=titanCrack(q/vec3(13.,13.,8.5)+3.7);vec3 way=vec3(fract(v.y*91.7),v.y,fract(v.y*41.3))-.5;
      float side=titanBank(v.x,.06,m/8.5),gap=1.-titanBank(v.x,.05,m/8.5),some=.35+.65*step(.45,fract(v.y*17.9));
      float open=smoothstep(.50,.74,titanNoise(p/19.+4.));
      some*=side;tilt+=way*.95*chips*some*(1.-gap*open);tone+=(.15*(fract(v.y*63.1)-.5)-(.03+.27*open)*gap)*chips*some;
     }
     if(c>0.){float v=titanCrease(p/6.5);height+=1.2*v*c;tone+=.20*(v-.55)*c;}
     if(d>0.){float v=titanNoise(p/1.6);height+=.42*v*d;tone+=.20*(v-.5)*d;}
     // Grass and moss hold on where the rock faces up, thickest low down.
     float up=smoothstep(.30,.72,n.z),damp=titanNoise(p/37.+11.);
     float moss=smoothstep(.36,.62,damp*.62+up*.42)*(1.-smoothstep(560.,900.,tall))*(1.-smoothstep(.55,.8,dot(col,vec3(.4))));
     col=mix(col,vec3(.235,.27,.125)*(.35+1.5*dot(col,vec3(.4))),moss*(.72-.56*yard));
     col*=mix(vec3(1.),vec3(1.09,1.,.88),.6*titanNoise(p/143.+3.));
     // Dark runs of water below the ledges.
     float run=smoothstep(.52,.78,titanNoise(vec3(p.xy/13.,p.z/170.)))*(1.-up);tone-=.20*run*SHOW(13.);
     gloss=.10+.34*run+.4*wet;polish=26.+50.*run;gloss*=1.-.8*moss;
     // Bedding planes. Thick beds stay visible across a valley.
     float bed=fract(p.z/31.+2.3*warp),thin=fract(p.z/7.4+5.*warp);
     tone-=.17*smoothstep(.80,.96,bed)*(1.-smoothstep(.97,1.,bed))*SHOW(26.);
     tone-=.13*smoothstep(.62,.9,thin)*SHOW(7.);
     // Molten seams deep in the chest and throat, breathing slowly.
     float core=smoothstep(330.,520.,tall)*(1.-smoothstep(760.,900.,tall));
     float seam=abs(titanNoise(p/74.+vec3(3.,7.,1.))-.5)+.35*abs(titanNoise(p/23.)-.5);
     float width=.017+.35*min(.05,m/90.);
     float heat=(1.-smoothstep(width*.35,width,seam))*core*(1.-smoothstep(.62,.86,dot(col,vec3(.4)))),beat=.62+.38*sin(t*.55+p.z*.006);
     glow+=vec3(1.,.30,.06)*heat*beat*(.62+.7*night);
     glow+=vec3(.42,.09,.015)*(1.-smoothstep(width,width*5.,seam))*core*beat*night*.5;
    }else if(family==1){
     // Old hide. Folds lie across the limb, and cracks run between raised
     // cells the way they do in an elephant's skin.
     float a=SHOW(64.),b=SHOW(24.),c=SHOW(7.5),d=SHOW(1.8);
     if(a>0.){float v=titanCrease(p/vec3(130.,130.,38.));height+=8.*v*a;tone+=.20*(v-.6)*a;}
     // Under the mane everything is hair: long streaks that run with the limb.
     // The head, hands and feet are bare.
     float hair=smoothstep(215.,330.,tall)*(1.-step(3329.,p.z)*step(p.z,3645.))*(1.-step(3963.,p.z)*step(p.z,4597.));
     if(hair>0.){float wide=SHOW(9.),fine=SHOW(3.);
      float v=titanNoise(p/vec3(9.,9.,95.)),w=titanNoise(p/vec3(3.,3.,48.));
      fur=hair;height+=hair*(4.2*v*wide+1.2*w*fine);tone+=hair*(.42*(v-.5)*wide+.30*(w-.5)*fine);}
     b*=1.-hair;c*=1.-hair;d*=1.-.7*hair;
     if(b>0.){vec2 v=titanScale(p/vec3(24.,24.,17.));float cell=1.-smoothstep(.30,.72,v.x);height+=2.6*cell*b;tone+=(.20*(cell-.6)+.08*(v.y-.5))*b;}
     if(c>0.){vec2 v=titanScale(p/vec3(7.5,7.5,5.5));float cell=1.-smoothstep(.34,.70,v.x);height+=.8*cell*c;tone+=(.18*(cell-.6)+.06*(v.y-.5))*c;}
     if(d>0.){float v=titanNoise(p/vec3(1.8,1.8,4.));height+=.22*v*d;tone+=.14*(v-.5)*d;}
     gloss=(1.-hair)*(.16+.4*wet);polish=18.;
     // Mud dries pale on the shins and dust settles on the back.
     col=mix(col,vec3(.36,.31,.24)*(.4+1.2*dot(col,vec3(.4))),.55*(1.-smoothstep(60.,330.,tall+70.*titanNoise(p/41.)))+.16*smoothstep(.3,.8,n.z));
     // Living light runs up through the folds toward the head.
     float line=abs(titanNoise(p/vec3(96.,96.,150.)+vec3(5.,1.,2.))-.5),width=.010+.35*min(.04,m/110.);
     float beat=pow(.5+.5*sin(tall*.0125-t*1.02),5.);
     float vein=(1.-smoothstep(width*.3,width,line))*smoothstep(180.,520.,tall);
     glow+=vec3(.10,.68,.88)*vein*(.04+.6*beat)*(.16+.9*night);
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
     // Copper turns green unevenly, and stays brown where rain never lies.
     float old=step(col.r+.02,col.g)*(1.-metal);
     if(old>0.){
      float run=titanNoise(vec3(turn/12.,2.,p.z/75.)),bare=smoothstep(.50,.72,.55*run+.55*titanNoise(p/31.));
      col=mix(col,vec3(.33,.20,.12)*(.5+1.1*dot(col,vec3(.4))),old*(.25+.6*bare));
      tone-=old*(.22*(1.-smoothstep(.8,1.+m,abs(mod(turn,34.)-17.)))*b+.25*(run-.4));
     }
     gloss=max(metal*.62,.42*step(col.b+.10,col.r))*(1.-.55*smoothstep(.5,.75,titanNoise(p/29.+6.)));polish=55.;
     if(c>0.){float v=titanNoise(p/3.2);tone+=.08*(v-.5)*c;height+=.14*v*c;}
     float rim=1.-abs(dot(n,normalize(rel)));
     col+=surfaceHorizon.rgb*rim*rim*rim*.12*(.4+metal);
    }else{
     // Plating by storeys. The flat sides let windows use a wall's own axes.
     vec3 wall=abs(cross(dFdx(p),dFdy(p)));wall/=max(1.e-9,length(wall));
     float u=wall.x>wall.y?p.y:p.x,upright=1.-smoothstep(.45,.7,wall.z);
     vec2 at=wall.z>.7?p.xy:vec2(u,p.z);
     // Tall panels in straight rows, each with a rim, a few with a recessed
     // field. Nothing is staggered, or a hull reads as a brick wall.
     vec2 full=vec2(52.,96.),plate=floor(at/full),in1=at-plate*full;
     float own=titanHash(vec3(plate,3.)),half1=step(.5,own)*full.y*.5;
     vec2 to=min(in1,full-in1);if(half1>0.)to.y=min(to.y,abs(in1.y-half1));
     float rim=min(to.x,to.y),seam=(1.-smoothstep(.7,.7+max(1.,1.3*m),rim))*SHOW(12.),bevel=smoothstep(1.,4.5,rim)*(1.-smoothstep(5.,8.5,rim))*SHOW(9.);
     float field=step(.62,fract(own*7.7))*smoothstep(9.,9.8+m,rim)*SHOW(20.);
     vec2 stud=abs(vec2(to.x-6.,mod(in1.y,12.)-6.));float rivet=(1.-smoothstep(.5,.9+m,length(stud)))*SHOW(3.);
     tone+=.09*(own-.5)*SHOW(60.)-.30*seam+.07*bevel-.10*field+.18*rivet;height+=.9*bevel-1.4*seam-1.1*field+.5*rivet;
     // Louvres in some of the fields.
     float slat=abs(fract(at.y/4.2)-.5);tone-=field*step(.80,fract(own*31.3))*.34*smoothstep(.18,.34,slat)*SHOW(4.2);
     float rust=titanNoise(p/vec3(17.,17.,52.))*titanNoise(p/71.+9.);
     tone-=.32*smoothstep(.22,.5,rust);col=mix(col,col*vec3(1.12,.84,.66),.55*smoothstep(.27,.55,rust));
     gloss=.85*(1.-.8*smoothstep(.22,.5,rust))*(.7+.6*(own-.5))*(1.-seam);polish=110.;tilt+=.05*(vec3(own,fract(own*13.7),fract(own*91.3))-.5)*SHOW(60.);
     float fine=SHOW(2.6);if(fine>0.)tone+=.12*(titanNoise(p/2.1)-.5)*fine;
     // Whole districts of the hull are inhabited. Far away their windows
     // merge into a warm haze of the same brightness.
     float district=step(.60,titanHash(vec3(plate,11.)))*upright*(1.-field)*smoothstep(9.,11.,to.x);
     vec2 cell=at/vec2(4.6,8.),id=floor(cell),in2=abs(fract(cell)-.5);
     float show=SHOW(9.);
     float pane=(1.-smoothstep(.24,.24+m/4.6+.02,in2.x))*(1.-smoothstep(.20,.20+m/8.+.02,in2.y));
     float who=titanHash(vec3(id,29.)),on=step(.44,who)*(.55+.9*fract(who*31.7));
     float light=mix(.115,pane*on,show)*district;
     tone-=.30*pane*district*show*(1.-night);
     glow+=mix(vec3(1.,.70,.33),vec3(.72,.90,1.),step(.83,fract(who*71.3))*show)*light*(.20+1.12*night);
     // Cold sky along every edge that turns away.
     float edge=1.-abs(dot(n,normalize(rel)));
     col+=surfaceHorizon.rgb*edge*edge*edge*.16;
    }
    // Underfoot, for whoever stands on it: grit, pores or worn metal, down to
    // a boot print's size.
    // The ground a player walks on needs marks of a size with the player, or
    // nobody can tell how it lies: slabs, folds and tread between one step and
    // the length of a house.
    if(yard>0.&&family!=2&&family<4){
     if(family==0){
      // Broken slabs. Some stay whole, others fall apart into small ones.
      float bend=titanNoise(p/17.+5.);
      vec2 s=titanCrack(p/vec3(13.,8.5,8.)+1.1*bend+.30*titanNoise(p/3.1)),q=pace>0.?titanCrack(p/2.9+.5*titanNoise(p/1.7)):vec2(1.,.5);
      float open=.015+.075*titanNoise(p/9.+8.),side=titanBank(s.x,.05,m/8.),gap=1.-titanBank(s.x,open,m/8.),small=side*titanBank(q.x,.1,m/2.9),split=(1.-titanBank(q.x,.07,m/2.9))*side*step(.62,s.y);
      height-=.42*gap*SHOW(.32)+.12*split*SHOW(.13);
      tone+=yard*(.30*side*(s.y-.5)-.24*gap*smoothstep(.42,.68,titanNoise(p/15.+2.)))+pace*(.10*small*(q.y-.5)-.20*split*SHOW(1.1));
      // Moss keeps to the damp joints.
      float damp=smoothstep(.52,.74,titanNoise(p/23.+31.));gap*=.25+.75*damp;
      col=mix(col,vec3(.19,.24,.10)*(.4+1.2*dot(col,vec3(.4))),.6*yard*gap*smoothstep(.35,.6,bend));
      // Lichen on the older slabs, in rings a few steps across.
      float ring=side*smoothstep(.60,.70,titanNoise(p/1.7+20.*s.y))*step(.5,fract(s.y*7.3))*pace;
      col=mix(col,mix(vec3(.55,.50,.26),vec3(.42,.47,.40),step(.75,s.y))*(.4+.9*dot(col,vec3(.4))),.5*ring);
     }else if(family==1){
      vec2 s=titanCrack(p/vec3(6.4,6.4,4.6)+.25*titanNoise(p/3.)),q=pace>0.?titanCrack(p/1.5):vec2(1.,.5);
      float side=titanBank(s.x,.05,m/4.6),fold=1.-titanBank(s.x,.075,m/4.6),line=1.-titanBank(q.x,.11,m/1.5);
      height-=.42*fold*SHOW(.24)+.09*line*SHOW(.13);
      // Worn pale on top of every cell, dark in the folds.
      tone+=(1.-.8*fur)*(yard*(.20*smoothstep(.05,.5,s.x)-.20*fold+.10*side*(s.y-.5))+pace*(.08*smoothstep(.05,.4,q.x)-.14*line));
     }else{
      // Tread: short raised bars that turn from one square to the next.
      float hue=max(col.r,max(col.g,col.b))-min(col.r,min(col.g,col.b)),metal=1.-smoothstep(.06,.16,hue);
      vec3 flatness=abs(normalize(cross(dFdx(p),dFdy(p))));
      vec2 at=flatness.z>.6?p.xy:flatness.x>flatness.y?p.yz:p.xz;
      float open=smoothstep(.55,.8,flatness.z)*metal;
      vec2 big=abs(fract(at/vec2(21.,14.))-.5)*vec2(21.,14.);
      float joint=smoothstep(.34+m,.10,min(10.5-big.x,7.-big.y)),bolt=1.-smoothstep(.22,.34+m,length(vec2(10.5,7.)-big-vec2(.9)));
      tone+=yard*open*(.16*(titanHash(vec3(floor(at/vec2(21.,14.)),5.))-.5)-.5*joint+.25*bolt);height+=open*(.10*bolt-.12*joint)*SHOW(.3);
      vec2 cell=at/.9,id=floor(cell),in2=fract(cell)-.5;in2=mod(id.x+id.y,2.)<1.?vec2(in2.x+in2.y,in2.x-in2.y):vec2(in2.x-in2.y,in2.x+in2.y);
      float bar=(1.-smoothstep(.40,.50,abs(in2.x)))*(1.-smoothstep(.07,.13+m,abs(in2.y)))*SHOW(.8);
      height+=.03*bar*open*SHOW(.12);tone+=.20*bar*open;
     }
    }
    float near=SHOW(.42),nearest=SHOW(.09);
    if(near>0.&&family<4){
     bool stiff=family>1;
     float v=titanNoise(p/(stiff?vec3(.42,.42,2.1):vec3(.42))),w=titanCrease(p/(family==1?vec3(1.1,1.1,.7):vec3(1.3)));
     height+=near*(stiff?.012*v:.075*v+.10*w);tone+=near*((stiff?.10:.22)*(v-.5)+(stiff?.05:.16)*(w-.6));
     if(nearest>0.){float u=titanNoise(p/.09);height+=.012*u*nearest*(stiff?.3:1.);tone+=(stiff?.08:.18)*(u-.5)*nearest;}
    }
    // Relief lit by the real sun, from the height field's screen slope.
    vec3 r1=cross(dy,n),r2=cross(n,dx);
    float det=dot(dx,r1);
    vec3 grade=sign(det)*(clamp(dFdx(height),-2.*m,2.*m)*r1+clamp(dFdy(height),-2.*m,2.*m)*r2);
    vec3 bent=normalize(normalize(abs(det)*n-grade+1.e-9)+tilt-n*dot(tilt,n));
    float turn=dot(bent,solarRay)-dot(n,solarRay),sky=bent.z-n.z;
    col*=max(.18,1.+tone+clamp(.95*turn*(1.-night)+.30*sky,-.62,.75));
    // What it mirrors: blue above, haze at the edge of the land, the land
    // itself from below, and the sun as a streak on whatever is polished.
    // Light that comes back up from the ground warms the undersides.
    vec3 eye=rel/max(.001,away),back=reflect(eye,bent),lit=vec3(.30,.33,.40)+ambient*.75;
    float day=1.-night,graze=pow(clamp(1.+dot(eye,bent),0.,1.),4.),sun=smoothstep(-.02,.16,dot(n,solarRay))*smoothstep(.0,.10,solarRay.z)*(1.-.85*wet);
    col*=1.+vec3(.17,.09,-.02)*max(0.,-bent.z)*day;
    if(gloss>.01){
     vec3 around=mix(surfaceHorizon.rgb,vec3(.23,.44,.76)*lit,smoothstep(.02,.62,back.z));
     around=mix(vec3(.30,.27,.21)*lit,around,smoothstep(-.16,.05,back.z));
     col=mix(col,around*(.30+1.05*col),clamp(gloss,0.,1.)*(.34+.60*graze));
     col+=vec3(1.,.90,.74)*min(.8,gloss*polish*.014)*pow(max(0.,dot(back,solarRay)),polish)*sun*day;
    }
    // Against the light the ends of the hair catch fire.
    col+=vec3(1.,.84,.62)*fur*graze*pow(max(0.,dot(eye,solarRay)),2.)*.55*day*(1.-.8*wet);
    // Air is thickest by the ground, so the feet pale before the crown does.
    // Seen from high up the sight line runs above most of it, as the land
    // around the feet does, so color and light carry much farther there.
    float clear=max(clarity,.85*smoothstep(150.,1600.,hide.w-rel.z)),far=smoothstep(1800.,6500.,away);
    col=max(vec3(0.),mix(vec3(dot(col,vec3(.3,.5,.2))),col,1.+.45*far))*(1.+.22*far);
    float reach=away*mix(.00030,.000080,smoothstep(-40.,1050.,hide.w))*(1.+1.1*wet)*(1.-.84*clear);
    float air=1.-exp(-reach*(1.+.25*reach));
    col=mix(col,surfaceHorizon.rgb,air);
    return col+glow*(1.-.72*air);
   }
   // Soft shadow of a body and two legs across everything below. Each
   // is a capsule seen along the sun. The penumbra widens with distance.
   float titanEclipse(vec3 q){
    float shade=0.;
    for(int i=0;i<8;i+=4){
     if(i/4>=titanShades)break;
     // One with an own middle: any body and three ends, each with its radius.
     vec4 body=titanShade[i],own=titanShade[i+3];bool free=own.w>0.;
     if(free){body.w=own.w;body.xyz=own.xyz;}
     vec3 mid=body.xyz-q;
     float along=dot(mid,solarRay);
     if(dot(mid,mid)-along*along>(free?4000000.:2250000.*body.w*body.w))continue;
     for(int j=0;j<3;j++){
      // Hip to head, then hip to each foot.
      float k=body.w,r=free?titanShade[i+j].w:(j==0?222.:92.)*k;
      vec3 hip=mix(vec3(body.xy,min(titanShade[i+1].z,titanShade[i+2].z)-60.*k),body.xyz,.47);
      if(free)hip=own.xyz;
      vec3 a=hip-q,b=titanShade[i+j].xyz-hip;
      // Flatten along the sun, then take the distance to the segment.
      float front=max(dot(a,solarRay),dot(a+b,solarRay));if(front<0.)continue;
      vec3 a2=a-solarRay*dot(a,solarRay),b2=b-solarRay*dot(b,solarRay);
      float s=clamp(-dot(a2,b2)/max(1.,dot(b2,b2)),0.,1.);
      float taper=free?mix(max(1.,own.w/max(1.,r)),1.,s):j==0?mix(.95,.72,s*s):mix(1.2,.95,s);
      float soft=8.+.011*front;
      float lit=smoothstep(r*taper-soft,r*taper+soft,length(a2+b2*s));
      shade=max(shade,1.-lit);
     }
    }
    return shade*smoothstep(.03,.12,solarRay.z)*(1.-.75*wet);
   }`
