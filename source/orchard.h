// Query an arbitrary soil point on demand. Wetness is an index of access
// to water, never an additional supply in the hydraulic balance.
namespace orchard {
API(rootWetness) float moisture(float x,float y,float z){
 float best=0;
 // A water column spans bed to free surface. A deep buried spring or a
 // lake above a cave ceiling should not hydrate the wrong storey.
 auto probe=[&](float u,float v,float d2){
  if(d2>=14.44f)return;
  float depth=waterDepth(u,v),line=freeSurface(u,v);
  auto column=[&](float low,float high){
   float dz=mx(0,mx(z-high,low-z)),d=root(d2+sq(1.55f*dz));
   best=mx(best,sm(3.8f,.42f,d)*sat((high-low)*10));
  };
  if(depth>.005f)column(line-depth,line);
  if(line>z+1&&best<1){
   float top=strata::flowstone::level(u,v,z);
   if(top>z-2.5f)column(terrainFoot(u,v,mn(z+.5f,top)),top);
  }
 };
 probe(x,y,0);
 for(int i=-3;i<=3&&best<1;i++)for(int j=-3;j<=3&&best<1;j++)
  if(i||j)probe(x+i,y+j,i*i+j*j);
 return best;
}
// Only nearby plots are submitted. Every plant uses ordinary 3D opaque
// geometry, with a separate silhouette for seeds, buds, fruit and stubble.
constexpr int limit=256;
float plots[1+limit*8];
API(cropData) float* cropBuffer(){return plots;}
// The client publishes nearby beds. A -2 entry is a consumed plant
// until the next garden sync. Stubble never feeds a second animal.
B beds[128*128];int marked;
void indexBeds(){
 if(!plots[0]&&!marked)return;
 memset(beds,0,sizeof beds);marked=0;
 for(int i=0;i<limit&&i<plots[0];i++){
  auto a=plots+1+i*8;
  if(a[4]<.04f||a[6]==5)continue;
  int x=fl(a[0]/8),y=fl(a[1]/8);
  for(int u=x-1;u<=x+1;u++)for(int v=y-1;v<=y+1;v++)beds[grove::bucket(u,v)]=1;
  marked++;
 }
}
bool near(double x,double y){return marked&&beds[grove::bucket(fl(x/8),fl(y/8))];}
bool rail(double x,double y,float z,float radius){
 using namespace grove;
 if(!stemCount||!occupied[bucket(fl(x/8),fl(y/8))])return false;
 for(int j=0;j<stemCount;j++){
  auto p=stems[j];if(p[8]!=4||p[15]<0)continue;
  float w=p[6]+ab(p[12]);
  if(z+1.55f<mn(p[2],p[5])-w||z+.05f>mx(p[2],p[5])+w)continue;
  float dx=x-p[0],dy=y-p[1],a=p[3]-p[0],b=p[4]-p[1];
  float f=sat((a*dx+b*dy)/mx(.0001f,a*a+b*b));
  if(sq(dx-f*a)+sq(dy-f*b)<sq(w+radius))return true;
 }
 return false;
}
bool obstacle(double x,double y,float z,float width){
 if(!near(x,y))return false;
 if(rail(x,y,z,width*.67f))return true;
 for(int i=0;i<limit&&i<plots[0];i++){
  auto p=plots+1+i*8;
  if(p[4]>.12f&&p[6]!=5&&sq(x-p[0])+sq(y-p[1])<sq(.20f+.38f*width))return true;
 }
 return false;
}
bool seek(double x,double y,float k,double &gx,double &gy,float &hunger){
 if(!near(x,y))return false;
 float d2=49,*best=nullptr;
 for(int i=0;i<limit&&i<plots[0];i++){
  auto a=plots+1+i*8;
  if(a[4]<.38f||a[6]==5)continue;
  float d=sq(x-a[0])+sq(y-a[1]);
  if(d<d2){best=a;d2=d;}
 }
 if(!best)return false;
 float d=root(d2),reach=mx(.52f,mn(1.18f,.85f*k));
 float dx=best[0]-x,dy=best[1]-y,z=terrainZ(x,y);
 if(ab(z-best[2])>d*.6f+.35f)return false;
 for(float s=0;s<d;s+=.17f){
  float f=s/d;double a=x+dx*f,b=y+dy*f;
  if(rail(a,b,mix(z,best[2],f),.11f)||modified(fl(a),fl(b)))return false;
 }
 if(d<=reach){
  best[4]=-2;hunger=.09f;
 }else{
  gx=x+dx*(1-.74f*reach/d);gy=y+dy*(1-.74f*reach/d);
 }
 return true;
}
void draw(){
 if(plots[0]<1)return;
 LocalRig tile;V old=modelTail;modelTail={};
 for(int i=0;i<limit&&i<plots[0]&&count<CAP-35000;i++){
  float *a=plots+1+8*i;
  V at={a[0],a[1],a[2]};
  if(!visible(at,2))continue;
  float wet=a[3],g=a[4],phase=a[7];
  int species=int(a[5]),issue=int(a[6]);
  space(at,phase,1,0);
  V p=pos(0,0,0),dirt=mix(rgb(0xc78b53),rgb(0x503129),wet);
  oval(p,{.57f,.57f,.108f},dirt,8);
  if(g<0){for(int j=-1;j<=1;j++)rod(pos(j*.15f,0,.07f),pos(j*.14f,0,.2f),.021f,.013f,rgb(0xc59a51),4);continue;}
  if(g<.04f&&issue!=5){oval(pos(0,0,.102f),{.084f,.071f,.049f},rgb(0xffdf92),6);continue;}
  bool dead=issue==5;
  V leaf=rgb(issue==1?0x9b9779:issue==2?0xbecf45:issue==3?0xb08244:issue==4?0xda9530:dead?0x61402b:0x63b83e);
  float height=.14f+g*(species==2?1.49f:species==0?.43f:1.03f);
  V bud=p+axisZ*height+axisX*((dead?.51f:.045f*sin1(T*1.7f+phase))*g);
  if(dead)bud.z=p.z+.26f;
  else if(issue==1||issue==4)bud=bud+axisX*(.17f*g)-axisZ*(height*.32f);
  rod(p,bud,.034f,.021f,leaf,5);
  if(h>65){oval(bud,{.29f,.29f,.24f},leaf,5);continue;}
  int leaves=2+int(6*g);
  for(int j=0;j<leaves;j++){
   float b=j*2.4f+phase;
   V base=bud-(bud-p)*(j*.085f);
   V end=base+V{cos1(b),sin1(b),issue==1||issue==4||dead?-.72f:.18f}*(.11f+.31f*g);
   rod(base,end,.017f,.048f,leaf,4);
   oval(end,V{.14f,.1f,.058f}*(.53f+.68f*g),j%2?leaf:leaf*.81f,5);
   if(issue==2&&!(j%2))oval(end+axisZ*.065f,{.046f,.042f,.033f},rgb(0x391729),5);
   if(issue==3||issue==4)oval(end+axisZ*.047f,{.085f,.064f,.033f},rgb(issue==3?0x553131:0x754230),5);
  }
  if(dead||g<.55f)continue;
  float k=sm(.54f,1,g);
  if(species==0){
   oval(pos(0,0,.18f),V{.234f,.234f,.195f}*k,rgb(0xe93a63),8);
   oval(pos(0,0,.129f),V{.205f,.205f,.129f}*k,rgb(0xffeed4),7);
  }else if(species==1){
   for(int j=0;j<4;j++){
    float b=j*2.4f;
    V fruit=bud+V{cos1(b),sin1(b),-.67f-j*.42f}*.225f;
    rod(bud,fruit,.018f,.013f,leaf,5);
    oval(fruit,V{.146f,.146f,.153f}*k,mix(rgb(0xaad342),rgb(0xff4028),k),8);
    oval(fruit+axisZ*(.13f*k),V{.084f,.084f,.034f}*k,leaf,5);
   }
  }else{
   for(int j=0;j<10;j++)oval(bud+V{cos1(j*TAU/10),sin1(j*TAU/10),.04f}*(.258f*k),V{.136f,.136f,.12f}*k,rgb(j%2?0xffb921:0xffdf31),6);
   oval(bud,V{.218f,.218f,.15f}*k,rgb(0x79412a),7);
  }
 }
 modelTail=old;
}
}
