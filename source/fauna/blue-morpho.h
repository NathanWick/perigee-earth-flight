#pragma once
// Blue morpho. Metallic blue above, brown with eyespots below. The first of the
// butterflies: a relative gives its own MorphoWing tables, paint and MorphoBody
// and calls morphoFly, morphoWings and morphoBody.
namespace beasts {
// A place on a wing: u runs along the rim from the front edge (0) to the inner
// one (1). z runs from the hinge (0) over the edge of the border (1) to the rim (2).
struct MorphoRim {float x,out,border;};
struct MorphoVein {float u,z,u1,z1;};
struct MorphoDot {float u,z,r;};
struct MorphoWing {
 float x,out;                  // The hinge.
 const MorphoRim *rim;int rims;// border is how far out the inner colour goes, 0 to 1.
 const MorphoVein *veins;int nVeins;
 const MorphoDot *dots;int nDots;  // Above, inside the border.
 const MorphoDot *eyes;int nEyes;  // Eyespots, with rings of ring[]. Side 1 above, -1 below.
 int eyeSide;const V *ring;float lift; // How far it lies above the other wing.
};
// How the wings stand now: fore, then hind.
struct MorphoFly {float angle[2],speed[2],sweep,rest,lower,wide,size;V foot,X,Y,Z;};
// How squarely the place being painted faces the eye, and how it glints.
float morphoFace,morphoGlint;
bodyChip::Knot morphoNet[640];
// Draws the points of the net. With apart every second strip is a gap. With fan
// the first row of a piece is a single place.
ONE_COPY void morphoLay(int sides,int strips,bool apart,bool fan){
 const int w=sides+1;
 if(bodyChip::grid(sides,strips,[&](int i,int j){return morphoNet[j*w+i];},apart))return;
 static Corner c[640];
 for(int i=0;i<w*(strips+1);i++)c[i]=bead(morphoNet[i].p,sheen(morphoNet[i].n,morphoNet[i].col),morphoNet[i].n);
 for(int j=1;j<=strips;j+=apart?2:1)for(int i=0;i<sides;i++){
  const Corner *a=c+(j-1)*w+i,*b=c+j*w+i;
  if(!fan||!(apart||j==1))soft(a[0],a[1],b[0]);
  soft(a[1],b[1],b[0]);
 }
}
// A smooth rim through its points.
MorphoRim morphoRim(const MorphoWing &q,float u){
 const float t=sat(u)*(q.rims-1);const int i=int(mn(q.rims-2,fl(t)));const float s=t-i;
 const MorphoRim &a=q.rim[i?i-1:0],&b=q.rim[i],&c=q.rim[i+1],&d=q.rim[int(mn(q.rims-1,i+2))];
 auto go=[&](float a,float b,float c,float d){return b+.5f*s*(c-a+s*(2*a-5*b+4*c-d+s*(3*(b-c)+d-a)));};
 return {go(a.x,b.x,c.x,d.x),go(a.out,b.out,c.out,d.out),mix(b.border,c.border,s)};
}
// The beat, the glide between beats, the bouncing flight, and the wings closed
// over the back at rest. height is that of the body above the place it stands on.
MorphoFly morphoFly(const Call &a,const Beast &b,float height,float tempo=9.75f){
 MorphoFly f={};const float own=TAU*b.idle.seed,still=mx(b.rest,foldBody);
 float t=a.phase*tempo+1.5f*T+own;t+=.12f*sin1(t);
 const bool rider=a.mounted||bonds::ridden();
 const float glide=.6f*sm(.45f,.95f,sin1(a.phase*1.3f+T*.23f+own)),top=rider?1.15f:1.50f;
 const float basking=mix(1.53f,.40f,sm(-.1f,.95f,sin1(T*.55f+own)));
 const float shut=foldBody>0?1.53f:basking;
 for(int i=0;i<2;i++){
  const float p=t-.30f*i;
  f.angle[i]=mix(mix(mix(-.52f,top,.5f+.5f*cos1(p)),.30f,glide),shut,still);
  f.speed[i]=-sin1(p)*(1-glide)*(1-still);
 }
 f.rest=still;f.size=1;
 f.sweep=mix(.10f*sin1(t),-.34f*sm(.6f,1.4f,shut),still);
 const float air=(1-still)*(rider?0:1),pitch=foldBody>0?0:mix(.17f+.09f*sin1(t+.6f),.13f,b.rest);
 origin=origin+axisZ*height;f.foot=origin;f.lower=height;f.X=axisX;f.Y=axisY;f.Z=axisZ;
 origin=origin+axisZ*(air*(.065f*sin1(t)+.05f*sin1(t*.37f+own)))+axisY*(air*.05f*sin1(t*.23f+1));
 axisX=f.X*cos1(pitch)+f.Z*sin1(pitch);axisZ=f.Z*cos1(pitch)-f.X*sin1(pitch);
 return f;
}
// All four wings, each with an upper and a lower skin. paint(Spot): u and z as
// above, x and y the place on the spread wing, side 1 fore and -1 hind, top 1
// above and -1 below.
ONE_COPY void morphoWings(const Beast &b,const MorphoFly &f,const MorphoWing *wings,Dye paint,V vein,V mark){
 static constexpr float rows[4][5]={{0,.58f,1,1.10f,2},{0,.86f,1,1.14f,2},{0,1,1.2f,2},{0,1.05f,2}};
 const int look=b.near?0:crowdLOD>1?3:b.far?2:1,strips=look>1?5-look:4,cols=b.close?22:b.near?14:look==1?10:look==2?5:4;
 const V eyeAt=::eye-modelTile;const float k=b.k;
 for(int side=-1;side<=1;side+=2)for(int hind=0;hind<2;hind++){
  const MorphoWing &q=wings[hind];
  const float a=f.angle[hind],turn=hind?0:f.sweep,c=cos1(turn),s=sin1(turn);
  const V out=axisY*(side*cos1(a))+axisZ*sin1(a),up=axisZ*cos1(a)-axisY*(side*sin1(a));
  // Spread wings arch, closed ones lie flat against each other.
  const float arch=mix(.07f,.012f,sm(.7f,1.4f,a));const V hinge=pos(q.x,side*q.out,.040f);
  // The tips and the hind edge hang back from the beat.
  auto at=[&](float x,float y){
   x=(x-q.x)*f.size;y=(y-q.out)*f.size;
   const float h=x*c+y*s,w=y*c-x*s;
   return hinge+axisX*h+out*w+up*(q.lift*sm(0,.2f,w)-w*w*(arch+.17f*f.speed[hind]*(1+.9f*mx(0,-h)))-.7f*arch*h*h);
  };
  // From u and z to the spread wing.
  auto place=[&](float u,float z,float &x,float &y){
   const MorphoRim r=morphoRim(q,u);const float e=r.border-f.wide,v=z<1?z*e:e+(z-1)*(1-e);
   x=mix(q.x,r.x,v);y=mix(q.out,r.out,v);
  };
  auto knot=[&](float x,float y,int face,float off){
   const V p=at(x,y),n=norm(cross(at(x+.02f,y)-p,at(x,y+.02f)-p))*float(side*face);
   return bodyChip::Knot{p+n*(k*off),n,{}};
  };
  // Light also comes through a wing, so its shaded side is never black.
  auto soften=[&](bodyChip::Knot &m){m.n=norm(m.n*.55f+norm(f.Z)*.6f);};
  for(int face=-1;face<=1;face+=2){
   const bool flip=side*face>0;
   for(int j=0;j<=strips;j++)for(int i=0;i<=cols;i++){
    const float u=float(i)/cols,z=rows[look][j];float x,y;place(u,z,x,y);
    bodyChip::Knot m=knot(x,y,face,.003f);
    const V view=norm(eyeAt-m.p);morphoFace=dot(m.n,view);morphoGlint=sat(dot(m.n,norm(view+sun)));
    m.col=paint({u,x,y,z,hind?-1.f:1.f,float(face)});soften(m);
    morphoNet[j*(cols+1)+(flip?cols-i:i)]=m;
   }
   morphoLay(cols,strips,false,true);
   // Discs of one colour that lie on the skin, off above it.
   int n=0;
   int sides=b.close?6:5;
   auto disc=[&](float u,float z,float r,float off,V col){
    float x,y;place(u,z,x,y);
    for(int j=0;j<2;j++)for(int i=0;i<=sides;i++){
     const float t=TAU*(i%sides)/sides*(flip?-1:1),w=j?r:0;
     bodyChip::Knot m=knot(x-w*sin1(t),y+w*cos1(t),face,off);m.col=col;soften(m);morphoNet[n++]=m;
    }
   };
   if(crowdLOD||b.far)continue;
   if(face>0)for(int i=0;i<q.nDots;i++)if(b.near||q.dots[i].r>.0135f)disc(q.dots[i].u,q.dots[i].z,q.dots[i].r,.010f,mark);
   if(n){morphoLay(sides,n/(sides+1)-1,true,true);n=0;}
   sides=b.close?8:6;
   if(face==q.eyeSide&&b.near)for(int i=0;i<q.nEyes;i++)for(int e=0;e<3;e++){
    const float w[]={1,.72f,.27f};disc(q.eyes[i].u,q.eyes[i].z,q.eyes[i].r*w[e],.012f+.003f*e,q.ring[e]);}
   if(n)morphoLay(sides,n/(sides+1)-1,true,true);
   if(face<0||!b.close)continue;
   constexpr int seg=2;
   for(int i=0;i<q.nVeins;i++)for(int j=0;j<2;j++)for(int e=0;e<=seg;e++){
    const MorphoVein &v=q.veins[i];const float g=float(e)/seg,w=(j?-1.f:1.f)*mix(.0075f,.004f,v.z+g*(v.z1-v.z));
    float x,y,x1,y1;place(mix(v.u,v.u1,g),mix(v.z,v.z1,g),x,y);place(mix(v.u,v.u1,g+.05f),mix(v.z,v.z1,g+.05f),x1,y1);
    const float l=w/mx(1e-4f,root(sq(x1-x)+sq(y1-y)));
    bodyChip::Knot m=knot(x-(y1-y)*l,y+(x1-x)*l,1,.009f);m.col=vein;soften(m);
    morphoNet[(2*i+(side>0?1-j:j))*(seg+1)+e]=m;
   }
   if(q.nVeins)morphoLay(seg,2*q.nVeins-1,true,false);
  }
 }
}
struct MorphoBody {
 V limb,club,eye,tuft;
 bool brush=true;      // The forelegs are short and held to the chest.
 float feeler=.44f,comb=0; // Length of the antennae, and of their side hairs.
 bool tongue=true;
};
// Body, eyes, antennae, legs and tongue. fur paints the body, whose x runs from
// -.45 at its end to .36 at the face.
ONE_COPY void morphoBody(const Beast &b,const MorphoFly &f,const MorphoBody &q,Dye fur){
 const float breath=1+.03f*b.idle.breath,k=b.k;
 const Station body[]={{-.45f,-.055f,.012f,.012f,.012f},{-.38f,-.043f,.036f,.034f,.036f},{-.24f,-.020f,.050f*breath,.048f,.052f},{-.10f,-.002f,.046f,.046f,.048f},
  {-.03f,.004f,.052f,.052f,.056f},{.07f,.010f,.084f,.080f,.088f},{.17f,.010f,.076f,.070f,.078f},{.225f,.008f,.048f,.046f,.048f},{.29f,.006f,.058f,.056f,.056f},{.345f,-.004f,.034f,.034f,.034f}};
 bonds::band(pos(.10f,0,.008f),pos(.30f,0,.008f),.064f*k,k,.62f);
 shell(b,body,10,fur,12,b.close?8:10);
 if(crowdLOD||b.far)return;
 for(int j=-1;j<=1;j+=2){
  const V side=axisY*float(j);
  // Compound eyes: a dome of facets around the side of the head.
  const V c=pos(.300f,j*.034f,.014f);
  if(!b.near)oval(c,{.036f,.036f,.040f},q.eye,5);
  else{
   constexpr int n=10;const V o=norm(side*.86f+axisX*.45f+axisZ*.22f),u=norm(axisZ-o*(dot(axisZ,o))),l=cross(u,o)*float(j);
   for(int r=0;r<=3;r++)for(int i=0;i<=n;i++){
    const float t=TAU*(i%n)/n*(j>0?-1:1),g=.52f*r;const V d=o*cos1(g)+(l*cos1(t)+u*sin1(t))*sin1(g);
    const float wet=sat(dot(d,norm(u+o)));
    morphoNet[r*(n+1)+i]={c+d*(k*.043f),d,q.eye*(((i%n+r)&1?.80f:1.15f)+.9f*sq(sq(wet)))};
   }
   morphoLay(n,3,false,true);
   oval(c+o*(k*.036f)+u*(k*.018f)+axisX*(.006f),{.009f,.009f,.009f},rgb(0xffffff),5);
   // Scaly feelers either side of the tongue.
   rod(pos(.325f,j*.014f,-.022f),pos(.385f,j*.016f,.016f),k*.013f,k*.005f,q.tuft,3);
  }
  V p[6];float r[6];const float quiver=.05f*b.idle.twitch(j)+.012f*sin1(T*2.3f+j);
  for(int i=0;i<6;i++){
   const float t=i/5.f;
   p[i]=pos(.315f+q.feeler*.80f*t,j*(.018f+q.feeler*(.50f*t+.10f*t*t+quiver*t)),.050f+q.feeler*(.55f*t-.22f*t*t+quiver*t));r[i]=.0065f;
  }
  r[4]=q.comb>0?.004f:.010f;r[5]=q.comb>0?.002f:.017f;p[5]=mix(p[4],p[5],.62f);
  if(b.near)hose(p,r,6,[&](const Spot &s){return mix(q.limb,q.club,sm(.72f,.9f,s.u));},4);
  else rod(p[0],p[5],k*.008f,k*.013f,q.limb,3);
  if(q.comb>0&&b.near)for(int i=0;i<9;i++)for(int e=-1;e<=1;e+=2){
   const float t=(i+1)*.5f;const int o=int(mn(4,fl(t)));const V from=mix(p[o],p[o+1],t-o);
   rod(from,from+(side*(e*.8f)+axisX*.5f)*(q.comb*sin1(PI*(i+1.5f)/11)),k*.004f,0,q.limb,3);
  }
  // Six legs: hanging back in the air, planted at rest.
  for(int i=0;i<3;i++){
   const bool brush=q.brush&&i==2;
   const float x=.03f+.075f*i;const V hip=pos(x,j*.045f,-.045f);
   V toe=pos(x-.17f+.05f*i,j*(.075f+.01f*i),-.135f);
   const V stand=f.foot+f.X*(-.13f+.17f*i)+f.Y*(j*.19f)-f.Z*(f.lower-.008f);
   toe=mix(toe,stand,foldBody>0?0:b.rest);
   if(brush)toe=pos(x+.07f,j*.040f,-.105f);
   const float reach=root(dot(toe-hip,toe-hip))/k;
   const V knee=mix(hip,toe,.45f)+(f.Z*.55f+f.Y*(j*.8f))*(brush?.02f:mix(.05f,.42f*reach,b.rest));
   if(!b.near){rod(hip,toe,k*.012f,k*.007f,q.limb,3);continue;}
   const V ankle=mix(knee,toe,.68f)-f.Y*(j*.012f)*float(!brush);
   rod(hip,knee,k*.014f,k*.010f,q.limb,3);rod(knee,ankle,k*.010f,k*.006f,q.limb,3);rod(ankle,toe,k*.006f,k*.004f,q.limb,3);
  }
 }
 if(q.tongue&&b.near){
  // Coiled like a watch spring under the face, let down to drink.
  constexpr int n=12;V p[n];float r[n];p[0]=pos(.338f,0,-.026f);
  const float dip=.10f*b.eat*sin1(T*2.1f);
  for(int i=0;i<n;i++){
   r[i]=.0062f-.0002f*i;if(!i)continue;
   const float t=(i-.5f)/(n-1),a=mix(-.35f-TAU*(1.25f*t+.75f*t*t),-.45f-1.15f*t+dip*(1-t),sat(b.eat));
   p[i]=p[i-1]+(f.X*cos1(a)+f.Z*sin1(a))*(.40f/(n-1));
  }
  hose(p,r,n,[&](const Spot&){return q.limb*1.5f;},4);
 }
 // Long soft hair on the chest and at the foot of the wings.
 if(b.close)for(int i=0;i<24;i++){
  const float t=2.4f*i,u=(i+.5f)/24,x=mix(-.02f,.20f,u),g=.078f*root(mx(.1f,1-sq((x-.09f)/.17f)));
  const V d=axisY*cos1(t)+axisZ*sin1(t),o=pos(x,0,.010f)+d*g;
  rod(o,o+d*.013f-axisX*(.070f+.012f*sin1(5*t)),k*.011f,0,q.tuft*(.85f+.3f*rand1(i)),3);
 }
}
void draw82(const Call &a){
 // White dots in the border, eyespots below.
 static constexpr MorphoRim fore[]={{.36f,.30f,.95f},{.47f,.58f,.92f},{.50f,.84f,.87f},{.46f,1.03f,.79f},{.36f,1.11f,.75f},{.20f,1.08f,.76f},{.03f,1.01f,.80f},{-.11f,.91f,.83f},{-.21f,.77f,.85f},{-.21f,.55f,.89f},{-.10f,.26f,.95f}};
 static constexpr MorphoRim hind[]={{.06f,.26f,.96f},{.05f,.48f,.94f},{-.03f,.68f,.91f},{-.17f,.81f,.88f},{-.34f,.84f,.86f},{-.51f,.77f,.86f},{-.65f,.62f,.86f},{-.72f,.42f,.87f},{-.66f,.22f,.91f},{-.42f,.09f,.95f},{-.22f,.05f,.97f}};
 static constexpr MorphoVein veins[]={{.20f,0,.27f,.52f},{.75f,0,.66f,.50f},{.27f,.52f,.30f,1},{.40f,.51f,.42f,1},{.50f,.51f,.52f,1},{.59f,.505f,.62f,1},{.66f,.50f,.73f,1},{.73f,.25f,.84f,1},{.27f,.52f,.66f,.50f}};
 static constexpr MorphoDot dots[]={{.36f,1.25f,.026f},{.43f,1.22f,.022f},{.40f,1.68f,.015f},{.47f,1.66f,.016f},{.54f,1.62f,.017f},{.61f,1.6f,.017f},{.68f,1.58f,.016f},{.75f,1.55f,.014f},{.81f,1.55f,.012f}};
 static constexpr MorphoDot low[]={{.28f,1.55f,.010f},{.37f,1.55f,.012f},{.46f,1.55f,.013f},{.55f,1.55f,.013f},{.64f,1.55f,.012f},{.73f,1.55f,.010f}};
 static constexpr MorphoDot eyes[]={{.36f,.80f,.050f},{.58f,.76f,.042f},{.72f,.74f,.066f}},rear[]={{.18f,.70f,.056f},{.42f,.76f,.052f},{.55f,.76f,.070f},{.69f,.74f,.050f}};
 const V ring[]={rgb(0xe0b562),rgb(0x120d0c),rgb(0xf2f4ff)};
 const MorphoWing wings[]={{.13f,.04f,fore,11,veins,9,dots,9,eyes,3,-1,ring,.010f},{0,.04f,hind,11,veins,9,low,6,rear,4,-1,ring,-.010f}};
 Beast b=loose(a);
 const bool male=a.self.male();const float young=1-a.self.grown;
 if(loft>=0&&loft<.12f&&a.d<18)contact(a.x,a.y,.45f*a.k,.32f*a.k,a.d,a.z,rgb(0x3c4833),true);
 MorphoFly f=morphoFly(a,b,.285f);
 // A female has a wider border and a duller blue.
 f.wide=male?0:.07f;f.size=1-.07f*young;
 const V black=rgb(0x0b0c13),brown=rgb(0x6d4a31);
 morphoWings(b,f,wings,[&](const Spot &s){
  if(s.top<0){
   // Brown bands, a pale line along the border and a dark rim.
   V c=mix(brown,brown*.72f,sm(.15f,.4f,s.z)*sm(.75f,.5f,s.z));
   c=mix(c,rgb(0xd6bc94),.85f*sm(.88f,1,s.z)*sm(1.12f,1.02f,s.z))*(.95f+.09f*sin1(s.u*TAU*4.5f));
   return mix(c,rgb(0x33221a),sm(1.05f,1.2f,s.z)*mix(.45f,1,sm(1.2f,1.9f,s.z)));
  }
  if(s.z>1.02f)return black;
  // Scales that throw back blue, violet from the side, nearly white in the sun.
  const float g=sq(sq(morphoGlint));
  V c=mix(rgb(0x2c25a0),rgb(0x1489f5),sm(.12f,.72f,morphoFace));
  c=mix(c,rgb(0x8fe3ff),.75f*sq(g)*g);
  if(!male)c=mix(c,rgb(0x5a5f78),.22f);
  return mix(black,mix(rgb(0x1a2150),c,sm(-.05f,.30f,s.z)),s.side>0?sm(0,.04f,s.u):1);
 },rgb(0x0f1c5c),rgb(0xf6f6ff));
 morphoBody(b,f,{rgb(0x2a201d),rgb(0x8a5a34),rgb(0x4a2c1c),rgb(0x454350)},[&](const Spot &s){
  const V c=mix(rgb(0x1d191c),rgb(0x37343f),sm(-.05f,.04f,s.x));
  // Rings on the abdomen, and paler fur underneath.
  return mix(c*(s.x<-.05f?.86f+.28f*(.5f+.5f*sin1(s.x*62)):1),rgb(0x7a6654),.6f*sm(-.35f,-.9f,s.top));
 });
}
}
