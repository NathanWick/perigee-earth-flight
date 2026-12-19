namespace woodland {
bool builtOver(float x,float y){
 using namespace grove;
 if(!occupied[bucket(fl(x*.125f),fl(y*.125f))]||ab(x-X)>218||ab(y-Y)>218)return false;
 for(int k=0;k<stemCount;k++){
  auto p=stems[k];if(p[8]!=4)continue;
  float u=x-p[0],v=y-p[1];
  if(ab(u)>23||ab(v)>23)continue;
  float a=p[3]-p[0],b=p[4]-p[1],f=sat((a*u+b*v)/mx(.001f,a*a+b*b));
  if(sq(u-a*f)+sq(v-b*f)<sq(p[6]+.52f))return true;
 }
 return false;
}
// Beyond individual twigs keep an opaque trunk and two interlocking
// crowns. The same shape casts onto the ground at all detail settings.
void distant(Fir t,U id,float z,float d){
 // Keep each silhouette through descent. Scatter its fade band by
 // plot, well above the approach and the transition to branches.
 float depth=mx(d,h*.55f);
 float stagger=.77f+.23f*rand1(id+74);
 float size=sm(570,302,d/(stagger*rangeScale))*sm(1650,580,h/stagger);
 if(size<=0)return;
 float w=t.h*size,a=rand1(id+42)*TAU;
 LocalRig rig;
 V o={t.x-modelTile.x,t.y-modelTile.y,z-.18f},top=o+V{0,0,w};
 int kind=treeKind(t.x,t.y,t.h,id,z);
 bool broad=kind!=0;
 V shade=treeLeaf(kind,id);
 fade=fog(root(d*d+sq(z-Z)));
 if(kind==10||kind==15)top.z+=w*.10f;
 if(!shadowPass&&depth<146)rod(o,o+V{0,0,w*.61f},w*.021f,w*.013f,rgb(treeBark(kind)),depth<68?9:6,true);
 const int sides=depth<85*stagger?8:depth<155*stagger?6:3;
 int layers=depth<154*stagger?2:1;
 for(int k=0;k<layers;k++){
  float h0=broad?.56f:.26f;
  V tip=top-V{0,0,w*(k?.21f:0)},bottom=o+V{0,0,w*(h0+(k||layers==1?0:.22f))};
  float r=w*(kind==10||kind==15?.19f:broad?.31f:.19f)*(k||layers==1?1:.84f);
  V prev={};
  for(int j=0;j<=sides;j++){
   float b=a+TAU*(j%sides)/sides+1.8f*k;
   V q=bottom+V{r*cos1(b),r*sin1(b),.055f*w*rand1(id+(j%sides))};
   if(j){
    V col=shade*(k?.88f:1.14f);
    if(!k&&j%3==1)col=mix(col,rgb(0xe2effc),.58f*winterCover(t.x,t.y));
    surface(prev,q,tip,col);
    if(depth<105)face(q,prev,bottom-V{0,0,.09f*w},tint(shade*.65f,.07f));
   }
   prev=q;
  }
 }
}
void draw(){
 if(h>1650)return;
 const float radius=shadowPass?89:mn(570,570*rangeScale);
 int start=count;
 const int budget=quick?92000:compact?147000:235000;
 // Expanding rings keep near interactive trees ahead of skyline detail.
 int cx=fl(X/spacing),cy=fl(Y/spacing);
 auto drawOne=[&](int i,int j){
  float u=(i+.5f)*spacing-X,v=(j+.5f)*spacing-Y;
  if(u*u+v*v>sq(radius+3))return;
  if(!shadowPass&&u*front.x+v*front.y< -34-guard-ab(front.z)*(h+36))return;
  Plot *e=at(i,j);if(!e)return;
  auto t=e->tree;
  float d=root(sq(t.x-X)+sq(t.y-Y));
  if(d>radius)return;
  float z=terrainZ(t.x,t.y);
  if(!shadowPass&&!visible({t.x,t.y,z+t.h*.5f},t.h*.85f))return;
  if(grove::active(t.x,t.y))return;
  if(grove::gone(t.x,t.y)){
   if(d<80)pine(t.x,t.y,t.h,e->id,z);
   return;
  }
  float detail=(quick?29:compact?40:54)*(.88f+.25f*rand1(e->id+31));
  if(!shadowPass&&mx(d,h*.62f)<detail)pineModel(t.x,t.y,t.h,e->id,z);
  else {
   if(!shadowPass&&d<380)z=mix(z,groundAt(t.x,t.y),sm(380,210,d));
   distant(t,e->id,z,d);
  }
 };
 for(int r=0;r<=radius/spacing+1;r++){
  if(!shadowPass&&r>7&&(count-start>budget||count>CAP-160000))break;
  for(int x=-r;x<=r;x++){
   drawOne(cx+x,cy-r);
   if(r)drawOne(cx+x,cy+r);
  }
  for(int y=1-r;y<r;y++){drawOne(cx-r,cy+y);drawOne(cx+r,cy+y);}
 }
}
// A broken rock face and a sloping, lichen or snow covered cap.
void stone(V o,float size,U id,float snow){
 V base=mix(rgb(0x505868),rgb(0x9f856a),rand1(id+9));
 V top=mix(base*1.23f,rgb(0xeaf5ff),snow);
 V peak=o+V{.12f,-.07f,.64f}*size,last={},rim={};
 for(int j=0;j<=6;j++){
  int i=j%6;float angle=i*TAU/6+id%17;
  V v=V{cos1(angle),.81f*sin1(angle),0}*(size*(.73f+.3f*rand1(id+i)));
  V foot=o+v-V{0,0,.29f*size};
  V high=o+v*(.64f+.2f*rand1(id+27+i))+V{0,0,size*(.27f+.28f*rand1(id+61+i))};
  if(j){
   surface(last,foot,high,base*.75f);surface(last,high,rim,base);
   surface(rim,high,peak,top);
  }
  last=foot;rim=high;
 }
}
void fern(V o,float size,U id,V color){
 for(int i=0;i<8;i++){
  float a=i*2.4f+id%71;
  V dir={cos1(a),sin1(a),0},side={dir.y,-dir.x,0};
  float l=size*(.48f+.43f*rand1(id+17+i));
  V mid=o+dir*(.36f*l)+V{0,0,.73f*l},tip=o+dir*l+V{0,0,.54f*l};
  V k=color*(.81f+.36f*rand1(id+i));
  if(fade<.006f&&l>.25f){
   // Pairs of separate leaflets taper along a curved frond.
   V low=o;
   for(int j=1;j<=6;j++){
    float t=j/6.f;
    V p=o+dir*(l*t)+V{0,0,l*t*(2.13f-1.59f*t)};
    for(int s=-1;s<=1;s+=2){
     V leaf=mix(low,p,.62f)+side*(s*l*(.18f-.098f*t))+dir*(l*.08f);
     surface(low,p,leaf,k*(.76f+.55f*t));
    }
    low=p;
   }
   continue;
  }
  for(int j=-1;j<=1;j+=2){
   V edge=mid+side*(j*.14f*l)-V{0,0,.093f*l};
   surface(o,edge,mid,k*.82f);surface(mid,edge,tip,k*1.25f);
  }
 }
}
// Scenery and tools share site eligibility and stable grid addresses.
// A site survives camera movement, changes of detail level and journal replay.
U brushStamp=1;
struct Site {int x,y,layer;};
Site cleared[131072];
int siteIndex(int i,int j,int layer){
 int k=hash(seed(i,j)^U(layer))&131071;
 while(cleared[k].layer&&(cleared[k].x!=i||cleared[k].y!=j||cleared[k].layer!=layer+1))k=(k+1)&131071;
 return k;
}
API(clearBrush) void clearBrush(){for(auto& s:cleared)s.layer=0;stored=false;++brushStamp;}
API(harvestBrush) void harvestBrush(int i,int j,int layer){
 if(layer!=0&&layer!=1)return;
 cleared[siteIndex(i,j,layer)]={i,j,layer+1};
 stored=false;++brushStamp;
}
struct Patch {U id;float x,y,z,size;bool rock;};
bool patchAt(int x,int y,int layer,Patch& out,float range,float cx,float cy,bool draw){
 if(cleared[siteIndex(x,y,layer)].layer)return false;
 if(layer){
  U id=seed(x,y);float a=(x+rand1(id))*9,b=(y+rand1(id+1))*9;
  if(sq(a-cx)+sq(b-cy)>sq(range)||tracks::hit(a,b)||shoreDistance(a,b)<1||modified(fl(a),fl(b))||a*a+b*b<510)return false;
  float z=elevation(a,b);
  if((draw&&!visible({a,b,z},2))||sculpt::offset(a,b)<-.06f||(hollows::near(a,b)&&rockCover(a,b)<=0))return false;
  float k=sm(.04f,.25f,land(a,b))*(.25f+1.3f*sq(rand1(id+3)));
  out={id,a,b,z,k,!(id%7<3&&z<325&&waterDepth(a,b)==0)};
  return k>=.005f;
 }
  U id=hash(seed(x,y)^0x735389u);
  float a=(x+rand1(id+1))*3,b=(y+rand1(id+2))*3;

  if(sq(a-cx)+sq(b-cy)>sq(range)||!site(a,b)||tracks::hit(a,b)||modified(fl(a),fl(b))||builtOver(a,b))return false;
  float z=terrainZ(a,b);
  if((draw&&!visible({a,b,z},1.8f))||z>395||land(a,b)<.48f||waterDepth(a,b)>.01f||strata::cut(a,b))return false;
  auto bio=habitat(a,b);
  if(bio.w>.5f&&(bio.kind==4||stream(bio)<1))return false;
  float grove=cover(a,b),patch=noise(a*.16f,b*.16f);
  float slope=ab(terrainZ(a+.9f,b)-terrainZ(a-.9f,b))+ab(terrainZ(a,b+.9f)-terrainZ(a,b-.9f));
  bool rock=rand1(id+9)<.045f+.24f*sm(.32f,1.3f,slope);
  if(!rock&&(rand1(id+8)>.95f*grove+.33f*patch-.09f||dryland(a,b)>.56f))return false;

 out={id,a,b,z,.36f+.82f*rand1(id+3),rock};
 return true;
}
float nearbyBrush[1+64*8];
API(brushNear) float* brushNear(float x,float y){
 int n=0;
 for(int layer=0;layer<2;layer++){
  int step=layer?9:3;
  for(int j=fl((y-5)/step);j<=fl((y+5)/step);j++)for(int i=fl((x-5)/step);i<=fl((x+5)/step);i++){
   Patch p;
   if(!patchAt(i,j,layer,p,5,x,y,false))continue;
   float* v=nearbyBrush+1+8*n++;
   v[0]=i;v[1]=j;v[2]=layer;v[3]=p.x;v[4]=p.y;v[5]=groundAt(p.x,p.y);v[6]=p.size;v[7]=p.rock;
  }
 }
 nearbyBrush[0]=n;
 return nearbyBrush;
}
void floor(){
 if(h>42)return;
 LocalRig rig;
 int first=count,r=quick?13:18;
 int cx=fl(X/3),cy=fl(Y/3);
 for(int y=cy-r;y<=cy+r;y++)for(int x=cx-r;x<=cx+r;x++){
  Patch site;
  if(!patchAt(x,y,0,site,r*3,X,Y,true))continue;
  U id=site.id;float a=site.x,b=site.y,d=root(sq(a-X)+sq(b-Y));bool rock=site.rock;
  if(count-first>(quick?25000:54000)||count>CAP-110000)return;
  float size=site.size*sm(r*3,r*1.85f,d)*sm(42,19,h);
  if(size<.06f)continue;
  float snow=winterCover(a,b);
  space({a,b,groundAt(a,b)-size*.07f},id%100,1,d);
  if(rock){
   stone(origin,size,id,snow);
   stone(origin+axisX*(size*.87f),size*.45f,id+9,snow);
  }else if(id%3==0||size<.54f){
   fern(origin,size,id,mix(rgb(0x70a93b),rgb(0x28614c),snow));
  }else{
   V leaf=mix(rgb(0x195743),rgb(0x93ba35),rand1(id+38)*(.98f-snow*.63f));
   for(int i=0;i<4;i++){
    V p=pos(.32f*size*cos1(2.4f*i),.32f*size*sin1(2.4f*i),size*(.26f+.075f*i));
    oval(p,{size*.39f,size*.37f,size*.33f},leaf*(.8f+.16f*i),d<15?6:5);
    if(d<18)for(int j=0;j<11;j++){
     float a=j*2.4f+i,dx=cos1(a),dy=sin1(a);
     V u=V{dx,dy,.42f+rand1(id+51+j)}*size;
     V h=V{-dy,dx,0}*(.077f*size);
     V b=p+u*.23f,t=b+u*.18f;
     V q=mix(b,t,.54f)+V{0,0,.042f*size};
     V tint=leaf*(1.14f+.64f*rand1(id+j));
     surface(b,q+h,t,tint*.9f);surface(b,t,q-h,tint);
    }
    if(snow>.43f)oval(p+axisZ*(.24f*size),{.33f*size,.3f*size,.12f*size},rgb(0xd9ecff),d<17?6:4);
    if(d<14&&id%4==1)for(int j=0;j<3;j++)
     oval(p+axisX*(.34f*size)+axisY*(.06f*j)+axisZ*(.11f*size),{.049f,.046f,.055f},rgb(0xe34229),3);
   }
  }
 }
}
}

// The arc tool sweeps across real tree and understory sites, including
// sites between two rendered frames. Never search the whole forest.
namespace woodland {
float beamSites[1+768*8];
API(beamNear) float* beamNear(float x,float y,int festive){
 using namespace grove;
 constexpr int range=29;
 int n=0;
 auto add=[&](int type,int i,int j,float a,float b,float z,float h,float r){
  if(n>=768)return;
  auto v=beamSites+1+8*n++;
  v[0]=type;v[1]=i;v[2]=j;v[3]=a;v[4]=b;v[5]=z;v[6]=h;v[7]=r;
 };
 auto tree=[&](Fir p,U id){
  int i=fl(p.x),j=fl(p.y);
  if(sq(p.x-x)+sq(p.y-y)>range*range||gone(p.x,p.y)||modified(i,j))return;
  auto bio=habitat(p.x,p.y);
  if(p.h>4&&bio.kind==1&&bio.w>rand1(id+72))return;
  add(0,i,j,p.x,p.y,groundAt(p.x,p.y),p.h,mx(.11f,mn(.48f,p.h*.025f)));
 };
 for(auto &t:perches)if(t.p.h&&ab(T-t.time)<1)tree(t.p,t.id);
 if(festive){tree({-6.18f,11.8f,7.42f},12);tree({6.18f,11.8f,7.42f},24);}
 int id=0;for(auto p:trees)tree(p,hash(id++*991));
 for(int i=fl((x-range)/19);i<=fl((x+range)/19);i++)
 for(int j=fl((y-range)/19);j<=fl((y+range)/19);j++){
  Fir t;if(firAt(i,j,t))tree(t,seed(i,j));
 }
 visit(x,y,range,[&](Fir p,U k){tree(p,k);return false;});
 if(total)for(int j=fl(y)-range;j<=fl(y)+range;j++)for(int i=fl(x)-range;i<=fl(x)+range;i++){
  auto &s=cell(i,j);if(!s.used||s.removed)continue;
  float a=s.radius?s.cx:i+.5f,b=s.radius?s.cy:j+.5f;
  add(1,i,j,a,b,groundAt(a,b),atHeight(a,b),s.radius?s.radius:.21f);
 }
 for(int layer=0;layer<=1;layer++){
  int step=layer?9:3;
  for(int j=fl((y-range)/step);j<=fl((y+range)/step);j++)
  for(int i=fl((x-range)/step);i<=fl((x+range)/step);i++){
   Patch p;
   if(!patchAt(i,j,layer,p,range,x,y,false)||p.size<.05f)continue;
   add((p.rock?2:4)+layer,i,j,p.x,p.y,groundAt(p.x,p.y),p.size*(p.rock?.65f:1.05f),p.size*(p.rock?.85f:.71f));
  }
 }
 beamSites[0]=n;
 return beamSites;
}
}
