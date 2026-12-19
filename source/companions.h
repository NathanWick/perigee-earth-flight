void settleRig(int firstSpawn,float x,float y,float k,float bottom){
 if(firstSpawn==count)return;
 float r=mn(.8f,mx(.18f,k*.52f)),floor=groundAt(x,y);
 float base=footing(x,y,bottom+.24f),air=mx(0,bottom-base);
 bool natural=ab(base-floor)<.55f&&!modified(fl(x),fl(y));
 // Use the actual mesh in open terrain. In a cave, on stairs or on a
 // roof, sample the solid interval supporting the body, never the sky.
 if(!natural)floor=base;
 auto support=[&](float u,float v){
  if(natural)return groundAt(x+u/chartEast,y+v)-floor;
  float z=footing(x+u/chartEast,y+v,bottom+.38f)-floor;
  return z>.39f?0.f:mx(-k,z);
 };
 float contact=sm(.68f,.04f,air);
 float gx=(support(r,0)-support(-r,0))*contact/(2*r);
 float gy=(support(0,r)-support(0,-r))*contact/(2*r);
 V vertical=projectRay({0,0,1}),east=projectRay({1,0,0}),north=projectRay({0,1,0});
 V pivot=toCam({x,y,bottom})+projectRay(geographic(modelTail));
 // A single lowest point (e.g. an antler) can leave the whole torso
 // suspended. Find the least lift for a small bounded rotation about the
 // mass centre. Use a sparse set of extreme contacts for the fit, then
 // resolve every vertex of the final rigid transform against the ground.
 V bin[16];for(auto &b:bin)b.z=1e7f;
 float lowX=1e7f,highX=-1e7f,lowY=1e7f,highY=-1e7f;
 for(int j=firstSpawn;j<count;j++){
  V d=verts[j].p-pivot,q={dot(d,east),dot(d,north),dot(d,vertical)};
  verts[j].p=q;
  lowX=mn(lowX,q.x);highX=mx(highX,q.x);lowY=mn(lowY,q.y);highY=mx(highY,q.y);
  int i=int(sat(.5f+q.x/(2.6f*k))*3.999f)+4*int(sat(.5f+q.y/(2.6f*k))*3.999f);
  if(q.z<bin[i].z)bin[i]=q;
 }
 if(contact>.005f){
  float bx=gx,by=gy,vx=gx,vy=gy;
  float cx=.39f*(highX+lowX),cy=.39f*(highY+lowY),best=1e7f;
  for(auto &q:bin)if(q.z<1e6f)q.z-=support(q.x,q.y);
  for(int n=0;n<12;n++){
   float cost=-1e7f;V arm{};
   for(auto q:bin)if(q.z<1e6f){
    float t=-q.z-vx*(q.x-cx)-vy*(q.y-cy);
    if(t>cost){arm=q;cost=t;}
   }
   if(cost<best){best=cost;gx=vx;gy=vy;}
   float speed=.29f/(mx(.15f,k)*(1+n*.62f));
   vx=bx+mx(-.28f,mn(.28f,vx-bx+(arm.x-cx)*speed));
   vy=by+mx(-.28f,mn(.28f,vy-by+(arm.y-cy)*speed));
  }
  float settle=contact*sm(.38f,1.42f,ab(rollBody));
  gx=mix(bx,gx,settle);gy=mix(by,gy,settle);
 }
 V normal=norm({-gx,-gy,1}),u=norm({1,0,gx}),v=cross(normal,u);
 float lift=-1e8f;
 // Expensive interval queries are bounded per nearby non-terrain body.
 float grid[9][9];
 if(!natural&&contact>0)for(int a=0;a<9;a++)for(int b=0;b<9;b++)grid[a][b]=support((a-4)*.36f*k,(b-4)*.36f*k);
 for(int j=firstSpawn;j<count;j++){
  V d=verts[j].p,q=u*d.x+v*d.y+normal*d.z;
  verts[j].p=pivot+projectRay(q);
  float z=0;
  if(contact>0){
   if(natural)z=support(q.x,q.y);
   else{
    float a=mx(0,mn(7.999f,4+q.x/(.36f*k))),b=mx(0,mn(7.999f,4+q.y/(.36f*k)));
    int i=int(a),l=int(b);
    z=mix(mix(grid[i][l],grid[i+1][l],a-i),mix(grid[i][l+1],grid[i+1][l+1],a-i),b-l);
   }
  }
  lift=mx(lift,contact*z-q.z);
 }
 lift+=.002f+floor+air-bottom;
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
  if(fallen){T=0;flail=p[8];strideWeight=p[8]=0;foldBody=mx(.001f,p[11]);rollBody=p[12];feeding=headTurn=0;p[11]=p[12]=0;crowdLOD=sq(X-x)+sq(Y-y)>35*35?2:0;}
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
      float t=sm(.05f,.84f,foldBody)*(1+.065f*flail*j);
      V shoulder=pos(.13f,.055f*j,.03f);
      V elbow=shoulder+axisX*(-.36f*sin1(t*1.535f))+axisY*(j*.36f*cos1(t*1.535f));
      V wrist=elbow+axisX*(.31f*sin1(t*1.53f))+axisY*(j*.31f*cos1(t*1.53f));
      V tip=wrist-axisX*(.55f*sin1(.35f+t*1.20f))+axisY*(j*.55f*cos1(.35f+t*1.20f));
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
   T=time;rollBody=foldBody=flail=0;
  }
  if(spawned&&count>firstSpawn&&nItems<4096){
   items[nItems++]={identity(p),type,x,y,k,a,firstSpawn,count};
  }
  modelTail={};active=nullptr;crowdLOD=0;strideWeight=1;headTurn=feeding=0;
 }
}
}
