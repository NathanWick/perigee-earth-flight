// Portable products use world depth and the same lighting as timber.
namespace portable {
float rows[128][10],task[5];
int used;
// Number 15 is a whole bush, see `Pulled` in stand.h.
constexpr int Shrub=15;
void shrub(const float *row);
API(portableData) float* portableRows(){return rows[0];}
API(portableCount) float* setPortableCount(int n){used=mn(128,n);return task;}
// Both the hand rig and the table use this geometry and the same materials.
void shape(int kind,bool bird,bool horns,float rock=1,U look=0,bool round=false){
  V bark=rgb(0x94582f),bone=rgb(0xffdc98),strap=rgb(0x443024),gold=rgb(0xf19636);
  auto stick=[&](V a,V b,float width,V col){rod(a,b,width,width*.89f,col,8);};
  if(kind==1){
   stick(pos(-.33f,0,.03f),pos(.33f,0,.03f),.031f,bark);
   stick(pos(.09f,0,.03f),pos(.22f,.093f,.05f),.018f,bark);
  }else if(kind==2&&rock>1){
   // The rock from the hillside at its own size, shape and colour. Those of
   // the small scatter have a lesser stone beside them.
   const float size=rock*.182f,years=ages::since(0),damp=years>0?1-dryland(X,Y):0;
   const float wide=size*(round?.85f:.76f),tall=size*(round?.47f:.57f);
   if(boulders::hand(pos(0,0,.12f*size),wide,tall,look,years,damp))
    {if(!round)boulders::hand(pos(.87f*size,0,.05f*size),wide*.45f,tall*.45f,look+9,years,damp);return;}
   const int level=gpu?2:1;
   boulders::draw(pos(0,0,.12f*size),wide,tall,boulders::shapeOf(look),boulders::dress(look,0,years,damp),level);
   if(!round)boulders::draw(pos(.87f*size,0,.05f*size),wide*.45f,tall*.45f,boulders::shapeOf(look+9),boulders::dress(look+9,0,years,damp),level-1);
  }else if(kind==2){
   if(!boulders::hand(pos(0,0,.045f),.145f,.12f,8,0,0))oval(pos(0,0,.074f),{.126f,.15f,.091f},rgb(0x777e8e),6);
  }else if(kind==3||kind==9){
   V low=pos(0,0,.017f);
   rod(low,low+axisZ*.035f,.17f,.224f,strap,14);
   rod(low+axisZ*.036f,low+axisZ*.042f,.214f,.214f,bone,14);
   for(int j=-1;j<=1;j++){
    V center=pos(.01f*j,j*.083f,.083f);
    oval(center,{.137f,.054f,.036f},kind==3?bark:gold,9);
    for(int a=-1;a<=1;a++)stick(center+axisX*(a*.049f)-axisY*.03f+axisZ*.031f,center+axisX*(a*.049f+.02f)+axisY*.03f+axisZ*.031f,.005f,strap);
   }
  }else if(kind==4){
   for(int j=-1;j<=1;j++){
    V a=pos(-.147f,j*.022f,.017f),b=pos(.16f,j*.099f,.04f);
    oval(b,{.119f,.043f,.017f},j?rgb(0x215951):bone,7);
    stick(a,b+axisX*.087f,.007f,bone);
   }
  }else if(kind==5){
   rod(pos(0,-.132f,.082f),pos(0,.132f,.082f),.08f,.08f,bark,12);
   for(int j=-1;j<=1;j++)rod(pos(0,.082f*j,.082f),pos(0,.098f*j,.082f),.086f,.086f,strap,12);
  }else if(kind==6){
   for(int j=-1;j<=1;j++){
    V bend=pos(0,.118f*j,.047f);
    stick(pos(-.14f,.048f*j,.048f),bend,.043f,bone);
    rod(bend,pos(.14f,.114f*j,.11f),.038f,.006f,bone,8);
   }
  }else if(kind==7||kind==8){
   float h=kind==8?.8f:.16f;
   if(kind==8){
    stick(pos(0,0,0),pos(0,0,h),.031f,bark);
    for(int j=0;j<3;j++)stick(pos(0,0,h-.25f+.032f*j),pos(0,0,h-.223f+.032f*j),.043f,j==1?gold:strap);
   }
   V coat=bird?rgb(0x196350):rgb(0xa36b46);
   oval(pos(0,0,h),{.164f,.154f,.161f},coat,10);
   oval(pos(.145f,0,h-.034f),{.125f,.092f,bird?.037f:.074f},bird?gold:bone,9);
   if(!bird)oval(pos(.242f,0,h-.014f),{.047f,.062f,.04f},strap,8);
   for(int j=-1;j<=1;j++){
    oval(pos(.097f,j*.115f,h+.017f),{.025f,.024f,.027f},strap,8);
    if(!bird)rod(pos(0,j*.082f,h+.085f),pos(-.065f,j*.169f,h+.226f),.068f,.012f,coat,8);
    if(horns)rod(pos(0,j*.069f,h+.119f),pos(.035f,j*.143f,h+.37f),.036f,.005f,bone,7);
   }
  }else if(kind>=11&&kind<=14){
   // Lashed implements rest on their sides. Use the same bark and
   // release ties as the upright trophy.
   stick(pos(-.34f,0,.045f),pos(.31f,0,.045f),.028f,bark);
   if(kind==11){
    oval(pos(.21f,.064f,.067f),{.1f,.135f,.058f},rgb(0x596474),8);
    rod(pos(.21f,.137f,.065f),pos(.21f,.233f,.065f),.074f,.022f,rgb(0xa6b6c7),6);
   }else if(kind==12){
    for(int j=-2;j<=2;j++){
     V tip=pos(.385f-.028f*j*j,.104f*j,.064f);
     rod(pos(.14f,0,.045f),tip,.019f,.044f,j%2?rgb(0x267d80):bone,7);
     stick(pos(.14f,0,.075f),tip+axisZ*.035f,.008f,strap);
    }
   }else if(kind==13){
    for(int j=-1;j<=1;j++)
     rod(pos(.2f,0,.072f),pos(.39f,.19f*j,.071f),.044f,.006f,bone,8);
   }else{
    oval(pos(.22f,0,.098f),{.142f,.111f,.094f},rgb(0xbb7036),9);
    for(int j=-1;j<=1;j+=2)stick(pos(.21f,.084f*j,.13f),pos(.21f,0,.195f),.016f,strap);
   }
   for(int j=0;j<3;j++)stick(pos(.076f+j*.028f,0,.049f),pos(.1f+j*.028f,0,.049f),.04f,j==1?gold:strap);
  }else if(kind==10){
   oval(pos(0,0,.099f),{.077f,.074f,.1f},bone,11);
   oval(pos(.069f,.014f,.132f),{.009f,.018f,.016f},bark,7);
  }
 }
void draw(){
 for(int i=0;i<used&&count<vertexLimit-7000;i++){
  auto p=rows[i];int kind=p[3];
  if(!visible({p[0],p[1],p[2]+.25f},kind==2?1+.2f*ab(p[5]):kind==Shrub?1+p[5]:1))continue;
  int start=count;
  if(kind==Shrub){shrub(p);if(int(p[6])&2)interaction::add(start,count);continue;}
  LocalRig tile;modelTail={p[7],p[8],0};
  space({p[0],p[1],p[2]},p[4],1,0);
  boulders::chosen=p[6]>=2;
  shape(kind,int(p[6])&1,p[9],kind==2?ab(p[5]):1,__builtin_bit_cast(U,p[9]),p[5]<0);
  boulders::chosen=false;
  if(p[6]>=2)interaction::add(start,count);
 }
}
}
