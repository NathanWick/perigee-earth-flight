// The houses of a planned town (quarter.h). Near ones stand one by one with
// lattice windows and eaves, farther ones as walls and a roof, and the rest as
// one ridge for a few neighbours.
namespace quarter {
bool moved,scorched;
void gable(V o,V a,V b,float z0,float eave,float ridge,float out,V wall,V tile,bool ends){
 // a runs along the ridge, b across it.
 const V up{0,0,1};
 const V p[4]={o-a-b,o+a-b,o+a+b,o-a+b};
 for(int i=0;i<4;i++){
  const V u=p[i],w=p[(i+1)&3];
  if(dot(cross(w-u,up),(eye-modelTile)-u)<0)continue;
  surface(u+up*z0,w+up*z0,w+up*eave,wall);surface(u+up*z0,w+up*eave,u+up*eave,wall);
  if(ends&&(i&1))surface(u+up*eave,w+up*eave,(u+w)*.5f+up*ridge,wall*.94f);
 }
 const float k=1+out;const V l=a*(1+.7f*out),s=b*k,top=up*ridge,low=up*(eave-(ridge-eave)*out);
 surface(o-l-s+low,o+l-s+low,o+l+top,tile);surface(o-l-s+low,o+l+top,o-l+top,tile);
 surface(o+l+s+low,o-l+s+low,o-l+top,tile*.96f);surface(o+l+s+low,o-l+top,o+l+top,tile*.96f);
}
void plank(V o,V a,V b,V c,V col){
 for(int s=-1;s<=1;s+=2){
  auto face=[&](V n,V u,V v){const V m=o+n*float(s);if(dot(n*float(s),(eye-modelTile)-m)<0)return;
   surface(m-u-v,m+u-v,m+u+v,col);surface(m+u+v,m-u+v,m-u-v,col);};
  face(a,b,c);face(b,c,a);face(c,a,b);
 }
}
void one(const Placed &site,const House &h,int row,float d){
 V m=placed(h.p,h.q,0);
 const float down=fallen(m.x,m.y,h.id);
 V o=site.at(zeroX+m.x,zeroY+m.y,level);
 V a=placed(h.hp,0,0),b=placed(0,h.hq,0);
 const float tone=.82f+.3f*rand1(h.id+11);
 V wall=(h.plaster?mix(rgb(0xcfc3a8),rgb(0xb7a98c),rand1(h.id+12)):mix(rgb(0x6b5641),rgb(0x8a7560),rand1(h.id+12)))*tone;
 V tile=mix(rgb(0x565b61),rgb(0x747069),rand1(h.id+13))*(.9f+.2f*rand1(h.id+14));
 if(down>0){
  // The frame leans away from the burst and folds. The roof comes down on it.
  const V away=norm(V{m.x-burstX,m.y-burstY,.001f});
  const float s=1-down,dust=.75f*down;
  wall=mix(mix(wall,rgb(0x85745f),dust),rgb(0x2b2724),.75f*burnt);tile=mix(mix(tile,rgb(0x83776a),.7f*dust),rgb(0x3a3532),.7f*burnt);
  const float heap=.35f+.35f*rand1(h.id+15)-.25f*burnt;
  o=o+away*(h.eave*.55f*down*(.5f+rand1(h.id+16)));
  if(down<.98f){gable(o,a,b,0,mx(.1f,h.eave*s+heap*down),mx(.3f,h.ridge*s+(heap+.7f)*down),.16f,wall,tile,true);return;}
  // What is left: two slabs of roof at odd angles over broken timber.
  const V up{0,0,1};
  for(int k=0;k<2;k++){
   if(burnt>.5f&&rand1(h.id+40+k)<burnt*.8f)continue;
   const float t=TAU*rand1(h.id+20+k),g=.25f+.3f*rand1(h.id+22+k);
   const V l=norm(a+b*(rand1(h.id+24+k)-.5f)),w=norm(cross(up,l)+up*(g*(k?1:-1)));
   plank(o+a*(k?.42f:-.42f)+b*(.3f*cos1(t))+up*(heap+.3f*rand1(h.id+26+k)),l*(h.hp*.55f),w*(h.hq*.8f),norm(cross(l,w))*.09f,tile);
  }
  for(int k=0;k<(d<90?7:d<260?3:1);k++){
   const float t=TAU*rand1(h.id+50+k),g=.5f*rand1(h.id+60+k);
   const V l=V{cos1(t),sin1(t),g*.6f},w=norm(cross(l,up));
   plank(o+a*(1.8f*rand1(h.id+70+k)-.9f)+b*(1.8f*rand1(h.id+80+k)-.9f)+up*(heap*.8f+g),l*(1.1f+1.3f*rand1(h.id+90+k)),w*.07f,norm(cross(l,w))*.06f,wall*(.75f+.4f*rand1(h.id+95+k)));
  }
  return;
 }
 const V up{0,0,1};
 const float low=h.tall?2.7f:h.eave;
 gable(o,a,b,-.2f,h.eave,h.ridge,.17f,wall,tile,true);
 if(d>190)return;
 // The street front: a band of lattice, a door, and a small roof between the storeys.
 const V out=placed(0,row?1.f:-1.f,0),l=norm(a),face=o+out*h.hq;
 const V dark=wall*.42f,paper=mix(rgb(0xd9d0b4),wall,.35f);
 auto pane=[&](V at,V u,float z0,float z1,V col){
  const V p=at-u,q=at+u;V n=cross(q-p,up);const bool flip=dot(n,out)<0;
  const V r=flip?q:p,t=flip?p:q;
  surface(r+up*z0,t+up*z0,t+up*z1,col);surface(r+up*z0,t+up*z1,r+up*z1,col);
 };
 const V skin=face+out*.03f;
 const float door=h.hp*(rand1(h.id+17)<.5f?-.55f:.55f);
 pane(skin+l*door,l*(h.hp*.32f),.05f,2.05f,paper*.8f);
 pane(skin-l*(door*.72f),l*(h.hp*.44f),.75f,2.05f,dark);
 if(h.tall){
  pane(skin,l*(h.hp*.8f),3.45f,4.6f,dark);
  const V e=l*(h.hp+.35f),w=face+out*1.05f;V p=face-e+up*(low+.32f),q=face+e+up*(low+.32f),r=w+e+up*(low-.1f),s=w-e+up*(low-.1f);
  if(dot(cross(q-p,r-p),up)<0){V t=p;p=q;q=t;t=r;r=s;s=t;}
  surface(p,q,r,tile);surface(p,r,s,tile);surface(p,r,q,wall*.6f);surface(p,s,r,wall*.6f);
 }
 if(d>70)return;
 const V slat=wall*.8f;
 for(int f=0;f<(h.tall?2:1);f++){
  const V c=f?skin:skin-l*(door*.72f);const float half=h.hp*(f?.8f:.44f),z0=f?3.45f:.75f,z1=f?4.6f:2.05f;
  const int n=int(half/.11f);
  for(int k=-n;k<=n;k++)pane(c+l*(k*.11f)+out*.03f,l*.022f,z0,z1,slat);
 }
 pane(skin+l*door+out*.02f,l*.03f,.05f,2.05f,dark);
}
void draw(){
 if(!on||planet::id||h>6000||!near(X,Y,9000))return;
 Placed site;
 const float saved=fade;
 const float u=float(double(X)+cameraTail.x-zeroX),v=float(double(Y)+cameraTail.y-zeroY);
 float p,q;turned(u,v,p,q);
 const int ci=int(fl(p/wide)),cj=int(fl(q/deep));
 const float fine=shadowPass?1e9f:gpu?430:240;
 const int span=shadowPass?3:side;
 axisX={1,0,0};axisY={0,1,0};axisZ={0,0,1};
 // From the eye outward, so that a full buffer loses only the farthest rows.
 for(int ring=0;ring<=span;ring++)for(int e=0;e<(ring?8*ring:1);e++){
  const int s=ring?e/(2*ring):0,t=ring?e%(2*ring)-ring:0;
  const int i=ci+(s==0?t:s==1?ring:s==2?-t:-ring),j=cj+(s==0?-ring:s==1?t:s==2?ring:-t);
  const int c=cellOf(i,j);if(c<0||!stands[c])continue;
  if(count>CAP-190000&&!shadowPass)break;
  const V m=placed((i+.5f)*wide,(j+.5f)*deep,0);
  const float d=root(sq(m.x-u)+sq(m.y-v)+sq(h)),r=.5f*root(wide*wide+deep*deep)+6;
  const V o=site.at(zeroX+m.x,zeroY+m.y,level);
  if(!shadowPass&&!visibleCam(modelCam(o+V{0,0,3}),r))continue;
  fade=fog(d);origin={};detail=sm(74,12,d);
  const U bits=stands[c];
  if(d<fine){
   for(int k=0;k<2*along;k++)if(bits>>k&1){
    const auto n=house(i,j,k);const V at=placed(n.p,n.q,0);
    one(site,n,k/along,root(sq(at.x-u)+sq(at.y-v)+sq(h)));
   }
   continue;
  }
  const int group=d<1500?2:4;
  for(int row=0;row<2;row++)for(int k=0;k<along;k+=group){
   const U part=bits>>(row*along+k)&((1u<<group)-1);if(!part)continue;
   int a=0,b=group-1;while(!(part>>a&1))a++;while(!(part>>b&1))b--;
   const auto n=house(i,j,row*along+k+a),w=house(i,j,row*along+k+b);
   const float half=(w.p+w.hp-n.p+n.hp)*.5f;const V at=placed(n.p-n.hp+half,n.q,0);
   const float down=fallen(at.x,at.y,n.id);
   if(down>.98f&&burnt>.6f&&rand1(n.id+41)<burnt)continue;
   V wall=n.plaster?rgb(0xc3b79c):rgb(0x79634d),tile=mix(rgb(0x565b61),rgb(0x747069),rand1(n.id+13));
   wall=mix(mix(wall,rgb(0x85745f),.75f*down),rgb(0x2b2724),.75f*burnt*down);tile=mix(mix(tile,rgb(0x83776a),.6f*down),rgb(0x3a3532),.7f*burnt*down);
   gable(site.at(zeroX+at.x,zeroY+at.y,level),placed(half,0,0),placed(0,n.hq,0),-.2f,mix(n.eave,.5f,down),mix(n.ridge,1.1f+.5f*rand1(n.id+15),down),.14f,wall,tile,false);
  }
 }
 // Stone quays hold the rivers in, with a path along the top. They stand a
 // little out into the water, so the slope of the ground stays behind them.
 if(!shadowPass)for(int k=0;k<nRivers&&count<CAP-170000;k++){
  const auto &w=rivers[k];const float du=w.u-w.x,dv=w.v-w.y,len=root(du*du+dv*dv);if(len<1)continue;
  const V f{du/len,dv/len,0};
  for(int s=-1;s<=1;s+=2){
   V last{};bool held=false;float step=12;
   for(float t=-9;t<len+9;t+=step){
    const float m=sat(t/len);const float off=mix(w.from,w.to,m)-1.5f;V a{w.x+f.x*t-s*f.y*off,w.y+f.y*t+s*f.x*off,0};
    const float d=root(sq(a.x-u)+sq(a.y-v)+sq(h));
    step=d<700?9.f:d<2000?24.f:60.f;
    const bool good=d<4200&&sq(a.x)+sq(a.y)<sq(reach+200)&&bank(a.x,a.y)>-2.7f;
    if(good&&held&&(visibleCam(modelCam(site.at(zeroX+a.x,zeroY+a.y,level)),70))){
     fade=fog(d);
     const V in{-s*f.y,s*f.x,0},p=site.at(zeroX+last.x,zeroY+last.y,0),q=site.at(zeroX+a.x,zeroY+a.y,0),top{0,0,level+.12f},low{0,0,-1.6f};
     const V stone=mix(rgb(0x8a877c),rgb(0x747468),rand1(U(k*977+int(t/9))));
     auto quad=[&](V a,V b,V c,V d,V col){surface(a,b,c,col);surface(a,c,d,col);};
     if(s>0){quad(q+low,p+low,p+top,q+top,stone);quad(q+top,p+top,p+top+in*5.1f,q+top+in*5.1f,rgb(0xa39d8c));}
     else{quad(p+low,q+low,q+top,p+top,stone);quad(p+top,q+top,q+top+in*5.1f,p+top+in*5.1f,rgb(0xa39d8c));}
    }
    last=a;held=good;
   }
  }
 }
 // Where a road meets the water it goes on as a bridge.
 if(!shadowPass)for(int k=0;k<nRoads&&count<CAP-150000;k++){
  const auto &w=roads[k];const float du=w.u-w.x,dv=w.v-w.y,len=root(du*du+dv*dv);
  constexpr float step=9;const V f{du/len,dv/len,0},n{-f.y,f.x,0};
  for(float t=step*.5f;t<len;t+=step){
   const float a=w.x+f.x*t,b=w.y+f.y*t;if(sq(a)+sq(b)>sq(reach)||bank(a,b)>step*.6f)continue;
   const float d=root(sq(a-u)+sq(b-v)+sq(h));fade=fog(d);
   const V o=site.at(zeroX+a,zeroY+b,level+.25f);
   if(!visibleCam(modelCam(o),14))continue;
   const float half=mix(w.from,w.to,t/len);
   plank(o,f*(step*.5f+.02f),n*half,V{0,0,.3f},rgb(0x9b958a));
   if(d>1600)continue;
   for(int s=-1;s<=1;s+=2)plank(o+n*(s*(half-.15f))+V{0,0,.75f},f*(step*.5f+.02f),n*.15f,V{0,0,.42f},rgb(0xa8a296));
   if(int(t/step)%3==0)plank(o+V{0,0,-2.2f},f*.6f,n*(half*.8f),V{0,0,2},rgb(0x77736b));
  }
 }
 fade=saved;
}
// The page writes the plan, then opens the town in a world that nothing keeps.
// reach, blend, level, turn, block length and depth, lane, seed, then how many
// rivers, roads and clearings, then six or three numbers for each.
API(quarterOpen) int quarterOpen(double x,double y){
 const float *a=plan;
 zeroX=x;zeroY=y;reach=mn(4000,mx(80,a[0]));blend=mn(3000,mx(40,a[1]));level=mn(400,mx(1,a[2]));
 turnC=cos1(a[3]);turnS=sin1(a[3]);wide=mn(200,mx(40,a[4]));deep=mn(120,mx(24,a[5]));lane=mn(20,mx(2,a[6]));salt=U(int(a[7]))*0x9e3779b1u;
 nRivers=mn(most,int(a[8]));nRoads=mn(most,int(a[9]));nClear=mn(most,int(a[10]));
 sound=mn(60,mx(1,a[11]));salty=a[12]>0;
 homes=a[13];lawn=int(a[14]);a+=15;
 for(int i=0;i<nRivers;i++,a+=6)rivers[i]={a[0],a[1],a[2],a[3],a[4],a[5]};
 for(int i=0;i<nRoads;i++,a+=6)roads[i]={a[0],a[1],a[2],a[3],a[4],a[5]};
 for(int i=0;i<nClear;i++,a+=3)clearings[i]={a[0],a[1],a[2]};
 front=-1;ruin=burnt=0;lay();on=true;++stamp;moved=scorched=true;
 ponds::clearWoods();++revision;bedCache::brush(int(fl(x)),int(fl(y)),int(reach+blend)+60);
 int n=0;for(U b:stands)for(;b;b&=b-1)n++;
 return n;
}
API(quarterClose) void quarterClose(){
 if(!on)return;
 on=false;++stamp;moved=scorched=true;
 ponds::clearWoods();++revision;bedCache::brush(int(fl(zeroX)),int(fl(zeroY)),int(reach+blend)+60);
}
// A wave from this spot has come `metres` far. Houses within about `ruin` come
// down as it passes, and `ash` 0 to 1 is how far fire has gone through them.
API(quarterWave) void quarterWave(float u,float v,float metres,float far,float ash){
 if(!on||(burstX==u&&burstY==v&&ab(front-metres)<1&&ruin==far&&ab(burnt-ash)<.01f))return;
 burstX=u;burstY=v;ruin=far;
 const float edge=ruin*1.2f+700;
 if(mn(metres,edge)!=mn(front,edge)||ab(burnt-ash)>=.01f)moved=true;
 static float drawn;
 if(ab(mn(metres,edge)-drawn)>170||ab(burnt-ash)>=.05f){drawn=mn(metres,edge);scorched=true;}
 front=metres;burnt=ash;
}
API(quarterBank) float quarterBank(double x,double y){return near(x,y)?bank(x-zeroX,y-zeroY):9999;}
}
