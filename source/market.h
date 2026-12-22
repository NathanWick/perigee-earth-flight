// Dynamic prop batch. A product has one pose from cargo, independent of
// which container owns it. Ground, carrier and camera share the depth pass.
namespace goods {
struct Placement {
 float x,y,z,yaw,shape,pigment,width,depth,height,display,focus;
};
Placement rows[256];
int size;
API(productBatch) Placement* batch(){return rows;}
API(productCount) carry::Grip* products(int n){size=mn(256,mx(0,n));return &carry::cargo;}
void box(V center,float width,float depth,float height,V color){
 V axes[]={axisX*(width*.5f),axisY*(depth*.5f),axisZ*(height*.5f)};
 for(int i=0;i<3;i++)for(int k=-1;k<=1;k+=2){
  V a=axes[(i+1)%3]*k,b=axes[(i+2)%3],c=center+axes[i]*k;
  surface(c-a-b,c+a-b,c+a+b,color);surface(c-a-b,c+a+b,c-a+b,color);
 }
}
void block(float x,float y,float z,float w,float d,float h,V color){box(pos(x,y,z),w,d,h,color);}
void cart(float d){
 V steel=rgb(0xc3d3d7),blue=rgb(0x1464ae),navy=rgb(0x18384f),rubber=rgb(0x293039);
 for(int k=-1;k<=1;k+=2){
  float x=k*.31f;
  for(int j=-1;j<=1;j+=2){
   V p=pos(x,j*.349f,.104f);
   rod(p-axisX*.033f,p+axisX*.033f,.104f,.104f,rubber,10);
   rod(p+axisX*(k*.034f),p+axisX*(k*.037f),.103f,0,rubber,10);
   rod(p+axisX*(k*.038f),p+axisX*(k*.044f),.049f,.014f,steel,8);
   rod(p,p+axisZ*.15f,.026f,.026f,steel);
  }
  rod(pos(x,-.42f,.207f),pos(x,.43f,.207f),.032f,.032f,steel);
  rod(pos(x,.30f,.207f),pos(x,.36f,.35f),.027f,.027f,steel);
  rod(pos(x,-.3f,.21f),pos(x,-.56f,1.05f),.033f,.033f,steel);
  rod(pos(x,-.42f,.35f),pos(x,-.42f,.86f),.022f,.024f,blue);
  rod(pos(x,.42f,.35f),pos(x,.42f,.86f),.022f,.024f,blue);
  if(d<12)for(int j=-4;j<=4;j++){
   rod(pos(x,.09f*j,.35f),pos(x,.09f*j,.86f),.007f,.007f,steel,4);
   rod(pos(.063f*j,.42f*k,.35f),pos(.063f*j,.42f*k,.86f),.007f,.007f,steel,4);
  }
 }
 for(int j=0;j<4;j++){
  float z=.35f+j*.17f,w=j==3?.034f:.012f;
  for(int k=-1;k<=1;k+=2){
   block(0,k*.42f,z,.66f,w,w,j==3?blue:steel);
   block(k*.31f,0,z,w,.86f,w,j==3?blue:steel);
  }
 }
 block(0,0,.333f,.65f,.86f,.032f,navy);
 rod(pos(-.355f,-.56f,1.05f),pos(.355f,-.56f,1.05f),.041f,.041f,blue,8);
 block(0,.432f,.635f,.31f,.024f,.164f,blue);
 for(int j=0;j<6;j++){
  float t=TAU*j/6;
  V p=pos(0,.45f,.635f),ray=axisX*cos1(t)+axisZ*sin1(t);
  rod(p+ray*.024f,p+ray*.064f,.006f,.011f,rgb(0xffc72b),4);
 }
}
void carrier(float w,float d,float h,bool bag){
 V paper=rgb(0xd39755),tape=rgb(0xf5c47e),ink=rgb(0x58402e);
 block(0,0,-h*.47f,w,d,h*.06f,paper);
 for(int k=-1;k<=1;k+=2){
  block(0,k*d*.5f,0,w,.012f,h,paper);
  block(k*w*.5f,0,0,.012f,d,h,paper);
  block(0,k*d*.523f,-h*.22f,.036f,.005f,h*.54f,tape);
  block(k*.513f*w,0,h*.255f,.009f,.123f,.036f,ink);
  if(bag){
   V a=pos(-.083f,k*d*.5f,h*.49f),b=a+axisX*.166f;
   rod(a,a+axisZ*.119f,.011f,.011f,tape);
   rod(b,b+axisZ*.119f,.011f,.011f,tape);
   rod(a+axisZ*.119f,b+axisZ*.119f,.011f,.011f,tape);
  }
 }
}
void model(Placement &p,float distance){
 const int shape=int(p.shape);
 float w=p.width,d=p.depth,h=p.height;
 V paint=rgb(U(p.pigment)),white=rgb(0xfff3d5),ink=rgb(0x254158),seal=rgb(0xe2b661);
 auto band=[&](float a,float b,float r,float s,V col,int n=10){
  rod(pos(0,0,a*h),pos(0,0,b*h),w*r,w*s,col,n);
 };
 if(shape==20){cart(distance);return;}
 if(shape==21||shape==22){carrier(w,d,h,shape==22);return;}
 if(p.display){
  // One priced sample on a raised tray, resting on the actual shelf.
  V base=origin-axisZ*(h*.5f+.016f);
  box(base,.395f,.321f,.032f,p.focus?rgb(0xffc326):rgb(0x185797));
  box(base-axisY*.168f,.268f,.012f,.071f,p.focus?rgb(0xffdb5f):white);
  if(distance<6)for(int j=-2;j<=2;j++)box(base-axisY*.176f+axisX*(j*.032f),.011f,.005f,.039f,ink);
  if(p.focus){
   V point=origin+axisZ*(h*.5f+.053f+.022f*sin1(T*4));
   rod(point+axisZ*.085f,point,.058f,0,rgb(0xffc526),5);
  }
 }
 if(distance>8){box(origin,w,d,h,paint);return;}
 if(shape==1||shape==2){
  oval(origin,{w*.5f,d*.5f,h*.49f},paint,10);
  V stem=pos(0,0,h*.43f);
  rod(stem,stem+axisZ*.031f,.006f,.003f,rgb(0x795228));
  int n=shape==1?1:7;
  for(int j=0;j<n;j++){
   V dir=axisX*cos1(TAU*j/n)+axisY*sin1(TAU*j/n);
   V a=stem+axisZ*.01f,b=a+dir*(w*.49f)-axisZ*(j?.083f:.014f);
   rod(a,b,.002f,.014f,j?paint*.82f:rgb(0x549342),4);
  }
 }else if(shape==3){
  oval(origin,{.5f*w,.5f*d,.5f*h},paint,12);
  for(int j=-1;j<=1;j++){
   V p=pos(0,j*.052f,h*(.46f-.05f*j*j));
   rod(p-axisX*.034f-axisY*.021f,p+axisX*.034f+axisY*.021f,.012f,.009f,white);
  }
 }else if(shape==4||shape==5||shape>=10){
  float bottom=shape==10?.395f:shape==12?.29f:.5f;
  band(-.5f,.18f,bottom,.5f,paint);
  band(-.5f,-.485f,bottom,0,ink);
  if(shape==5||shape==12){
   band(.18f,.32f,.5f,.23f,paint);band(.32f,.45f,.23f,.21f,paint);
   band(.45f,.5f,.25f,.25f,white);band(.5f,.506f,.25f,0,shape==5?paint:ink);
  }else{
   band(.18f,.46f,.5f,.5f,paint);band(.46f,.5f,.519f,.513f,white);
   band(.5f,.505f,.513f,0,white);
   if(shape==11)band(.505f,.51f,.175f,0,ink);
  }
  band(-.29f,-.24f,.502f,.505f,seal);band(.019f,.095f,.508f,.51f,white);
  V logo=origin-axisY*(w*.513f)-axisZ*(.089f*h);
  rod(logo,logo-axisY*.006f,w*.192f,0,white,8);
 }else{
  box(origin,w,d,h*(shape==6?.72f:1),paint);
  if(shape==6){
   for(int k=-1;k<=1;k+=2){
    V a=pos(-w*.5f,k*d*.5f,h*.36f),b=a+axisX*w,c=pos(-w*.5f,0,h*.5f);
    surface(a,b,c,white);surface(b,c,c+axisX*w,white);
   }
   block(0,0,.505f*h,w,.012f,.013f,paint);
  }
  block(0,-.506f*d,.126f*h,w*.82f,.014f,h*.25f,white);
  block(0,-.516f*d,.12f*h,w*.53f,.019f,h*.054f,ink);
  block(0,-.508f*d,-.213f*h,w*.51f,.009f,h*.136f,seal);
  if(shape==7)for(int k=-1;k<=1;k+=2)block(0,0,k*h*.481f,w*1.06f,d*1.06f,.012f,white);
 }
}
void draw(){
 if(!size)return;
 LocalRig tile;
 for(int i=0;i<size&&count<vertexLimit-52000;i++){
  auto &p=rows[i];V at={p.x,p.y,p.z};
  if(!visible(at,p.shape==20?1.4f:.52f))continue;
  float d=root(dot(at-eye,at-eye));if(d>(p.shape>=20?55:36))continue;
  space(at,-p.yaw,1,d);
  model(p,d);
 }
}
}
