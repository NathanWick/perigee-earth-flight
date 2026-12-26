namespace hollows {
API(caveMouth) int caveMouth(int i,int j){
 auto m=mouth(i,j);params[162]=m.x;params[163]=m.y;return m.valid?1+m.lava:0;
}

API(greatHall) int hall(int i,int j){
 auto m=mouth(i,j);if(!m.valid)return 0;
 for(int k=0;k<12;k++)if(giant(m.id,k)&&!(i==-8&&!j&&!k))
  return k*352+int(143+59*rand1(hash(m.id+U(k)*1597)+1));
 return 0;
}
API(cavePortal) int portalType(int i,int j){auto m=mouth(i,j);return m.valid?portal(0,m.id):-1;}
struct Deposit{int x,y,kind;float z;};
Deposit list[256];int total;
// Every deposit is one bed of country rock with separate ores set in it.
// The site's seed fixes how many there are and where each one sits, so a
// single number names an ore in the journal, in a save and between players.
constexpr int maxOres=9;
B tips[256],seats[256];
int ores(U id){return 6+hash(id^0x3ac99u)%4;}
// Middle of each ore from the centre of its site, then its reach. A mined
// ore has no reach. Filled only within range of the hand.
float parts[256*maxOres*4];
API(oreParts) float* oreParts(){return parts;}
API(oreTotal) int oreTotal(int i){return i>=0&&i<total?seats[i]:0;}
float lodeScale(U id){return 1.39f+.44f*rand1(id+913);}
float lodeSize[256];
API(oreScale) float oreScale(int i){return i>=0&&i<total?lodeSize[i]:0;}
API(oreCrystals) int oreCrystals(int index){return index>=0&&index<total?tips[index]:0;}
API(oreList) Deposit* oreList(){return list;}
API(oreCount) int oreCount(){return total;}
bool aiming;int aimX,aimY,aimPart;
API(targetOre) void targetOre(int on,int x,int y,int part){aiming=on;aimX=x;aimY=y;aimPart=part;}
// Key mineral state by site instead of searching every strike in the
// lifetime of the world for each ore in view. Farm plots draw separately.
struct Change{int x,y,action,gone;};
Change edits[65536],minerals[131072];int edited=0,sites=0;
Change& mineralAt(int x,int y){
 U i=seed(x,y)&131071;
 while(minerals[i].action&&(minerals[i].x!=x||minerals[i].y!=y))i=(i+1)&131071;
 return minerals[i];
}
API(clearField) void clearField(){
 if(sites)memset(minerals,0,sizeof minerals);
 edited=sites=0;
}
// 55 clears a whole deposit. 58 takes the ore numbered in its value. Older
// worlds stored 58 and 59 without one, for a first and second strike: read
// those as one and two ores gone.
API(fieldEdit) void fieldEdit(int x,int y,int op,int part){
 if(op==56){if(edited<65536)edits[edited++]={x,y,op,0};return;}
 Change &p=mineralAt(x,y);
 if(!p.action){if(sites>=98304)return;++sites;p={x,y,58,0};}
 if(op==55)p.action=55;
 else if(op==58&&part>0)p.gone|=part<=maxOres?1<<(part-1):0;
 else p.gone|=op==59?3:1;
}
bool spent(int x,int y,U id){
 if(!sites)return false;
 auto &p=mineralAt(x,y);int all=(1<<ores(id))-1;
 return p.action==55||(p.gone&all)==all;
}
API(oreTaken) int oreTaken(int x,int y,int part){
 auto &p=mineralAt(x,y);
 return p.action==55||p.action&&part>0&&(p.gone>>(part-1)&1);
}
double impact[5]={0,0,0,-1,0};
API(rockStrike) void rockStrike(double x,double y,float z,float t,int kind){
 impact[0]=x;impact[1]=y;impact[2]=z;impact[3]=t;impact[4]=kind;
}
V mineral(int k){return k==0?rgb(0xef9866):k==1?rgb(0xc2d3e3):rgb(0x78ead9);}
// A buried foot, chipped rim and slanting cap. Use the same number
// of faces as the low-detail ellipsoid but vary the breaks in the rock.
void boulder(V center,V size,V color,U seed,int n){
 V foot=center-axisZ*size.z;
 V top=center+axisZ*size.z+axisX*(size.x*.19f)+axisY*(size.y*.12f);
 V prev={},lip={};
 float spin=TAU*rand1(seed+102);
 for(int i=0;i<=n;i++){
  U k=seed+13*(i%n);
  float a=spin+TAU*((i%n)+.24f*rand1(k+1))/n;
  V side=axisX*(size.x*cos1(a))+axisY*(size.y*sin1(a));
  V lo=center+side*(.84f+.26f*rand1(k+2))-axisZ*(size.z*(.12f+.36f*rand1(k+3)));
  V hi=center+side*(.5f+.36f*rand1(k+4))+axisZ*(size.z*(.34f+.39f*rand1(k+5)));
  if(i){
   V tone=color*(.77f+.32f*rand1(k+6));
   surface(foot,lo,prev,tone*.71f);
   surface(prev,lo,hi,tone);surface(prev,hi,lip,tone*1.09f);
   surface(lip,hi,top,tone*1.19f);
  }
  prev=lo;lip=hi;
 }
}
// Six-sided points lean out of a common root. Seated in the bed, never
// floating: the lower end of every shaft is inside the rock.
void prism(V p,V along,float radius,V color,U seed,int sides){
 V up=norm(along),u=norm(cross(up,ab(dot(up,norm(axisX)))>.9f?axisY:axisX)),v=cross(up,u);
 V apex=p+along*(1.27f+.13f*rand1(seed+7))+u*(.23f*radius);
 V foot={},waist={},rim={};
 for(int k=0;k<=sides;k++){
  float a=TAU*(k%sides)/sides;
  V out=(u*cos1(a)+v*sin1(a))*radius;
  V f=p+out*.82f,b=p+along*.56f+out,r=p+along+out*.87f;
  if(k){
   V facet=mix(color,rgb(0xf5fbff),.28f*rand1(seed+24+k));
   V base=color*(.61f+.17f*rand1(seed+9+k));
   surface(foot,f,waist,base);surface(waist,f,b,base);
   surface(waist,b,rim,facet);surface(rim,b,r,facet*(1.04f+.16f*rand1(seed+19+k)));
   surface(rim,r,apex,mix(color,rgb(0xf3fbff),.28f+.52f*rand1(seed+34+k)));
  }
  foot=f;waist=b;rim=r;
 }
}
// One ore on the bed. `out` points away from the rock and has the length of
// one local unit, r is the reach of the lump in those units.
void nodule(V at,V out,float r,int kind,U seed,bool close){
 V color=mineral(kind)*(.86f+.24f*rand1(seed+6));
 V n=norm(out),u=norm(cross(n,ab(n.z)>.9f?V{1,0,0}:V{0,0,1})),v=cross(n,u);
 float unit=root(dot(out,out));
 V oldX=axisX,oldY=axisY,oldZ=axisZ;
 axisX=u*unit;axisY=v*unit;axisZ=out;
 if(kind==2){
  // Quartz: a tall point with shorter ones around it.
  int n=close?5:3;
  for(int j=0;j<n;j++){
   U s=hash(seed+113*j);
   float t=TAU*j/(n-1)+.6f*rand1(s+1),lean=j?.34f+.3f*rand1(s+3):.1f;
   V p=at+(axisX*cos1(t)+axisY*sin1(t))*(j?r*.42f:0)-axisZ*(r*.45f);
   prism(p,(axisZ+(axisX*cos1(t)+axisY*sin1(t))*lean)*(r*(j?.95f+.35f*rand1(s+4):1.62f)),r*(j?.23f:.34f)*unit,color,s,close?6:5);
  }
 }else if(kind==1){
  // Iron: stacked blocks with rust in the joints.
  boulder(at-axisZ*(r*.2f),{r*1.02f,r*.92f,r*.5f},mix(color,rgb(0x8a4a31),.72f),seed+3,6);
  for(int j=0;j<(close?4:2);j++){
   U s=hash(seed+59*j);
   float t=TAU*j/3+1.3f*rand1(s),k=r*(j?.4f+.15f*rand1(s+2):.58f);
   V p=at+(axisX*cos1(t)+axisY*sin1(t))*(j?r*.52f:0)+axisZ*(r*(j?.12f:.3f));
   boulder(p,{k,k*.86f,k*.94f},mix(color,rgb(0x8a4a31),.16f+.44f*rand1(s+5)),s,4);
  }
 }else{
  // Copper: rounded native lumps, weathered green low down.
  boulder(at-axisZ*(r*.22f),{r*1.03f,r*.94f,r*.46f},mix(color,rgb(0x4b9a83),.68f),seed+3,6);
  for(int j=0;j<(close?5:3);j++){
   U s=hash(seed+71*j);
   float t=TAU*j/4+rand1(s),k=r*(j?.36f+.16f*rand1(s+2):.62f);
   V p=at+(axisX*cos1(t)+axisY*sin1(t))*(j?r*.56f:0)+axisZ*(r*(j?.1f:.26f));
   oval(p,{k,k*.9f,k*.84f},color*(.86f+.26f*rand1(s+8)),close?7:5);
  }
 }
 axisX=oldX;axisY=oldY;axisZ=oldZ;
}
void ore(float x,float y,float z,U id,float dx=0,float dy=0,float full=39,float gone0=60){
 int a=fl(x),b=fl(y);if(total>=256||clearing::places&&clearing::at(x,y)||spent(a,b,id))return;
 int kind=hash(id)%3,gone=sites?mineralAt(a,b).gone:0;
 int n=ores(id),left=0;
 for(int k=0;k<n;k++)left+=!(gone>>k&1);
 float bulk=lodeScale(id);
 float d=root(sq(x-X)+sq(y-Y));
 // Tools look through the list. Further off an ore is only a picture.
 static float unlisted[maxOres*4];
 const bool within=d<60;
 float *part=within?parts+total*maxOres*4:unlisted;
 for(int k=0;k<maxOres*4;k++)part[k]=0;
 if(within){
  lodeSize[total]=bulk;
  tips[total]=left;seats[total]=n;
  list[total++]={a,b,kind,z};
 }
 bool shown=visible({a+.5f,b+.5f,z},1.65f*bulk);
 if(!shown&&d>12)return;
 LocalRig rig;
 space({a+.5f,b+.5f,z},rand1(id)*TAU,bulk*sm(gone0,full,d),d);
 // Match the half-metre centre used by the mining reticle.
 origin.x=(a-int(X))+.5f-(X-int(X));
 origin.y=(b-int(Y))+.5f-(Y-int(Y));
 // Seat the matrix in the face. Retain a little upward growth.
 if((dx||dy)&&axisZ.z>.0001f){
  float size=axisZ.z;
  axisZ=norm(V{-.82f*dx,-.82f*dy,1})*size;
  axisY=norm(cross(axisZ,axisX))*size;
  axisX=norm(cross(axisY,axisZ))*size;
 }
 V tone=mineral(kind);
 float side=.52f+.11f*rand1(id+611);
 V matrix=mix(rgb(0x343544),rgb(0x645a67),rand1(id+604));
 const V bed{.77f,side,.5f};
 if(shown){
  const bool fine=gpu&&boulders::live;
  if(fine)boulders::part(pos(0,0,-.05f),{bed.x*1.02f,bed.y*1.04f,.60f},matrix*1.25f,id,d<14?3:d<40?2:1);
  else boulder(pos(0,0,.14f),bed,matrix,id,9);
  // Low shoulders grow from the same stone and bury its foot. They stay
  // bare, so colour on the bed always means an ore that is still there.
  int slabs=4+hash(id+720)%3;
  for(int j=0;j<slabs;j++){
   float turn=TAU*j/slabs+rand1(id+41+j)*.38f,r=.2f+.1f*rand1(id+47+j);
   V socket=pos(.66f*cos1(turn),side*.92f*sin1(turn),.02f+.06f*rand1(id+58+j));
   if(fine)boulders::part(socket-axisZ*(.3f*r),{r*1.1f,r,r*1.25f},matrix*(.95f+.45f*rand1(id+79+j)),id+81*j,d<14?2:1);
   else boulder(socket,{r,.89f*r,r},matrix*(.69f+.39f*rand1(id+79+j)),id+81*j,5);
  }
  // Loose chips along the edge, gone before they are a few pixels across.
  float detail=sm(27,10,d);
  if(detail>.001f)for(int j=0;j<5;j++){
   float a=j*2.4f+.48f*rand1(id+630+j),w=(.05f+.06f*rand1(id+j+687))*detail;
   const V chip=pos(.93f*cos1(a),1.16f*side*sin1(a),.05f),paint=mix(matrix,tone,.1f);
   if(fine)boulders::part(chip,{1.3f*w,1.1f*w,1.3f*w},paint*1.2f,id+99*j,0);
   else oval(chip,{1.15f*w,w,.92f*w},paint,4);
  }
 }
 // One ore on the crown and the rest around the flanks at two heights,
 // all above the shoulders, where a pick can reach them.
 float spin=TAU*rand1(id+17);
 for(int k=0;k<n;k++){
  U seed=hash(id+197*k+5);
  float turn=spin+TAU*(k-1+.22f*rand1(seed+1))/(n-1);
  float polar=k?(k&1?1.02f:.8f)+.1f*rand1(seed+2):.16f;
  float ring=sin1(polar),rise=cos1(polar);
  V dir{ring*cos1(turn),ring*sin1(turn),rise};
  float r=(k?.17f:.2f)+.045f*rand1(seed+3);
  V at=pos(dir.x*bed.x*.86f,dir.y*bed.y*.86f,.14f+dir.z*bed.z*.9f);
  V out=axisX*dir.x+axisY*dir.y+axisZ*dir.z;
  if(gone>>k&1){
   // The empty socket, with a few splinters of the vein in it.
   if(shown&&d<45){
    // Snapped off: a dark stub of the bed, solid from every side.
    V n=norm(out),u=norm(cross(n,ab(n.z)>.9f?V{1,0,0}:V{0,0,1})),v=cross(n,u);
    V oldX=axisX,oldY=axisY,oldZ=axisZ;
    float unit=root(dot(out,out));
    axisX=u*unit;axisY=v*unit;axisZ=out;
    boulder(at-out*(r*.24f),{r*.92f,r*.84f,r*.46f},matrix*.62f,seed+3,6);
    if(d<16)for(int j=0;j<4;j++){
     float t=1.7f*j+k,w=.024f+.02f*rand1(seed+80+j);
     oval(at+(axisX*cos1(t)+axisY*sin1(t))*(r*.42f)+axisZ*(r*.1f),{w,w*.8f,w*.7f},mix(matrix,tone,.7f),4);
    }
    axisX=oldX;axisY=oldY;axisZ=oldZ;
   }
   continue;
  }
  V mid=at+out*(r*.35f)-origin;
  part[k*4]=mid.x;part[k*4+1]=mid.y;part[k*4+2]=mid.z;part[k*4+3]=r*bulk*1.15f;
  if(!shown)continue;
  int first=count;
  nodule(at,out,r,kind,seed,d<24);
  if(aiming&&a==aimX&&b==aimY&&k==aimPart-1)bonds::tint(first);
 }
}
// Rendering and contact use the same half-metre site, exposure,
// strike count and removal journal, including outside the camera frustum.
bool outcrop(int i,int j,double x,double y,float radius,float &a,float &b,U &id,float &dx,float &dy){
  id=seed(i,j);if(blank::bare()||rand1(id+702)>.39f)return false;
  a=(i+rand1(id+282))*13;b=(j+rand1(id+27))*13;
  if(sq(x-a)+sq(y-b)>radius*radius||raceway::lane(a,b)||highways::lane(a,b)||modified(fl(a),fl(b))||land(a,b)<.9f||shoreDistance(a,b)<1)return false;
  a=fl(a)+.5f;b=fl(b)+.5f;
  if(impactArea(a,b))return false;
  float z=terrainZ(a,b);
  dx=(terrainZ(a+2,b)-terrainZ(a-2,b))*.25f;
  dy=(terrainZ(a,b+2)-terrainZ(a,b-2))*.25f;
  float grade=root(dx*dx+dy*dy);
  // Exposure, not altitude or a whole biome, uncovers veins. A broad
  // folded seam concentrates outcrops across a slope. Leave occasional
  // loose pieces on flatter ground. Never retire an unfinished strike.
  bool struck=sites&&mineralAt(fl(a),fl(b)).action==58;
  if(!struck){
   if(grade>4.5f)return false;
   float relief=mx(ab(terrainZ(a+24,b)-terrainZ(a-24,b)),ab(terrainZ(a,b+24)-terrainZ(a,b-24)));
   float exposed=sm(.18f,.53f,grade)*(.27f+.73f*sm(5,20,relief));
   float seam=sm(.22f,.68f,noise(a*.021f+z*.032f,b*.022f-z*.018f));
   float chance=.009f+exposed*(.26f+.63f*seam);
   if(rand1(id+704)>=chance)return false;
  }
  return !spent(fl(a),fl(b),id);
}
// Put the socket in the lower wall, pointing into open air. Where
// two passages merge only the two outside faces contain intact rock.
struct Pocket {float x,y,z,slope;U id;};
bool wallPocket(Site p,float x0,float y0,int j,int lane,Pocket &o){
 float m=axis(j,p),split=offset(j,p.id),r=width(j,p.id);
 U id=p.id+j+17*lane;
 if(lane)m+=split;
 float side=lane?(split<0?-1:1):(split<0?1:-1);
 if(ab(split)>2*r+4&&rand1(id+46)<.5f)side=-side;
 float x=x0+m+side*(r-.42f),y=y0+j;
 // Old saves keyed strikes on the passage floor. Leave an unfinished
 // seam there until the player takes the last piece.
 if(sites){
  float legacy=x0+m+r*.64f;
  int state=mineralAt(fl(legacy),fl(y)).action;
  if(state&&spent(fl(legacy),fl(y),id))return false;
  if(state&&fl(legacy)!=fl(x)){
   o={fl(legacy)+.5f,fl(y)+.5f,floor(j,p,lane),0,id};
   return !strata::cut(legacy,y);
  }
 }
 x=fl(x)+.5f;y=fl(y)+.5f;
 if(spent(fl(x),fl(y),id)||strata::cut(x,y))return false;
 // A side chamber can cut through an otherwise valid tube wall.
 // Check at the rendered socket, including the half-cell rounding.
 Site backing=p;backing.x=x-x0+side*1.1f;backing.y=y-y0;
 if(inside(backing)||strata::cut(x+side*1.1f,y))return false;
 o={x,y,floor(j+.5f,p,lane)+.83f,side*3.1f,id};
 return true;
}
// Ore stands out of the ground and out of cave walls.
template<class F> bool lodes(double x,double y,float w,F see){
 auto lump=[&](float a,float b,float h,U seed){
  float scale=lodeScale(seed);
  return see(solid::Shape{a,b,h-.45f*scale,0,0,1.44f*scale,.76f*scale,.76f*scale,0,0,0,0});
 };
 for(int i=fl((x-w-2.3)/13);i<=fl((x+w+2.3)/13);i++)
 for(int j=fl((y-w-2.3)/13);j<=fl((y+w+2.3)/13);j++){
  float a,b,dx,dy;U id;
  if(outcrop(i,j,x,y,w+2.3f,a,b,id,dx,dy)&&lump(a,b,terrainZ(a,b),id))return true;
 }
 // Cave veins are emitted at both sides of each 24 m cross-section.
 auto p=site(x,y);
 if(!zone(p)||land(x,y)<=.92f)return false;
 int j=24*int(fl((p.y+12)/24));
 if(j<0||j>=length||ab(p.y-j)>w+2.3f)return false;
 for(int k=0;k<2;k++){
  Pocket o;
  if(wallPocket(p,x-p.x,y-p.y,j,k,o)&&lump(o.x,o.y,o.z,o.id))return true;
 }
 return false;
}
// The foot of both walls, every two metres along a gallery. It is geology and
// never changes, so it is worked out once for the cave the eye is in.
struct Foot {float m,n,r,w,z,zz;unsigned char shut;bool known;};
Foot feet[int(length)/2+1][2];Site feetOf;
const Foot& footAt(const Site &p,int j,int k){
 if(feetOf.id!=p.id||feetOf.i!=p.i||feetOf.j!=p.j){memset(feet,0,sizeof feet);feetOf=p;}
 auto &q=feet[j/2][k];
 if(q.known)return q;
 q.known=true;
 const float split=offset(j,p.id),next=offset(j+2,p.id);
 q.m=axis(j,p)+(k?split:0);q.n=axis(j+2,p)+(k?next:0);
 q.r=width(j,p.id);q.w=width(j+2,p.id);q.z=floor(j,p,k);q.zz=floor(j+2,p,k);
 for(int side=-1;side<=1;side+=2){
  Site s=p;s.x=q.m+side*(q.r-.63f+1.9f);s.y=j;
  // Where both galleries are one, and at the mouth of a side chamber.
  if((separation(j)<.01f&&ab(split)<2*q.r&&(side==1)==((split>=0)!=bool(k)))||!k&&wing(s))q.shut|=side>0?2:1;
 }
 return q;
}
void draw(){
 total=0;if(h>140||(!params[128]&&!near(X,Y)))return;
 float t=impact[3];
 if(t>=0&&t<.65f){
  Placed site;
  space(site.at(impact[0],impact[1],0)+modelTile,0,1,1);
  V o=site.at(impact[0],impact[1],impact[2]+.38f);
  for(int k=0;k<16;k++){
   float a=k*2.4f;
   V v={cos1(a)*1.8f,sin1(a)*1.8f,1.1f+rand1(k+511)*2};
   V q=o+v*t-V{0,0,4.91f*t*t};
   if(q.z>o.z-.36f)rod(q,q+v*.031f,.035f,.013f,k%3?mineral(int(impact[4])):rgb(0xffdf94),4);
  }
 }
 Site p=site(X,Y);float x0=X-p.x,y0=Y-p.y;
 bool cave=zone(p)&&land(X,Y)>.92f;
 if(cave){
  // Seen as far as the rock behind them. They shrink to nothing at the end of
  // that, so none of them pops into view.
  const float far=gpu&&params[128]&&strata::depths::now().valid?190:52;
  int first=mx(0,fl((p.y-far)/2)*2),end=mn(length,p.y+far);
  for(int j=first;j<end;j+=2)for(int k=0;k<2;k++){
    const Foot &foot=footAt(p,j,k);
    float m=foot.m,n=foot.n,r=foot.r,w=foot.w,z=foot.z,zz=foot.zz;
    if(ab(p.x-m)>far+2||ab(Z-z)>mx(62,far*.6f))continue;
    const float away=root(sq(p.x-m)+sq(p.y-j)+sq(Z-z)),bulk=far>60?sm(188,130,away):1;
    for(int side=-1;side<=1;side+=2){
     if(foot.shut&(side>0?2:1))continue;
     // Only the larger stones are still two pixels wide a long way off.
     const U id=p.id+17*j+side;
     const float size=(.18f+.61f*rand1(id+14))*bulk;
     if(!p.lava&&size<.004f*away)continue;
     V a={x0+m+side*(r-.63f),y0+j,z},b={x0+n+side*(w-.63f),y0+j+2,zz};
     // A missing bank is a junction. Keep passage mouths clear.
     if(strata::cut(a.x,a.y)||strata::cut(b.x,b.y))continue;
     if(visible(a,3)){
      LocalRig rig;
      space(a,rand1(id)*TAU,1,0);
      V bank={(x0-X)+m+side*(r-.63f),(y0-Y)+j,z};
      V endBank={(x0-X)+n+side*(w-.63f),(y0-Y)+j+2,zz};
      V col=mix(rgb(p.lava?0x644338:0x596677),rgb(0x090b13),far>60?.3f*sm(7,39,away)+.7f*strata::depths::dark(away):sm(7,39,ab(j-p.y)));
      if(size>.004f*away)oval(bank,{size,size*.87f,size*.94f},col*.72f,away<40?8:away<80?6:4);
      // Chips are gone before they are two pixels wide.
      const float chips=far>60?sm(66,40,away):1;
      if(chips>.01f)for(int chip=0;chip<5;chip++){
       float s=(.047f+.14f*rand1(id+chip))*chips;
       V q=mix(bank,endBank,chip*.2f)-V{side*(size+rand1(id+chip)*1.37f),0,-.24f*s};
       oval(q,{s,s*.81f,s*.79f},col*(.44f+.42f*rand1(id+chip+10)),6);
      }
     }
     if(p.lava){
      auto pool=[&](V point,int row,float edge){
       float width=.77f+.66f*sin1(row*.54f)+.47f*rand1(p.id+row);
       return point+V{-side*(.78f+.35f*sin1(row*.66f)+edge*width),0,.08f};
      };
      for(int i=0;i<4;i++){
       int start=count;
       V a0=pool(a,j,i*.25f),a1=pool(a,j,(i+1)*.25f),b0=pool(b,j+2,i*.25f),b1=pool(b,j+2,(i+1)*.25f);
       U col=pack(mix(rgb(0xc32409),rgb(0xffae25),(.71f+.26f*sin1(T*1.1f+j+i))*sm(1.9f,0,ab(i-1.5f))));
       face(a0,a1,b0,col);face(b0,a1,b1,col);
       for(int t=start;t<count;t++)verts[t].c=(verts[t].c&0xffffff)|0x40000000;
      }
     }
    }
    Pocket o;
    if(j%24==0&&ab(p.y-j)<(far>60?far:44)&&wallPocket(p,x0,y0,j,k,o))ore(o.x,o.y,o.z,o.id,o.slope,0,far>60?130:39,far>60?188:60);
   }
 }
 if(!params[128])return;
 if(Z>terrainZ(X,Y)-4)for(int i=int(fl(X/13))-5;i<=int(fl(X/13))+5;i++)for(int j=int(fl(Y/13))-5;j<=int(fl(Y/13))+5;j++){
  U id;float a,b,dx,dy;
  if(!outcrop(i,j,X,Y,59.16f,a,b,id,dx,dy))continue;
  ore(a,b,drawHeight(double(a),double(b)),id,dx,dy);
 }
 for(int i=0;i<edited;i++){
  auto p=edits[i];if(p.action!=56||sq(X-p.x)+sq(Y-p.y)>2500)continue;
  // Furrows follow the ground. Seat each end at its exact address.
  Placed site;
  space({p.x+.5f,p.y+.5f,0},0,1,0);
  for(int j=-2;j<=2;j++){
   const double a=p.x+.5+j*.199,b=p.y+.5;
   V l=site.at(a,b-.47,seatHeight(a,b-.47)+.055f),r=site.at(a,b+.47,seatHeight(a,b+.47)+.055f);
   rod(l,r,.117f,.117f,j%2?rgb(0x694630):rgb(0x805635),6);
  }
 }
}
}
