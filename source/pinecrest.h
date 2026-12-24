// Finished timber, in metres. Layout order is persistent within each site.
// Heights and the park's numbered residences are shared with travel.
namespace framewood {
constexpr U fir=0x70432a,oak=0x693c25,birch=0xcac6aa,cedar=0x755137;
constexpr U copper=0xb45436,spruce=0x22665f,shale=0x36536a,amber=0xe6a557;
constexpr V east={1,0,0},north={0,1,0},up={0,0,1};
void beam(V a,V b,float r=.17f,U wood=fir,int style=0){
 add(a,b,r,0,{},wood,0,style);
}
void post(float x,float y,float a,float b,float r=.19f,bool turned=false){
 beam({x,y,a},{x,y,b},r,oak,turned?4:1);
}
void board(V a,V b,V width,float w,float h,U wood=cedar,U tint=0,int style=2){
 add(a,b,w*.5f,h*.5f,width,wood,tint,style);
}
void floorboards(float x,float y,float w,float d,float z,int count,U wood=cedar){
 float pitch=d/count;
 for(int i=0;i<count;i++){
  V a={x-w*.5f,y+(i+.5f)*pitch-d*.5f,z-.075f};
  board(a,a+east*w,north,pitch,.15f,wood);
 }
}
void truss(V p,float w,float rise,float r){
 V a=p-east*w,b=p+east*w,c=p+up*rise;
 beam(a,b,r);beam(a,c,r);beam(b,c,r);beam(p,c,r*.66f,cedar);
 for(int s=-1;s<=1;s+=2){
  V k=p+east*(w*s);
  beam(p+up*.05f,mix(k,c,.47f),r*.59f,cedar);
 }
}
void roof(float x,float y,float w,float d,float z,float rise,U tint){
 // Continuous pitches. Boards on both slopes end on a ridge log.
 V low={x,y-d*.5f,z},ridge=low+up*rise;
 int courses=int(root(w*w+rise*rise)/.65f)+1;
 for(int s=-1;s<=1;s+=2){
  V eave=low+east*(w*s),run=ridge-eave;
  float width=root(dot(run,run))/courses;
  for(int i=0;i<courses;i++){
   V a=eave+run*((i+.5f)/courses);
   board(a,a+north*d,norm(run),width+.001f,.125f,cedar,tint,3);
  }
  beam(eave-up*.11f,eave+north*d-up*.11f,.14f,oak);
 }
 for(int i=0;i<2;i++)truss(low+north*(i?d+.035f:-.035f)-up*.12f,w,rise,.138f);
 beam(ridge-north*.33f,ridge+north*(d+.33f),.175f,oak);
}
void rail(V a,V b,float height=1.08f){
 for(int j=0;j<=1;j++){
  V p=j?b:a;
  post(p.x,p.y,p.z,p.z+height+.12f,.092f,true);
 }
 beam(a+up*height,b+up*height,.078f);
 beam(a+up*.41f,b+up*.41f,.05f,cedar);
}
void bench(V a,float len){
 for(int i=0;i<2;i++){
  V p=a+east*(i?len-.18f:.18f);
  post(p.x,p.y,p.z,p.z+.39f,.12f);
 }
 board(a+up*.45f,a+up*.45f+east*len,north,.57f,.12f,birch);
 board(a+up*.82f+north*.25f,a+up*.82f+north*.25f+east*len,up,.34f,.085f);
}
// A single foundation supports the whole building, including a cabin
// attached to an inn. Do not reorder the stock IDs for these groups.
struct Foundation {
 int previous;
 Foundation(int kind=kinds::Cabin):previous(activeLot){if(!previous)activeLot=beginLot(nextLot,firstCivic,kind);}
 ~Foundation(){activeLot=previous;}
};
void cabin(float x,float y,float w,float depth,U tint,int levels){
 Foundation lot;
 float z=levels==2?1:.35f,peak=z+(levels==2?9.6f:4.6f);
 floorboards(x,y+depth*.5f-1.2f,2*w+1,depth+2.7f,z,int(depth*2+5));
 for(int s=-1;s<=1;s+=2){
  float u=x+s*w;
  post(u,y-1.86f,z,peak,.2f,true);
  post(u,y,z,peak,.22f);post(u,y+depth,z,peak,.22f);
  post(u,y+(levels==2&&x*s<0?10:depth*.5f),z,peak,.19f);
  beam({u,y-2.4f,peak-.2f},{u,y+depth+.3f,peak-.2f},.19f);
  beam({u,y-1.86f,peak-1.52f},{u-s*1.33f,y-1.86f,peak-.18f},.104f,cedar);
  rail({u,y-2,z},{x+1.74f*s,y-2,z});
 }
 for(int l=0;l<levels;l++){
  float h=z+l*5.f;
  if(l)floorboards(x,y+depth*.5f-.8f,2*w,depth+1.65f,h,28);
  for(int s=-1;s<=1;s+=2){
   float u=x+s*w;
   post(x+1.23f*s,y,h,h+3.04f,.135f,true);
   for(int j=0;j<13;j++){
    float v=h+(j+.5f)*.35f;bool window=j>=3&&j<=7;
    float start=j<9?1.24f:0;
    if(window){
     beam({u,y,v},{u-s*.87f,y,v},.18f);
     beam({x+s*start,y,v},{x+s*1.94f,y,v},.18f);
    }else beam({x+s*start,y,v},{u+.16f*s,y,v},.18f);
    // Leave the passage from the inn's two galleries into each wing.
    if(levels==2&&x*s<0&&j<9){
     beam({u,y,v},{u,y+4,v},.18f);
     beam({u,y+10,v},{u,y+depth,v},.18f);
    }else if(window){
     for(int k=0;k<=2;k++){
      float v0=y+depth*k*.5f;
      beam({u,mx(y,v0-1.15f),v},{u,mn(y+depth,v0+1.15f),v},.18f);
     }
    }else beam({u,y-.1f,v},{u,y+depth+.1f,v},.18f);
   }
   float mid=x+s*(w+1.07f)*.5f;
   board({mid,y,h+1.04f},{mid,y,h+2.88f},east,.083f,.12f,birch);
   board({x+s*1.75f,y-.15f,h+1.04f},{u-s*.62f,y-.15f,h+1.04f},north,.44f,.105f,birch);
  }
  for(int j=0;j<13;j++){
   float v=h+(j+.5f)*.35f;
   beam({x-w,y+depth,v},{x+w,y+depth,v},.18f,cedar);
  }
  bench({x-2,y+depth-1,h},3.75f);
  for(int s=-1;s<=1;s+=2)post(x+1.38f*s,y+depth-3,h,h+.82f,.088f,true);
  board({x-1.7f,y+depth-3,h+.87f},{x+1.7f,y+depth-3,h+.87f},north,1,.14f,birch);
 }
 roof(x,y+depth*.5f-1,w+1,depth+3.65f,peak,.75f*w,tint);
}
void inn(){
 Foundation lot;
 // A clear promenade through the great hall with twin stair galleries.
 float x=.5f;
 for(int i=0;i<2;i++)floorboards(x,31.5f+13*i,17,13,1,25);
 for(int i=0;i<4;i++)board({-3.f,23+i*.5f,.16f+.25f*i},{4,23+i*.5f,.16f+.25f*i},north,.5f,.18f);
 for(int s=-1;s<=1;s+=2){
  float u=x+8*s;
  cabin(x+14*s,29,5,17,s>0?shale:copper,2);
  for(int i=0;i<5;i++){
   float y=25.5f+6*i+(i==2?1.55f:0.f);
   post(u,y,0,11.84f,.32f);post(x+4.7f*s,y,1,6.1f,.218f,true);
   beam({u,y,9.1f},{u-s*2.5f,y,11.6f},.2f);
   beam({u,y,4.1f},{u-1.92f*s,y,5.92f},.153f);
   if(i<4){
    beam({u,y,11.64f},{u,25.5f+6*(i+1)+(i==1?1.55f:0.f),11.64f},.24f);
    beam({u,y,5.85f},{u,25.5f+6*(i+1)+(i==1?1.55f:0.f),5.85f},.21f);
   }
  }
  for(int i=0;i<10;i++){
   float y=33.25f+.5f*i;
   board({u-s*2.7f,y,1.395f+.5f*i},{u,y,1.395f+.5f*i},north,.5f,.21f,birch);
  }
  floorboards(x+s*6.77f,44.5f,5.5f,13,6,26);
  floorboards(x+s*8.75f,37.5f,1.5f,1,6,2);
  rail({x+4.1f*s,38,6},{x+4.1f*s,50.35f,6});
  for(float y=25.5f;y<28;y+=2.1f)post(x+4.52f*s,y,0,6.1f,.27f,true);
  for(int j=0;j<11;j++){
   float z=1.19f+.385f*j;
   beam({x+4.5f*s,28,z},{u,28,z},.20f,oak);
  }
  for(int i=0;i<3;i++)bench({x+(s>0?2.1f:-4.48f),39.2f+i*3,1},2.4f);
 }
 for(int i=0;i<3;i++)truss({x,26.f+i*11.5f,11.6f},8,5.65f,.23f);
 for(int i=0;i<2;i++)roof(x,30.8f+14*i,9.52f,14,11.6f,6.5f,spruce);
 roof(x,26,5.7f,4.4f,6.35f,3.65f,copper);
 beam({-4.3f,25.5f,6.3f},{5.3f,25.5f,6.3f},.29f,cedar);
}
void market(){
 for(int j=0;j<4;j++){
  Foundation stall;
  float x=-18+12*j;
  for(int i=-1;i<=1;i+=2)for(int s=-1;s<=1;s+=2)post(x+i*2.8f,-18+s*1.62f,0,3.75f,.145f,true);
  for(int k=0;k<4;k++)beam({x-2.8f,-19.6f,k*.241f+.12f},{x+2.8f,-19.6f,k*.241f+.12f},.125f);
  board({x-3,-19.6f,1.05f},{x+3,-19.6f,1.05f},north,.96f,.15f,birch);
  roof(x,-18,3.75f,5,3.75f,1.67f,j%2?copper:spruce);
 }
 {
  Foundation belfry;
  // A timber belfry with cross bracing and a copper pitched cap.
  for(int s=-1;s<=1;s+=2){
   for(int k=-1;k<=1;k+=2){
    post(.5f+s*3,-44+k*3,0,14,.31f);
    beam({.5f+s*3.f,-44.f+k*3,1},{.5f-s*3.f,-44.f+k*3,9},.18f,cedar);
    beam({.5f+s*3.f,-44.f+k*3,1},{.5f+s*3.f,-44.f-k*3,9},.18f,cedar);
   }
  }
  floorboards(.5f,-44,7,7,9.4f,14);roof(.5f,-44,4.9f,9,14,5,copper);
 }
 Foundation well;
 for(int j=0;j<14;j++){
  float a=j*TAU/14,b=(j+1)*TAU/14;
  for(int i=0;i<3;i++)beam({.5f+2.7f*cos1(a),-27+2.7f*sin1(a),.14f+.26f*i},
   {.5f+2.7f*cos1(b),-27+2.7f*sin1(b),.14f+.26f*i},.14f,cedar);
 }
 post(.5f,-27,0,3.4f,.24f,true);
}
void green(){
 inn();market();
 for(int s=-1;s<=1;s+=2){
  for(int j=0;j<3;j++)cabin(s*(33.5f+3*(j%2)),10+j*18,4.68f,10,j==1?shale:s==1?copper:spruce,1);
  cabin(s*21,-37,4.6f,9,copper,1);cabin(s*35,-17,4.6f,9,spruce,1);
  for(int i=0;i<5;i++){
   float y=7.8f+i*3.72f;post(4.6f*s,y,0,2.44f,.105f,true);
   if(i<4)rail({4.6f*s,y,0},{4.6f*s,y+3.72f,0},.76f);
  }
 }
}
// Open, chamfered decks surround the habitats. Every plank, pier,
// truss and bridge is an independent piece of the same stock as the inn.
void bridge(V p,V f,float z){
 V side=cross(up,f);
 for(int j=0;j<10;j++){
  V a=p+f*(8.2f+j*.4f)+up*(z-.075f);
  board(a-side*1.45f,a+side*1.45f,f,.40f,.15f,birch);
 }
 for(int s=-1;s<=1;s+=2){
  V a=p+f*8+side*(1.38f*s)+up*z;
  rail(a,a+f*4);beam(a-up*.26f,a+f*4-up*.26f,.156f,oak);
 }
}
int habitatLots[sanctuary::houses];
API(habitatDestroyed) bool habitatDestroyed(int i){
 return complete&&U(i)<sanctuary::houses&&habitatLots[i]&&lots[habitatLots[i]].lost();
}
void habitatDeck(int i){
 Foundation lot(0);
 habitatLots[i]=activeLot;
 float x=sanctuary::cx(i)+.5f,y=sanctuary::cy(i)+.5f;
 const V p={x,y,0};
 bool water=i==3||i==10||i==17||i==22||i==24||i==31||i==45||i==52;
 bool dry=i==2||i==4||i==18||i==32;
 U shade=water?0x277887:dry?copper:i%3==1?shale:i%3==2?0xb06b35:spruce;
 float rise=water?3.5f:dry?1.78f:2.3f+.48f*(i%3);
 for(int j=0;j<2;j++){
  float z=10+j*5;
  for(int n=0;n<32;n++){
   float offset=n*.5f-7.75f;
   float w=8-mx(0,ab(offset)-4.25f);
   V a=p+north*offset+up*(z-.09f);
   board(a-east*w,a+east*w,north,.5f,.18f,j?fir:cedar);
  }
  if(i%7!=6)bridge(p,east,z);
  if(i<49)bridge(p,north,z);
  for(int k=0;k<4;k++){
   V d=k%2?north:east,f=d*(k<2?1:-1),s=cross(up,f),v=p+f*7.9f+up*z;
   rail(v+s*1.57f,v+s*4.12f);rail(v-s*1.57f,v-s*4.12f);
   rail(v+s*4.12f,v+s*7.9f-f*3.78f);
   if((k==0&&i%7==6)||(k==1&&i>=49)||(k==2&&i%7==0))rail(v-s*1.57f,v+s*1.57f);
  }
 }
 for(int u=-1;u<=1;u+=2)for(int v=-1;v<=1;v+=2){
  float a=x+u*5.52f,b=y+v*5.52f;
  post(a,b,mn(9.6f,terrainZ(a,b)-.32f),14.92f,.33f);
  beam({a,b,11.75f},{a-u*2.6f,b,14.65f},.18f);
  beam({a,b,11.75f},{a,b-v*2.6f,14.65f},.18f);
  post(a,b,15,16.24f,.154f,true);
  beam({a,b,5.4f},{a-5.52f*u,b,9.58f},.2f);
 }
 for(int s=-1;s<=1;s+=2){
  float a=x+s*5.52f;
  for(int k=0;k<2;k++){
   float z=9.64f+5*k;
   beam({a,y-6,z},{a,y+6,z},.24f,oak);
   beam({x-6,y+s*5.52f,z},{x+6,y+s*5.52f,z},.24f,oak);
  }
  post(a,y+1,15,19.15f,.205f,true);post(a,y+5.52f,15,19.15f,.21f);
  for(int j=0;j<3;j++){
   float z=15.24f+.38f*j;
   for(int v=-1;v<=1;v+=2){
    beam({a,y+v*1.58f,z},{a,y+v*5.52f,z},.075f);
    beam({x+v*1.58f,y+s*5.52f,z},{x+v*5.52f,y+s*5.52f,z},.075f);
   }
  }
  for(int j=0;j<4;j++){
   float z=15.17f+.32f*j;
   beam({a,y+2,z},{a,y+5.5f,z},.163f,cedar);
   beam({a,y+5.52f,z},{a-s*3.5f,y+5.52f,z},.163f,cedar);
  }
  beam({a,y+1,17.45f},{a-s*1.5f,y+1,18.95f},.11f);
  bench({a-1.7f,y+3.6f,10},2.6f);
 }
 beam({x-6,y,14.4f},{x+6,y,14.4f},.398f);
 roof(x,y+3.52f,6.22f,6.48f,19.18f,rise,shade);
 if(i<7){
  // Split staircase. Both landings leave the adjacent bridge clear.
  for(int k=0;k<10;k++){
   V a=p+north*(-12.75f+k*.5f)+up*(10.4f+k*.5f);
   board(a-east*1.42f,a+east*1.42f,north,.5f,.2f);
  }
  floorboards(x,y-13.5f,5,3,10,6);
  float ground=terrainZ(x,y-22),step=(10-ground)/14;
  for(int k=0;k<14;k++){
   V a=p+north*(-21.75f+k*.5f)+up*(ground+step*(k+1)-.1f);
   board(a-east*1.44f,a+east*1.44f,north,.5f,.2f);
  }
  for(int s=-1;s<=1;s+=2){
   float a=x+s*1.24f;
   beam({a,y-22,ground-.2f},{a,y-15,9.85f},.19f);
   beam({a,y-13,9.85f},{a,y-8,14.85f},.19f);
  }
 }
}
}
#include "fittings.h"
// Decode historical stock on demand before loading a pre-90 cut journal.
// The staging columns never become part of Pinecrest or its collision.
API(archiveStock) void archiveStock(){
 if(used||joinery::total)return;
 archiveTown();sanctuary::archivePark();
 memset(slots,0,sizeof slots);used=sanctuary::last=0;tracks::reset();
 memset(joinery::mask,0,sizeof joinery::mask);
}
API(seedVillage) void seedVillage(){
 if(framewood::townEnd)return;
 framewood::green();framewood::townEnd=framewood::total;
 ++revision;stored=false;
}
API(seedPark) void seedPark(){
 if(framewood::complete)return;
 seedVillage();
 for(int i=0;i<sanctuary::houses;i++)framewood::habitatDeck(i);
 framewood::parkEnd=framewood::total;framewood::fittings::furnish();
 framewood::complete=true;++revision;stored=false;heaps::settle();
}
