// Sparse, deterministic tube systems under dry land. Every branch shares
// a height datum with the trunk, with wide chambers where they reunite.

namespace hollows {
constexpr float length=4224;
struct Site{float x,y;U id;bool lava;int i,j;};
// A watershed selects a dry rock face with rising ground behind it.
// Cache immutable geology, never camera or edited heights.
struct Mouth {int i,j;float x,y;U id;bool valid,lava;};
Mouth cache[1024];
Mouth mouth(int i,int j){
 U id=seed(i,j);
 auto &m=cache[id&1023];
 if(m.id==id&&m.i==i&&m.j==j&&m.id)return m;
 m={i,j,0,0,id,false,bool(hash(id+33)&1)};
 if(!j&&(i==-6||i==-8)){
  // Stable entrance coordinates for the two named Atlas landmarks.
  m.x=i*16384;m.valid=true;m.lava=i==-6;return m;
 }
 if(!i&&!j||rand1(id+315)<.43f)return m;
 float best=5;
 for(int a=0;a<14;a++){
  float x=i*16384+fl(11000*(rand1(id+a*21)-.5f)),y=j*16384+fl(4200*rand1(id+a*31+4)-2400);
  if(district::weight(x,y)>0||land(x,y)<.96f||land(x,y+length)<.96f)continue;
  // Saved portals are selected by the original survey. The apron,
  // ceiling and all strata below use the reconstructed physical heights.
  float z=geology::atlas(x,y),rise=countryRock(x,y+95,true)-countryRock(x,y,true);
  if(z>52||rise<4||district::survey(x,y).water<250)continue;
  float score=mn(50,rise)+mn(25,countryRock(x,y+600,true)*.14f)-ab(z-18)*.16f;
  if(score<=best)continue;
  bool dry=true;
  for(int t=0;t<=length;t+=176)if(land(x,y+t)<.95f||district::survey(x,y+t).water<135){dry=false;break;}
  if(dry){m.x=x;m.y=y;m.valid=true;best=score;}
 }
 return m;
}
Site site(float x,float y){
 // This cell is reserved for the settlement and has no tube survey.
 if(blank::bare()||ab(x)<8192&&ab(y)<8192)return {1e6f,1e6f,0,false};
 int i=fl(x/16384+.5f),j=fl(y/16384+.5f);
 Mouth m=mouth(i,j);
 if(!m.valid)return {1e6f,1e6f,m.id,false};
 return {x-m.x,y-m.y,m.id,m.lava,i,j};
}
float spine(float y,U id){
 return sm(0,110,length-y)*(9*sin1(y*.027f)*sin1(y*.003f+rand1(id)*6)+30*sin1(y*.010f)+6*sin1(y*.034f)+18*sin1(y*.006f)*(2*rand1(id)-1));
}
float offset(float y,U id){
 float wave=sin1(PI*y/704);
 return (48+14*rand1(id+61)+6*sin1(y*.037f))*wave*ab(wave);
}
// The same fault splits, dives through a lower stratum, passes BELOW
// the upper corridor, then rejoins it in an eroded chamber.
float separation(float y){
 float f=y-1408*fl(y/1408);
 return sm(205,487,mn(f,1408-f));
}
// Follow the underside of the actual massif. Sweep both directions
// to respect cover while keeping a walkable grade between saddles.
// One geological survey per massif. Select a low saddle on each
// section of the upper fault. The amount of remaining cover depends
// on relief, fracturing and the thickness of the parent rock.
struct Strata{U id;float z[265],trace[265],saddle[6],seal[6];};
Strata beds[32];
Strata& strata(Site s){
 U id=s.id;
 auto &b=beds[(id>>15)&31];
 if(b.id!=id){
  // Keep subsurface galleries tied to the original rock survey.
  watershed::Regional originalBed(true);
  b.id=id;Mouth m=mouth(s.i,s.j);
  // Bias the fault toward competent, well-covered rock. Low-pass
  // the cross-slope at the massif scale, keeping both portal aprons.
  float drift=0;
  for(int j=0;j<=264;j++){
   float x=m.x+spine(16*j,id),y=m.y+16*j;
   float slope=countryRock(x+42,y)-countryRock(x-42,y);
   drift=mix(drift,mx(-24,mn(24,slope*.87f)),.16f);
   b.trace[j]=drift;
  }
  for(int j=264;j>=0;j--){
   drift=mix(drift,b.trace[j],.16f);
   b.trace[j]=drift*sm(110,320,16*mn(j,264-j));
  }
  for(int j=0;j<=264;j++){
   float u=m.x+spine(16*j,id)+b.trace[j],v=m.y+16*j;
   float z=mn(countryRock(u,v),countryRock(u+offset(j*16,id),v));
   b.z[j]=z-16-19*sm(0,390,mn(16*j,4224-16*j));
   if(j)b.z[j]=mn(b.z[j],b.z[j-1]+2.25f);
  }
  for(int j=263;j>=0;j--)b.z[j]=mn(b.z[j],b.z[j+1]+2.25f);
  for(int k=0;k<6;k++){
   float best=1e8f;
   for(int j=44*k+4;j<=44*k+40;j++){
    float y=16*j,x=m.x+spine(y,id)+b.trace[j];
    float rock=countryRock(x,m.y+y);
    float saddle=rock-.5f*(countryRock(x-24,m.y+y)+countryRock(x+24,m.y+y));
    float score=rock-b.z[j]+.33f*saddle-.08f*ab(offset(y,id));
    if(score<best){best=score;b.saddle[k]=y;}
   }
   b.seal[k]=.36f+1.5f*rand1(id+711+k)+.035f*(best-20);
   if(k==int(hash(id+311)%6))b.seal[k]-=2.8f;
  }
 }
 return b;
}
float axis(float y,Site s){
 // Preserve the high-frequency bends between survey sections.
 auto &b=strata(s);
 float f=mx(0,mn(264,y/16));int i=mn(263,fl(f));
 return spine(y,s.id)+mix(b.trace[i],b.trace[i+1],f-i);
}
float floor(float y,Site s,int lane){
 U id=s.id;auto &b=strata(s);
 float v=mx(0,mn(263.99999f,y/16));int j=mn(263,fl(v));
 float bed=mix(b.z[j],b.z[j+1],v-j)+.52f*sin1(.051f*y)+.6f*sin1(.022f*y+TAU*rand1(id+56));
 return bed-lane*separation(y)*(18+1.3f*sin1(y*.016f));
}
// Keep the surveyed approach and the two named landmarks. Each end
// has its own fracture pattern, keyed only by the geological site.
int portal(float y,U id){
 if(id==seed(-8,0)||id==seed(-6,0))return 0;
 return 1+int(hash(id+(y>length/2?2819:137))%4);
}
float width(float y,U id){
 float chamber=sm(18,0,ab(offset(y,id)));
 float lip=sm(72,0,mn(y,length-y));
 int kind=lip?portal(y,id):0;
 float flare=kind==1?8:kind==2?-4:kind==3?3:0;
 return lip*flare+5.95f+1.16f*sin1(y*.078f)+1.2f*sin1(.021f*y+TAU*rand1(id+7))+4.5f*chamber;
}
// A sheared joint crosses one wall at a time. Its signed distance
// feeds the real air columns, so alcoves can be entered and excavated.
float joint(Site s,int lane,float dx){
 float end=sm(80,125,mn(s.y,length-s.y));
 if(!end)return 0;
 float key=float(hash(s.id+lane*13+(dx<0?317:121))&1023);
 float y=s.y+.41f*ab(dx);
 float fissure=sm(.69f,.91f,noise(key,y*.118f));
 float chamber=sm(.56f,.86f,noise(key+73,y*.042f));
 return end*(4.6f*fissure+3.7f*chamber);
}
float side(Site s,int lane){
 float dx=s.x-axis(s.y,s)-(lane?offset(s.y,s.id):0);
 float d=ab(dx)-width(s.y,s.id);
 return d>9?d:d-joint(s,lane,dx);
}
float gap(Site s){return mn(side(s,0),side(s,1));}
bool zone(Site s){return ab(s.x)<165&&s.y>=-155&&s.y<=length+155;}
#include "karst.h"
bool inside(Site s){return zone(s)&&s.y>=0&&s.y<=length&&(gap(s)<0||wing(s));}
float surface(float x,float y,float z,Site s);
float saddle(Site s){return strata(s).saddle[int(mn(5,mx(0,fl(s.y/704))))];}
float roof(Site s,int lane){
 float r=width(s.y,s.id),d=separation(s.y)>.5f?side(s,lane):gap(s);
 float arch=root(sat(1-sq(1+d/r)));
 float vault=3.15f+1.22f*sin1(s.y*.096f)+.38f*sin1(s.x*1.5f+s.y*.41f)+sm(7,11,r)*3.2f;
 float top=floor(s.y,s,lane)+3.57f+arch*(vault+2.65f*(noise(s.x*.35f,s.y*.52f)-.55f));
 // Raise narrow roof slots without cutting away the seal above a
 // surveyed saddle or changing the central walking grade.
 float dx=s.x-axis(s.y,s)-(lane?offset(s.y,s.id):0);
 if(ab(dx)>r*.55f&&ab(s.y-saddle(s))>14){
  float notch=joint(s,lane,dx)*sm(.55f*r,r,ab(dx))*sm(0,1.6f,-d);
  top+=mn(3.25f,notch*.68f);
 }
 float depth=mn(s.y,length-s.y);
 if(depth<65){
  int k=portal(s.y,s.id);
  float bias=sm(65,0,depth)*arch;
  top+=bias*(k==2?9:k==3?6*sm(-8,7,s.x-axis(s.y,s)):k==4?-1.5f:0);
 }
 if((!lane||separation(s.y)<.01f)&&ab(s.y-saddle(s))<11){
  float dx=s.x-axis(s.y,s),dy=s.y-saddle(s);
  float r=root(sq(dx*.98f)+sq(dy*.68f))+.58f*(noise(s.x*.48f,s.y*.36f)-.5f);
  float fault=sm(6.4f,1.65f,r)*sm(1.2f,3.1f,-d);
  if(fault>0){
   Mouth m=mouth(s.i,s.j);float x=m.x+s.x,y=m.y+s.y;
   float seal=strata(s).seal[int(fl(s.y/704))]+.32f*(noise(s.x*.37f,s.y*.71f)-.5f);
   top+=fault*mx(0,surface(x,y,countryRock(x,y),s)-top-seal);
  }
 }
 return top;
}
int passage(Site s,float z,float reach){
 if(!inside(s))return -1;
 for(int lane=0;lane<2;lane++)
  if(side(s,lane)<0&&z>=floor(s.y,s,lane)-reach&&z<roof(s,lane)+reach)return lane;
 return -1;
}
API(tube) int tube(float x,float y){
 Site s=site(x,y);return inside(s)&&land(x,y)>.92f?(s.lava?2:1):0;
}
API(tubePath) float path(float x,float y,int lane){
 Site s=site(x,y);if(!zone(s))return x;return x-s.x+axis(s.y,s)+(lane?offset(s.y,s.id):0);
}
API(tubeBed) float bed(float x,float y){
 Site s=site(x,y);return inside(s)?floor(s.y,s,0):-1e8f;
}
API(tubeZone) int near(float x,float y){return zone(site(x,y));}
float surface(float x,float y,float z,Site s){
 // A distant edge of a cave apron can overlap an unrelated river.
 // Preserve the waterline and blend the rock back in along its bank.
 if(!zone(s)||land(x,y)<=.92f)return z;
 float coast=district::channel(x,y);
 if(coast<=0)return z;
 float t=mn(s.y,length-s.y);
 float bed=floor(s.y,s,0),dist=gap(s);
 float ridge=mx(z,bed+sm(22,0,dist)*(13+2*noise(.23f*x,.23f*y)));
 // The talus continues up over the passage. Where it intersects the
 // air volume the common cell boundary forms the entrance, including
 // its two shoulders. No discontinuity or vertical plane at t=0.
 if(t>78)return mix(z,ridge,sm(0,24,coast));
 int k=portal(s.y,s.id);
 if(k){
  // Wind-scoured arch, long open ravine, tilted cliff and rock slot.
  // Keep the approach underfoot continuous right through the mouth.
  float dx=s.x-axis(s.y,s),rough=noise(.12f*x,.14f*y)-.5f;
  float side=dx*((s.id&1)?1.f:-1.f);
  float ramp=sm(-155,-18,t);
  float crest=k==1?18:k==2?36:k==3?43:24;
  float ledge=k==1?11:k==2?39:k==3?7:19;
  float face=t+rough*(k==4?10:4)+(k==3?.84f*side:0);
  float lip=sm(k==3?1.f:2.f,ledge,face);
  float approach=sm(12,2,t)*sm(13,6,ab(s.x));
  lip=mix(lip,sm(2,ledge,t),approach);
  float wall=sm(k==2?-1.f:.2f,k==2?7.f:16.f,dist)*(1-approach);
  float relief=sm(78,25,t)*sm(42,0,dist);
  float cap=mx(ridge,bed+(crest+5*rough)*relief);
  return mix(z,mix(bed,cap,sat(lip+wall*(1-lip))),ramp*sm(0,24,coast));
 }
 if(t>24)return mix(z,ridge,sm(0,24,coast));
 float lip=sm(1,16,t+3.6f*(noise(.17f*x,.11f*y)-.5f)+sm(-8,0,dist)*4);
 float bank=sm(-.4f,18,dist)*(1.0f+.23f*(noise(.08f*x,.22f*y)-.5f));
 return mix(z,mix(bed,ridge,sat(bank+(1-bank)*lip)),sm(-155,-18,t)*sm(0,24,coast));
}
// The highest void can be in either branch. A crossing retains
// the lower bed and its dividing rock even after a surface breach.
int upper(Site s){
 if(!inside(s))return -1;
 return side(s,0)<0||wing(s)?0:1;
}
bool open(float x,float y,float z){
 Site s=site(x,y);return passage(s,z,0)>=0&&land(x,y)>.92f;
}
}
