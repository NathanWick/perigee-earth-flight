// Stable shape parameters, independent of the frame, LOD and harvesting.
// Dedicated salts preserve species, rewards and the original site lattice.
namespace variation {
float spread(U id){return .81f+.37f*rand1(id^0x9f26427u);}
float depth(U id){return .86f+.27f*rand1(id^0x742688u);}
int lobes(U id){return 3+hash(id^0xffd42u)%3;}
}
namespace woodland { namespace grounds { int species(float x,float y,U id); } }
// Keep species selection independent of the camera and action pose.
int treeKind(float x,float y,float ht,U id,float soil){
 int planted=woodland::grounds::species(x,y,id);
 if(planted>=0)return planted;
 if(coastReady&&!planet::id&&atoll::near(x,y))return id%5?9:id%2?7:12;
 // A redwood world has its giants, and pines wherever something else asks.
 if(sequoia::owns(id,x,y))return 0;
 if(recipe::kind>=0)return recipe::kind==recipe::Redwoods?0:recipe::kind;
 if(grove::redwood(ht)||grove::giant(ht))return 0;
 Habitat b=habitat(x,y);
 // Patches share the same dominant species. Occasional neighbours
 // follow the local moisture, with willows favouring low banks.
 float chance=rand1(id+19);
 float stand=noise(x*.013f+11,y*.013f-29);
 if(ht>4&&b.kind&&b.w>rand1(id+72)){
  if(b.kind==4)return soil<205&&chance<.19f?10:0;
  if(b.kind==6)return chance<.58f?6:stand>.54f?11:chance<.84f?14:12;
  if(b.kind==8)return chance<.2f?2:stand>.49f?8:12;
  if(b.kind==2&&chance>.36f)return stream(b)<30?13:stand>.5f?12:15;
  if(b.kind==9&&chance>.78f)return 12;
  return b.kind;
 }
 if(ht>=4&&district::earthWeight(x,y)>.5f){
  auto air=district::weatherAt(x,y);
  if(latitudeAt(y)<21&&air.elevation<1750&&air.wet>.54f)
   return (id%7==0)?2:((id%4)==1?13:12);
  if(air.wet<.39f&&air.elevation<1600)return 3;
 }
 if(ht<4)return 10+int((id>>7)%6);
 if(sq(x)+sq(y)>sq(46)&&soil<365){
  if(district::ready&&district::channel(x,y)<28&&chance<.71f)return 13;
  float mixed=sm(.22f,.69f,stand)*.77f+.14f;
  if(chance<mixed*sm(365,175,soil)){
   float patch=noise(.023f*x+83,.023f*y+41)+.17f*(rand1(id+46)-.5f);
   return patch<.23f?15:patch<.44f?10:patch<.74f?12:11;
  }
 }
 return 0;
}
// The centre and radius of a standing trunk at one height above its soil: the
// cone that stand::draw and public/trees.js show, with its lean and root flare.
struct Girdle {float x,y,r;};
Girdle trunkAt(float tx,float ty,float ht,U id,int kind,float h){
 const auto t=stand::trunk(kind,ht);
 const float f=sat((h+.08f*ht)/((t.top+.08f)*ht)),a=stand::turn(id),lean=t.lean*ht*f;
 const float wood=ht*grove::girth(tx,ty,ht),foot=wood*t.low,collar=foot*1.48f;
 return {cos1(a)*lean,sin1(a)*lean,mix(foot,wood*t.high,f)*(1+.3f*sq(sat(1-h/collar)))};
}
U treeBark(int kind){
 if(kind==10||kind==11)return 0xcac6aa;
 return kind==0?0x70432a:kind==-1?0x755137:0x693c25;
}
API(logBark) int logBark(float x,float y,float ht,int lo,int hi){
 U id=U(lo)+(U(hi)<<16);
 if(grove::redwood(ht)||grove::giant(ht))return 0x863f2a;
 return treeBark(ht<4?-1:treeKind(x,y,ht,id,terrainZ(x,y)));
}
float crownWidth(int kind){
 if(kind==1)return .04f; // cactus
 if(kind==3||kind==5||kind==12)return .52f;
 return !kind||kind==10||kind==15?.19f:.31f;
}
V leafBase(int kind,U id){
 if(!kind)return mix(rgb(0x0b4539),rgb(0x639541),rand1(id+61)*.82f);
 if(kind==6)return mix(rgb(0xc52e1b),rgb(0xffc02a),rand1(id+3));
 if(kind==3)return mix(rgb(0x4c5120),rgb(0xb2ac29),rand1(id+6));
 if(kind<10)return mix(rgb(0x1e6937),rgb(0x91bb39),rand1(id+9));
 constexpr U palette[]={0x78a13d,0xb9b64c,0x3e7135,0x668947,0xcf602f,0x456c35};
 return rgb(palette[kind-10])*(.82f+.37f*rand1(id+39));
}
// Leaves of a tree that broke or came down turn brown, each at its own pace.
float pace(U id){return .75f+.5f*rand1(id+611);}
V withering(V leaf,U id,float days){
 return days<=0?leaf:mix(leaf,mix(rgb(0x7d5a33),rgb(0x9a7440),rand1(id+612)),.9f*sm(1.5f,9,days));
}
V treeLeaf(int kind,U id,float x,float y,float z){
 if(walkTrees::baking)return {4096,4096,4096};
 V base=leafBase(kind,id);
 if(climate::enabled&&(kind==6||kind==14))base=mix(base,rgb(0x427835),.78f);
 base=succession::foliage(base,id,x,y,z,succession::Tree,kind);
 return history::quiet()?base:withering(base,id,history::tree(x,y).withered*pace(id));
}
void canopy(int kind,float x,float y,float z,float ht,float d,U site,bool stump,float transition,U id,float turn){
 // The shape may come from a shared model. Colour belongs to the site.
 float k=ht*treeCover(d);
 if(k<.06f)return;
 space({x,y,z},id%23+turn,k,d);
 V bark=rgb(treeBark(kind)),leaf=treeLeaf(kind,site,x,y,z);
 bool palm=kind==9||kind==2||kind==7,flat=kind==3||kind==5||kind==12,cactus=kind==1;
 if(kind==10||kind==15){axisX=axisX*.60f;axisY=axisY*.64f;axisZ=axisZ*1.12f;}
 if(cactus){
  axisZ.z*=.52f;
  V green=rgb(0x578952);
  rod(pos(0,0,-.08f),pos(0,0,1),.031f*k,.021f*k,green);
  for(int j=-1;j<=1;j+=2){
   V a=pos(.11f*j,0,.42f+j*.12f);
   rod(pos(0,0,.34f+j*.12f),a,.023f*k,.021f*k,green);
   rod(a,a+axisZ*.36f,.021f*k,.015f*k,green);
  }
  return;
 }
 float lean=palm?.16f:.04f;
 V top=pos(lean,0,palm?.93f:.68f);
 // One crown in world space. Branches withdraw into this volume before
 // culling. Stagger by tree so a stand never changes detail as a unit.
 float lod=mx(d,h*.59f)/treeScale()*(.88f+rand1(id+57)*.24f);
 float branch=sm(quick?143:224,quick?62:99,lod)*(1-transition);
 float close=sm(265,95,lod);
 if(close<1&&!stump){
  V a=axisX*(.026f*(1-close)),b=axisY*(.026f*(1-close));
  surface(origin-a,origin+a,top,bark);surface(origin-b,origin+b,top,bark);
 }
 float wood=k*grove::girth(x,y,ht);
 // The trunk is measured with its girth already. Only its top follows.
 const bool shaped=grove::shaped;grove::shaped=false;
 const V crest=shaped?grove::shape(top):top;
 if(close>.001f)grove::trunk(pos(0,0,-.08f),crest,wood*.035f*close,wood*.014f*close,bark,d<90?7:4,z,d,stump);
 grove::shaped=shaped;
 // Small horizontal lenticels follow the taper of the original trunk.
 // Clip individual marks at the wound instead of hiding a whole band.
 if((kind==10||kind==11)&&d<36*treeScale()&&!shadowPass){
  auto *m=!walkTrees::baking&&grove::marked?grove::findMark(fl(x),fl(y),false):nullptr;
  V base=pos(0,0,-.08f);
  float kerf=grove::atHeight(x,y)*(stump&&grove::cell(fl(x),fl(y)).chipped?.51f:1.f);
  for(int i=0;i<58;i++){
   float u=.102f+.65f*rand1(id+11*i),a=TAU*rand1(id+11*i+1)+turn;
   V mid=mix(base,crest,u);float height=mid.z-z;
   if((stump&&height>kerf-.024f)||(grove::severed&&height<kerf+.024f))continue;
   float width=.086f+.34f*rand1(id+11*i+2);
   float size=.006f+.016f*rand1(id+11*i+3);
   V col=mix(bark,rgb(0x382d2a),.29f+.54f*rand1(id+11*i+4));
   V prev={};
   for(int j=0;j<5;j++){
    float t=a+width*(j*.5f-1);
    V q=mid+V{cos1(t),sin1(t),0}*(wood*(.035f-.021f*u)+.003f);
    if(j){
     int side=int(t*grove::sides/TAU+grove::sides+.5f)%grove::sides;
     bool cut=false;
     if(m)for(int l=0;l<m->n;l++){
      auto &w=m->marks[l];
      if(ab(w.height-height)<(wood*.0223f>1?grove::wedge(wood*.0223f):.36f)*mx(w.depth[side],w.depth[(side+1)%grove::sides])+.033f)cut=true;
     }
     if(!cut){
      V r={0,0,size*(j==1||j==4?.4f:1)};
      surface(prev-r,q-r,prev+r,col);surface(prev+r,q-r,q+r,col);
     }
    }
    prev=q;
   }
  }
 }
 if(stump||(!walkTrees::baking&&weather::bare(x,y)))return;
 if(palm){
  // Keep the broad fans at distance, fold intermediate fronds away.
  for(int i=0;i<9+int(hash(id+371)%3)-grove::trim*3;i++){
   float frond=i%2?sm(440,170,lod):1;
   if(frond<=0)continue;
   float a=i*2.4f+.33f*rand1(id+809+i);
   V u=axisX*cos1(a)+axisY*sin1(a),v=axisY*cos1(a)-axisX*sin1(a);
   V mid=top+u*.19f+axisZ*(.085f-.009f*i),tip=top+u*(.35f*variation::spread(id))-axisZ*(.01f+.027f*i);
   V color=leaf*(.8f+i*.057f);
   for(int j=-1;j<=1;j+=2){
    V edge=mid+v*(.059f*j*frond)-axisZ*.03f;
    surface(top,edge,mid,color);surface(mid,edge,tip,color*.93f);
   }
  }
  return;
 }
 int n=lod<45?7:5;
 V center=top+axisZ*(.08f-.045f*(1-branch));
 float width=(flat?.56f:.33f)*variation::spread(id),depth=(flat?.205f:.343f)*variation::depth(id);
 if(grove::trim){width*=1-.31f*grove::trim;depth*=1-.32f*grove::trim;}
 // A broken outline, a broad shoulder and a cooler underside. Retain
 // the same asymmetry when the smaller clusters recede into this crown.
 V high=center+axisZ*depth+axisX*.037f,low=center-axisZ*depth,prev={},last={};
 float shoulder=sm(680,136,lod);
 for(int j=0;j<=7;j++){
  int index=j%7;
  float a=index*TAU/7,noise=rand1(id+index);
  V radial=(axisX*cos1(a)+axisY*sin1(a))*(width*(.79f+.23f*noise));
  V p=center+radial-axisZ*(depth*(.13f+.24f*noise)*shoulder);
  V q=mix(p,center+radial*(.63f+.22f*noise)+axisZ*(depth*(.43f+.31f*rand1(id+91+index))),shoulder);
  if(j){
   surface(last,q,high,leaf*(1.04f+.13f*noise));
   if(shoulder>0){surface(prev,p,last,leaf*.92f);surface(last,p,q,leaf);}
   surface(p,prev,low,leaf*.71f);
  }
  prev=p;last=q;
 }
 if(branch<.001f)return;
 for(int i=0;i<6-grove::trim*2;i++){
  float a=i*2.4f,spread=(flat?.393f:.214f)*(.81f+.35f*rand1(id+i+127));
  V p=pos(lean+spread*cos1(a),spread*sin1(a),.67f+.04f*i-(flat?.02f:.13f));
  p=mix(center,p,branch);
  V fork=pos(0,0,.29f+i*.03f);
  V elbow=mix(fork,p,.53f)-axisZ*(.047f*branch);
  rod(fork,elbow,k*.023f*branch,k*.015f*branch,bark,lod<40?8:6,true);
  rod(elbow,p,k*.015f*branch,k*.006f*branch,bark*1.1f,lod<40?7:5,true);
  float twig=sm(83,35,lod);
  if(twig>0){
   V tip=p+(axisX*cos1(a+1.21f)+axisY*sin1(a+1.21f))*(.165f*twig)+axisZ*((.028f+.065f*rand1(id+i+212))*twig);
   rod(elbow,tip,.009f*k*twig,.003f*k*twig,bark,4);
   oval(tip,V{.139f,.125f,flat?.083f:.136f}*twig,mix(leaf,rgb(0xffde79),.094f)*(.91f+.067f*i),6);
  }
  if(kind==13&&lod<90)for(int j=0;j<3;j++){
   V end=p+(axisX*(.13f*cos1(a+j*.5f))+axisY*(.15f*sin1(a+j*.5f))-axisZ*(.23f+rand1(id+i*3+j)*.24f))*sm(90,42,lod);
   surface(p-axisX*.06f,p+axisX*.056f,end,leaf*(.83f+j*.16f));
   surface(p-axisY*.069f,p+axisY*.049f,end,leaf*.95f);
  }
  oval(p,V{.215f,.195f,flat?.119f:.209f}*(branch*(.91f+.18f*rand1(id+i+224))),leaf*(.78f+.083f*i),n);
 }
}
