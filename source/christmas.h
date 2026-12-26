// Seasonal props share the depth buffer, sun pass and world coordinates.
namespace winter {
bool inView(V center,float radius){return (shadowPass||visible(center,radius))&&!impactArea(center.x,center.y);}
const V velvet=rgb(0xd71335),gold=rgb(0xffc545),fir=rgb(0x086143),ice=rgb(0xf7fcff);
constexpr U lamps[]={0xff334d,0xffdc67,0x47ffba,0xffdf88,0x73c7ff,0xff5d64};
void bulb(V p,float r,int i){
 if(shadowPass)return;
 jewel(p,r,lamps[i%6]);
}
// How high the piece being drawn stands, when somebody lifted it. Else 0, and it
// is on the ground, unless something was built there.
float raised;
bool footed(float x,float y,float over,float &z){z=raised?raised:elevation(x,y);return raised||z<=terrainZ(x,y)+over;}
void parcel(float x,float y,float k,float angle,U paper,U tape){
 float z;
 if(!footed(x,y,1,z)||!inView({x,y,z},k*2))return;
 space({x,y,z},angle,k,root(sq(x-X)+sq(y-Y)));
 auto cube=[](V c,float a,float b,float h,V tint){
  V u=axisX*a,v=axisY*b,w=axisZ*h;
  auto side=[&](V p,V q,V r){
   surface(p-q-r,p+q-r,p+q+r,tint);surface(p+q+r,p-q+r,p-q-r,tint);
  };
  side(c+u,v,w);side(c-u,w,v);side(c+v,w,u);side(c-v,u,w);side(c+w,u,v);
 };
 cube(pos(0,0,.41f),.5f,.5f,.41f,rgb(paper));
 cube(pos(0,0,.77f),.528f,.528f,.092f,rgb(paper)*1.19f);
 cube(pos(0,0,.439f),.086f,.535f,.44f,rgb(tape));
 cube(pos(0,0,.44f),.535f,.086f,.445f,rgb(tape));
 for(int s=-1;s<=1;s+=2)oval(pos(.126f*s,0,1),{.178f,.104f,.1f},rgb(tape),6);
}
void snowman(float x,float y,float yaw,float scale){
 float d=root(sq(x-X)+sq(y-Y)),z;
 if(d>125||!footed(x,y,1,z)||!inView({x,y,z+1},2.3f))return;
 space({x,y,z},yaw,scale*sm(125,82,d),d);
 V coal=rgb(0x1c2234),bark=rgb(0x60332a);
 oval(pos(0,0,.52f),{.61f,.61f,.61f},ice,10);
 oval(pos(0,0,1.23f),{.475f,.475f,.478f},ice,10);
 oval(pos(0,0,1.91f),{.38f,.38f,.38f},ice,10);
 for(int j=-1;j<=1;j+=2){
  oval(pos(.34f,j*.145f,1.98f),{.052f,.052f,.057f},coal,6);
  V twig=pos(0,j*.94f,1.46f);
  rod(pos(0,j*.33f,1.2f),twig,.048f,.024f,bark);
  rod(twig,pos(.05f,j*1.07f,1.64f),.026f,.019f,bark);
  rod(twig,pos(-.05f,j*1.17f,1.46f),.026f,.017f,bark);
 }
 rod(pos(.32f,0,1.895f),pos(.72f,0,1.85f),.085f,0,rgb(0xff7a1a),8);
 for(int j=-2;j<=2;j++)oval(pos(.344f-j*j*.009f,j*.073f,1.748f+.016f*j*j),{.026f,.026f,.026f},coal,5);
 for(int j=0;j<3;j++)oval(pos(j==2?.565f:.46f,0,1.34f-.304f*j),{.057f,.057f,.057f},coal,6);
 rod(pos(0,0,1.48f),pos(0,0,1.65f),.448f,.38f,velvet,14);
 rod(pos(.32f,.22f,1.58f),pos(.48f,.23f,1.02f),.113f,.101f,velvet);
 rod(pos(.44f,.23f,1.15f),pos(.465f,.23f,1.09f),.114f,.112f,gold);
 rod(pos(0,0,2.16f),pos(0,0,2.23f),.46f,.46f,coal,14);
 rod(pos(0,0,2.23f),pos(.04f,0,2.64f),.285f,.305f,coal,14);
 rod(pos(0,0,2.23f),pos(.01f,0,2.33f),.295f,.301f,velvet,14);
}
void cane(float x,float y,int s){
 float d=root(sq(x-X)+sq(y-Y)),z;
 if(!footed(x,y,.6f,z)||d>105||!inView({x,y,z+1},2.3f))return;
 space({x,y,z},0,sm(105,79,d),d);
 V p=origin;
 for(int j=1;j<=21;j++){
  float a=(j-11)*PI*.1f;
  V q=j<=11?pos(0,0,j*.183f):pos((cos1(a)-1)*.35f*s,0,2.013f+.35f*sin1(a));
  rod(p,q,.09f,.09f,(j<12?j:j/2)%2?velvet:ice,7);p=q;
 }
 bulb(p,.108f,1);
}
void bow(V c,float k){
 for(int s=-1;s<=1;s+=2){
  V e={float(s)*k,0,0},z={0,0,k},f={0,-.12f*k,0};
  V a=c+e+z*.55f,b=c+e*.95f-z*.35f,p=c+e*.5f+f;
  surface(c,a,p,velvet*1.4f);surface(c,p,b,velvet);surface(a,b,p,velvet*1.15f);
  V end=c+e*.47f-z*1.08f;
  surface(c-e*.1f,end-e*.22f,c+e*.26f,velvet);
  surface(c+e*.26f,end-e*.22f,end+e*.22f+z*.1f,velvet*1.17f);
 }
 jewel(c,k*.26f,0xffbe36);
}
void wreath(float x,float y,float z,float r){
 if(!inView({x,y,z},r*2)||!solidAt(fl(x),fl(y+.6f),fl(z)-(r>1?2:0)))return;
 V c={x,y,z};float d=root(sq(X-x)+sq(Y-y));
 space(c,0,r,d);
 V last=pos(1,0,0);
 int pieces=quick&&d>16*r?16:32;
 for(int j=1;j<=pieces;j++){
  float a=j*TAU/pieces;
  V p=pos(cos1(a),0,sin1(a));
  rod(last,p,r*.221f,r*.221f,fir*(j%2?.86f:1.16f),5);
  V tip=pos(1.32f*cos1(a+.095f),-.11f,1.32f*sin1(a+.095f));
  rod(p,tip,r*.17f,0,fir*1.36f,4);
  bulb(p+V{0,-r*.23f,0},r*(j%2?.097f:.064f),j%2?0:1);
  last=p;
 }
 bow(pos(0,-.29f,-.93f),r*.66f);
}
void festoon(int x,int y,int z,int half,float sag){
 if(!inView({x+.5f,float(y),float(z)},half+2))return;
 space({x+.5f,y-.19f,z+.53f},0,1,root(sq(X-x)+sq(Y-y)));
 V last=pos(-half,0,0);
 bool valid=false;
 int samples=half*(quick&&sq(X-x)+sq(Y-y)>625?3:6);
 for(int i=0;i<=samples;i++){
  float u=float(i)/samples,t=2*u-1;
  V p=pos(t*half,0,-sag*(1-t*t));
  bool ok=solidAt(fl(p.x),y,z);
  if(ok&&valid){
   rod(last,p,.122f,.122f,fir,5);
   bulb(p+V{0,-.126f,-.065f},.119f,i);
  }
  valid=ok;last=p;
 }
}
void roof(int x,int y,int half,int base,int high){
 if(!inView({x+.5f,float(y),float(base+high/2)},half+4))return;
 for(int a=-half;a<=half;a++){
  int z=base+(half-ab(a))*high/half;
  if(!solidAt(x+a,y,z))continue;
  for(int j=0;j<3;j++)bulb({x+a+.166f+j*.333f,y-.09f,z+.29f},.145f,(a+half)*3+j);
 }
}
// What hangs where is the game's business: public/holidays.js fills this list.
// The last number is the height of one that somebody lifted (public/holidays.js).
struct Prop {float kind,x,y,v[4],z;};
constexpr int propLimit=128;
Prop props[propLimit];int propCount;
API(festiveRoom) int festiveRoom(){return propLimit;}
API(festiveProps) Prop* festiveProps(int n){propCount=mx(0,mn(propLimit,n));++revision;return props;}
// Off the ground it is drawn every frame, and so it is wherever it lies after that.
API(festiveLift) void festiveLift(int i,float x,float y,float z){
 if(U(i)>=U(propCount))return;
 if(!props[i].z){++revision;bedCache::brush(fl(x),fl(y),3);}
 props[i].x=x;props[i].y=y;props[i].z=z;
}
void show(bool lifted){
 if(params[131]||h>155)return;
 for(int i=0;i<propCount;i++){
  const Prop &p=props[i];if(!!p.z!=lifted)continue;
  raised=p.z;const float *v=p.v;const int x=fl(p.x),y=fl(p.y);
  if(ab(X-p.x)>188||ab(Y-p.y)>188)continue;
  switch(int(p.kind)){
   case 0:roof(x,y,int(v[0]),int(v[1]),int(v[2]));break;
   case 1:festoon(x,y,int(v[0]),int(v[1]),v[2]);break;
   case 2:wreath(p.x,p.y,v[0],v[1]);break;
   case 3:cane(p.x,p.y,int(v[0]));break;
   case 4:parcel(p.x,p.y,v[0],v[1],U(v[2]),U(v[3]));break;
   case 5:snowman(p.x,p.y,v[0],v[1]);break;
  }
 }
 raised=0;
}
void square(){show(false);}
// A wrapped volume in world space. Snow stays fixed to the landscape as
// the camera turns. Roof columns shield interiors and flakes use depth.
void flurry(){
 if(params[131]||params[132]||params[134]>=3||wet>.1f||h>105)return;
 float weight=sm(970,560,mx(ab(X),ab(Y)))*sm(105,55,h);
 if(climate::enabled)weight*=planet::id?0:sm(12,5,climate::at(Y,Z,.65f).temperature);
 if(weight<.01f)return;
 for(const weather::Shell &s:weather::shells){
  const bool close=!s.from;
  const U ice=weather::distant(rgb(0xfafafc),s);
  weather::falling(s,close?2300:3400,91+int(s.side)*13,1,[](int i,U id){
   float clock=T*(.78f+.56f*rand1(id+13));
   return V{.43f*sin1(clock+float(i))+.18f*T,.23f*cos1(clock+float(i)),clock};
  },[&](int i,U id,V d,V v,float keep){
   if(d.z<elevation(X+d.x,Y+d.y)-Z)return;
   float r=(.008f+.013f*rand1(id+9))*weight*sm(.32f,2.4f,v.z);
   weather::flake(v,close?r*keep:r*(.5f+.5f*s.size),ice);
  });
 }
}
}
