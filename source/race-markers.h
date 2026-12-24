// Track furniture is outside the racing line. Drop markers if the
// player removes their foundations. The obstacles are the dirt itself.
namespace raceway {
// Flag posts along the track, numbered in this order. The drawing and the
// vehicles read the same list.
template<class F> void posts(F post){
 int id=0;
 for(int j=-1;j<=1;j+=2){
  for(int i=0;i<=16;i++){
   const float a=i*PI/16,x=cos1(a),y=j*sin1(a);
   post(cx+115*x,j*straight+115*y,-y,x,(i&1)?0:1,id++);
   if(i%2==0)post(cx+89*x,j*straight+89*y,-y,x,2,id++);
  }
  for(int i=-4;i<=4;i++){
   const float y=i*30;
   post(-170+j*13,y,0,1,i==-1?2:0,id++);
   post(-374+34*sm(125,0,ab(y))+j*13,y,0,-1,0,id++);
  }
 }
}
// Posts that went over this session, by number: which way and how far.
struct Down{float dir,lean;} down[96];
API(leanPost) void leanPost(int id,float dir,float lean){if(U(id)<96)down[id]={dir,lean};}
bool untouched(float x,float y){return ab(terrainZ(x,y)-baseTerrain(x,y))<.45f&&!regions::cover(x,y);}
void markers(){
 if(!enabled||h>450||ab(X-cx)>610||ab(Y)>740)return;
 LocalRig rig;
 V ink=rgb(0x14263a),orange=rgb(0xff511e),white=rgb(0xfff6da),mint=rgb(0x32edc4);
 auto post=[&](float x,float y,float dx,float dy,int code,int id){
  float d=root(sq(x-X)+sq(y-Y));
  if(d>280||count>CAP-10000)return;
  V p={x,y,terrainZ(x,y)};
  if(!visible(p,5)||!untouched(x,y))return;
  space(p,0,1,d);
  const V c=code==1?white:code==2?mint:orange;
  // One that was run over lies where it was pushed.
  if(const float lean=down[id].lean;lean>0){
   const V u={cos1(down[id].dir),sin1(down[id].dir),0},up=V{0,0,1}*cos1(lean)+u*sin1(lean);
   auto turn=[&](V a){return a+(up-V{0,0,1})*a.z+(V{0,0,1}*-sin1(lean)+u*(cos1(lean)-1))*dot(a,u);};
   axisX=turn(axisX);axisY=turn(axisY);axisZ=up;origin.z+=.12f*sin1(lean);
  }
  rod(pos(0,0,-.3f),pos(0,0,3.8f),.13f,.08f,ink,5);
  rod(pos(0,0,.6f),pos(0,0,1.3f),.15f,.15f,white,5);
  rod(pos(0,0,1.3f),pos(0,0,1.9f),.15f,.15f,c,5);
  V tip=pos(dx*2.2f,dy*2.2f,3.15f);
  surface(pos(0,0,3.8f),pos(0,0,2.5f),tip,c);
  surface(pos(0,0,3.6f),tip,pos(dx,dy,3.75f),c*.8f);
 };
 posts(post);
 if(ab(X+170)>400||ab(Y+111)>400||!untouched(-183,-111)||!untouched(-157,-111))return;
 const float z=terrainZ(-170,-111)+9;
 space({-170,-111,z},0,1,root(sq(X+170)+sq(Y+111)));
 for(int side=-1;side<=1;side+=2){
  float u=side*13;
  rod(pos(u,0,terrainZ(-170+u,-111)-z-.4f),pos(u,0,2.6f),.32f,.26f,ink,7);
  for(int i=0;i<3;i++)rod(pos(u,0,-7+2*i),pos(u,0,-6+2*i),.36f,.34f,orange,7);
 }
 for(int i=0;i<2;i++)rod(pos(-13,0,2.1f*i),pos(13,0,2.1f*i),.17f,.17f,i?orange:mint,6);
 for(int i=-13;i<13;i++)for(int j=0;j<2;j++){
  V a=pos(i,0,j),b=pos(i+1,0,j),c=pos(i+1,0,j+1),d=pos(i,0,j+1);
  V col=((i+j)&1)?white:ink;
  surface(a,b,c,col);surface(c,d,a,col);
 }
}
}
// Upright things beside a road that a vehicle can hit: place, foot, height,
// radius, whether it stands fast, and its number. Add new kinds here.
namespace roadside {
float list[1+7*64];
API(roadPosts) float* roadPosts(float x,float y,float range){
 int n=0;
 auto add=[&](float u,float v,float z,float h,float r,bool fast,int id){
  if(n>=64||ab(u-x)>range+r||ab(v-y)>range+r)return;
  const float row[7]={u,v,z,h,r,float(fast),float(id)};
  memcpy(list+1+7*n++,row,sizeof row);
 };
 if(raceway::enabled&&!planet::id&&ab(x-raceway::cx)<200&&ab(y)<420){
  raceway::posts([&](float u,float v,float,float,int,int id){
   if(raceway::down[id].lean<=0&&ab(u-x)<=range+1&&ab(v-y)<=range+1&&raceway::untouched(u,v))add(u,v,terrainZ(u,v),3.8f,.13f,false,id);
  });
  if(ab(y+111)<range+1&&raceway::untouched(-183,-111)&&raceway::untouched(-157,-111))
   for(int side=-1;side<=1;side+=2)add(-170+side*13,-111,terrainZ(-170+side*13,-111),11,.36f,true,-1);
 }
 highways::piers(x,y,range,[&](V a,float foot){add(a.x,a.y,foot,a.z-foot,.92f,true,-1);});
 list[0]=n;return list;
}
}
