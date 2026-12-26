// Query an arbitrary soil point on demand. Wetness is an index of access
// to water, never an additional supply in the hydraulic balance.
namespace orchard {
API(waterReach) float reachable(float x,float y,float z){
 // Visit nearest columns first. Once even a full column at the next
 // radius could not improve the reading, no farther survey is needed.
 constexpr float reach=7.2f;
 float best=0;
 // A water column spans bed to free surface. A deep buried spring or a
 // lake above a cave ceiling should not hydrate the wrong storey.
 auto probe=[&](float u,float v,float d2){
  if(d2>=sq(reach))return;
  float depth=waterDepth(u,v),line=freeSurface(u,v);
  if(runoff::flood::drying){
   float damp=runoff::flood::soilWetness(fl(u+.5f),fl(v+.5f));
   if(damp>0)best=mx(best,damp*sm(2,0,root(d2))*sm(1.6f,.25f,ab(z-terrainZ(u,v))));
  }
  auto column=[&](float low,float high){
   float dz=mx(0,mx(z-high,low-z)),d=root(d2+sq(1.55f*dz*reach/4.4f));
   best=mx(best,sm(reach,.42f,d)*sat((high-low)*10));
  };
  if(depth>.005f)column(line-depth,line);
  if(line>z+1&&best<1){
   float top=strata::flowstone::level(u,v,z);
   if(top>z-2.5f)column(terrainFoot(u,v,mn(z+.5f,top)),top);
  }
 };
 probe(x,y,0);
 for(int r=1;r<=int(reach)&&best<sm(reach,.42f,r);r++){
  for(int j=-r;j<r;j++){
   int d2=r*r+j*j;
   probe(x+r,y+j,d2);probe(x-j,y+r,d2);
   probe(x-r,y-j,d2);probe(x+j,y-r,d2);
  }
 }
 return best;
}
// Everything the ground holds there: what water is within reach of the roots,
// and what the rain left. Rain does not sink far.
API(rootWetness) float moisture(float x,float y,float z){
 const float near=reachable(x,y,z),rain=ground::rained(x,y);
 return rain>near?mx(near,rain*sm(1.8f,.6f,terrainZ(x,y)-z)):near;
}
// Only nearby plots are submitted. Every plant uses ordinary 3D opaque
// geometry, with a separate silhouette for seeds, buds, fruit and stubble.
constexpr int limit=4096; // public/garden.js bedLimit
API(cropCapacity) int cropCapacity(){return limit;}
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
// Whoever already touches a piece, because it fell or was put down against
// them, may always move away from it.
bool rail(double x,double y,float z,float radius,double fromX=1e12,double fromY=0){
 using namespace grove;
 if(!stemCount)return false;
 for(U mask=obstacles[bucket(fl(x/8),fl(y/8))];mask;mask&=mask-1){
  int start=__builtin_ctz(mask)*64;
  for(int j=start;j<mn(stemCount,start+64);j++){
   auto p=stems[j];if(p[8]>4&&p[8]!=6)continue;
   float w=p[6]+ab(p[12]);
   if(z+1.55f<mn(p[2],p[5])-w||z+.05f>mx(p[2],p[5])+w)continue;
   auto off=fractions[j];
   float dx=x-p[0]-off[0],dy=y-p[1]-off[1];
   float a=p[3]-p[0]+off[2]-off[0],b=p[4]-p[1]+off[3]-off[1];
   auto gap=[&](float u,float v){float f=sat((a*u+b*v)/mx(.0001f,a*a+b*b));return sq(u-f*a)+sq(v-f*b);};
   const float now=gap(dx,dy);
   if(now>=sq(w+radius))continue;
   const float was=ab(fromX-x)<40&&ab(fromY-y)<40?gap(dx+float(fromX-x),dy+float(fromY-y)):1e9f;
   if(was>=sq(w+radius)||now<=was)return true;
  }
 }
 return false;
}
// Animals and people walk between the plants of a bed. A plant that grows up
// under somebody does not hold them: from inside a bed every way is open.
bool crop(double x,double y,float width){
 if(!near(x,y))return false;
 for(int i=0;i<limit&&i<plots[0];i++){
  auto p=plots+1+i*8;
  if(p[4]>.12f&&p[6]!=5&&sq(x-p[0])+sq(y-p[1])<sq(.20f+.38f*width))return true;
 }
 return false;
}
bool crop(double x,double y,float width,double fromX,double fromY){
 return crop(x,y,width)&&!crop(fromX,fromY,width);
}
bool seek(double x,double y,float k,double &gx,double &gy,float &hunger,bool inspect){
 if(!near(x,y))return farmland::seek(x,y,k,gx,gy,hunger,inspect);
 float d2=49,*best=nullptr;
 for(int i=0;i<limit&&i<plots[0];i++){
  auto a=plots+1+i*8;
  if(a[4]<.38f||a[6]==5)continue;
  float d=sq(x-a[0])+sq(y-a[1]);
  if(d<d2){best=a;d2=d;}
 }
 if(!best)return farmland::seek(x,y,k,gx,gy,hunger,inspect);
 float d=root(d2),reach=mx(.52f,mn(1.18f,.85f*k));
 float dx=best[0]-x,dy=best[1]-y,z=terrainZ(x,y);
 if(ab(z-best[2])>d*.6f+.35f)return false;
 for(float s=0;s<d;s+=.17f){
  float f=s/d;double a=x+dx*f,b=y+dy*f;
  if(rail(a,b,mix(z,best[2],f),.11f)||modified(fl(a),fl(b)))return false;
 }
 if(inspect){gx=best[0];gy=best[1];return true;}
 if(d<=reach){
  best[4]=-2;hunger=.09f;
 }else{
  gx=x+dx*(1-.74f*reach/d);gy=y+dy*(1-.74f*reach/d);
 }
 return true;
}
// A small layer of loose earth follows the actual ground mesh. Let its
// irregular skirt sink into the field. Harvest removes only this layer.
float seedBed(V at,V p,V dirt,float phase,float g){
 float h=.032f+.018f*g,r=.122f+.087f*g;
 V crown=p+axisZ*h,prev={},edge={};
 for(int i=0;i<=10;i++){
  float b=(i%10)*TAU/10,rad=r*(1+.17f*sin1(phase+3*b)+.1f*cos1(5*b));
  V d=(axisX*cos1(b)+axisY*sin1(b))*rad;
  float slope=groundAt(at.x+d.x,at.y+d.y)-at.z;
  slope=mn(.13f,mx(-.13f,slope));
  V out=p+d+axisZ*(slope-.009f),in=p+d*.52f+axisZ*(.52f*slope+h*(.65f+.16f*cos1(b*3+phase)));
  if(i){
   V tint=dirt*(.91f+.093f*sin1(b*3+phase));
   surface(crown,prev,in,tint);surface(prev,edge,out,tint*.88f);surface(prev,out,in,tint*.9f);
   if(i%3==0)oval(in,{.023f,.014f,.013f},tint*1.14f,4);
  }
  edge=out;prev=in;
 }
 return h;
}
// A folded blade with an arched vein and a darker underside.
void blade(V base,V out,float len,float width,float lift,V color){
 V side=cross(axisZ,out)*width;
 V mid=base+out*(len*.52f)+axisZ*(lift*.62f+len*.16f);
 V tip=base+out*len+axisZ*lift,spine=mid+axisZ*(width*.38f),back=mid-axisZ*(width*.15f);
 for(int j=-1;j<=1;j+=2){
  V edge=mid+side*j;
  V shade=color*(j>0?1.08f:.87f);
  surface(base,edge,spine,shade);surface(spine,edge,tip,shade*1.12f);
  surface(base,back,edge,shade*.67f);surface(back,tip,edge,shade*.74f);
 }
}
// How the page wants a crop shown that has no model here: as the plant of a
// farm field, in a clump of so many stems. public/crops.js holds the list.
struct Form {int field,stems;};
Form forms[64];
API(cropForm) void cropForm(int type,int field,int stems,U seed){
 if(U(type)<64)forms[type]={field>=farmland::Rice&&field<farmland::Kinds?field:0,stems<1?1:stems>7?7:stems};
 if(U(type)<64)grove::seedTint[type]=seed;
}
// Sick and dead leaves take the same tint the garden's own plants do.
void fieldPlant(const Form &form,V at,float phase,float g,V leaf,int issue){
 float dx=at.x-X,dy=at.y-Y,d=root(dx*dx+dy*dy),k=.25f+.8f*g;
 auto &sick=farmland::sickly;
 if(issue){sick=leaf;farmland::sickness=issue==5?.95f:.6f;}
 if(issue==5||issue==1||issue==4)k*=.72f;
 LocalRig rig;
 for(int j=0;j<form.stems;j++){
  float b=phase+j*2.4f,r=j||form.stems>2?.13f:0;
  farmland::plant(form.field,{dx+r*cos1(b),dy+r*sin1(b),at.z-.02f},k*(1-.05f*(j%3)),seed(int(phase*97)+j,form.field),d);
 }
 farmland::sickness=0;
}
// A plant of the garden drawn in plain shapes, for computers whose graphics
// card doesn't draw it. `p` is its foot where the model is, `bed` the soil on it.
void shape(V at,V p,float bed,float phase,float g,int species,int issue,float wet){
 const bool dead=issue==5;
 const Form form=U(species)<64?forms[species]:Form{};
 V leaf=rgb(issue==1?0x9b9779:issue==2?0xbecf45:issue==3?0xb08244:issue==4?0xda9530:dead?0x61402b:0x63b83e);
 if(!dead&&climate::enabled){
  auto c=climate::at(at.y,at.z,wet);
  leaf=mix(leaf,rgb(0xb89043),.65f*(1-c.growth));
  leaf=mix(leaf,rgb(0x99b6b2),issue==6?.84f:.7f*c.frost);
 }
 if(form.field){fieldPlant(form,at,phase,g,leaf,issue);return;}
 // Stable IDs match the garden save format. Use different habits and
 // fruit arrangements as well as colours as the plants mature.
 constexpr float heights[]={.43f,1.03f,1.49f,.48f,.29f,1.65f,.39f,.52f,.61f,.42f,.56f,.37f,.73f,.8f,.53f,.34f,.32f,.37f,1.17f,1.29f,.33f,.71f,.68f,.72f};
 constexpr U colors[]={0xe93a63,0xff4028,0xffce31,0xff8530,0xa5de5a,0xffc332,0x99314b,0xe5ab60,0xfff2ca,0xc882ca,0xc8955e,0xc25a39,0xf33628,0x74419d,0x45954a,0xfd8b23,0x62aa55,0xffd74d,0x95ce45,0x519d3c,0xff374d,0x4161cc,0xfffbeb,0xf64f38};
 unsigned id=unsigned(species)%24;
 float grown=sm(.04f,.46f,g);
 float height=bed+.046f+.03f*grown+g*heights[id];
 V bud=p+axisZ*height+axisX*((dead?.51f:.045f*sin1(T*1.7f+phase))*g);
 if(dead)bud.z=p.z+.26f;
 else if(issue==1||issue==4)bud=bud+axisX*(.17f*g)-axisZ*(height*.32f);
 rod(p,bud,.007f+.021f*grown,.005f+.012f*grown,leaf,5);
 if(h>65){oval(bud,V{.29f,.29f,.24f}*(.24f+.76f*grown),leaf,5);return;}
 int leaves=2+int(6*g);
 for(int j=0;j<leaves;j++){
  float b=j*2.4f+phase;
  V base=bud-(bud-p)*(j*.085f);
  V out={cos1(b),sin1(b),0};
  float length=(.065f+.28f*g+.093f*grown)*(1+.12f*cos1(phase+2*j));
  float lift=(issue==1||issue==4||dead?-.64f:.21f+.095f*sin1(T*1.8f+b))*length;
  float width=length*(id==5||id==7||id==8?.12f:id==4||id==15?.44f:.31f);
  V end=base+out*length+axisZ*lift;
  blade(base,out,length,width,lift,j%2?leaf:leaf*.81f);
  if(grown>.2f)rod(base,end+axisZ*(length*.09f),.009f*grown,.002f,leaf*1.21f,4);
  if(issue==2&&!(j%2))oval(end+axisZ*.065f,{.046f,.042f,.033f},rgb(0x391729),5);
  if(issue==3||issue==4)oval(end+axisZ*.047f,{.085f,.064f,.033f},rgb(issue==3?0x553131:0x754230),5);
 }
 if(dead||g<.55f)return;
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
   for(int n=0;n<5;n++){
    V side=axisX*cos1(n*TAU/5)+axisY*sin1(n*TAU/5);
    blade(fruit+axisZ*(.16f*k),side,.094f*k,.02f*k,-.031f*k,leaf);
   }
  }
 }else if(id>=3&&id<=11&&id!=5){
  V tint=rgb(colors[id]);
  if(id==4){
   for(int j=0;j<9;j++){
    V out=axisX*cos1(2.4f*j)+axisY*sin1(2.4f*j);
    oval(bud+out*(.19f*k)-axisZ*(.017f*j),V{.15f,.15f,.21f}*k,tint*(1-.044f*j),6);
   }
  }else{
   V bulb=p+axisZ*.15f;
   if(id==3)rod(bulb-axisZ*.17f,bulb+axisZ*(.11f*k),.025f,.13f*k,tint,8);
   else oval(bulb,V{.202f,.188f,.17f}*k,tint,8);
   for(int j=0;j<5;j++){
    V out=axisX*cos1(j*2.4f)+axisY*sin1(j*2.4f);
    rod(bulb,bud+out*(.2f*k),.022f,.006f,leaf,4);
   }
  }
 }else if(id==5){
  for(int j=-1;j<=1;j+=2){
   V cob=bud-axisZ*.61f+axisX*(.14f*j);
   rod(cob,cob+(axisZ*.39f+axisX*(.08f*j))*k,.093f*k,.052f*k,rgb(colors[id]),9);
   rod(cob-axisX*(.09f*j),cob+axisZ*(.24f*k),.108f*k,.065f*k,leaf,6);
  }
 }else if(id>=12&&id<=21){
  bool ground=id>=15&&id<=17,berry=id>=20;
  int n=ground?2:berry?9:4;
  for(int j=0;j<n;j++){
   V out=axisX*cos1(2.4f*j)+axisY*sin1(2.4f*j);
   V stem=bud+out*(ground?.39f:berry?.21f:.25f)-axisZ*(height*(.08f+.5f*j/n));
   V fruit=stem-axisZ*(.12f*k);
   if(ground)fruit=p+out*.35f+axisZ*(.09f+.15f*k);
   rod(bud,ground?fruit:stem,.017f,.01f,leaf,4);
   float w=ground?.23f:berry?.064f:id>=18?.037f:id==14?.063f:.113f;
   float l=ground?.205f:berry?.072f:id==12?.13f:.193f;
   V tint=mix(leaf,rgb(colors[id]),k);
   oval(fruit,V{w,w,l}*k,tint,7);
   if(id==15||id==16)for(int u=0;u<8;u++){
    V side=axisX*cos1(u*TAU/8)+axisY*sin1(u*TAU/8);
    oval(fruit+side*(.16f*k),V{.103f,.103f,.205f}*k,tint*(u%2?.82f:1),5);
   }
   oval(fruit+axisZ*(l*k),V{w*.64f,w*.64f,.023f}*k,leaf,5);
  }
 }else{
  V petal=rgb(colors[id]);
  int petals=id==23?6:id==2?16:12;
  for(int j=0;j<petals;j++){
   V out=axisX*cos1(j*TAU/petals)+axisY*sin1(j*TAU/petals);
   blade(bud+out*(.072f*k),out,.34f*k,(id==23?.17f:.084f)*k,(id==23?.17f:j%2?.088f:.05f)*k,petal*(j%2?.86f:1));
  }
  oval(bud,V{.218f,.218f,.15f}*k,rgb(id==22?0xffaf25:0x79412a),7);
 }
}
void draw(){
 if(plots[0]<1)return;
 LocalRig tile;V old=modelTail;modelTail={};
 for(int i=0;i<limit&&i<plots[0]&&count<vertexLimit-35000;i++){
  float *a=plots+1+8*i;
  if(a[4]<0)continue;
  V at={a[0],a[1],groundAt(a[0],a[1])};
  if(!visible(at,2))continue;
  float wet=a[3],g=a[4],phase=a[7];
  int species=int(a[5]),issue=int(a[6]);
  space(at,phase,1,0);
  V p=pos(0,0,0),dirt=mix(rgb(0xc78b53),rgb(0x503129),wet);
  float bed=seedBed(at,p,dirt,phase,g);
  if(g<.04f&&issue!=5){
   grove::seedModel(species,pos(0,0,bed+.006f),axisX,axisY,axisZ,.035f);
   float opening=sm(.004f,.04f,g);
   if(opening>0){
    V start=pos(0,0,bed),end=start+axisZ*(opening*.063f);
    rod(start,end,.007f,.005f,rgb(0x83bd43),5);
    for(int j=-1;j<=1;j+=2)blade(end,axisX*j,.071f*opening,.033f*opening,.018f*opening,rgb(j<0?0x8fcf48:0xacde56));
   }
   continue;
  }
  bool dead=issue==5;
  // public/plants.js has the plants nearby. Farther off a plain shape rises.
  if(greens::live&&gpu){
   const float d=root(sq(at.x-X)+sq(at.y-Y)),k=sm(58,84,d);
   if(k<=0)continue;
   rod(p,p+axisZ*(k*(.1f+.5f*g)),.02f*k,.01f*k,rgb(0x63a03e),4);
   oval(p+axisZ*(k*(.1f+.5f*g)),V{.26f,.26f,.22f}*(k*(.24f+.76f*g)),rgb(dead?0x61402b:0x63a03e),5);
   continue;
  }
  shape(at,p,bed,phase,g,species,issue,wet);
 }
 modelTail=old;
}
// Plants that a game brought (games.plants), ten numbers each: place, size,
// turn, growth, kind as in greens.h, how far it droops and what a float leaves
// out of the place, east and north.
constexpr int guestMost=320;
float guestRows[1+guestMost*10];
API(guestPlants) float* guestPlants(){return guestRows;}
void guests(){
 if(guestRows[0]<1||(greens::live&&gpu))return;
 LocalRig tile;V old=modelTail;modelTail={};
 for(int i=0;i<guestMost&&i<guestRows[0]&&count<vertexLimit-35000;i++){
  const float *a=guestRows+1+10*i;modelTail={a[8],a[9],0};
  // These shapes are broader than the real plants in public/plants.js.
  const V at={a[0],a[1],a[2]};const int kind=int(a[6]);const float size=a[3]*(kind<24?.7f:1),g=a[5];
  if(size<=0||g<=0||!visible(at,2))continue;
  space(at,a[4],1,0);
  const V p=pos(0,0,0);const int from=count,issue=a[7]>.3f?1:0;
  if(kind<24)shape(at,p,0,a[4],g,kind,issue,1);
  else if(kind<30){
   using namespace farmland;
   constexpr int fields[]={Rice,Wheat,Millet,Cabbage,Tea,Lavender};
   fieldPlant({fields[kind-24],1},at,a[4],g,rgb(0x63b83e),issue);
  }else for(int j=0;j<9;j++){ // whatever else, a tuft of leaves
   const float b=a[4]+j*2.4f;blade(p,{cos1(b),sin1(b),0},.3f*g,.05f,.34f*g,rgb(j%2?0x63a03e:0x4f8a35));
  }
  // The shapes have the size of a garden, so the whole plant is scaled at once.
  const V foot=modelCam(p);
  for(int k=from;k<count;k++)verts[k].p=foot+(verts[k].p-foot)*size;
 }
 modelTail=old;
}
}
