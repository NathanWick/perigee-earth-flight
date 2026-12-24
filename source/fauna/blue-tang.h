#pragma once
// Blue tang, the palette surgeonfish. A thin deep oval, royal blue, with a
// black palette from the eye to the tail and a yellow tail edged in black.
#include "fish-body.h"
namespace beasts {
// Helpers for thin deep reef fish.
//
// A skin with four sharp borders from belly to back. border(x,v) gives their
// heights as in Spot.top, rising. The paint sees the field between them in s.u:
// 0 the belly to 4 the back. Far away the middle field is left out.
// A patch there from x0 to x1 gets two close rows at both ends.
template<class Border,class Paint> void tangSkin(const Fish &f,Border border,Paint paint,float x0=0,float x1=0,int rings=24){
 const Beast &b=f.b;const bool crowd=crowdLOD>1,plain=b.far||crowd;
 const int close[]={4,2,3,2,2},less[]={2,2,2,2,2},least[]={2,2,0,0,2},herd[]={2,2,0,0,1};
 const int *n=b.close?close:crowd?herd:plain?least:less;
 if(!b.close)rings=crowd?5:plain?6:b.near?18:12;
 int h=-1;for(int i=0;i<5;i++)h+=n[i];
 float X[32];const int plan=rings-(x0<x1?2:0);int put=0;
 for(int r=0;r<=plan;r++){
  auto at=[&](int i){const float t=float(i)/plan;return mix(f.X[0],f.X[f.n-1],t-(crowd?0:.07f)*sin1(TAU*t));};
  const float x=at(r),lo=.5f*(x+at(r-1)),hi=.5f*(x+at(r+1));
  const float end=x0>=lo&&x0<hi?x0:x1>=lo&&x1<hi?x1:x;
  if(x0<x1&&end!=x)X[put++]=end-.004f,X[put++]=end+.004f;else X[put++]=x;
 }
 rings=put-1;
 open(2*h);sleeve.sides=2*h;
 for(int r=0;r<=rings;r++){
  const float t=float(r)/rings,x=X[r];
  V c,a,l,u;f.frame(x,c,a,l,u);
  const float z=f.middle(x),w=mx(.0015f,f.width(x)),up=mx(.0015f,f.above(x)),dn=mx(.0015f,f.below(x));
  float v[4],g[6]={-.25f*TAU,0,0,0,0,.25f*TAU};border(x,v);
  for(int i=0;i<4;i++){const float s=mx(-.96f,mn(.96f,v[i]));g[i+1]=mx(g[i]+.05f,mn(angleOf(s,root(1-s*s)),.25f*TAU-.05f*(4-i)));}
  if(plain)g[2]=g[3]=g[4];
  int e=0;
  for(int k=0;k<5;k++)for(int i=0;i<n[k];i++,e++){
   // Two rows run close along each side of a border.
   const float lo=g[k]+(k?.012f:0),hi=g[plain&&k==1?4:k+1]-(k<4?.012f:0);
   const float q=mix(lo,hi,n[k]>1?float(i)/(n[k]-1):1),co=e==0||e==h?0:cos1(q),si=e==0?-1:e==h?1:sin1(q),tall=si>0?up:dn;
   for(int j=1;j>=-1;j-=2){
    const int at=j>0?e:2*h-e;
    sleeve.p[r][at]=c+l*(j*w*co)+u*(z+tall*si);
    sleeve.at[r][at]={float(k),x,j*w*co,z+tall*si,j*co,si};
   }
  }
  sleeve.n++;
 }
 stitch(paint);
}
// An upright tail fan from x back. root and tall are its half heights at both
// ends, len its length in the middle and lobe what the corners add. The paint
// sees u from the root to the edge and top from corner to corner.
template<class Paint> void tangTail(const Fish &f,float x,float z,float root0,float tall,float len,float lobe,float rim,Paint paint){
 const float across[]={-1,-rim-.02f,-rim+.02f,-.36f,0,.36f,rim-.02f,rim+.02f,1},small[]={-1,-rim-.02f,-rim+.02f,0,rim-.02f,rim+.02f,1},least[]={-1,0,1};
 const Beast &b=f.b;const bool crowd=crowdLOD>1,plain=b.far||crowd;
 const float *v=b.close?across:crowd?least:small;
 const int h=b.close?8:crowd?2:6,rows=b.close?6:plain?1:3;
 open(2*h);sleeve.sides=2*h;
 for(int r=rows;r>=0;r--){
  const float u=float(r)/rows,high=mix(root0,tall,root(u)*.35f+.65f*u),thick=mix(.012f,.0012f,mn(1,1.3f*u));
  for(int i=0;i<=2*h;i++){
   const float e=v[i>h?2*h-i:i],side=i==0||i==h||i==2*h?0:i<h?1.f:-1.f;
   const V p={x-u*(len+lobe*sq(e)),side*thick*(1-.4f*sq(e)),z+high*e};
   sleeve.p[rows-r][i]=f.place(p+f.drag(x,.75f*u*u));
   sleeve.at[rows-r][i]={u,p.x,p.y,p.z,side,e};
  }
  sleeve.n++;
 }
 stitch(paint,false,true);
}
// A breast fin that rows. at is the middle of its root on the left, open the
// angle away from the body, tip how far the tip drops.
void tangOar(const Fish &f,V at,float len,float root0,float open,float drop,int j,Dye paint){
 const float c=cos1(open),s=sin1(open);
 auto out=[&](float d,float z){return V{at.x-d*c,at.y+d*s,at.z+z};};
 f.fin({{at.x+.012f,at.y-.012f,at.z+root0},out(.80f*len,2.2f*root0-.3f*drop),out(len,-drop),out(.86f*len,-2.6f*root0-drop),{at.x-.012f,at.y-.012f,at.z-root0},.008f},j,paint,5,8);
}
// A collar as flat as the fish, just off its skin.
void tangCollar(const Fish &f,float x){
 V color;if(!bonds::collared(color))return;
 open(f.b.far?8:16);
 for(int i=0;i<4;i++){
  const float e=i%3?.012f:.002f,p=x+(i==0?-.026f:i==1?-.02f:i==2?.02f:.026f);
  V c,a,l,u;f.frame(p,c,a,l,u);
  ring(c+u*f.middle(p),l,u,f.width(p)+e,f.above(p)+e,f.below(p)+e,{});
 }
 stitch([&](const Spot &){return color;},false,false);
 bonds::buckle(f.on(x,-1,1,.012f),f.on(x,1).z+.45f*f.b.k,.024f);
}
// Leans the whole fish: bank rolls it to its right, nose down pitches it.
void tangLean(float bank,float nose){
 const V x=axisX,y=axisY,z=axisZ;
 axisX=x*cos1(nose)-z*sin1(nose);
 const V u=z*cos1(nose)+x*sin1(nose);
 axisY=y*cos1(bank)-u*sin1(bank);axisZ=u*cos1(bank)+y*sin1(bank);
}
void draw36(const Call &a){
 Beast b=loose(a);
 b.idle.blink=1; // Fish have no lids.
 const V X=axisX,Y=axisY,Z=axisZ;
 const bool still=a.mounted||foldBody>0,crowd=crowdLOD>1;
 const float young=1-a.self.grown,cow=a.self.male()?0:a.self.grown,own=TAU*b.idle.seed,rest=still?0:b.rest;
 const float yaw=still?0:mx(-.3f,mn(.3f,.35f*encounter::gaze(a.x,a.y,a.heading,a.id).angle));
 const float eat=still||encounter::drinking?0:b.eat,peck=eat*sin1(4.3f*T+own);
 // It grazes nose down, and rests leaning on its side between the corals.
 if(!still)tangLean(.5f*yaw+.035f*sin1(.9f*T+own)+.95f*rest,.42f*eat+.07f*peck);
 static constexpr Station body[]={
  {-.560f,.010f,.010f,.064f,.062f},{-.500f,.014f,.019f,.060f,.058f},{-.440f,.020f,.030f,.082f,.078f},{-.340f,.026f,.050f,.172f,.160f},
  {-.200f,.020f,.074f,.262f,.232f},{-.040f,.008f,.092f,.314f,.268f},{.100f,0,.100f,.328f,.274f},{.240f,-.003f,.098f,.314f,.256f},
  {.350f,-.010f,.090f,.276f,.218f},{.435f,-.022f,.076f,.224f,.170f},{.495f,-.036f,.061f,.170f,.120f},{.540f,-.050f,.046f,.112f,.076f},
  {.572f,-.057f,.033f,.058f,.040f},{.594f,-.057f,.021f,.028f,.022f},{.604f,-.057f,.008f,.008f,.008f}};
 const float beat=a.phase*3.1f;
 Fish f(b,body,15,{beat,.60f,.10f*(1+.8f*b.move.gallop),.10f,2.6f,false,yaw},1+.10f*cow+.05f*young,1,1+.03f*cow+.05f*young);
 // At rest the colours are paler.
 const float pale=.22f*rest;
 const V blue=mix(rgb(0x1a55e6),rgb(0x8fa9d8),pale),deep=mix(rgb(0x1238b4),rgb(0x7f97c8),pale),belly=mix(rgb(0x4c8df0),rgb(0xb4c8e6),pale);
 const V black=rgb(0x0e1120),yellow=rgb(0xffd514),amber=rgb(0xf5a90c);
 static constexpr float at[]={-.56f,-.47f,-.34f,-.20f,-.05f,.05f,.12f,.19f,.32f,.43f,.485f};
 static constexpr float high[]={.95f,.91f,.86f,.86f,.85f,.84f,.83f,.82f,.79f,.73f,.48f};
 static constexpr float low[]={-.95f,-.89f,-.70f,-.54f,-.42f,-.34f,-.12f,.16f,.27f,.24f,.36f};
 tangSkin(f,[&](float x,float *v){
  v[0]=curve(low,at,11,x);v[3]=curve(high,at,11,x);
  // The blue thumb hole of the palette, and the yellow wedge of the tail.
  const float hole=.27f*root(mx(0,1-sq((x+.10f)/.224f))),wedge=.62f*sm(-.42f,-.56f,x);
  const float mid=x<-.36f?0:.17f+.42f*(x+.10f),half=mx(hole,wedge);
  v[1]=mid-half;v[2]=mid+half;
 },[&](const Spot &s){
  const V skin=mix(mix(belly,blue,sm(-.95f,-.35f,s.top)),deep,.75f*sm(.45f,1.f,s.top))*(b.near?.95f+.10f*blot(s.x,s.y,s.z,.10f):1);
  if(s.u==2)return s.x<-.38f?mix(black,yellow,sm(-.42f,-.45f,s.x)):s.x>.115f&&s.x<.468f||s.x<-.315f?black:s.x>.4f?skin:mix(blue,belly,.15f);
  return (s.u==1||s.u==3)&&s.x<.468f?black:skin;
 },-.315f,.115f);
 tangTail(f,-.535f,.012f,.050f,.205f+.01f*young,.165f,.085f,.72f,[&](const Spot &s){
  if(ab(s.top)>.72f&&!crowd)return black;
  return mix(yellow,amber,.5f*sm(.5f,0,s.u))*(b.close?.96f+.05f*cos1(s.top*28):1);
 });
 // Long low fins, blue with a black edge. Under a rider the back one folds.
 const float fold=(a.mounted?.25f:1)*(1-.35f*b.move.gallop)*(1-.4f*rest);
 auto web=[&](const Spot &s){const V c=mix(deep,blue,.5f+.5f*s.top)*(b.close?1+.09f*cos1(PI*14*s.u):1);return s.top>.6f?mix(c,black,sm(1,.86f,s.u)):c;};
 f.crest(-.455f,crowd?.20f:.36f,[&](float u){return .078f*fold*sm(0,.10f,u)*sm(1.01f,.66f,u)*(1.15f-.3f*u);},web,b.close?13:12,.55f,.009f,false,.3f);
 if(!crowd)f.crest(-.455f,.03f,[&](float u){return .070f*fold*sm(0,.12f,u)*sm(1.01f,.60f,u)*(1.12f-.25f*u);},web,b.close?10:12,.55f,.009f,true,.3f);
 if(!crowd)for(int j=-1;j<=1;j+=2){
  // It rows with its breast fins and folds them back when it darts.
  const float row=sin1(beat*.8f+1.9f*T+own+.5f*j),spread=(.72f+.40f*row)*(1-.55f*b.move.gallop)*(1-.4f*rest);
  tangOar(f,{.235f,f.rest(.235f,-.20f).y,-.052f},.27f+.02f*young,.046f,spread,.035f+.03f*cos1(beat*.8f+1.9f*T+own+.5f*j),j,[&](const Spot &s){
   return mix(blue,yellow,sm(.22f,.48f,s.u))*(b.close?1+.05f*cos1(9*s.side):1);
  });
  if(b.near)f.fin({{.215f,.030f,-.215f},{.15f,.05f,-.285f},{.045f,.055f,-.335f},{.09f,.04f,-.285f},{.135f,.030f,-.235f},.009f,{0,.012f*row,0}},j,[&](const Spot &s){return mix(blue,black,sm(.25f,.8f,s.side+s.u*.6f));},4,6);
  if(!b.near)continue;
  // The scalpel lies in its groove at the tail root, point forward.
  rod(f.on(-.495f,.02f,j,-.002f),f.on(-.432f,.02f,j,.008f),b.k*.0055f,b.k*.0012f,rgb(0xffeeb0),5);
  f.slit(.335f,.18f,-.72f,j,.0034f+.0010f*b.idle.breath,mix(blue,deep,.9f)*.8f,.045f,.03f,.003f,8);
 }
 if(!b.far){
  FishFrame head(f,.44f);
  almond(b,{.432f,f.rest(.432f,.42f).y-.026f,.060f},.040f*(1+.20f*young),rgb(0xc07a2c),black,.20f,.56f,0);
  if(b.near){
   // A small mouth with soft lips, made for picking.
   const float gap=.004f+.010f*mx(0,peck)+.002f*b.idle.breath;
   oval(pos(.590f,0,-.047f),{.021f,.019f,.010f},mix(blue,deep,.35f),6);
   oval(pos(.584f,0,-.067f-gap),{.021f,.017f,.009f},mix(blue,deep,.35f),6);
  }
 }
 tangCollar(f,.18f);
 axisX=X;axisY=Y;axisZ=Z;
}
}
