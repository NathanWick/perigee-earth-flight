void settleRig(int firstSpawn,float x,float y,float k,float bottom){
   // Fit a rigid local frame to the rendered terrain, then resolve the
   // deepest contact over the actual mesh. Work camera-relative for precision.
   float r=mn(.8f,mx(.18f,k*.52f)),floor=groundAt(x,y);
   bool natural=ab(footing(x,y,bottom+.24f)-floor)<.55f&&!modified(fl(x),fl(y));
   float air=natural?mx(0,bottom-footing(x,y,bottom+.24f)):0;
   float contact=natural?sm(.68f,.04f,air):0;
   float gx=(groundAt(x+r,y)-groundAt(x-r,y))*contact/(2*r*chartEast);
   float gy=(groundAt(x,y+r)-groundAt(x,y-r))*contact/(2*r);
   V normal=norm({-gx,-gy,1}),east=norm({1,0,gx}),north=cross(normal,east);
   V vertical=projectRay({0,0,1}),pivot=toCam({x,y,bottom});
   float lift=-1e8f;
   for(int j=firstSpawn;j<count;j++){
    V &v=verts[j].p,d=v-pivot;
    V q=east*dot(d,projectRay({1,0,0}))+north*dot(d,projectRay({0,1,0}))+normal*dot(d,vertical);
    v=pivot+projectRay(q);
    float height=natural?groundAt(x+q.x/chartEast,y+q.y)-floor:0;
    lift=mx(lift,height-q.z);
   }
   lift+=.006f+(natural?floor+air-bottom:0);
   for(int j=firstSpawn;j<count;j++)verts[j].p=verts[j].p+vertical*lift;
}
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
   float z=ground(x,y)+(fallen?.18f:1.55f+.2f*sin1(phase*1.7f));
   if(type==10||type==11){
    space({x,y,z},a,k,0);
    bool tiny=type==11;
    V c=rgb(tiny?0xff7f35:0x392d21);
    oval(origin,{.36f,.084f,.085f},c,5);
    for(int j=-1;j<=1;j+=2){
     if(fallen){
      // Fold the humerus back, then hinge the primaries alongside the
      // torso. An extended vertical wing must not prop up a resting bird.
      float t=sm(.05f,.84f,foldBody);
      V shoulder=pos(.13f,.055f*j,.03f);
      V elbow=shoulder+axisX*(-.36f*sin1(t*1.43f))+axisY*(j*.36f*cos1(t*1.43f));
      V wrist=elbow+axisX*(.31f*sin1(t*1.45f))+axisY*(j*.31f*cos1(t*1.45f));
      V tip=wrist-axisX*(.55f*sin1(.35f+t*1.12f))+axisY*(j*.55f*cos1(.35f+t*1.12f));
      rod(shoulder,elbow,k*.072f,k*.061f,c);rod(elbow,wrist,k*.064f,k*.048f,c);
      for(int i=0;i<5;i++){
       V feather=mix(wrist,elbow,.12f*i);
       rod(feather,mix(tip,elbow,.11f*i)+axisZ*((i-2)*.025f),k*.049f,.005f,c*(.73f+.06f*i),4);
      }
      continue;
     }
     V tip=pos(-.19f,j*1.16f,sin1(T*(tiny?18:5))*.66f),mid=pos(.3f,j*.5f,.11f);
     face(pos(.24f,0,0),pos(-.34f,0,0),mid,pack(c));
     face(mid,pos(-.34f,0,0),tip,pack(c*1.33f));
    }
    if(fallen&&!tiny){
     oval(pos(.29f,0,.04f),{.12f,.10f,.106f},rgb(0xefe4cc),6);
     rod(pos(.38f,0,.04f),pos(.46f,0,.01f),.05f*k,0,rgb(0xffbf43),5);
    }
    band(origin,pos(.38f,0,0),.105f*k,k,.64f);
   }else migration::wings(x,y,z,a,k,sin1(T*(type==23?17:8)),type,0);
  }else migration::creature(type,x,y,a,k,phase,p[8],0);

  if(count>firstSpawn)coat(firstSpawn,type,x,y,coatGround,a,k);
  if(fallen){
   settleRig(firstSpawn,x,y,k,p[13]);
   T=time;rollBody=foldBody=0;
  }
  if(spawned&&count>firstSpawn&&nItems<4096){
   items[nItems++]={identity(p),type,x,y,k,a,firstSpawn,count};
  }
  modelTail={};active=nullptr;crowdLOD=0;strideWeight=1;headTurn=feeding=0;
 }
}
}
