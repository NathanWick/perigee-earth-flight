#pragma once
// Blue whale. Very long and slim, with a broad flat head, a ridge up to the
// splash guard, fine throat pleats to the navel and a tiny fin far back.
#include "humpback-whale.h"
namespace beasts {
void draw140(const Call &a){
 Beast b=loose(a);
 const float grown=a.self.grown,young=1-grown,cow=a.self.male()?0:grown,own=TAU*b.idle.seed;
 // A lunge: the mouth opens, then the throat fills like a sack and drains.
 const float meal=encounter::drinking||foldBody>0?0:b.eat,beat=1.1f*T+own;
 const float bite=meal*(.45f+.55f*sm(-.6f,.7f,sin1(beat))),full=meal*(.40f+.60f*sm(-.7f,.7f,sin1(beat-1.f)));
 const float turn=dolphinTilt(a,.5f),blow=orcaRoll(a,.07f);
 const HumpbackDive dive=humpbackDive(a);
 auto sag=[&](float x){return -.07f*dive.arch*sq(x-.1f)+.10f*dive.lift*sq(mx(0,-.35f-x));};
 // A calf's head is shorter.
 auto snub=[&](float x){return x>.7f?.7f+(x-.7f)*(1-.14f*young):x;};
 Station body[]={
  {-1.34f,0,.007f,.009f,.009f},{-1.20f,.002f,.030f,.056f,.050f},{-1.02f,.004f,.056f,.098f,.086f},{-.78f,.006f,.108f,.152f,.135f},
  {-.50f,.004f,.170f,.206f,.180f},{-.20f,0,.222f,.246f,.206f},{.10f,0,.243f,.268f,.212f},{.36f,0,.242f,.264f,.212f},
  {.58f,0,.230f,.242f,.200f},{.76f,.002f,.214f,.204f,.150f},{.90f,.006f,.197f,.158f,.070f},{1.04f,.012f,.172f,.108f,.036f},
  {1.16f,.014f,.140f,.072f,.026f},{1.25f,.012f,.100f,.046f,.018f},{1.30f,.010f,.058f,.028f,.012f},{1.32f,.009f,.003f,.003f,.003f}};
 for(Station &s:body){s.z+=sag(s.x);s.x=snub(s.x);}
 const float tempo=a.phase*.98f,wide=1+.05f*cow-.04f*young,deep=1-.05f*young;
 // One long stroke of the tail stock, then a glide.
 Fish f(b,body,16,{tempo+.38f*sin1(tempo*.56f),1.32f,.125f*(1+.2f*b.move.gallop),.12f,2.1f,true,0},wide,1,deep);
 const float light=.10f*young+.08f*b.idle.seed;
 const V back=mix(rgb(0x47617a),rgb(0x8da5b3),light),dark=back*.80f,pale=mix(rgb(0x8ea6b4),rgb(0xb4c4cc),light),under=mix(back,pale,.55f),fold=back*.52f;
 // Mottled all over but for the head.
 auto coat=[&](const Spot &s){
  const float m=blot(s.x+own,s.y,s.z,.11f),low=sm(.02f,-.20f,s.z-sag(s.x));
  const V c=mix(mix(back,dark,.7f*sm(.2f,1.f,s.top)),under,.75f*low);
  return mix(c,pale,.36f*sm(.40f,.75f,m)*sm(.86f,.55f,s.x)*(1-.4f*low));
 };
 f.skin([&](const Spot &s){return s.x>.80f&&s.x<1.28f&&s.top<-.35f?dark*mix(1.f,.55f,sm(.02f,.15f,bite)):coat(s);},32,18);
 const float gap=.62f*bite+.004f*b.idle.breath;
 Station jaw[]={
  {-.24f,-.100f,.090f,.050f,.095f},{-.02f,-.080f,.170f,.070f,.140f},{.22f,-.066f,.214f,.070f,.172f},{.44f,-.062f,.234f,.060f,.186f},
  {.62f,-.068f,.222f,.050f,.182f},{.78f,-.078f,.216f,.030f,.169f},{.90f,-.046f,.211f,.020f,.188f},{1.04f,-.012f,.190f,.014f,.174f},
  {1.17f,.002f,.156f,.012f,.130f},{1.27f,.004f,.112f,.010f,.074f},{1.325f,.004f,.062f,.008f,.036f},{1.345f,.004f,.002f,.002f,.002f}};
 for(Station &s:jaw){
  const float ahead=mx(0,s.x-.70f),bag=full*sm(-.24f,.25f,s.x)*sm(1.25f,.75f,s.x);
  s.z+=sag(s.x)-ahead*sin1(gap);s.x=snub(s.x-ahead*(1-cos1(gap)));
  s.w*=wide*(1+.14f*bag);s.down*=deep*(1+.75f*bag);
 }
 const HumpbackThroat throat(f,jaw,12);
 throat.draw([&](const Spot &s,float d){
  if(s.top>.2f&&s.x>.8f)return mix(dark,rgb(0x9a7276),sm(.02f,.15f,bite));
  Spot q=s;q.z=-.05f+.22f*s.top+sag(s.x);
  return mix(coat(q),fold,.75f*d);
 },13,17,.009f);
 if(b.near){
  FishFrame head(f,snub(.86f));
  // Black baleen hangs from the upper lip.
  for(int j=-1;j<=1;j+=2){
   Corner p={},q={};
   for(int i=0;i<=16;i++){
    const float x=snub(.80f+.030f*i);V o=f.rest(x,-.35f,j,-.010f),d=o;d.z-=mn(.125f,.70f*gap*(x-.70f))*sm(snub(1.31f),snub(1.12f),x)+.002f;d.y*=.94f;
    const V n=norm(axisY*float(j)+axisX*.3f),hair=i&1?rgb(0x23282d):rgb(0x393f45);
    const Corner g=bead(pos(o.x,o.y,o.z),sheen(n,hair),n),h=bead(pos(d.x,d.y,d.z),sheen(n,hair*1.5f),n);
    if(i){if(j>0){soft(p,g,q);soft(q,g,h);}else{soft(p,q,g);soft(q,h,g);}}
    p=g;q=h;
   }
  }
  const float x=snub(.815f);
  almond(b,{x,f.rest(x,-.16f).y-.009f,f.rest(x,-.16f).z},.0185f*(1+.3f*young),rgb(0x46382e),dark,.20f,.74f,.05f);
  // Two blowholes behind the splash guard.
  const float n=snub(.855f),z=f.middle(n)+f.above(n);
  for(int j=-1;j<=1;j+=2){
   oval(pos(n+.002f,j*.027f,z-.011f),{.070f,.016f,.015f},mix(back,dark,.6f),8);
   oval(pos(n-.006f,j*.012f,z),{.022f,.005f+.005f*blow,.005f},rgb(0x0a0d11),7);
  }
 }
 if(crowdLOD<2)f.crest(snub(.865f),snub(1.28f),[](float u){return .009f*sm(1.f,.8f,u)+.026f*sm(0,.06f,u)*sm(.34f,.08f,u);},[&](const Spot &){return mix(back,dark,.6f);},9,.1f,.018f,false,0);
 // Soft dapples between the corners of the skin. Their rims take its colour.
 if(b.near){
  Fans fans(6);
  for(int i=0;i<88;i++){
   const float x=-1.f+1.72f*rand1(U(i)+300),t=-.45f+1.38f*rand1(U(i)+500),r=.012f+.026f*sq(rand1(U(i)+700)),l=1.1f+1.3f*rand1(U(i)+800),lean=rand1(U(i)+900)-.5f;const int j=i&1?1:-1;
   const V m=f.on(x,t,j,.005f),n=norm(f.on(x,t,j,.05f)-m);
   auto tone=[&](float x,float t){const V o=f.rest(x,t,j);return coat(Spot{0,o.x,o.y,o.z,j*root(1-t*t),t});};
   bodyChip::Knot *q=fans.add({m,n,mix(tone(x,t),i%3?pale:dark,.30f+.32f*rand1(U(i)+600))});
   for(int e=0;e<=6;e++){
    const float g=j*TAU*(e%6)/6,w=r*(.75f+.5f*rand1(U(i*7+e%6)))*l*cos1(g),u=x+w,v=mx(-.98f,mn(.98f,t+(r*sin1(g)+lean*w)*4.2f*root(1-t*t)));
    q[e]={f.on(u,v,j,.0030f),n,tone(u,v)};
   }
  }
 }
 const float live=1-foldBody,slow=f.s.phase*.5f;
 for(int j=-1;j<=1;j+=2){
  // Slim pointed flippers, held out like planes. They spread to brake a lunge.
  const float z=sag(.5f),up=live*(.035f*sin1(slow+.3f*j)-.12f*j*turn)-.03f*b.rest;
  f.fin({{.60f,.17f,-.125f+z},{.50f,.36f,-.205f+z},{.20f,.46f,-.270f+z},{.32f,.31f,-.215f+z},{.44f,.16f,-.145f+z},.024f,{.10f*bite,.03f*bite,up}},j,
   [&](const Spot &s){return s.top<-.05f?mix(under,rgb(0xd3dde0),sm(.05f,.4f,s.u)):mix(back,dark,s.u);},9,10);
  // Wide flukes with a nearly straight rear edge.
  const float x=-1.17f;auto at=[&](float u,float y){return V{x-u*.31f,y*.40f,.002f+sag(x-u*.31f)};};
  f.fin({at(0,-.01f),at(.42f,.55f),at(1.04f,1),at(.98f,.50f),at(.86f,-.01f),.022f,f.drag(x-.2f,.38f)},j,
   [&](const Spot &s){return s.top<-.05f?mix(under,back,s.u):mix(back,dark,.4f+.6f*s.u);},9,10);
 }
 // The fin is hardly more than a hook.
 auto fin=[&](float x,float z){return V{x,0,z+sag(x)};};
 f.fin({fin(-.74f,.13f),fin(-.86f,.200f),fin(-.95f,.196f),fin(-.905f,.165f),fin(-.93f,.09f),.020f,{0,0,0}},1,[&](const Spot &s){return mix(back,dark,s.u);},crowdLOD>1?5:8,8);
 bonds::band(f.place({.14f,0,0}),f.place({.40f,0,0}),.276f*b.k,b.k,.54f);
}
}
