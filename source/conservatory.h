// Animal IDs, walkways, residents and pet assignments share one layout.
namespace sanctuary {
B gardens[houses];
API(zooGardens) B* zooGardens(){return gardens;}
// Partition each existing garden without touching the editable deck or
// the old timber addresses. Layout matches park.pen in sanctuary.js.
unsigned short stalls[houses];
API(zooStalls) unsigned short *zooStalls(){return stalls;}
void shelters(int i,V origin,float distance){
 int n=stalls[i];
 if(!n||distance>54)return;
 int cols=1;
 while(cols*cols<n)cols++;
 int rows=(n+cols-1)/cols;
 float w=9.2f/cols,b=9.2f/rows,k=mn(1.f,mn(w,b)*.23f);
 V cedar=rgb(0x994e31),rail=rgb(0xd19b61),trim=rgb(0xf3cb85);
 V roof=rgb(i%3==0?0x227c79:i%3==1?0x98412b:0x356288);
 for(int slot=0;slot<n&&count<CAP-55000;slot++){
  V c=origin+V{(slot%cols+.5f)*w-4.6f,(slot/cols+.5f)*b-4.6f,0};
  if(!visible(c,6*k)||!framewood::solid(c.x,c.y,14.94f))continue;
  const V up={0,0,k};
  float wide=.47f*w,deep=.46f*b;
  // Low front fence with an open gate facing the path.
  for(int sign=-1;sign<=1;sign+=2){
   const V front=c+V{sign*wide,-deep,0},back=c+V{sign*wide,deep,0};
   const V gate=c+V{sign*wide*.41f,-deep,0};
   rod(front,front+up*.57f,.074f*k,.074f*k,cedar,4);
   rod(back,back+up*.57f,.074f*k,.074f*k,cedar,4);
   rod(front+up*.35f,back+up*.35f,.065f*k,.065f*k,rail,4);
   rod(front+up*.35f,gate+up*.35f,.065f*k,.065f*k,rail,4);
   if(distance<24){
    rod(gate,gate+up*.57f,.078f*k,.078f*k,cedar,4);
    rod(gate+up*.56f,gate+up*.65f,.082f*k,.082f*k,trim,4);
   }
  }
  // A shaded, open-front timber sleeping nook behind the grass run.
  const V nest=c+V{0,deep-.79f*k,0};
  rooms::box(nest+V{0,.72f*k,.63f*k},1.08f*k,.07f*k,.63f*k,cedar);
  for(int sign=-1;sign<=1;sign+=2){
   rooms::box(nest+V{sign*k,0,.63f*k},.07f*k,.73f*k,.63f*k,cedar);
   V a=nest+V{0,-.96f*k,1.86f*k},e=a+V{sign*1.32f*k,0,-.69f*k},f={0,1.95f*k,0};
   if(sign>0){surface(a,e,e+f,roof);surface(a,e+f,a+f,roof);}
   else {surface(a,e+f,e,roof);surface(a,a+f,e+f,roof);}
   rod(a,e,.072f*k,.072f*k,trim,4);
   rod(e,e+f,.066f*k,.066f*k,cedar,4);
   if(distance<27)rod(nest+V{sign*k,-.72f*k,0},nest+V{sign*k,-.72f*k,1.34f*k},.091f*k,.091f*k,rail,5);
  }
 }
}
// The planting of zoo house i: three bushes on each side and a small tree.
bool planting(int i,int q,garden::Plant &t){
 const int habitat=gardens[i]&7,s=q<4?-1:1,k=q%4;
 if(habitat==1)return false;
 V p={cx(i)+.5f,cy(i)+.5f,15.012f};
 const int j=k<3?2*k:0;
 U id=i*377+j*12+(s+1);
 V a=p+V{s*(4.32f+.45f*sin1(float(id))),3.75f-j*1.78f,0};
 if(stalls[i])a.x=p.x+5.04f*s;
 float r=stalls[i]?.31f:.38f+.54f*rand1(id);
 if(k==3){a=p+V{4.32f*s,4,.05f};}
 if(!framewood::solid(a.x,a.y,14.94f))return false;
 t={k==3?a+V{-.53f*s,0,2.3f}:a,k==3?.94f:r,k==3?i:j,garden::manor+8*i+q};
 return true;
}
void galleries(){
 if(!open()||sq(X-280)+sq(Y)>sq(470)||h>340)return;
 for(int i=0;i<houses&&count<CAP-49000;i++){
  float x=cx(i)+.5f,y=cy(i)+.5f;
  V p={x,y,15.012f};
  float d=root(dot(p-eye,p-eye));
  if(d>195||!visible(p,13)||framewood::habitatDestroyed(i))continue;
  space(p,0,1,d);
  // The pet directory supplies the same habitat index used for matching.
  constexpr U colors[]={0x7caf4a,0xdeaa62,0x469a84,0x518646,0x309797,0x1b809b,0xc4ded8,0x90b549};
  const int habitat=gardens[i]&7;
  bool marsh=habitat==2||habitat==4,sand=habitat==1;
  V field=rgb(colors[habitat]);
  // Planting rests on the sawn deck. When a plank is taken out
  // its patch disappears with it.
  for(int j=-11;j<11;j++){
   float k=.5f*j;
   if(!framewood::solid(x,y+k+.25f,14.94f))continue;
   float w=5.5f-mx(0,ab(k+.25f)-4)*.72f;
   V a=p+V{-w,k,0},e={2*w,0,0},n={0,.5f,0};
   V col=field*(.93f+.07f*rand1(i*731+j));
   surface(a,a+e,a+e+n,col);surface(a,a+e+n,a+n,col);
  }
  if(d>66)continue;
  shelters(i,p,d);
  for(int s=-1;s<=1;s+=2){
   for(int j=0;j<5;j++){
    U id=i*377+j*12+(s+1);
    V a=p+V{s*(4.32f+.45f*sin1(float(id))),3.75f-j*1.78f,0};
    if(stalls[i])a.x=x+5.04f*s;
    if(!framewood::solid(a.x,a.y,14.94f))continue;
    float r=stalls[i]?.31f:.38f+.54f*rand1(id);
    if(j%2||sand)oval(a,{r,r*.84f,r*.77f},rgb(sand?0xb76d47:0x737165),6);
    else if(garden::gone(garden::manor+8*i+(s>0?4:0)+j/2))continue;
    else if(!(stand::live&&gpu))rooms::shrub(a,r,j);
    if(d<38&&habitat==7&&!(greens::live&&gpu))for(int k=0;k<4;k++){
     V b=a+V{-.62f*s,.17f*k-.28f,.23f+.12f*sin1(k)};
     rod(b-V{0,0,.34f},b,.02f,.014f,rgb(0x55752b),4);
     oval(b,{.115f,.115f,.072f},rgb(k%2?0xffb037:0xfc93ae),5);
    }
    if(d<38&&marsh&&!(greens::live&&gpu))for(int k=0;k<5;k++){
     V b=a+V{.2f*k-.4f,.19f*sin1(k),0};
     rod(b,b+V{.16f*cos1(k),.05f,.64f+.32f*sin1(k*2)},.062f,.017f,rgb(0xb1cb54),4);
    }
   }
   V a=p+V{4.32f*s,4,.05f};
   if(framewood::solid(a.x,a.y,14.94f)&&(sand||!garden::gone(garden::manor+8*i+(s>0?7:3)))){
    V b=a+V{-.53f*s,0,2.3f};
    rod(a,b,.22f,.11f,rgb(0x70432a),7);
    rod(b,b+V{-1.9f*s,0,.44f},.125f,.06f,rgb(0x70432a),6);
    if(!sand)for(int j=0;j<3;j++)rooms::shrub(b+V{.83f*j-.91f,.26f*cos1(j),.47f*sin1(j)},.94f,i+j);
   }
  }
  if(framewood::solid(x,y,14.25f)){
   rod(p+V{0,0,-1},p+V{0,0,-1.7f},.034f,.034f,rgb(0x63382b));
   rooms::lamp(p+V{0,0,-2.03f},.34f);
  }
 }
}
}
