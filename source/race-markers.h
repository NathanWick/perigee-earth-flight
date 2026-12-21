// Track furniture is outside the racing line. Drop markers if the
// player removes their foundations. The obstacles are the dirt itself.
namespace raceway {
void markers(){
 if(!enabled||h>450||ab(X-cx)>610||ab(Y)>740)return;
 LocalRig rig;
 V ink=rgb(0x14263a),orange=rgb(0xff511e),white=rgb(0xfff6da),mint=rgb(0x32edc4);
 auto valid=[](float x,float y){return ab(terrainZ(x,y)-baseTerrain(x,y))<.45f&&!regions::cover(x,y);};
 auto post=[&](float x,float y,float dx,float dy,V c){
  float d=root(sq(x-X)+sq(y-Y));
  if(d>280||count>CAP-10000)return;
  V p={x,y,terrainZ(x,y)};
  if(!visible(p,5)||!valid(x,y))return;
  space(p,0,1,d);
  rod(pos(0,0,-.3f),pos(0,0,3.8f),.13f,.08f,ink,5);
  rod(pos(0,0,.6f),pos(0,0,1.3f),.15f,.15f,white,5);
  rod(pos(0,0,1.3f),pos(0,0,1.9f),.15f,.15f,c,5);
  V tip=pos(dx*2.2f,dy*2.2f,3.15f);
  surface(pos(0,0,3.8f),pos(0,0,2.5f),tip,c);
  surface(pos(0,0,3.6f),tip,pos(dx,dy,3.75f),c*.8f);
 };
 for(int j=-1;j<=1;j+=2){
  for(int i=0;i<=16;i++){
   float a=i*PI/16,x=cos1(a),y=j*sin1(a);
   post(cx+115*x,j*straight+115*y,-y,x,(i&1)?orange:white);
   if(i%2==0)post(cx+89*x,j*straight+89*y,-y,x,mint);
  }
  for(int i=-4;i<=4;i++){
   float y=i*30;
   post(-170+j*13,y,0,1,i==-1?mint:orange);
   post(-374+34*sm(125,0,ab(y))+j*13,y,0,-1,orange);
  }
 }
 if(ab(X+170)>400||ab(Y+111)>400||!valid(-183,-111)||!valid(-157,-111))return;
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
