#pragma once
// Porcupine puffer. A plump blunt body with a short tail stem, big eyes, a
// beak behind wide lips, and spines that stand up as it fills with water.
#include "blue-tang.h"
#include "clownfish.h"
namespace beasts {
// A flat dot on a skin, or with tall above 0 a thorn. n points out of it.
void pufferfishDot(Fans &fans,V p,V n,float r,V col,float tall=0,V tip=V{0,0,0}){
 const V side=norm(cross(n,ab(n.z)<.8f?V{0,0,1}:V{1,0,0})),up=cross(n,side);
 bodyChip::Knot *rim=fans.add({p+n*tall,n,tall>0?tip:col});
 for(int i=0;i<=fans.faces;i++){
  const float a=-TAU*(i%fans.faces)/fans.faces;const V d=side*cos1(a)+up*sin1(a);
  rim[i]={p+d*r,tall>0?d:n,col};
 }
}
// Calls put(place, out, back, x, top, own number) for places spread over the
// body in staggered rows from x0 to x1. n is how many go round the middle.
template<class Put> void pufferfishRows(const Fish &f,float x0,float x1,int rows,int n,U seed,Put put){
 for(int r=0;r<rows;r++){
  const float v=mix(x0,x1,(r+.5f)/rows);const int m=int(n*root(1-sq((v-.08f)/.64f)));
  for(int i=0;i<m;i++){
   const U id=U(r*61+i)*7+seed;const float x=v+(rand1(id)-.5f)*.6f*(x1-x0)/rows,a=TAU*(i+.5f*(r&1)+.55f*(rand1(id+3001)-.5f))/m;
   auto at=[&](float e,float g){const float c=cos1(g);return f.on(e,sin1(g),c<0?-1:1);};
   // Nothing grows on an eye or on the root of a breast fin.
   const float top=sin1(a);
   if(sq((x-.30f)/.115f)+sq((top-.34f)/.40f)<1||sq((x-.13f)/.05f)+sq((top+.24f)/.26f)<1)continue;
   const V p=at(x,a),back=norm(at(x-.02f,a)-at(x+.02f,a));
   put(p,norm(cross(back,at(x,a+.06f)-at(x,a-.06f))),back,x,top,id);
  }
 }
}
void draw39(const Call &a){
 Beast b=loose(a);
 b.idle.blink=1;
 const V X=axisX,Y=axisY,Z=axisZ;
 const float young=1-a.self.grown,cow=a.self.male()?0:a.self.grown,live=1-sat(foldBody),calm=b.rest*live,own=TAU*b.idle.seed;
 const bool still=a.mounted||foldBody>0;
 // Now and then, and when it is watched, it takes in water and swells.
 const float fear=still?0:sat(encounter::gaze(a.x,a.y,a.heading,a.id).weight);
 const float puff=still?0:mx(sm(.45f,.95f,sin1(T*.21f+own)),.55f*fear)*(1-.8f*calm);
 Station body[]={
  {-.52f,.030f,.012f,.046f,.044f},{-.46f,.028f,.040f,.062f,.058f},{-.39f,.022f,.082f,.104f,.096f},{-.30f,.012f,.150f,.186f,.168f},
  {-.18f,.002f,.222f,.278f,.252f},{-.04f,-.004f,.274f,.345f,.316f},{.10f,-.008f,.298f,.374f,.342f},{.22f,-.010f,.300f,.360f,.336f},
  {.32f,-.014f,.284f,.316f,.300f},{.40f,-.024f,.240f,.256f,.246f},{.445f,-.032f,.192f,.196f,.188f},{.478f,-.036f,.134f,.128f,.126f},
  {.502f,-.038f,.082f,.058f,.064f},{.516f,-.038f,.052f,.036f,.038f},{.523f,-.038f,.014f,.010f,.010f}};
 for(Station &s:body){
  const float mid=sm(-.50f,-.10f,s.x)*sm(.47f,.20f,s.x),full=puff*mid;
  s.w*=1+.24f*full+mid*(.04f*young+.03f*cow+.010f*b.idle.breath);s.up*=1+.06f*full;s.down*=1+.24f*full+.03f*cow*mid;
 }
 // The body stays stiff. Its breast, back and belly fins do the work.
 const float beat=a.phase*3.4f,row=beat+5.2f*T+own,quick=1.7f*beat+8.5f*T+own;
 const float look=dolphinTilt(a,.5f),bite=b.eat*live*(.5f+.5f*sin1(4.1f*T+own));
 if(!still)tangLean(.035f*sin1(row)+.16f*calm,b.eat*(.30f+.08f*sin1(4.1f*T+own))+.03f*sin1(.9f*T+own));
 Fish f(b,body,15,{beat+.3f*sin1(beat*.56f),.52f,.17f*(1+.4f*b.move.gallop)*(1-.5f*calm),-.10f,2.4f,false,.6f*look});
 const V sand=rgb(0xd3b27f),brown=rgb(0x8f6b42),dark=rgb(0x4a3222),white=rgb(0xfdf7ea),horn=rgb(0xf3e4c2);
 f.skin([&](const Spot &s){
  V c=mix(sand,brown,.85f*sm(.15f,.95f,s.top));
  if(crowdLOD<2){
   // Dusky saddles over nape, back and fin, and a bar through the eye.
   const float n=.05f*(blot(s.x,s.y,s.z,.09f)-.5f);
   const float bar=sm(.075f,.02f,ab(s.x-.31f+.05f*s.top+n))*sm(-.30f,.05f,s.top);
   const float nape=sm(1.f,.45f,sq((s.x-.12f+n)/.085f)+sq((1-s.top)/.42f)),mid=sm(1.f,.45f,sq((s.x+.12f+n)/.10f)+sq((1-s.top)/.50f)),rear=sm(1.f,.4f,sq((s.x+.33f+n)/.08f)+sq((1-s.top)/.7f));
   c=mix(c,dark,.62f*mx(mx(bar*.8f,nape),mx(mid,rear)));
  }
  return mix(white*(.95f+.05f*sm(-1.f,-.4f,s.top)),c,sm(-.42f,-.02f,s.top+.10f*sm(.2f,-.4f,s.x)));
 },20,16);
 if(b.near||!crowdLOD&&!b.far){
  {
   Fans spots(b.near?6:4);
   pufferfishRows(f,-.42f,.44f,b.near?8:6,b.near?16:12,91,[&](V p,V n,V,float,float top,U id){
    if(top<-.22f)return;
    pufferfishDot(spots,p+n*(b.k*(b.near?.003f:.006f)),n,b.k*(b.near?.009f+.013f*rand1(id+7013):.026f),dark);
   });
  }
  // Flat along the body at ease, straight out when it is full.
  Fans thorns(3);
  const float rise=mix(.16f,1.25f,puff)*(1-.4f*calm)+.25f*foldBody;
  pufferfishRows(f,-.36f,.42f,b.near?8:6,b.near?16:10,17,[&](V p,V n,V back,float x,float top,U id){
   const float g=rise+.10f*(rand1(id+9001)-.5f),len=b.k*(.088f+.03f*sm(.1f,.35f,x)*sm(.3f,.9f,top))*(1-.3f*young)*(.85f+.3f*rand1(id+5003));
   pufferfishDot(thorns,p-n*(b.k*.003f),norm(back*cos1(g)+n*sin1(g)),b.k*(b.near?.0085f:.014f),mix(horn,sand,.45f),len,horn);
  });
 }
 // Clear fins: a hint of sand at the root, then the colour of the water.
 const V clear=rgb(0xa9bdbb);
 auto web=[&](const Spot &s){return mix(mix(sand,clear,sm(0,.45f,s.u)),white,.35f*sm(.8f,1.f,s.u));};
 const V flap={0,live*.050f*sin1(quick),0};
 static constexpr ClownfishFan dorsal={{-.265f,0,0},{-.40f,0,0},{-.60f,0,.80f},{.80f,0,.60f},.34f,-.42f,{.120f,.172f,.196f,.200f,.186f,.155f,.100f},.009f,.86f,1,.2f};
 static constexpr ClownfishFan anal={{-.29f,0,0},{-.41f,0,0},{-.66f,0,-.75f},{.75f,0,-.66f},.32f,-.38f,{.100f,.145f,.166f,.170f,.158f,.130f,.085f},.009f,.86f,-1,.2f};
 static constexpr ClownfishFan caudal={{-.49f,0,.074f},{-.49f,0,-.016f},{-1,0,0},{0,0,1},.40f,-.40f,{.150f,.190f,.210f,.215f,.210f,.190f,.150f},.010f,.86f,0,.5f};
 clownfishFan(f,dorsal,1,web,1,8,flap);
 clownfishFan(f,caudal,1,web,1,6,flap*-.5f);
 if(crowdLOD<2){
  clownfishFan(f,anal,1,web,1,6,flap);
  for(int j=-1;j<=1;j+=2){
   const float y=f.width(.13f);
   ClownfishFan breast={{.150f,.93f*y,.000f},{.125f,.90f*y,-.150f},{},{},.60f,-.60f,{.130f,.175f,.190f,.185f,.190f,.170f,.120f},.009f,.86f,0,0};
   clownfishScull(breast,row+(j>0?0:PI),mix(.25f,.72f,live),live*(.34f+.16f*b.move.go)*(1-.4f*calm),.12f);
   clownfishFan(f,breast,j,web,1,7);
  }
 }
 const float r=.078f*(1+.16f*young)*(b.near?1:.72f);
 clownfishEye(f,.30f,.36f,r,rgb(0xd9b13c),mix(sand,brown,.5f),.40f,.60f);
 if(b.near){
  // Blue and green glints in the gold of the eye.
  Fans glints(4);FishFrame frame(f,.30f);
  for(int j=-1;j<=1;j+=2){
   const V out=norm(norm(axisX)*.40f+norm(axisY)*(j*root(1-.40f*.40f-.02f))+norm(axisZ)*.14f),side=norm(cross(axisZ,out)),up=cross(out,side),p=f.rest(.30f,.36f,j);
   const V c=pos(p.x,p.y,p.z)-out*(b.k*r*.62f);
   for(int i=0;i<8;i++){
    const float t=TAU*i/8,g=i&1?.76f:.89f;const V n=out*cos1(g)+(side*cos1(t)+up*sin1(t))*sin1(g);
    pufferfishDot(glints,c+n*(b.k*r*1.012f),n,b.k*r*(i&1?.075f:.095f),rgb(i%4==0?0x2fc9c4:i%4==2?0x58d79a:0x4f8fe0));
   }
  }
 }
 const float gape=.022f+.003f*b.idle.breath*live+.020f*bite;
 clownfishLips(f,{.534f,0,-.032f},.078f,.036f,.0165f,gape,mix(sand,rgb(0xc98f76),.45f));
 if(b.near){
  // Each jaw is one smooth plate.
  FishFrame frame(f,.50f);
  for(int low=0;low<2;low++)oval(pos(.524f-.004f*low,0,-.032f-(low?gape-.004f:.004f)),{.016f,.046f,.0095f},rgb(0xfffaec),8);
 }
 tangCollar(f,.05f);
 axisX=X;axisY=Y;axisZ=Z;
}
}
