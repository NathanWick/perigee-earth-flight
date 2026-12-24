#pragma once
// Blue-ringed octopus. Small and ochre, with a pointed mantle, short arms and
// blue rings on brown patches. Now and then the rings light up and throb.
#include "giant-pacific-octopus.h"
namespace beasts {
// Round patches that lie on whatever skin is in the sleeve. They are kept until
// that skin is finished, then drawn together.
struct BlueRings {
 static constexpr int most=200;
 static bodyChip::Knot knots[most][12];
 int faces,n=0;float lift;V blue,brown,ink;
 // u runs along the skin, turn round it (a quarter is its back), r is in metres.
 void lay(float u,float turn,float r,float k,int kind,int layers,Dye coat){
  const int N=sleeve.n,S=sleeve.sides;int g=0;while(g<N-2&&u>sleeve.at[g+1][0].u)g++;
  const float a=sleeve.at[g][0].u,row=g+sat((u-a)/mx(1e-5f,sleeve.at[g+1][0].u-a)),col=(turn-fl(turn))*S;
  auto on=[&](float v,float w){
   v=mx(0,mn(N-1.001f,v));w-=S*fl(w/S);const int i=int(v),e=int(mn(S-1,w));
   return mix(mix(sleeve.p[i][e],sleeve.p[i][e+1],w-e),mix(sleeve.p[i+1][e],sleeve.p[i+1][e+1],w-e),v-i);
  };
  const V c=on(row,col),round=on(row,col+.5f)-on(row,col-.5f),along=on(row+.5f,col)-on(row-.5f,col),up=norm(cross(round,along)),axis=mix(on(row,0),on(row,.5f*S),.5f);
  const float x=r*k/mx(1e-5f,root(dot(round,round))),y=r*k/mx(1e-5f,root(dot(along,along)));
  const V skin=coat(sleeve.at[int(row+.5f)][int(col+.5f)]);
  // A brown patch that fades into the coat, the ring, and its dark middle.
  for(int l=3-layers;l<3&&n<most;l++){
   static constexpr float wide[]={1.34f,1,.54f};const V tint=l==0?brown:l==1?blue:ink,h=up*(k*(lift+.0013f*l));
   bodyChip::Knot *q=knots[n++];q[0]={c+h,up,layers==1?ink:tint};
   for(int i=0;i<=faces;i++){
    const float t=TAU*(i%faces)/faces,w=(layers==1?1.15f:wide[l])*(1+(l?.05f:.09f)*sin1(2*t+kind*1.9f)+(l?.02f:.05f)*sin1(3*t+kind*2.7f));
    const V p=on(row+y*w*sin1(t),col+x*w*cos1(t));
    q[i+1]={p+h,norm(up+norm(p-axis)),l?layers==1?blue:tint:mix(brown,skin,.55f)};
   }
  }
 }
 void draw(){
  if(n&&!bodyChip::grid(faces,2*n-1,[&](int i,int j){return j&1?knots[j/2][i+1]:knots[j/2][0];},true))for(int g=0;g<n;g++){
   Corner c[12];for(int i=0;i<=faces+1;i++){const bodyChip::Knot &q=knots[g][i];c[i]=bead(q.p,sheen(q.n,q.col),q.n);}
   for(int i=1;i<=faces;i++)soft(c[0],c[i+1],c[i]);
  }
 }
};
bodyChip::Knot BlueRings::knots[BlueRings::most][12];
void draw32(const Call &a){
 static constexpr Station body[]={{.07f,.12f,.105f,.098f,.098f},{.072f,.19f,.130f,.114f,.114f},{.062f,.27f,.134f,.112f,.112f},{.028f,.340f,.108f,.088f,.100f},{-.015f,.388f,.100f,.082f,.098f},
  {-.065f,.428f,.152f,.136f,.142f},{-.135f,.462f,.198f,.176f,.184f},{-.225f,.482f,.206f,.186f,.194f},{-.325f,.480f,.166f,.150f,.160f},{-.42f,.468f,.095f,.083f,.092f},{-.49f,.450f,.030f,.026f,.030f}};
 const Beast b=loose(a);const float young=1-a.self.grown,own=TAU*b.idle.seed,dead=foldBody>0?1.f:0.f;
 // Calm rings are a softer blue.
 const float glow=(1-dead)*sm(.45f,.80f,sin1(T*.37f+own))*(.70f+.30f*sin1(T*4.2f+own));
 const V ochre=mix(rgb(0xdca53c),rgb(0xd9c08c),.7f*dead),brown=mix(rgb(0x80501f),ochre,.45f*dead),cream=rgb(0xf6dfa4);
 auto coat=[&](const Spot &s){
  const V c=mix(ochre,brown,.80f*edge(.47f,.63f,blot(s.x,s.y,s.z,.085f)));
  return mix(c,cream,.75f*edge(-.35f,-.95f,s.top));
 };
 auto limb=[&](const Spot &s){return mix(mix(ochre,brown,.60f*edge(.1f,.75f,sin1(TAU*4.5f*s.u+1.7f*s.x))*edge(-.4f,.3f,s.top)),cream,.85f*edge(-.05f,-.6f,s.top));};
 BlueRings rings{b.close?9:b.far?5:6,0,b.near?.0052f:.007f,mix(mix(rgb(0x1f86e6),rgb(0x12b4ff),glow)*(1+.25f*glow),rgb(0x8fa9b5),.6f*dead),mix(brown,rgb(0x4a2a14),.45f),rgb(0x2b1a1c)};
 // The first corner of a skin comes when all of it is posed: then its rings are laid.
 bool worn=crowdLOD>1;const int layers=b.close?3:b.near?2:1;const float size=1-.22f*young;
 octopus(a,{body,11,4,1.95f,.045f,.74f,.047f,.40f,5,0,0,rgb(0xe0b04a),mix(ochre,cream,.25f),rgb(0xc99a5a),rgb(0xfff0cc)},
  [&](const Spot &s){
   if(!worn){
    worn=true;
    // Where along it, how many round it, the first one's place, and the size.
    static constexpr float rows[][4]={{.335f,3,.13f,.021f},{.495f,6,.083f,.028f},{.605f,6,.03f,.036f},{.725f,6,.113f,.037f},{.835f,5,.04f,.028f},{.93f,3,.25f,.017f}};
    int g=0;for(const auto &r:rows)for(int i=0;i<int(r[1]);i++,g++)if(!b.far||r[3]>.03f)
     rings.lay(r[0]+.008f*sin1(g*2.3f),r[2]+(g<3?.12f*i:i/r[1])+.012f*sin1(g*4.1f),r[3]*size*(1+.14f*sin1(g*5.7f)),b.k,g,layers,coat);
   }
   return coat(s);
  },
  [&](const Spot &s){
   if(!crowdLOD&&!b.far&&&s==&sleeve.at[0][0]&&sleeve.at[0][1].x==s.x)for(int i=0;i<4;i++){
    static constexpr float at[]={.20f,.36f,.52f,.68f},r[]={.023f,.0185f,.0145f,.0105f};
    rings.lay(at[i]+.02f*sin1(s.x*2.1f+i),.25f+(i&1?.05f:-.05f),r[i]*size,b.k,int(s.x)*4+i,layers>1?layers-1:1,limb);
   }
   return limb(s);
  });
 rings.draw();
}
}
