// Garden plants are real brush. Each has a fixed number, and the number has
// a brush address in the ground under Pinecrest, where nothing grows wild.
// Cutting one is therefore the same saved entry as clearing a wild bush.
namespace woodland {bool brushGone(int i,int j);}
namespace stand {extern bool live;}
namespace garden {
struct Plant {V p;float r;int k,n;};
constexpr int perSide=30,manor=2*perSide,width=28;
int siteX(int n){return n%width-14;}
int siteY(int n){return n/width-19;}
// The plant at a brush address, or -1 for an ordinary address.
int number(int i,int j){return i<-14||i>=width-14||j<-19||j>=0?-1:(j+19)*width+i+14;}
U stamp;
bool gone(int n){return woodland::brushGone(siteX(n),siteY(n));}
// Beds along the walk, pairs beside the houses and a row by the door.
Plant bed(int n){
 int s=n<perSide?-1:1,q=n%perSide;
 if(q<20){
  int j=q/4,k=q%4;
  return {{s*(5.48f+.21f*cos1(k+j)),7.8f+j*3.72f+k*.88f,.48f},.56f+.17f*sin1(j*2+k),k+j,n};
 }
 if(q<26){
  int k=(q-20)/2,a=q%2?1:-1;
  return {{s*(33.5f+3*(k%2))+4*a,10+18*k-2.62f,.52f},.85f,k,n};
 }
 int j=q-26;
 return {{s*(10.2f+j*.93f),19+.6f*cos1(j),.64f},1.06f,j,n};
}
// Fire leaves the bare stems until the ground has recovered.
bool burnt(const Plant &t){return regions::cover(t.p.x,t.p.y)==2;}
}
// Furnishings are attached to individual Pinecrest timbers.
namespace rooms {
void box(V c,float a,float b,float h,V tint){
 V u={a,0,0},v={0,b,0},w={0,0,h};
 auto side=[&](V p,V q,V r){
  if(quick&&dot(eye-p,p-c)<-guard*root(dot(p-c,p-c)))return;
  surface(p-q-r,p+q-r,p+q+r,tint);surface(p+q+r,p-q+r,p-q-r,tint);
 };
 side(c+u,v,w);side(c-u,w,v);side(c+v,w,u);side(c-v,u,w);side(c+w,u,v);
}
void lamp(V p,float r){
 V z={0,0,r};
 rod(p-z,p+z,.5f*r,.5f*r,rgb(0xffdb89),8);
 rod(p+z,p+z*1.68f,r*.83f,.13f*r,rgb(0x814227),7);
 rod(p-z*1.13f,p-z,r*.65f,r*.65f,rgb(0x633623),7);
}
void shrub(V p,float r,int k){
 if(impactArea(p.x,p.y,r))return;
 oval(p,{r,.77f*r,.86f*r},rgb(k%2?0x267455:0x558f3c),7);
 oval(p+V{.49f*r,.14f*r,.61f*r},{r*.74f,r*.67f,r*.66f},rgb(0x7fad3c),6);
}
void stems(V p,float r,int k){
 V root=p-V{0,0,.8f*r};
 for(int j=0;j<5;j++){
  float a=1.257f*j+k;
  rod(root,root+V{.6f*r*cos1(a),.6f*r*sin1(a),r*(.75f+.2f*sin1(a*3))},.05f*r,.014f*r,rgb(0x2a2320),4);
 }
}
void draw(){
 if(!framewood::townEnd||h>180||ab(X)>158||ab(Y)>158)return;
 space({0,0,0},0,1,0);
 for(int n=0;n<garden::manor;n++){
  auto t=garden::bed(n);
  if(garden::gone(n)||impactArea(t.p.x,t.p.y,.75f)||stand::live&&gpu)continue;
  if(garden::burnt(t)){stems(t.p,t.r,t.k);continue;}
  shrub(t.p,t.r,t.k);
  if(n%garden::perSide<20)oval(t.p+V{0,0,.57f},{.2f,.19f,.18f},rgb(n%garden::perSide%4%2?0xffae44:0xe76858),5);
 }
 for(int s=-1;s<=1;s+=2){
  for(int j=0;j<5;j++){
   float y=7.8f+j*3.72f;
   if(framewood::solid(4.6f*s,y,2.3f))lamp({4.6f*s,y,2.76f},.32f);
  }
  // Tall split pennants hang on the two front columns.
  V a={.5f+8.f*s,25.12f,10.82f},b={.93f,0,0},u={0,0,4.83f};
  if(framewood::solid(a.x,25.5f,9)){
   surface(a-b,a-u-b,a+ b,rgb(0x11615b));
   surface(a+b,a-u+b,a-u-b,rgb(0x196e65));
   V p=a-V{0,.05f,1.55f},r={0,0,1.07f};
   surface(p-r,p+b*.67f,p+r,rgb(0xffc457));surface(p-r,p+r,p-b*.67f,rgb(0xffe798));
  }
 }
 // Inlaid promenade and a hand-built market well.
 for(int j=0;j<24;j++){
  float y=5.7f+j*.72f;
  V c={.38f+.22f*sin1(j*.26f),y,.005f};
  for(int i=-2;i<=2;i++)if(!impactArea(c.x+.87f*i,y,.52f))oval(c+V{.87f*i,0,0},{.53f,.52f,.044f},rgb(i%2?0xc9a176:0xe2ba87),6);
 }
 if(framewood::solid(.5f,-27,1)){
  oval({.5f,-27,.62f},{2.57f,2.57f,.04f},rgb(0x36a7b9),16);
  lamp({.5f,-27,3.83f},.44f);
 }
 if(framewood::solid(.5f,-44,9.31f)){
  V c={.5f,-40.72f,11.96f},n={0,.01f,0};
  rod(c,c+n,1.94f,0,rgb(0x733825),24);c=c+n*2;
  rod(c,c+n,1.73f,0,rgb(0xffd689),24);c=c+n*2;
  for(int j=0;j<12;j++){
   V d={cos1(j*PI/6),0,sin1(j*PI/6)};
   rod(c+d*1.33f,c+d*1.58f,.052f,.052f,rgb(0x6c3825),5);
  }
  rod(c,c+V{.21f,0,1.24f},.086f,.062f,rgb(0x3b2931),6);
  rod(c,c+V{-.93f,0,.46f},.092f,.062f,rgb(0x3b2931),6);
 }
}
}
