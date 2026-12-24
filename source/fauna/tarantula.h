#pragma once
#include "red-king-crab.h"
// Mexican red-knee tarantula. Velvety black-brown with orange knees, on eight
// thick hairy legs. Other spiders call tarantulaSpider with their own table.
namespace beasts {
struct TarantulaEye {V at,out;float r;}; // out is the way it looks.
struct TarantulaKind {
 const Station *rear;int rears;    // Abdomen, spinnerets to waist.
 const Station *front;int fronts;  // Carapace, waist to brow.
 const RedKingCrabBump *bump;int bumps;
 const RedKingCrabLeg *legs;       // Four pairs, front pair first.
 const TarantulaEye *eyes;V iris;  // Four pairs.
 V waist;float thin;               // Where the abdomen hangs, and the stalk's half width.
 // Feelers: shoulder, foot, three lengths and eight half widths.
 V palm,feel;float reach[3];float r[8];
 V jaw;float jawLong,jawWide;      // Upper end of the jaws, left one.
 float fuzz=.07f;                  // Length of the hair, 0 for a bare spider.
 V tuft;                           // Its tips.
 float crouch=.11f;                // How far the body sinks at rest.
 float cock=0;                     // Abdomen tipped up, in radians.
 float curious=1;                  // How high the front feet lift to feel ahead.
 float strap=-.055f;               // Where a collar lies on the carapace.
 RedKingCrabGait gait={0,.05f,.10f,.40f};
};
// Hairs on the skin that was drawn last, or is being painted now. Each is a
// thin triangle seen from both sides, so use Fans(2). lean lays them along
// the skin, below 0 towards its first ring.
void tarantulaFuzz(Fans &fans,const Beast &b,int n,float len,float lean,Dye paint,V tuft){
 const int N=sleeve.n,S=sleeve.sides;const float k=b.k,full=sleeve.at[N-1][0].u;
 auto part=[](float v){return v-fl(v);};
 for(int e=0;e<n;e++){
  const float u=full*part(.31f+e*.7548777f),v=S*part(.17f+e*.5698403f),big=.65f+.55f*part(e*.4142f);
  const int s=int(v);int r=0;while(r<N-2&&sleeve.at[r+1][0].u<u)r++;
  const float w=sat((u-sleeve.at[r][0].u)/mx(1e-5f,sleeve.at[r+1][0].u-sleeve.at[r][0].u));
  auto on=[&](int row){return mix(sleeve.p[row][s],sleeve.p[row][s+1],v-s);};
  const V p=mix(on(r),on(r+1),w),c=mix(sleeve.p[r][0]+sleeve.p[r][S/2],sleeve.p[r+1][0]+sleeve.p[r+1][S/2],w)*.5f;
  const V out=norm(p-c),dir=norm(out+norm(on(r+1)-on(r))*lean),side=norm(cross(out,dir))*(k*len*.085f);
  const V col=paint(sleeve.at[r+(w>.5f)][s]);
  auto *rim=fans.add({p+dir*(k*len*big),out,mix(col,tuft,.6f)});
  for(int i=0;i<3;i++)rim[i]={p-out*(k*.006f)+side*(i&1?1.f:-1.f),out,col};
 }
}
// Half a wet ball that looks along out, with one glint from above.
void tarantulaDome(V c,V out,float r,V col,int rings,int sides,bool glint){
 const float k=root(dot(axisZ,axisZ));out=norm(out);const V side=norm(cross(axisZ,out)),top=cross(out,side);
 open(sides);
 for(int i=0;i<rings;i++){const float a=1.15f*i/(rings-1),w=r*cos1(a);ring(c+out*(k*r*sin1(a)),side*k,top*k,w,w,w,{});}
 stitch([&](const Spot&){return col;},false,true);
 if(glint){Fans f(4);const V p=norm(out+norm(axisZ)*.55f);redKingCrabThorn(f,c+p*(k*r*1.02f),p,r*.05f,r*.27f,rgb(0xffffff),rgb(0xffffff));}
}
// The plainest leg: two long thorns from the knee. Use Fans(3).
void tarantulaBent(Fans &fans,V from,V knee,V toe,float r,float k,LegDye leg,int i,int j){
 const V bend=leg({1.5f,0,0,0,0,.5f},i,j);
 for(int e=0;e<2;e++){const V d=(e?toe:from)-knee;redKingCrabThorn(fans,knee,d,root(dot(d,d))/k,r,bend,leg({e?3.5f:.3f,0,0,0,0,.5f},i,j));}
}
// A whole spider. rear and front paint the two halves of the body. leg paints
// (Spot,pair,side) with u from 0 to 4: thigh, knee piece, shin, foot. Pair 4
// is the feelers, pair 5 the jaws with u from 0 to 1.
void tarantulaSpider(const Call &a,const TarantulaKind &q,Dye rear,Dye front,LegDye leg){
 Beast b=loose(a,.45f);const float k=b.k;const bool dead=foldBody>0;
 if(!a.swimming)contact(a.x,a.y,.58f*k,.55f*k,a.d,a.z,rgb(0x3c4833),true);
 const float own=TAU*b.idle.seed,rest=dead?0:b.rest,eat=dead?0:b.eat*(1-b.move.go)*(1-rest);
 const float kid=1-sm(.10f,.40f,a.self.age),still=dead?0:(1-b.move.go)*(1-rest)*(1-eat);
 const RedKingCrabFrame f=redKingCrabStand(b,dead?.04f:q.crouch*rest+.03f*eat,.07f*eat);
 // The abdomen hangs on a thin waist and swings a little behind the steps.
 const float up=q.cock*(1-.6f*rest)+.022f*b.move.wave(2,.35f)+(dead?0:.014f*b.idle.breath*(1-b.move.go)),turn=.045f*b.move.wave(1,.3f)+.02f*sin1(T*.5f+own)*still;
 RedKingCrabFrame g;g.X=(f.X*cos1(turn)+f.Y*sin1(turn))*cos1(up)-f.Z*sin1(up);
 g.Y=f.Y*cos1(turn)-f.X*sin1(turn);g.Z=f.Z*cos1(up)+(f.X*cos1(turn)+f.Y*sin1(turn))*sin1(up);
 g.o=f.at(q.waist)-g.X*q.waist.x-g.Z*q.waist.z;
 Fans hair(2);const bool fuzzy=b.close&&q.fuzz>0;
 {
  RedKingCrabOn on(g);
  const RedKingCrabShell shell(q.rear,q.rears);
  shell.draw(b,rear,8,12);
  if(fuzzy)tarantulaFuzz(hair,b,80,q.fuzz*1.15f,-.9f,rear,q.tuft);
  if(b.near)for(int j=-1;j<=1;j+=2){
   // Spinnerets.
   const Station &s=q.rear[1];const float w=s.w*.42f,t=w*.35f*sin1(T*.8f+own+j)*still;
   const V p[]={pos(s.x+w,j*w*.9f,s.z-s.down*.35f),pos(s.x-w*.9f,j*w*1.05f,s.z-s.down*.45f),pos(s.x-w*2.1f,j*w*1.2f+t,s.z-s.down*.2f)};
   const float r[]={w*.75f,w*.62f,w*.16f};
   hose(p,r,3,[&](const Spot &e){return rear({0,s.x,0,s.z,0,0})*(1.15f+.5f*e.u);},4);
  }
 }
 if(b.near)rod(g.at(q.waist-V{.05f,0,0}),f.at(q.waist+V{.05f,0,0}),k*q.thin,k*q.thin,front({0,q.waist.x,0,q.waist.z,0,-.5f}),7);
 {
  RedKingCrabOn on(f);
  const RedKingCrabShell shell(q.front,q.fronts,q.bump,q.bumps);
  shell.strap(b,q.strap);
  shell.draw(b,front,8,12);
  if(fuzzy)tarantulaFuzz(hair,b,20,q.fuzz*.6f,-1.2f,front,q.tuft);
  if(!b.far)for(int j=-1;j<=1;j+=2){
   // Jaws: a stout lobe forward and down, and a dark fang folded under it.
   const float L=q.jawLong,W=q.jawWide,bite=eat*.10f*sin1(T*5+j*1.57f)+.04f*b.idle.breath*still;const V o=q.jaw;
   V p[]={pos(o.x-L*.3f,j*o.y*.9f,o.z),pos(o.x+L*.22f,j*o.y,o.z+L*.04f),pos(o.x+L*(.55f+bite),j*o.y*1.03f,o.z-L*.18f),pos(o.x+L*(.62f+bite),j*o.y*1.02f,o.z-L*.60f),pos(o.x+L*(.50f+bite),j*o.y,o.z-L*.95f)};
   float r[]={W*.75f,W,W*1.02f,W*.86f,W*.40f};
   if(!b.near)for(int i=1;i<3;i++){p[i]=p[2*i];r[i]=r[2*i];}
   hose(p,r,b.near?5:3,[&](const Spot &s){return leg(s,5,j);},b.near?6:4,1.12f);
   if(b.near){
    const V n[]={p[4]+axisZ*(L*.12f),pos(o.x+L*(.48f+bite),j*o.y*.95f,o.z-L*1.12f),pos(o.x+L*.30f,j*o.y*.80f,o.z-L*1.36f)};
    const float v[]={W*.40f,W*.30f,W*.05f};
    hose(n,v,3,[&](const Spot &s){return mix(rgb(0x4a1c14),rgb(0x120c0c),s.u);},4);
   }
   for(int i=0;i<(b.near?4:1);i++){
    const TarantulaEye &e=q.eyes[i];const float r0=e.r*(1+.18f*kid)*(b.near?1:.85f);const V c=pos(e.at.x,j*e.at.y,e.at.z);
    const V out=axisX*e.out.x+axisY*(j*e.out.y)+axisZ*e.out.z;
    if(b.near)tarantulaDome(c,out,r0,q.iris,i?2:b.close?4:3,i?6:b.close?9:7,b.close&&i<2);
    else{Fans f(5);redKingCrabThorn(f,c,out,r0,r0,q.iris,q.iris);}
   }
  }
 }
 // Standing still, now one front foot and now the other lifts and taps ahead.
 RedKingCrabLeg legs[4];for(int i=0;i<4;i++)legs[i]=q.legs[i];
 auto feelAhead=[&](int j){
  const float s=j*sin1(T*.42f+own),lift=q.curious*still*sm(.45f,.85f,s);
  V p=q.legs[0].stand;p.x+=.05f*lift;p.y-=(.10f+.05f*sin1(T*1.3f+own))*lift;p.z+=(.17f+.055f*sin1(T*4.2f+own))*lift;
  legs[0].stand=p;
 };
 if(crowdLOD>1){
  // In a herd each leg is two long thorns from the knee.
  Fans three(3);
  for(int i=0;i<4;i++)for(int j=-1;j<=1;j+=2){
   const RedKingCrabLeg &l=legs[i];const float at=-.5f*((i+(j>0))&1)+q.gait.lag*i,S=.5f*mn(q.gait.most,b.move.sweep);const V s=mix(l.stand,l.sleep,b.rest);
   const V from=f.at(l.root,j),toe=dead?f.at({l.root.x*1.5f,.8f*l.root.y,l.root.z-.75f*l.lower},j):pos(s.x+S*b.move.wave(1,at),j*s.y,q.gait.lift*mx(0,b.move.wave(1,at+.25f)));
   tarantulaBent(three,from,bendAt(from,toe,l.upper*k,(l.lower+.8f*l.tip)*k,axisZ+axisY*(.3f*j)),toe,l.r[2],k,leg,i,j);
  }
  return;
 }
 feelAhead(-1);
 int done=-1;
 Beast five=b;five.close=false; // Five sides are enough for so many legs.
 redKingCrabLegs(five,f,legs,4,[&](const Spot &s,int i,int j){
  if(done!=2*i+(j>0)){
   done=2*i+(j>0);
   if(fuzzy)tarantulaFuzz(hair,b,12,q.fuzz,.75f,[&](const Spot &e){return leg(e,i,j);},q.tuft);
   // The right leg has its place by now: the table is free for the left one.
   if(!done)feelAhead(1);
  }
  return leg(s,i,j);
 },q.gait);
 for(int j=-1;j<=1;j+=2){
  // Feelers pat the ground, and carry food to the mouth in turn.
  const float beat=sin1(T*1.6f+own+(j>0?PI:0)),bring=sm(-.35f,.55f,beat);
  V rest0=mix(q.feel,V{q.feel.x-.14f,q.feel.y,0},rest),toe=pos(rest0.x+.05f*b.move.wave(1,j*.25f),j*rest0.y,.035f*sq(mx(0,b.move.wave(1,.25f+j*.25f)))+.045f*sq(sm(.3f,1.f,beat))*still);
  const V mouth=f.at({q.jaw.x+q.jawLong*.35f,q.jaw.y*.5f,q.jaw.z-q.jawLong*1.15f},j);
  toe=mix(toe,mix(pos(q.feel.x,.05f*j,.02f),mouth,bring)+axisZ*(.16f*bring*(1-bring)),eat);
  if(dead)toe=f.at({q.palm.x+.10f,q.palm.y*.5f,q.palm.z-.14f},j);
  const V root0=f.at(q.palm,j),Z=axisZ*(1/k);V away=toe-root0;away=norm(away-Z*dot(away,Z));
  const V ankle=toe+norm(Z*(1-.5f*eat*bring)-away*(.45f-1.2f*eat*bring))*(k*q.reach[2]);
  const V knee=bendAt(root0,ankle,q.reach[0]*k,q.reach[1]*k,axisZ+axisY*(.25f*j+.6f*j*eat*bring));
  const V J[]={root0,knee,knee+(ankle-knee)*.3f+norm(knee-mix(root0,ankle,.5f))*(k*.012f),ankle,toe};
  auto coat=[&](const Spot &s){return leg(s,4,j);};
  if(b.far){Fans f(3);tarantulaBent(f,root0,knee,toe,q.r[2],k,leg,4,j);continue;}
  redKingCrabLimb(b,J,q.r,4,Z,coat,b.near?5:3,b.near?3:1,1.15f,.008f);
  if(fuzzy)tarantulaFuzz(hair,b,8,q.fuzz*.75f,.75f,coat,q.tuft);
  if(b.near)tarantulaDome(toe,axisX*.6f+axisZ,.026f*eat+.0005f,rgb(0x8a6a48),2,5,false);
 }
}
void draw94(const Call &a){
 const float kid=1-sm(.10f,.40f,a.self.age);const bool male=a.self.male()&&kid<.5f;
 static constexpr Station full[]={{-.700f,.350f,.030f,.030f,.030f},{-.680f,.355f,.105f,.090f,.085f},{-.610f,.370f,.200f,.180f,.160f},{-.500f,.380f,.262f,.232f,.205f},{-.380f,.380f,.272f,.237f,.215f},
  {-.265f,.365f,.232f,.205f,.190f},{-.175f,.340f,.155f,.140f,.135f},{-.110f,.315f,.075f,.065f,.065f},{-.085f,.305f,.030f,.030f,.030f}};
 // A grown male is slimmer behind.
 Station rear[9];for(int i=0;i<9;i++){rear[i]=full[i];if(male){rear[i].w*=.82f;rear[i].up*=.92f;rear[i].down*=.84f;}}
 static constexpr Station front[]={{-.125f,.300f,.060f,.030f,.040f},{-.095f,.300f,.130f,.062f,.060f},{-.030f,.300f,.185f,.098f,.075f},{.050f,.302f,.206f,.116f,.080f},{.130f,.305f,.192f,.122f,.080f},{.210f,.310f,.155f,.115f,.075f},{.275f,.314f,.118f,.096f,.065f},{.310f,.315f,.080f,.060f,.045f}};
 // The dimple with its furrows, and the mound that carries the eyes.
 static constexpr RedKingCrabBump bumps[]={{.040f,0,.040f,.045f,-.030f},{-.020f,.090f,.022f,.060f,-.010f},{.075f,.100f,.022f,.060f,-.012f},{.150f,.080f,.022f,.050f,-.012f},{.245f,0,.050f,.060f,.030f}};
 static constexpr RedKingCrabLeg legs[]={
  {{.185f,.135f,.275f},{.72f,.50f,0},{.52f,.36f,0},.42f,.44f,.25f,.34f,.020f,.50f,{.062f,.060f,.055f,.058f,.052f,.044f,.039f,.028f},.010f,{0,.45f,1}},
  {{.095f,.165f,.270f},{.37f,.76f,0},{.27f,.55f,0},.40f,.42f,.24f,.34f,.020f,.50f,{.060f,.058f,.054f,.056f,.050f,.042f,.037f,.027f},.010f,{0,.45f,1}},
  {{.005f,.165f,.270f},{-.13f,.78f,0},{-.10f,.57f,0},.38f,.40f,.23f,.34f,.020f,.50f,{.060f,.057f,.053f,.055f,.049f,.041f,.036f,.027f},.010f,{0,.45f,1}},
  {{-.075f,.130f,.275f},{-.66f,.64f,0},{-.52f,.47f,0},.43f,.46f,.27f,.34f,.020f,.50f,{.062f,.060f,.055f,.057f,.051f,.043f,.038f,.028f},.010f,{0,.45f,1}}};
 static constexpr TarantulaEye eyes[]={{{.276f,.031f,.424f},{.7f,.25f,.65f},.027f},{{.298f,.060f,.392f},{.8f,.55f,.25f},.017f},{{.248f,.064f,.420f},{0,.8f,.6f},.015f},{{.230f,.036f,.440f},{-.4f,.3f,.9f},.012f}};
 // Far legs have one ring at the knee, whose colour spreads.
 const bool far=a.d/bonds::detail()>28;
 const float bulb=male?.052f:.032f;
 const V coal=mix(rgb(0x2a2020),rgb(0x6b4a38),.55f*kid),soot=coal*.72f,tan=rgb(0xb98a68),flame=mix(rgb(0xd9531e),rgb(0xdb8a58),.6f*kid),peach=rgb(0xd99a66);
 const TarantulaKind kind={rear,9,front,8,bumps,5,legs,eyes,rgb(0x120d0e),{-.105f,0,.300f},.045f,
  {.235f,.075f,.270f},{.60f,.17f,0},{.23f,.24f,.15f},{.046f,.045f,.042f,.044f,.040f,.036f,.038f,bulb},
  {.285f,.050f,.315f},.165f,.056f,.075f,rgb(0xb5795a)};
 tarantulaSpider(a,kind,
  [&](const Spot &s){
   V c=mix(soot,coal,.5f+.5f*s.top);c=c*(1+.10f*sin1(31*s.x+4*sin1(19*s.y)));
   // The young keep a dark patch on a pale abdomen.
   return mix(c,rgb(0x9a7050),kid*.6f*edge(.75f,.35f,s.top));
  },
  [&](const Spot &s){
   const V c=mix(coal,rgb(0x5a3a2a),.25f);
   return mix(s.top<-.2f?soot:c,tan,(far?.25f:.80f)*edge(-.30f,-.02f,s.top)*edge(.92f,.42f,s.top));
  },
  [&](const Spot &s,int i,int){
   if(i==5)return mix(coal,tan,.22f*edge(.1f,.5f,s.top)*edge(.9f,.5f,s.u));
   const float knee=(far?.55f:1)*edge(.90f,1.f,s.u)*edge(2.12f,2.0f,s.u),band=edge(2.6f,2.86f,s.u)*edge(3.13f,3.02f,s.u);
   V c=mix(soot,coal,.6f+.4f*s.top);
   c=mix(c,flame*(1+.10f*s.top),knee*mix(.55f,1,edge(-.9f,-.1f,s.top)));
   return mix(c,peach,.42f*band*edge(-.9f,.2f,s.top));
  });
}
}
