// Animal IDs, walkways, residents and pet assignments share one layout.
namespace sanctuary {
void galleries(){
 if(!open()||sq(X-280)+sq(Y)>sq(470)||h>340)return;
 for(int i=0;i<houses&&count<CAP-49000;i++){
  float x=cx(i)+.5f,y=cy(i)+.5f;
  V p={x,y,15.012f};
  float d=root(dot(p-eye,p-eye));
  if(d>195||!visible(p,13))continue;
  space(p,0,1,d);
  bool marsh=i==3||i==10||i==17||i==22||i==24||i==31||i==45||i==52;
  bool sand=i==2||i==4||i==18||i==32;
  V field=rgb(marsh?0x309797:sand?0xdeaa62:i%3?0x6eaa48:0x90b549);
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
  for(int s=-1;s<=1;s+=2){
   for(int j=0;j<5;j++){
    U id=i*377+j*12+(s+1);
    V a=p+V{s*(4.32f+.45f*sin1(float(id))),3.75f-j*1.78f,0};
    if(!framewood::solid(a.x,a.y,14.94f))continue;
    float r=.38f+.54f*rand1(id);
    if(j%2||sand)oval(a,{r,r*.84f,r*.77f},rgb(sand?0xb76d47:0x737165),6);
    else rooms::shrub(a,r,j);
    if(d<38&&marsh)for(int k=0;k<5;k++){
     V b=a+V{.2f*k-.4f,.19f*sin1(k),0};
     rod(b,b+V{.16f*cos1(k),.05f,.64f+.32f*sin1(k*2)},.062f,.017f,rgb(0xb1cb54),4);
    }
   }
   V a=p+V{4.32f*s,4,.05f};
   if(framewood::solid(a.x,a.y,14.94f)){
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
