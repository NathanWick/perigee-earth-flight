// Snowy owl: a big white barrel on fluffy feet, yellow eyes, sparse bars.
// What each part means is in avian.h.
namespace avian::snowyOwl {
constexpr Build build={
 .37f,.295f,.290f, // len, wide, deep
 -.01f,.228f, // neck, head
 1.22f,.43f,.12f,.20f, // span, chord, point, slot
 .18f,.44f, // tail, fan
 .82f,.09f,.66f, // sits, leg, beat
 .060f,.030f,1.25f, // bill, high, droop
 2.6f, // wingbeats in a second
 0xe9eef5,0xf6f7f8,0xeef2f7,0xe6ecf4,0xe4eaf2, // back, belly, cap, covert, quill
 0xf4f7fb,0xe9eef4,0x2b2f38,0xeceef0,0xffc425, // under, rear, beak, foot, iris
 .85f,false,0,-.10f,0,true,false,.085f,.050f,.13f,.30f,.16f,0,0xb9bcc2}; // flat, spike, strap, step, hover, trousers, web, claw, shank, soar, tucks, glow, sway, bar
const V back=rgb(build.back),belly=rgb(build.belly),cap=rgb(build.cap),covert=rgb(build.covert),
 quill=rgb(build.quill),under=rgb(build.under),rear=rgb(build.rear),beak=rgb(build.beak);
const V bar=rgb(0x747b87),faint=rgb(0xb4bdc9),down=rgb(0xfafafa);
V coat(int part,float z,bool fine){return z>.1f?part>7?cap:back:belly;}
V bill(float u,float z){return beak;}
V feather(int i,float u,bool primary){return i%3==1?quill*.90f:quill;}
V cover(int band,int i,bool hand){return band&&i&1?mix(covert,faint,.22f):covert;}
V below(Part part,V top){return part==Coverts?under:mix(under,top,.40f);}
V tail(int i){return i&1?mix(rear,faint,.45f):rear;}
// One dark bar lying on the plumage: a flat lozenge that faces out.
void mark(V l,V r,V up,V out,V c){
 const V m=(l+r)*.5f,a=m+up,b=m-up;
 if(dot(cross(r-l,a-l),out)<0){V q=l;l=r;r=q;}
 surface(l,r,a,c);surface(r,l,b,c);
}
void face(const Head &h){
 const float r=h.r;
 // A full nape rounds the skull and joins it to the back, so no neck shows.
 if(h.near)oval(h.at(-.42f,0,-.10f),{.68f*r,1.03f*r,1.00f*r},cap,7);
 for(int j=-1;j<=1;j+=2){
  // Shallow dishes turn both eyes forward.
  oval(h.at(.44f,.40f*j,-.06f),{.36f*r,.50f*r,.62f*r},down,h.near?7:5);
  const V e=h.at(.70f,.42f*j,.08f);
  if(h.fine){
   // Black lids ring the eye, the way they do in life, and close with it.
   const V out=axisX*.94f+axisY*(.34f*j),wide=norm(cross(axisZ,out)),m=e+out*(.08f*r);
   V last=m+wide*(.225f*r);
   for(int i=1;i<=9;i++){
    const float a=TAU*i/9;
    const V next=m+wide*(.225f*r*cos1(a))+axisZ*(.20f*r*mx(.18f,h.blink)*sin1(a));
    surface(m,last,next,anatomy::ink);last=next;
   }
  }
  if(h.fine)anatomy::eye(e,j,.185f*r,rgb(build.iris),true,.90f*h.blink,.56f,.12f);
  else{
   // The yellow has to carry across a field, so it outlives the rest of the eye.
   oval(e+axisX*(.04f*r),{.18f*r,.21f*r,.20f*r*h.blink},rgb(build.iris),5);
   oval(e+axisX*(.15f*r),{.12f*r,.12f*r,.14f*r*h.blink},anatomy::ink,5);
  }
  if(!h.near)continue;
  // A tuft of bristles hides the root of the bill.
  oval(h.at(.82f,.13f*j,-.22f),{.17f*r,.13f*r,.22f*r},down,4);
 }
 if(!h.fine)return;
 // Short bars cross the crown in staggered rows and stop at the nape.
 for(int i=0;i<3;i++)for(int j=0;j<4-(i&1);j++){
  const float a=(j-(3-(i&1))*.5f)*.44f,x=.30f-.26f*i;
  auto on=[&](float b){const float g=1.01f*root(1-.18f*x*x);return h.at(x,g*sin1(b),g*cos1(b));};
  mark(on(a-.115f),on(a+.115f),axisX*(.028f*r),axisZ*cos1(a)+axisY*sin1(a),bar);
 }
}
void extra(const Body &b){
 if(!b.near)return;
 const Build &q=b.q;
 // In flight the feet lie warm in loose down under the tail.
 const float fluff=sm(.1f,.9f,b.s);
 if(fluff>.05f)oval(b.at(-.62f*q.len,0,-.26f*q.deep),{.46f*q.len*fluff,.50f*q.wide*fluff,.50f*q.deep*fluff},belly,7);
 // Scapulars cover the bend of a closed wing.
 const float drape=1-sm(.02f,.25f,b.s);
 if(drape>.05f)for(int j=-1;j<=1;j+=2)oval(b.at(.26f*q.len,j*.92f*q.wide,.03f*q.deep),{.40f*q.len,.225f*q.wide*drape,.50f*q.deep},covert,5);
 if(!b.fine)return;
 // Bars on the back, and shorter ones low on each flank. The breast is clean.
 auto skin=[&](float x,float a,float g){return b.at(x*q.len,q.wide*g*sin1(a),(.12f+g*cos1(a))*q.deep);};
 for(int i=0;i<4;i++){
  const float x=-.50f+.26f*i,g=(i==0?.74f:i==1?.90f:1.0f)*1.01f;
  for(int j=0;j<4-(i&1);j++){
   const float a=(j-(3-(i&1))*.5f)*.40f;
   mark(skin(x,a-.115f,g),skin(x,a+.115f,g),axisX*.009f,axisZ*cos1(a)+axisY*sin1(a),bar);
  }
  for(int j=-1;j<=1;j+=2){
   const float a=j*(2.05f+(i&1)*.30f);
   mark(skin(x,a-.10f,g),skin(x,a+.10f,g),axisX*.008f,axisZ*cos1(a)+axisY*sin1(a),faint);
  }
 }
 // The closed wing carries rows of its own. They go as it opens.
 const float shut=1-b.s/.06f;
 if(shut<=0)return;
 for(int j=-1;j<=1;j+=2)for(int i=0;i<4;i++)for(int n=0;n<3;n++){
  const float u=.26f-.30f*i,v=(n-1)*.46f+(i&1?.12f:-.10f),w=1.02f;
  auto on=[&](float c){
   const float o=root(mx(.02f,1-u*u-c*c));
   return b.at((-.10f+.86f*u*w)*q.len,j*(.80f+.30f*o*w)*q.wide,(.10f+.60f*c*w)*q.deep);
  };
  mark(on(v-.15f*shut),on(v+.15f*shut),axisX*(.009f*shut),axisY*float(j),bar);
 }
}
constexpr Kind kind={build,coat,bill,feather,cover,below,tail,face,extra};
}
