#pragma once
#include "butterfly.h"
// Luna moth. Pale green wings with a maroon front edge, an eyespot on each, and
// long twisted tails that trail behind the beat. Rests with its wings flat.
namespace beasts {
// One row across a flat strip, for morphoLay. along runs with the strip and n
// is the side it is seen from, so the faces always turn the right way.
void lunaMothRow(int &at,V p,V along,V n,float w,V lit,const V *col,int sides,bool turn=false){
 const V W=norm(cross(along,n));
 for(int i=0;i<=sides;i++)morphoNet[at++]={p+W*(w*(2.f*i/sides-1)),lit,col[turn?sides-i:i]};
}
void draw83(const Call &a){
 static constexpr MorphoRim fore[]={{.34f,.26f,.97f},{.46f,.50f,.97f},{.49f,.74f,.97f},{.44f,.96f,.97f},{.31f,1.13f,.97f},{.17f,1.05f,.97f},{.05f,.95f,.97f},{-.07f,.86f,.97f},{-.19f,.75f,.97f},{-.18f,.48f,.97f},{-.08f,.22f,.98f}};
 static constexpr MorphoRim hind[]={{.06f,.24f,.97f},{.04f,.46f,.97f},{-.07f,.63f,.97f},{-.22f,.69f,.96f},{-.38f,.65f,.96f},{-.54f,.55f,.96f},{-.68f,.455f,.97f},{-.76f,.36f,.98f},{-.70f,.25f,.97f},{-.50f,.13f,.97f},{-.26f,.05f,.98f}};
 // The middle of a tail, and half its width.
 static constexpr MorphoRim ribbon[]={{-.58f,.35f,.125f},{-.74f,.36f,.085f},{-.89f,.35f,.058f},{-1.04f,.325f,.046f},{-1.19f,.32f,.042f},{-1.34f,.355f,.047f},{-1.47f,.43f,.050f},{-1.56f,.52f,.010f}};
 static constexpr MorphoVein veins[]={{.16f,0,.24f,.52f},{.78f,0,.68f,.50f},{.24f,.52f,.30f,1},{.42f,.50f,.44f,1},{.52f,.50f,.55f,1},{.68f,.50f,.70f,1},{.24f,.52f,.68f,.50f}};
 static constexpr MorphoDot spot[]={{.27f,.62f,.050f}},rear[]={{.45f,.64f,.058f}};
 const V maroon=rgb(0x74263c),ring[]={maroon,rgb(0xf3e08c),rgb(0x4a2734)},white=rgb(0xf6f2e4);
 MorphoWing wings[]={{.13f,.05f,fore,11,veins,7,spot,1,spot,1,1,ring,.010f},{0,.05f,hind,11,veins,7,rear,1,rear,1,1,ring,-.010f}};
 Beast b=loose(a);
 const bool male=a.self.male(),rider=a.mounted||bonds::ridden();
 const float k=b.k,own=TAU*b.idle.seed,still=mx(b.rest,foldBody),fly=1-still;
 if(loft>=0&&loft<.12f&&a.d<18)contact(a.x,a.y,.45f*k,.32f*k,a.d,a.z,rgb(0x3c4833),true);
 constexpr float tempo=6.2f;
 MorphoFly f=morphoFly(a,b,mix(.285f,.14f,foldBody),tempo);
 f.size=(male?.97f:1.03f)*mix(.86f,1,a.self.grown);
 // A slow soft beat with short glides. Resting it lies open, and shivers now
 // and then to warm up, most of all just before it leaves.
 float t=a.phase*tempo+1.5f*T+own;t+=.12f*sin1(t);
 const float glide=.65f*sm(.35f,.95f,sin1(a.phase*.9f+T*.21f+own));
 const float shake=foldBody>0?0:.030f*b.rest*sm(.80f,.97f,sin1(T*.43f+own))+.36f*b.rest*(1-b.rest);
 const float flat=foldBody>0?.04f:.05f+.035f*sin1(T*.8f+own)+shake*sin1(T*37);
 auto beat=[&](float p){return mix(mix(mix(-.46f,rider?.72f:1.08f,.5f+.5f*cos1(p)),.24f,glide),flat,still);};
 // The fore wing lies on the hind one and takes it down along.
 auto rearBeat=[&](float p){return mn(beat(p-.25f),beat(p)+.02f);};
 auto speed=[&](float p){return -sin1(p)*(1-glide)*fly;};
 f.angle[0]=beat(t);f.angle[1]=rearBeat(t);f.speed[0]=f.speed[1]=speed(t);
 f.sweep=.07f*sin1(t)*fly-.05f*still;
 const V leaf=male?rgb(0xa9d58c):rgb(0xa9d49a),pale=rgb(0xcbe8b8),edge=male?rgb(0xc98a92):rgb(0xdccb78);
 if(b.near)wings[0].nDots=wings[1].nDots=0;
 morphoWings(b,f,wings,[&](const Spot &s){
  V c=mix(leaf,pale,s.top>0?.75f*sm(.45f,1,s.z):.55f);
  c=mix(white,c,sm(-.05f,.34f,s.z));
  // The front edge goes on around the tip, and the rim opens where the tail begins.
  if(s.z>1.02f)c=mix(c,s.side>0&&s.u<.38f?maroon:edge,s.side<0?.8f*mx(sm(.55f,.49f,s.u),sm(.80f,.86f,s.u)):.8f);
  if(!b.near&&s.side>0&&s.u<.02f)c=mix(c,maroon,.75f);
  return c*(.94f+.08f*sm(0,.6f,morphoFace));
 },rgb(0x9cc873),maroon);
 // The same bend as in morphoWings, for any moment of the beat.
 V up;
 auto at=[&](int i,int side,float an,float sp,float x,float y){
  const MorphoWing &q=wings[i];const float turn=i?0:f.sweep,c=cos1(turn),s=sin1(turn),arch=mix(.07f,.012f,sm(.7f,1.4f,an));
  const V out=axisY*(side*cos1(an))+axisZ*sin1(an);up=axisZ*cos1(an)-axisY*(side*sin1(an));
  x=(x-q.x)*f.size;y=(y-q.out)*f.size;const float h=x*c+y*s,w=y*c-x*s;
  return pos(q.x,side*q.out,.040f)+axisX*h+out*w+up*(q.lift*sm(0,.2f,w)-w*w*(arch+.17f*sp*(1+.9f*mx(0,-h)))-.7f*arch*h*h);
 };
 const V sky=norm(f.Z);
 auto lit=[&](V n){return norm(n*.55f+sky*.6f);};
 const int steps=b.close?10:b.near?8:crowdLOD>1?2:b.far?4:6,across=b.near?2:1;
 const MorphoWing tail{0,0,ribbon,8};
 for(int side=-1;side<=1;side+=2){
  V p[16],u[16];float w[16],tw[16];
  for(int j=0;j<=steps;j++){
   const float v=float(j)/steps,g=sat((v-.14f)/.86f),late=t-1.25f*g;const MorphoRim r=morphoRim(tail,v);
   p[j]=at(1,side,rearBeat(late),speed(late),r.x,r.out);u[j]=up;w[j]=r.border*f.size*k;
   // Its own swing, and its weight.
   p[j]=p[j]+up*(g*(.10f*fly*sin1(t-.5f-2.6f*g)+.012f*b.rest*sin1(T*1.3f+own-2*g)))
    +axisY*(g*(.05f*fly+.022f*b.rest)*sin1(T*1.15f+own+.6f*side-2.4f*g))-f.Z*(g*g*(foldBody>0?.02f:mix(.07f,.13f,b.rest)));
   const float low=.02f+dot(f.foot-f.Z*f.lower-p[j],f.Z)/dot(f.Z,f.Z);if(low>0&&still>0)p[j]=p[j]+f.Z*(low*still);
   tw[j]=side*(1.15f*sin1(PI*g)*sm(0,.5f,g)-.45f*sm(.7f,1,g)+.25f*g*fly*sin1(t-1.5f*g));
  }
  for(int face=-1;face<=1;face+=2){
   int n=0;
   for(int j=0;j<=steps;j++){
    const V d=norm(p[int(mn(steps,j+1))]-p[int(mx(0,j-1))]),o=norm(u[j]-d*dot(u[j],d));
    const V m=(o*cos1(tw[j])+cross(d,o)*sin1(tw[j]))*float(face);
    const float v=float(j)/steps;const V mid=mix(mix(leaf,pale,.55f),rgb(0xdfeba8),.35f*sm(.3f,1,v)),rim=mix(mid,edge,.55f*sm(.1f,.3f,v));
    const V c2[]={rim,mid,rim},c1[]={mid,mid};
    lunaMothRow(n,p[j]+m*(k*.006f),d,m,w[j],lit(m),across>1?c2:c1,across);
   }
   morphoLay(across,steps,false,false);
   if(!b.near)continue;
   // The front edge: maroon outside, a pale line inside.
   const int bits=b.close?8:6;n=0;
   auto path=[&](float v){
    const float z=mix(.10f,2,sat(v/.27f)),e=.385f*sat((v-.27f)/.73f);const MorphoRim r=morphoRim(wings[0],e);
    const float l=z<1?z*r.border:r.border+(z-1)*(1-r.border);
    return at(0,side,f.angle[0],f.speed[0],mix(.13f,r.x,l),mix(.05f,r.out,l));};
   for(int j=0;j<=bits;j++){
    const float v=float(j)/bits;const V q=path(v),d=norm(path(v+.02f)-path(v-.02f)),m=norm(up-d*dot(up,d))*float(face);
    const V c[]={rgb(0xe6bdb4),maroon,maroon*1.15f};
    lunaMothRow(n,q+m*(k*.011f)-norm(cross(d,m))*(side*face*k*.016f),d,m,k*mix(.034f,.010f,sm(.55f,1,v)),lit(m),c,2,side*face<0);
   }
   morphoLay(2,bits,false,false);
  }
  if(b.near)for(int i=0;i<2;i++)butterflyUnder(f,wings[i],i,side,6,{i?rear:spot,1,ring[1],maroon,.4f});
 }
 // A thick body in white wool, with the maroon of the wings across its neck.
 const float breath=1+.025f*b.idle.breath,fat=male?.90f:1.12f;
 const Station body[]={{-.43f,-.050f,.018f,.018f,.018f},{-.37f,-.043f,.056f*fat,.050f*fat,.054f*fat},{-.24f,-.025f,.082f*fat*breath,.074f*fat,.082f*fat},{-.10f,-.006f,.082f,.076f,.084f},
  {.02f,.002f,.108f,.086f,.100f},{.12f,.004f,.112f,.086f,.102f},{.20f,.002f,.082f,.070f,.080f},{.255f,0,.070f,.062f,.066f},{.31f,-.006f,.056f,.050f,.052f},{.355f,-.014f,.024f,.022f,.024f}};
 bonds::band(pos(.12f,0,.004f),pos(.28f,0,.002f),.078f*k,k,.62f);
 auto coat=[&](float x,float top){
  V c=mix(white,rgb(0xece2b4),.55f*sm(.02f,.12f,x)*sm(.20f,.14f,x));
  if(x<-.06f)c=c*(.92f+.08f*sin1(x*70));
  c=mix(c,maroon,.85f*sm(.165f,.20f,x)*sm(.265f,.23f,x)*sm(-.5f,.1f,top));
  return c*mix(.92f,1,sm(-.9f,.1f,top));
 };
 shell(b,body,10,[&](const Spot &s){return coat(s.x,s.top);},b.close?11:15,b.close?10:9);
 if(crowdLOD||b.far)return;
 const V limb=rgb(0xc9808c),comb=rgb(0xc2a463);
 if(b.near){
  // Wool in overlapping rows, thickest on the chest.
  const int rows=b.close?6:5,each=b.close?10:9;int n=0;
  for(int r=0;r<rows;r++)for(int i=0;i<each;i++){
   const float x=mix(-.30f,.165f,float(r)/(rows-1)),h=TAU*(i+.5f*(r&1))/each,w=rand1(r*31+i),chest=sm(-.12f,.05f,x);
   const V o=norm(axisY*cos1(h)+axisZ*sin1(h)),d=norm(o*mix(.16f,.42f,chest)-axisX+axisY*(.012f*(w-.5f)));
   const float R=mix(.070f*fat,.090f,chest);const V c=pos(x,R*1.10f*cos1(h),mix(-.026f,0,chest)+R*sin1(h));
   const V col=coat(mn(x,.14f),sin1(h))*(.93f+.12f*w),cs[]={col,col};
   lunaMothRow(n,c,d,o,k*.026f,o,cs,1);
   lunaMothRow(n,c+d*(k*mix(.06f,.105f,chest)*(.8f+.4f*w)),d,o,k*.004f,o,cs,1);
  }
  morphoLay(1,n/2-1,true,false);
 }
 for(int j=-1;j<=1;j+=2){
  const V o=norm(axisY*(j*.86f)+axisX*.45f+axisZ*.2f),c=pos(.292f,j*.050f,.008f);
  oval(c,{.036f,.036f,.040f},rgb(0x2b1512),b.close?7:5);
  if(b.near)oval(c+o*(k*.031f)+axisZ*.018f+axisX*.008f,{.009f,.009f,.009f},rgb(0xffffff),5);
  // Feathers for feelers: broad in a male, narrow in a female. They dip to
  // smell what lies in front, for a grown moth has no mouth to eat with.
  const float dip=.75f*b.eat*(.8f+.2f*sin1(T*3+j)),turn=.10f*b.idle.twitch(j)+.03f*sin1(T*1.7f+j);
  const float wide=male?.082f:.036f,len=male?.36f:.31f;
  V p[6];float r[6];
  const V go=axisX*.72f+axisY*(j*(.62f+turn)),lift=axisZ*(.62f-dip-turn);
  for(int i=0;i<6;i++){const float v=i/5.f;p[i]=pos(.315f,j*.026f,.040f)+(go*v+lift*v+(axisY*(j*.28f)-axisZ*.42f)*(v*v))*len;r[i]=.0085f-.0011f*i;}
  if(b.near)hose(p,r,6,[&](const Spot&){return comb*.85f;},3);else rod(p[0],p[5],k*.010f,k*.004f,comb,3);
  const int teeth=b.close?10:b.near?8:2;
  for(int face=-1;face<=1;face+=2){
   int n=0;
   for(int i=0;i<teeth;i++)for(int e=-1;e<=1;e+=2){
    const float v=(i+.6f)/teeth,s=v*5;const int q=int(mn(4,fl(s)));const V from=mix(p[q],p[q+1],s-q),d=norm(p[q+1]-p[q]);
    // The two halves of the feather stand in a shallow V.
    V m=norm(axisZ+axisX*.35f-axisY*(j*.15f));m=norm(m-d*dot(m,d));
    const V across=cross(m,d)*float(e),dir=norm(across+d*.55f+m*.30f),face2=norm(m-dir*dot(m,dir))*float(face),cs[]={comb,comb};
    const float l=wide*root(mx(.02f,sin1(PI*mn(1,.10f+.86f*v)))),thick=k*len/teeth*(b.near?.40f:.60f);
    lunaMothRow(n,from,dir,face2,thick,lit(face2),cs,1);
    lunaMothRow(n,from+dir*(k*l),dir,face2,thick*.35f,lit(face2),cs,1);
   }
   morphoLay(1,n/2-1,true,false);
  }
  // Short woolly legs: tucked up in the air, planted at rest.
  for(int i=0;i<3;i++){
   const V hip=pos(.02f+.075f*i,j*.060f,-.070f),stand=f.foot+f.X*(-.10f+.16f*i)+f.Y*(j*.20f)-f.Z*(f.lower-.008f);
   const V toe=mix(pos(-.09f+.115f*i,j*(.080f+.015f*i),-.155f),stand,foldBody>0?0:b.rest);
   if(!b.near){rod(hip,toe,k*.018f,k*.009f,limb,3);continue;}
   const V knee=mix(hip,toe,.45f)+(f.Z*.55f+f.Y*(j*.8f))*mix(.05f,.10f,b.rest),ankle=mix(knee,toe,.68f)-f.Y*(j*.012f);
   rod(hip,knee,k*.022f,k*.012f,mix(limb,white,.35f),3);rod(knee,ankle,k*.014f,k*.009f,limb,3);rod(ankle,toe,k*.009f,k*.005f,limb*.8f,3);
  }
 }
}
}
