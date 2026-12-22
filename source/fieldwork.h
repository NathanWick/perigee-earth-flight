// Read-only world queries, inside namespace nature. The scratch result is
// separate from the field guide, the combat list and the render parameters.
float waypoint[3];
API(fieldPoint) float* fieldPoint(){return waypoint;}
API(wildRange) int wildRange(int t,float x,float y){
 if(!zoo::enabled(t))return 0;
 init();
 float best=1e20f;
 auto consider=[&](Site p){
  float d=sq(x-p.x)+sq(y-p.y);
  if(d>=best||modified(fl(p.x),fl(p.y))||habitatLost(t,p.x,p.y)||!suitable(t,p.x,p.y))return;
  int n=groupSize(t,p.id);
  for(int i=0;i<n;i++){
   U id=bonds::key(hash(p.id+4117*i),t);
   auto &memory=minds::find(id);
   if(bonds::unavailable(id)||(memory.id==id&&memory.impacts<0))continue;
   bool claimed=false;
   for(int j=0;j<bonds::nPets&&bonds::identity(bonds::pets[j]);j++)
    if(bonds::identity(bonds::pets[j])==id){claimed=true;break;}
   if(claimed)continue;
   best=d;waypoint[0]=p.x;waypoint[1]=p.y;waypoint[2]=region(p.x,p.y);break;
  }
 };
 consider(places[t]);
 if(t==1)consider({-11.1f,5.7f,45121});
 int a=fl(x/41),b=fl(y/41);
 // Use the same territory selector beyond the active render radius.
 for(int i=a-9;i<=a+9;i++)for(int j=b-9;j<=b+9;j++){
  Site p;
  if(localSpecies(i,j,x,y,mn(best,360*360),p)==t)consider(p);
 }
 return best<1e20f;
}
// Wet channel interiors only. Exclude the ocean, lagoon, dry blend
// margins and individual water cells covered by player construction.
API(freshWater) int freshWater(float x,float y){
 auto flow=runoff::sample(x,y);
 if(flow.depth>=0&&flow.depth<.1f)return 0;
 Habitat b=habitat(x,y);
 if(district::channel(x,y)<-.55f&&!modified(fl(x),fl(y))&&land(x,y)>.6f)return 1;
 if(b.kind==9||b.w<.94f||stream(b)>-.55f||modified(fl(x),fl(y))||land(x,y)<.6f)return 0;
 return b.kind;
}
API(nearestWater) int nearestWater(float x,float y,int basin){
 float best=1e20f;
 int found=0;
 auto test=[&](float u,float v){
  float d=sq(u-x)+sq(v-y);
  if(d>=best)return;
  int area=freshWater(u,v);
  if(!area||(basin&&area!=basin))return;
  found=area;best=d;waypoint[0]=u;waypoint[1]=v;waypoint[2]=area;
 };
 test(x,y);
 if(!best)return found;
 // Scan the channel corridors in their own coordinate systems. A
 // narrow river far from the player cannot slip between radial probes.
 constexpr int channels[]={1,2,4,7,8};
 for(int i:channels){
  if(basin&&i!=basin)continue;
  float u=east[i],v=north[i];
  int width=i==2?176:i==7?72:104,span=i==7?80:1240;
  if(sq(mx(0,ab(x-u)-width))+sq(mx(0,ab(y-v)-span))>=best)continue;
  for(int j=-span;j<=span;j+=8){
   if(sq(y-v-j)>=best)continue;
   for(int k=-width;k<=width;k+=8)test(u+k+.5f,v+j+.5f);
  }
 }
 if(!found)return 0;
 // Refine within the curve of the bank. Aim inside water rather than
 // at a dry point with an assumed radius around it.
 for(int pass=0;pass<2;pass++){
  float u=waypoint[0],v=waypoint[1],step=pass?.5f:2.f;
  for(int j=-12;j<=12;j++)for(int i=-12;i<=12;i++)test(u+i*step,v+j*step);
 }
 return found;
}
