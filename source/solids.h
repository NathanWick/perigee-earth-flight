// Everything solid is a list of simple shapes, and this is the only place that
// asks whether something touches one. A mouse is one post. A tree is its trunk.
// A Titan is a post for every bone. Nobody who moves knows what it bumps into.
//
// A post runs from one point to another and may be thicker at one end. An
// upright one has a flat foot and top, any other has round ends. A box is a
// vehicle: a rectangle in plan with a floor and a roof.
//
// One rule holds for every mover: a step is refused only when it goes deeper
// into something. Whoever is already inside can always walk out.
namespace solid {
// Shape is declared before nature.h, which lists the dead.
Shape post(double x,double y,float z,float h,float r){return {x,y,z,0,0,h,r,r,0,0,0,0};}
struct Gap{float d,nx,ny;};
// Metres between a shape and the axis of an upright body from z to z+tall,
// below zero inside, and the way out. False when they pass at other heights.
bool gap(const Shape &s,double x,double y,float z,float tall,Gap &o){
 const float a=x-s.x,b=y-s.y;
 if(s.len>0){
  if(z>=s.z+s.dz||z+tall<=s.z)return false;
  const float f=a*s.sn+b*s.cs,l=a*s.cs-b*s.sn;
  const float p=f-mx(-s.len,mn(s.len,f)),q=l-mx(-s.wid,mn(s.wid,l)),d=root(p*p+q*q);
  float nf=0,nl=0;
  if(d>1e-5f){nf=p/d;nl=q/d;o.d=d;}
  else if(ab(f)-s.len>ab(l)-s.wid){nf=f<0?-1:1;o.d=ab(f)-s.len;}
  else{nl=l<0?-1:1;o.d=ab(l)-s.wid;}
  o.nx=nf*s.sn+nl*s.cs;o.ny=nf*s.cs-nl*s.sn;
  return true;
 }
 const float low=z-s.z,high=low+tall;
 float t=0,r=s.r;
 if(!s.dx&&!s.dy){if(low>=s.dz||high<=0)return false;}
 else{
  // The nearest point of a leaning bone to the upright line from foot to head.
  // First as seen from above. If that lies over the head or under the feet,
  // measure from there instead, and stop where the bone enters their height.
  const float run=s.dx*s.dx+s.dy*s.dy;
  t=sat((a*s.dx+b*s.dy)/run);
  const float over=s.dz*t;
  if(over>high||over<low){
   const float end=over>high?high:low,u=sat((a*s.dx+b*s.dy+end*s.dz)/(run+s.dz*s.dz)),there=s.dz*u;
   t=(over>high?there>=high:there<=low)?u:sat(end/s.dz);
  }
  const float at=s.dz*t,away=mx(0,mx(low-at,at-high));
  r=mix(s.r,s.q,t);
  if(away>=r)return false;
  r=root(r*r-away*away);
 }
 const float p=a-s.dx*t,q=b-s.dy*t,d=root(p*p+q*q);
 o={d-r,d>1e-5f?p/d:1,d>1e-5f?q/d:0};
 return true;
}

// What moves is listed again every frame, by whoever owns it. Small shapes are
// found by the 8 m square they stand in, so a full street costs an animal in
// the woods nothing. Legs hundreds of metres long are few and always asked.
constexpr int limit=640,squares=1024;
Shape moving[limit];int total,entries,bigs;
short heads[squares],nextOf[4096],shapeOf[4096],big[limit];
API(clearSolids) void clearSolids(){if(total)memset(heads,0,sizeof heads);total=entries=bigs=0;}
void add(const Shape &s){
 if(total>=limit)return;
 const int id=total++;moving[id]=s;
 const float w=mx(s.r,s.q)+root(s.len*s.len+s.wid*s.wid);
 const double x=mn(0,s.dx),y=mn(0,s.dy);
 const int i0=fl((s.x+x-w)/8),i1=fl((s.x+x+ab(s.dx)+w)/8),j0=fl((s.y+y-w)/8),j1=fl((s.y+y+ab(s.dy)+w)/8);
 // Unsigned, so that a shape as wide as the world counts as big as well.
 if(U(i1-i0)>8||U(j1-j0)>8||(i1-i0+1)*(j1-j0+1)>9||entries>4080){big[bigs++]=id;return;}
 for(int i=i0;i<=i1;i++)for(int j=j0;j<=j1;j++){
  short &head=heads[seed(i,j)&(squares-1)];
  shapeOf[++entries]=id;nextOf[entries]=head;head=entries;
 }
}
API(solidPost) void addPost(double x,double y,float z,float h,float r){add(post(x,y,z,h,r));}
API(solidBone) void addBone(double x,double y,float z,double u,double v,float w,float r,float q){
 add({x,y,z,float(u-x),float(v-y),w-z,r,q,0,0,0,0});
}
API(solidBox) void addBox(double x,double y,float z,float h,float sn,float cs,float length,float width){
 add({x,y,z,0,0,h,0,0,length,width,sn,cs});
}

// Each kind only lists its shapes near a point. `see` returns true to stop.
template<class F> bool standing(double x,double y,float w,F see){
 auto tree=[&](Fir t,U id){
  const float d2=sq(x-t.x)+sq(y-t.y);
  if(d2>=sq(.065f*t.h+w)||grove::gone(t.x,t.y))return false;
  return see(t,id,terrainZ(t.x,t.y));
 };
 return woodland::every(x,y,w+1.3f,tree);
}
template<class F> bool trunks(double x,double y,float w,F see){
 return standing(x,y,w,[&](Fir t,U id,float z){
  const auto g=woodland::bole(t,id,z);
  return see(post(t.x+g.x,t.y+g.y,z,t.h,g.r));
 });
}
template<class F> bool stumps(double x,double y,float w,F see){
 const float wide=w+mx(.6f,grove::broadest);
 if(grove::total)for(int i=fl(x-wide);i<=fl(x+wide);i++)for(int j=fl(y-wide);j<=fl(y+wide);j++){
  auto &c=grove::cell(i,j);
  if(!c.used||c.removed)continue;
  const float a=c.radius?c.cx:i+.5f,b=c.radius?c.cy:j+.5f;
  if(see(post(a,b,terrainZ(a,b),grove::atHeight(a,b)*(c.chipped?.51f:1),c.radius?c.radius:.21f)))return true;
 }
 return false;
}
}
#include "garden-solids.h"
namespace solid {
// Stumps, what the page lists, what the player has built, planted and left lying,
// ore, and what stands in the gardens of the zoo.
template<class F> bool objects(double x,double y,float z,float w,F see,bool dead=true){
 if(stumps(x,y,w,see))return true;
 for(int i=0;i<bigs;i++)if(see(moving[big[i]]))return true;
 if(entries){
  const int i0=fl((x-w)/8),i1=fl((x+w)/8),j0=fl((y-w)/8),j1=fl((y+w)/8);
  for(int i=i0;i<=i1;i++)for(int j=j0;j<=j1;j++)
   for(int e=heads[seed(i,j)&(squares-1)];e;e=nextOf[e])if(see(moving[shapeOf[e]]))return true;
 }
 return dead&&nature::minds::bodies(x,y,w,see)||hollows::lodes(x,y,w,see)||
  sanctuary::furnishings(x,y,w,see,[](const Shape &){})||roadside::posts(x,y,w,[&](float a,float b,float foot,float h,float r,bool,int){return see(post(a,b,foot,h,r));});
}
// Ore and roadside posts for whatever is moved by the page, each as place, foot,
// height, radius, whether it stands fast, and its number, -2 for ore.
float fixed[1+7*96];
API(solidNear) float* solidNear(double x,double y,float range){
 int n=0;
 auto add=[&](float a,float b,float z,float h,float r,bool fast,int id){
  const float row[7]={a,b,z,h,r,float(fast),float(id)};
  memcpy(fixed+1+7*n++,row,sizeof row);
  return n>=96;
 };
 hollows::lodes(x,y,range,[&](const Shape &s){return sq(x-s.x)+sq(y-s.y)<sq(range+s.r)&&add(s.x,s.y,s.z,s.dz,s.r,true,-2);})||roadside::posts(x,y,range,add);
 fixed[0]=n;return fixed;
}
// How high somebody stands here who steps onto a low stone, or over the knee-high
// rail of a pen in the zoo.
API(rockTread) float rockTread(double x,double y,float z){
 return sanctuary::tread(x,y,woodland::rockContact(x,y,.085f,-1,z));
}
// How high a hoof or a boot steps up onto a stone: 54 cm, and more for a wide
// body on long legs. A stone that rises more is walked round, whoever it is. One
// this low is part of the ground (rockTread).
float stepUp(float w){return mx(.54f,mn(1,1.9f*w));}
bool boulder(double fromX,double fromY,double x,double y,float z,float w){
 bool shut=false;
 woodland::stones(x,y,w,[&](const boulders::Rest &r){
  if(shut||r.z>z+1.55f)return;
  float wide=r.wide;
  if(r.tall<=2.05f){
   const float rise=z+stepUp(w)-r.z;
   if(rise>=r.tall*1.3f)return;
   wide=boulders::flank(r,x,y,rise);
   if(wide<=0)return;
  }else if(z>=r.z+r.tall)return;
  const double d=sq(x-r.x)+sq(y-r.y);
  if(d>=sq(wide+w))return;
  const double was=sq(fromX-r.x)+sq(fromY-r.y);
  shut=was>=sq(wide+w)||d<was-1e-5;
 });
 return shut;
}
// Would somebody this wide and tall fit at this spot? Asked before anything is
// put down. 1 in `ask` also counts stones that a walker simply steps over,
// 2 leaves out builds and beds. Answers what is there, numbered as in `refuses`.
API(solidHit) int hits(double x,double y,float z,float w,int ask){
 auto touch=[&](const Shape &s){Gap g;return gap(s,x,y,z,1.55f,g)&&g.d<w;};
 return trunks(x,y,w,touch)?1:(ask&1?woodland::rockContact(x,y,w,mx(.14f,w*.9f),0)>0:boulder(1e12,0,x,y,z,w))?2:
  objects(x,y,z,w,touch)?3:!(ask&2)&&(orchard::rail(x,y,z,w*.85f)||orchard::crop(x,y,w))?4:0;
}
// Is there a tree this close? For shade, shelter and a clear view.
API(treeNear) int treeNear(double x,double y,float w){
 return trunks(x,y,w+.6f,[&](const Shape &s){return sq(x-s.x)+sq(y-s.y)<sq(w+s.r);});
}
// An animal or a person takes a step. 1 for a tree, 2 a rock, 3 a thing,
// 4 a bed or a rail. Whoever runs for its life goes straight through a bed.
int refuses(double fromX,double fromY,double x,double y,float z,float w,bool dead,bool plants){
 auto refuse=[&](const Shape &s){
  Gap g,was;
  if(!gap(s,x,y,z,1.55f,g)||g.d>=w)return false;
  return !gap(s,fromX,fromY,z,1.55f,was)||was.d>=w||g.d<was.d-1e-4f;
 };
 return trunks(x,y,w,refuse)?1:boulder(fromX,fromY,x,y,z,w)?2:
  objects(x,y,z,w,refuse,dead)?3:orchard::rail(x,y,z,w*.85f,fromX,fromY)||plants&&orchard::crop(x,y,w,fromX,fromY)?4:0;
}
API(solidStep) int solidStep(double fromX,double fromY,double x,double y,float z,float w){
 // Somebody pressed between several of the dead steps over them.
 return refuses(fromX,fromY,x,y,z,w,!nature::minds::amid(fromX,fromY,w))>0;
}
// The player walks up to things and slides along them. A low edge is a step
// up, and `stride` is how high a boulder they get onto.
API(solidSlide) void slide(double x,double y,float z,float tall,float stride,float dx,float dy){
 const float far=root(dx*dx+dy*dy),w=.31f;
 const int n=mx(1,mn(64,int(far/.2f)+1));
 float a=0,b=0;
 for(int i=0;i<n;i++){
  float u=dx/n,v=dy/n;
  auto meet=[&](const Shape &s){
   if(!s.dx&&!s.dy&&s.z+s.dz<=z+.46f)return false;
   Gap g,was;
   if(!gap(s,x+a+u,y+b+v,z,tall,g)||g.d>=w)return false;
   // From outside, stop at the surface. From inside, only the way in is shut.
   const float into=-(u*g.nx+v*g.ny);
   if(into<=0)return false;
   const float back=gap(s,x+a,y+b,z,tall,was)&&was.d<w?into:mn(into,w-g.d);
   u+=g.nx*back;v+=g.ny*back;
   return false;
  };
  // Twice, for a corner between two of them.
  for(int k=0;k<2;k++){
   trunks(x+a,y+b,w+.25f,meet);objects(x+a,y+b,z,w+.25f,meet);
   woodland::stones(x+a,y+b,w+.25f,[&](const boulders::Rest &r){
    // The top of a stone can be walked on. Its flank stops a boot where it
    // rises more than a stride.
    if(r.z>=z+1.68f)return;
    const float rise=z+stride-r.z;
    if(r.tall>2.05f)meet(post(r.x,r.y,r.z,r.tall,r.wide));
    else if(rise<r.tall*1.3f)meet(post(r.x,r.y,r.z,r.tall,mx(0,boulders::flank(r,x+a,y+b,rise)-w)));
   });
  }
  a+=u;b+=v;
 }
 params[120]=a;params[121]=b;
}
// How deep a body stands in leaves, from 0 to 1. Leaves never stop anybody, they
// hold them back. Every bush counts, wild, in a bed or by a house in the city.
API(softAt) float softAt(double x,double y,float z){
 float most=0;
 auto leaves=[&](float a,float b,float r,float top){
  const float d=root(sq(a-x)+sq(b-y));
  if(d<r)most=mx(most,sat((r-d)/(.6f*r))*sm(.2f,.8f,top-z));
 };
 for(int layer=0;layer<2;layer++){
  const int step=layer?9:3;
  for(int j=fl((y-1.2f)/step);j<=fl((y+1.2f)/step);j++)for(int i=fl((x-1.2f)/step);i<=fl((x+1.2f)/step);i++){
   woodland::Patch p;
   if(woodland::patchAt(i,j,layer,p,1.2f,x,y,false)&&!p.rock)leaves(p.x,p.y,.71f*p.size,terrainZ(p.x,p.y)+1.05f*p.size);
  }
 }
 woodland::gardenNear(x,y,1.2f,[&](const garden::Plant &t){leaves(t.p.x,t.p.y,.86f*t.r,t.p.z+.77f*t.r);});
 // One that was pulled up, wherever it lies now, but not in the arms of whoever asks.
 for(int i=0;i<portable::used;i++){
  const float *p=portable::rows[i];
  if(int(p[3])==portable::Shrub&&!(int(p[6])&4))leaves(p[0],p[1],.68f*p[5],p[2]+p[5]);
 }
 const int c=metro::inside(x,y)?metro::cellAt(x,y):-1;
 if(c>=0){
  auto &q=metro::scene(c%metro::columns,c/metro::columns);
  for(int k=0;k<q.things;k++){
   auto &t=q.list[k];
   if(!kinds::street[t.what].soft||t.state>=0||!t.count||ab(t.x-x)>1||ab(t.y-y)>1)continue;
   const auto &p=q.items[t.first];
   leaves(p.x,p.y,mx(p.hx,p.hy)+.1f,p.z+p.hz);
  }
 }
 return most;
}
// How far a straight line gets before something that stays put stops it: a
// trunk, stump, boulder, post or any wall, roof and street thing. Below zero it
// gets all the way. The page adds the ground, and whoever can be hurt.
API(solidRay) float ray(double x,double y,double z,float u,float v,float w,float len){
 float best=len;bool found=false;
 const float flat=u*u+v*v;
 // An upright post, by the circle its line of sight crosses.
 auto meet=[&](const Shape &s){
  const float a=s.x-x,b=s.y-y,t=flat>1e-6f?(a*u+b*v)/flat:0,side=sq(a-u*t)+sq(b-v*t);
  if(side>=s.r*s.r)return false;
  const float half=flat>1e-6f?root((s.r*s.r-side)/flat):0;
  float from=t-half,to=flat>1e-6f?t+half:len;
  const float low=s.z-z,high=low+s.dz;
  if(ab(w)<1e-6f){if(low>0||high<0)return false;}
  else{from=mx(from,mn(low/w,high/w));to=mn(to,mx(low/w,high/w));}
  if(to<=0||from>=to)return false;
  from=mx(0,from);
  if(from<best){best=from;found=true;}
  return false;
 };
 // Eight metres at a time, nearest first, so that a wall ends the search.
 for(float start=0;start<best;start+=8){
  const float go=mn(8,len-start),mid=start+go*.5f;
  const double a=x+u*mid,b=y+v*mid;
  const float c=z+w*mid,w1=go*.5f+.7f;
  standing(a,b,w1,[&](Fir t,U id,float foot){
   const float p=t.x-x,q=t.y-y,d=flat>1e-6f?mx(0,mn(len,(p*u+q*v)/flat)):0,h=z+w*d-foot;
   if(h<-.5f||h>t.h)return false;
   const auto g=trunkAt(t.x,t.y,t.h,id,treeKind(t.x,t.y,t.h,id,foot),mx(0,h));
   return meet(post(t.x+g.x,t.y+g.y,foot,t.h,g.r));
  });
  stumps(a,b,w1,meet);
  hollows::lodes(a,b,w1,meet);
  roadside::posts(a,b,w1,[&](float p,float q,float foot,float h,float r,bool,int){return meet(post(p,q,foot,h,r));});
  if(c-terrainZ(a,b)<6)for(float t=start+1;t<start+go;t+=2)
   woodland::stones(x+u*t,y+v*t,1.1f,[&](const boulders::Rest &r){meet(post(r.x,r.y,r.z,r.tall*.8f,r.wide*.8f));});
  // City trees too far off to be planted.
  const metro::Sprout *far;
  const int n=metro::distant(fl((a-metro::west)/metro::pitchX),fl((b-metro::south)/metro::pitchY),far);
  for(int k=0;k<n;k++)if(!grove::gone(far[k].x,far[k].y))meet(post(far[k].x,far[k].y,metro::ground,far[k].h,far[k].h*.02f));
  if(frameAt(a,b)||frameAt(x+u*start,y+v*start)||frameAt(x+u*(start+go),y+v*(start+go)))
   for(float t=mx(.05f,start);t<mn(best,start+go);t+=.1f){
    const float p=x+u*t,q=y+v*t,r=z+w*t;
    if(!commons::solid(p,q,r)&&!framewood::solid(p,q,r))continue;
    best=t;found=true;
   }
 }
 return found?best:-1;
}
}
