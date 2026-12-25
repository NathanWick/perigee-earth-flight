// Included in solids.h.
namespace sanctuary {
// Every stone and tree of a garden and, where the player's animals live, their
// pens. Same numbers as in shelters() and galleries() in conservatory.h. Pens too small to stop
// a hoof are left out. `see` gets what stands in the way. What is low enough to
// step over goes to `step`: a stone as its middle, height and radius, a rail as
// a box, with r at zero.
constexpr float knee=.54f;
template<class F,class S> bool furnishings(double px,double py,float w,F see,S step){
 const int col=fl((px-210.5)/20),row=fl((py+79.5)/20);
 if(col<0||col>6||row<0||row>7||!open())return false;
 const int i=col+7*row;
 const float x=cx(i)+.5f,y=cy(i)+.5f,z=15.012f;
 const double a=px-x,b=py-y;
 if(ab(a)>6+w||ab(b)>6+w||framewood::habitatDestroyed(i))return false;
 auto stands=[&](float u,float v){return framewood::solid(u,v,14.94f);};
 const bool sand=(gardens[i]&7)==1;
 for(int s=-1;s<=1;s+=2){
  for(int j=0;j<5;j++){
   if(!(j%2)&&!sand)continue;
   const U id=i*377+j*12+(s+1);
   const float u=x+s*(stalls[i]?5.04f:4.32f+.45f*sin1(float(id))),v=y+3.75f-j*1.78f;
   const float r=stalls[i]?.31f:.38f+.54f*rand1(id);
   if(sq(px-u)+sq(py-v)>=sq(r+w)||!stands(u,v))continue;
   const auto stone=solid::post(u,v,z,.77f*r,.87f*r);
   if(stone.dz<=knee)step(stone);
   else if(see(stone))return true;
  }
  const float u=x+4.32f*s,v=y+4;
  if(sq(px-u)+sq(py-v)<sq(.22f+w)&&stands(u,v)&&(sand||!garden::gone(garden::manor+8*i+(s>0?7:3)))&&see(solid::post(u,v,z,2.3f,.22f)))return true;
 }
 const int n=stalls[i];
 if(!n)return false;
 int cols=1;
 while(cols*cols<n)cols++;
 const int rows=(n+cols-1)/cols;
 const float wide=9.2f/cols,deep=9.2f/rows,k=mn(1.f,mn(wide,deep)*.23f);
 if(1.26f*k<.3f)return false;
 const int c0=fl((a+4.6-w)/wide),c1=fl((a+4.6+w)/wide),r0=fl((b+4.6-w)/deep),r1=fl((b+4.6+w)/deep);
 for(int r=mx(0,r0);r<=mn(rows-1,r1);r++)for(int c=mx(0,c0);c<=mn(cols-1,c1);c++){
  if(c+r*cols>=n)continue;
  const float u=x+(c+.5f)*wide-4.6f,v=y+(r+.5f)*deep-4.6f,p=.47f*wide,q=.46f*deep,nest=v+q-.79f*k;
  if(!stands(u,v))continue;
  auto box=[&](float bx,float by,float h,float along,float across){
   const solid::Shape s={bx,by,z,0,0,h,0,0,across,along,0,1};
   if(h>knee)return bool(see(s));
   step(s);return false;
  };
  if(box(u,nest+.72f*k,1.26f*k,1.08f*k,.07f*k))return true;
  for(int s=-1;s<=1;s+=2){
   if(box(u+s*k,nest,1.26f*k,.07f*k,.73f*k))return true;
   // Knee-high rails. The gate in front stays open.
   box(u+s*p,v,.42f*k,.09f*k,q);box(u+s*.705f*p,v-q,.42f*k,.295f*p,.09f*k);
  }
 }
 return false;
}
// How high whatever is low enough to step over rises here, or `floor`.
float tread(double x,double y,float floor){
 float top=floor;
 furnishings(x,y,.05f,[](const solid::Shape &){return false;},[&](const solid::Shape &s){
  if(ab(s.z-floor)>.6f)return;
  if(s.len>0){if(ab(x-s.x)<s.wid+.05f&&ab(y-s.y)<s.len+.05f)top=mx(top,s.z+s.dz);}
  else top=mx(top,s.z+s.dz*root(mx(0,1-(sq(x-s.x)+sq(y-s.y))/sq(s.r/.87f))));
 });
 return top;
}
}
