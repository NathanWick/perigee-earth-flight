namespace bonds {
void draw(){
 for(int i=0;i<nPets;i++){
  float *p=pets[i];p[15]=0;
  if(p[10]==-2)continue;
  float x=p[3],y=p[4],a=p[5],k=p[6],phase=p[7];
  bool fallen=p[10]==-5;
  if(sq(X-x)+sq(Y-y)>(fallen||extended?155*155:110*110))continue;
  if(fallen&&(!visible({x,y,p[13]+.6f*k},k*3+2)||count>CAP-120000))continue;
  int type=p[2];
  bool spawned=p[10]==-4;
  int firstSpawn=count;
  if(spawned){
   bool aquatic=type==12||type==24||(type>=27&&type<=58)||type==77;
   float center=p[13]+(aquatic?diveLevel(x,y,k,phase):1.f);
   if(!visible({x,y,center},4*k+2)||unavailable(identity(p)))continue;
  }
  bool follower=!fallen&&!identity(p)&&p[10]!=-3;
  if(follower){
   // Reserve geometry for the environment, wild animals and weather.
   if(count>CAP-195000)continue;
   float d2=sq(X-x)+sq(Y-y);
   // Conservative group rejection before generating a rig. Large or flying
   // creatures still use their individual, elevation-aware frustum checks.
   if(params[145]!=1&&d2>100&&ab(front.z)<.25f&&ab(right.z)<.01f){
    float dx=x-X,dy=y-Y,side=ab(right.x*dx+right.y*dy);
    float height=ab(elevation(x,y)-Z)+12*k+12;
    if(side>aspect*(front.x*dx+front.y*dy+height*ab(front.z))+height*ab(right.z)+12*k+4)continue;
   }
   float near=params[144]==2?4:6,far=params[144]==2?8:12;
   crowdLOD=d2>far*far||p[10]>=0||count>515000?2:d2>near*near?1:0;
   if(params[145]==2)crowdLOD=0;
  }
  // The resident has no collar, owner, adoption ray or combat handle.
  if(p[10]==-3){
   if(!visible({x,y,p[13]+1.1f},3.4f))continue;
   crowdLOD=sq(X-x)+sq(Y-y)>sq(25)?1:0;
   if(sq(X-x)+sq(Y-y)<sq(22)&&Z>14.5f&&visible({x,y,p[13]+.45f},.65f)){
    if(type<27)seen|=1u<<type;else zoo::logbook[type/32]|=1u<<(type%32);
   }
  }
  LocalRig tile;modelTail={tails[i][0],tails[i][1],0};active=p;
  float coatGround=p[14]==-1?p[13]:terrainZ(x,y);
  strideWeight=p[8];feeding=sat(p[11]);headTurn=mx(-.25f,mn(.25f,p[12]));
  float time=T;
  if(fallen){T=0;foldBody=mx(.001f,p[11]);rollBody=p[12];feeding=headTurn=0;p[11]=p[12]=0;crowdLOD=sq(X-x)+sq(Y-y)>35*35?2:0;}
  if(type>=27)zoo::show(type,x,y,a,phase,k,0);
  else if(type<10||type==26)beast(type,x,y,a,k,phase,0);
  else if(type==12)dolphin(x,y,a,phase,0);
  else if(type==24){
   space({x,y,ground(x,y)+diveLevel(x,y,1,phase)},a,k,0);
   oval(origin,{.41f,.069f,.102f},rgb(0xf77554),6);
   rod(origin,pos(.42f,0,0),.105f,.035f,rgb(0x627872),5);
   face(pos(-.32f,0,0),pos(-.59f,0,.17f),pos(-.59f,0,-.17f),pack(rgb(0x844133)));
   band(origin,pos(.38f,0,0),.112f,k,.55f);
  }else if(type==10||type==11||(type>=21&&type<=23)){
   float z=ground(x,y)+1.55f+.2f*sin1(phase*1.7f);
   if(type==10||type==11){
    space({x,y,z},a,k,0);
    bool tiny=type==11;
    V c=rgb(tiny?0xff7f35:0x392d21);
    oval(origin,{.36f,.084f,.085f},c,5);
    for(int j=-1;j<=1;j+=2){
     V tip=pos(-.19f,j*1.16f,sin1(T*(tiny?18:5))*.66f),mid=pos(.3f,j*.5f,.11f);
     face(pos(.24f,0,0),pos(-.34f,0,0),mid,pack(c));
     face(mid,pos(-.34f,0,0),tip,pack(c*1.33f));
    }
    band(origin,pos(.38f,0,0),.105f*k,k,.64f);
   }else migration::wings(x,y,z,a,k,sin1(T*(type==23?17:8)),type,0);
  }else migration::creature(type,x,y,a,k,phase,p[8],0);

  if(count>firstSpawn)coat(firstSpawn,type,x,y,coatGround,a,k);
  if(fallen){
   // Translate the rotated rig as a unit onto its support plane. Preserve
   // joint lengths even for arbitrary catalogued animal shapes.
   V vertical=projectRay({0,0,1});float low=1e8f;
   for(int j=firstSpawn;j<count;j++)low=mn(low,dot(verts[j].p,vertical));
   float lift=p[13]-eye.z-cameraTail.z-low+.009f;
   for(int j=firstSpawn;j<count;j++)verts[j].p=verts[j].p+vertical*lift;
   T=time;rollBody=foldBody=0;
  }
  if(spawned&&count>firstSpawn&&nItems<4096){
   items[nItems++]={identity(p),type,x,y,k,a,firstSpawn,count};
  }
  modelTail={};active=nullptr;crowdLOD=0;strideWeight=1;headTurn=feeding=0;
 }
}
}
