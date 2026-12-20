// A world-anchored, streaming patch for nearby water. Keep the distant
// land pass intact. Cache the static shoreline, never cache wave phase.
namespace tide {
constexpr int D=196;
struct Node{int i,j; U stamp;float edge,z,bed,warp;bool wide;V current;U excluded;};
Node cache[D][D];
struct Point{V p; U color;bool water;float z,bed;Node *bank;};
// A wet/dry edge ends where the bed meets the water plane. In particular
// a dry vertex diagonal to the only wet corner never supplies a height.
void shore(Point a,Point b,Point c){
 if(!a.water&&!b.water&&!c.water)return;
 if(a.water&&b.water&&c.water){tri(a.p,b.p,c.p,a.color,b.color,c.color);return;}
 auto edge=[](Point wet,Point bank){
  // Far from the surveyed river, dry nodes omit the height lookup.
  // A new pour can reach one. Resolve its actual bed only at contact
  // so a bank high in the mountains never gets a side down to sea level.
  if(bank.bank)bank.bed=terrainZ(bank.bank->i,bank.bank->j);
  float d=mx(.012f,wet.z-wet.bed);
  float u=mn(.975f,d/(d+mx(.005f,bank.bed-wet.z)));
  V bankAtWater=bank.p+projectRay({0,0,wet.z-bank.z});
  wet.p=mix(wet.p,bankAtWater,u);
  wet.bed=mix(wet.bed,bank.bed,u);
  return wet;
 };
 Point v[]={a,b,c},out[4],lip[2];int n=0,sides=0;
 for(int i=0,j=2;i<3;j=i++){
  if(v[i].water!=v[j].water)out[n++]=lip[sides++]=v[i].water?edge(v[i],v[j]):edge(v[j],v[i]);
  if(v[i].water)out[n++]=v[i];
 }
 for(int i=2;i<n;i++)tri(out[0].p,out[i-1].p,out[i].p,out[0].color,out[i-1].color,out[i].color);
 // A moving front can end above a newly cut bed. Close only its exposed
 // cross section, down to the same interpolated bed as the shore.
 if(sides==2){
  auto a=lip[0],b=lip[1];
  float u=mx(0,a.z-a.bed),v=mx(0,b.z-b.bed);
  if(mx(u,v)>.035f){
   V low=a.p-projectRay({0,0,u}),foot=b.p-projectRay({0,0,v});
   if(u>0)tri(b.p,a.p,low,b.color,a.color,a.color);
   if(v>0)tri(low,foot,b.p,a.color,b.color,b.color);
  }
 }
}
Point strip[2][D];
int total;
API(waveVertices) int waveVertices(){return total;}
float crest(float x,float y,float edge,float t,float warp){
 // Short waves refract into the beach. Long swells cross in deep water.
 float p=.60f*edge-2.34f*t+.68f*sin1(.22f*x+.092f*y-.5f*t);
 float a=sin1(p),b=.68f*sin1(.174f*x-.35f*y-1.95f*t+warp)
                    +.39f*sin1(.319f*x+.122f*y-1.77f*t-.68f*warp);
 return mix(b,a,sm(-31,-7,edge))+.22f*sin1(.93f*y+.34f*x-3.1f*t)+.18f*sin1(.68f*x-.56f*y-2.97f*t);
}
// Shallow rock outcrops and bent ribbons of eelgrass, attached to
// world positions on the same bathymetric field as the diver.
void garden(){
 LocalRig rig;
 int x0=fl(X/2),y0=fl(Y/2);
 for(int v=y0-10;v<=y0+10;v++)for(int u=x0-10;u<=x0+10;u++){
  U id=seed(u,v);
  if((id&7)>4)continue;
  float x=(u+rand1(id+2))*2,y=(v+rand1(id+3))*2;
  float d=root(sq(x-X)+sq(y-Y));
  if(d>19||count>CAP-55000)continue;
  float depth=waterDepth(x,y);
  if(depth<1.4f)continue;
  V base={x,y,freeSurface(x,y)-depth-.17f};
  if(!visible(base,2.4f))continue;
  float k=sm(19,12,d)*(.55f+.73f*rand1(id+5));
  space(base,rand1(id+6)*TAU,k,d);
  if((id&7)==0){
   oval(origin,{.85f,.64f,.59f},rgb(0x736f63),5);
   if(d<12)oval(pos(.38f,.55f,.1f),{.46f,.48f,.39f},rgb(0x887666),5);
  }else{
   V shade=mix(rgb(0x11624e),rgb(0x78b752),rand1(id+8));
   for(int l=0;l<7;l++){
    float angle=2.4f*l,w=.59f+.66f*rand1(id+10+l);
    V root=pos(.28f*cos1(angle),.28f*sin1(angle),0);
    V sway=axisY*(.15f*sin1(T*.95f+u+v)) + axisX*(.28f*cos1(angle)+.12f);
    V mid=root+axisZ*(w*.54f)+sway*.29f,tip=root+axisZ*w+sway;
    V e=(axisX*sin1(angle)-axisY*cos1(angle))*.057f;
    surface(root-e,root+e,mid+e,shade);surface(root-e,mid+e,mid-e,shade);
    surface(mid-e,mid+e,tip,shade*1.38f);
   }
  }
 }
}
void draw(){
 total=0;
 if(h>=145||count>CAP-75000)return;
 // Include a visible edited shore even when the camera is outside its tile.
 bool fine=runoff::flood::near(X,Y);
 if(runoff::tiles){
  runoff::update();
  for(int j=int(fl(Y-96))>>3;!fine&&j<=(int(fl(Y+96))>>3);j++)
   for(int i=int(fl(X-96))>>3;i<=(int(fl(X+96))>>3);i++){
    int id=runoff::get(i,j);
    if(id>=0&&(runoff::tile[id].wet||runoff::cells[id*64].spill<-runoff::dry)){
     fine=true;break;
    }
   }
 }
 if(!fine&&land(X,Y)>.105f&&wetEdge(X,Y)>150&&!sculpt::nearby(X,Y))return;
 if(h<18)garden();
 static U lastFlow[D][D];
 int start=count;
 float t=params[127]?params[127]:T;
 // One-metre edits can otherwise fall between both wave vertices.

 int step=fine?1:2,dim=fine?D:100;
 int ii=fl(X/step)-dim/2,jj=fl(Y/step)-dim/2;
 float fade=sm(145,16,h);
 // Below one step of packed opacity a patch has no visible contribution.
 if(fade<.025f)return;
 float reach=96;
 while(reach>30&&fade*sm(96,26,reach-4)<.025f)reach-=2;
 float clip=(reach+4)*(reach+4);
 for(int j=0;j<dim;j++)for(int i=0;i<dim;i++){
  int u=i+ii,v=j+jj;
  V offset=gridOffset(u*step,v*step);
  float x=u*step,y=v*step,d2=dot(offset,offset);
  auto &p=strip[j&1][i];
  if(d2>clip){p.water=false;p.p.z=-1e6f;continue;}
  auto &a=cache[U(u+33554432)%D][U(v+33554432)%D];
  U &flowStamp=lastFlow[U(u+33554432)%D][U(v+33554432)%D];
  U bedRev=bedCache::at(x,y);
  bool fresh=a.i!=int(x)||a.j!=int(y)||bedCache::dirty(x,y,a.stamp,bedRev);
  a.stamp=bedRev;
  U excluded=fresh?0:a.excluded;
  U stamp=fine||runoff::reach::count?runoff::stamp(x,y,excluded):0;
  a.excluded=excluded;
  if(fresh||flowStamp!=stamp){
   flowStamp=stamp;
   auto flow=runoff::sample(x,y);
   float soil=fresh||flow.depth<0?land(x,y):0;
   bool wide=fresh?soil<.12f||habitat(x,y).kind==9:a.wide;
   float edge=flow.depth>=0?(flow.depth>.001f?-mx(.5f,flow.depth*3):.8f):bankMeter(x,y,soil);
   int index=runoff::index(int(x),int(y));
   // The solver already owns the bed and level for this metre. Avoid
   // surveying its river and geology again for every wave vertex.
   float z=0;
   if(edge<4){
    z=index>=0&&!strata::cut(x,y)?runoff::cells[index].z+sculpt::offset(x,y):terrainZ(x,y);
    z+=flow.lift;
   }
   float warp=fresh?4.4f*(noise(.025f*x,.025f*y)-.5f):a.warp;
   a={int(x),int(y),bedRev,edge,z,flow.depth>=0?flow.depth:basinDepth(x,y,edge,soil<.12f),warp,wide,{},excluded};
   if(flow.depth>0)a.current=runoff::current(int(x),int(y));
   if(flow.depth>=0){

    if(index>=0){
     auto &node=runoff::cells[index];if(flow.lift>=-.001f)a.z=node.level+runoff::flood::water(x,y);
     if(node.depth<=.001f)a.wide=false;
    }
   }
   if(modified(fl(x),fl(y))&&flow.depth<=.001f){
    float top=runoff::flood::water(x,y);
    if(top>.001f)a.z=elevation(x,y)+top;
    else if(flow.depth<=.001f)a.edge=100;
   }
  }
  p.water=a.edge<0&&d2<96*96;
  if(fine&&!p.water){
   p.bank=a.edge>=4?&a:nullptr;
   p.z=p.bed=a.z;p.p=gridCam(offset,a.z-d2/12742000);p.color=0;
  }else if(a.edge<4&&d2<101*101&&visibleCam(gridCam(offset,a.z),step*3)){
   float f=fade*sm(96,26,root(d2)),edge=a.edge;
   float wave=crest(x,y,edge,t,a.warp);
   float current=root(dot(a.current,a.current));
   if(current>.03f){
    float phase=(a.current.x*x+a.current.y*y)/current;
    wave=mix(wave,sin1(2.24f*(phase-t*current)+a.warp),sm(0,1,current)*.74f);
   }
   float amp=(a.wide?.34f:.088f)*f*(1+.41f*wet);
   float strength=sm(.02f,1.48f,a.bed);
   float z=a.z+f*.034f+amp*strength*(wave+.18f*wave*wave);
   if(edge>0)z-=edge*.17f;
   p.z=z;p.bed=a.z-a.bed;p.p=gridCam(offset,z-d2/12742000);
   float breaker=sm(-18,-4,edge)*sm(.56f,1.12f,wave);
   float spray=sat(breaker*.92f+sm(-2.1f,0,edge+.61f*wave)*.87f);
   float foam=spray*sm(.06f,.7f,noise(.84f*x-.54f*t,.78f*y+.35f*t));
   if(fine&&a.bed>.001f){
    // Transient whitewater on descending reaches and the advancing front.
    foam=mx(foam,.72f*sm(.33f,2.6f,current)*sm(.21f,.76f,noise(x*.93f+t,y*1.35f-.51f*t)));
   }
   if(fine)foam*=sm(.025f,.31f,a.bed);
   float glancing=1-sat(ab(Z-z)/root(.01f+d2+sq(Z-z)));
   float reflect=sq(glancing)*(.67f+.13f*wave);
   // Fade opacity as well as displacement. The old +1-f forced
   // outlying triangles completely opaque at the boundary.
   float alpha=f*sm(0,.085f,a.bed)*sat(.33f+sm(0,11,a.bed)*.44f+reflect+foam);
   V tint=mix(rgb(0x26c1b7),rgb(0x05517d),sm(.4f,11,a.bed))*(1+.104f*wave);
   tint=mix(tint,Z>=z?mix(rgb(0x91c7df),haze,wet):rgb(0x7cd6dc),reflect);
   tint=mix(tint,rgb(0xf2fffb),foam);
   p.color=(pack(tint)&0xffffff)|(U(10+40*alpha)<<24);
  }else p.p.z=-1e6f;
  if(!i||!j)continue;
  Point &b=strip[(j-1)&1][i-1],&c=strip[(j-1)&1][i],&e=strip[j&1][i-1];
  if(!(b.water||c.water||e.water||p.water)||mn(mn(p.p.z,b.p.z),mn(c.p.z,e.p.z))< -99999)continue;
  if(fine){shore(b,c,p);shore(b,p,e);continue;}
  tri(b.p,c.p,p.p,b.color,c.color,p.color);tri(b.p,p.p,e.p,b.color,p.color,e.color);
 }
 total=count-start;
}
}
