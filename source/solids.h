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
 if((i1-i0+1)*(j1-j0+1)>9||entries>4080){big[bigs++]=id;return;}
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
template<class F> bool trunks(double x,double y,float w,F see){
 auto tree=[&](Fir t,U id){
  const float d2=sq(x-t.x)+sq(y-t.y);
  if(d2>=sq(.065f*t.h+w)||grove::gone(t.x,t.y)||woodland::blocked(t))return false;
  const float z=terrainZ(t.x,t.y);
  const auto g=woodland::bole(t,id,z);
  return see(post(t.x+g.x,t.y+g.y,z,t.h,g.r));
 };
 if(ab(x)<95&&ab(y)<95){
  int id=0;
  for(auto t:trees)if(tree(t,hash(id++*991)))return true;
  if(!params[131]&&(tree({-6.18f,11.8f,7.42f},12)||tree({6.18f,11.8f,7.42f},24)))return true;
 }
 const float far=w+1.3f;
 for(int i=fl((x-far)/19);i<=fl((x+far)/19);i++)for(int j=fl((y-far)/19);j<=fl((y+far)/19);j++){
  Fir t;if(firAt(i,j,t)&&tree(t,seed(i,j)))return true;
 }
 if(woodland::visit(x,y,w+.7f,[&](Fir t,U id){return tree(t,id);}))return true;
 return false;
}
template<class F> bool stumps(double x,double y,float w,F see){
 if(grove::total)for(int i=fl(x-w-.6f);i<=fl(x+w+.6f);i++)for(int j=fl(y-w-.6f);j<=fl(y+w+.6f);j++){
  auto &c=grove::cell(i,j);
  if(!c.used||c.removed)continue;
  const float a=c.radius?c.cx:i+.5f,b=c.radius?c.cy:j+.5f;
  if(see(post(a,b,terrainZ(a,b),grove::atHeight(a,b)*(c.chipped?.51f:1),c.radius?c.radius:.21f)))return true;
 }
 return false;
}
// Stumps, what the page lists, what the player has built, planted and left lying, ore.
template<class F> bool objects(double x,double y,float z,float w,F see,bool dead=true){
 if(stumps(x,y,w,see))return true;
 for(int i=0;i<bigs;i++)if(see(moving[big[i]]))return true;
 if(entries){
  const int i0=fl((x-w)/8),i1=fl((x+w)/8),j0=fl((y-w)/8),j1=fl((y+w)/8);
  for(int i=i0;i<=i1;i++)for(int j=j0;j<=j1;j++)
   for(int e=heads[seed(i,j)&(squares-1)];e;e=nextOf[e])if(see(moving[shapeOf[e]]))return true;
 }
 return dead&&nature::minds::bodies(x,y,w,see)||hollows::lodes(x,y,w,see)||
  roadside::posts(x,y,w,[&](float a,float b,float foot,float h,float r,bool,int){return see(post(a,b,foot,h,r));});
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
// Would somebody this wide and tall fit at this spot? Asked before anything is
// put down. 1 in `ask` also counts stones that a walker simply steps over,
// 2 leaves out builds and beds.
API(solidHit) int hits(double x,double y,float z,float w,int ask){
 auto touch=[&](const Shape &s){Gap g;return gap(s,x,y,z,1.55f,g)&&g.d<w;};
 return trunks(x,y,w,touch)||woodland::rockContact(x,y,w,ask&1?mx(.14f,w*.9f):2.05f,0)>0||
  objects(x,y,z,w,touch)||!(ask&2)&&(orchard::rail(x,y,z,w*.85f)||orchard::crop(x,y,w));
}
// Is there a tree this close? For shade, shelter and a clear view.
API(treeNear) int treeNear(double x,double y,float w){
 return trunks(x,y,w+.6f,[&](const Shape &s){return sq(x-s.x)+sq(y-s.y)<sq(w+s.r);});
}
// An animal or a person takes a step.
bool refuses(double fromX,double fromY,double x,double y,float z,float w,bool dead){
 auto refuse=[&](const Shape &s){
  Gap g,was;
  if(!gap(s,x,y,z,1.55f,g)||g.d>=w)return false;
  return !gap(s,fromX,fromY,z,1.55f,was)||was.d>=w||g.d<was.d-1e-4f;
 };
 return trunks(x,y,w,refuse)||woodland::rockContact(x,y,w,2.05f,0)>0||
  objects(x,y,z,w,refuse,dead)||orchard::rail(x,y,z,w*.85f)||orchard::crop(x,y,w);
}
API(solidStep) int solidStep(double fromX,double fromY,double x,double y,float z,float w){
 // Somebody pressed between several of the dead steps over them.
 return refuses(fromX,fromY,x,y,z,w,!nature::minds::amid(fromX,fromY,w));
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
   woodland::stones(x+a,y+b,w+.25f,[&](double p,double q,float base,float h,float r){
    // The cap of a stone can be walked on. Its flank stops a boot where it
    // rises more than a stride.
    if(base>=z+1.68f)return;
    const float rise=z+stride-base;
    if(h>2.05f)meet(post(p,q,base,h,r));
    else if(rise<h)meet(post(p,q,base,h,mx(0,r*root(1-sq(mx(0,rise)/h))-w)));
   });
  }
  a+=u;b+=v;
 }
 params[120]=a;params[121]=b;
}
}
