// Where animals are, for whoever listens for them or reads their tracks.
// Included after nature. These are lookups: none of them wakes an animal,
// starts a herd or changes where one stands.
namespace nature {
double residentAt[12];
// kind, territory, its x and y, how many live there, one of them, where that
// one is now, what it does (-1 when nobody simulates it), rest, size.
double* residence(int t,Site p){
 if(t<0||!zoo::enabled(t)||rules::count(t)<=0||habitatLost(t,p.x,p.y))return nullptr;
 const int n=colonySize(t,p,places[t].id==p.id);
 int left=0;U key=0;
 for(int i=0;i<n;i++){
  const U k=bonds::key(hash(p.id+4117*i),t);
  if(bonds::unavailable(k))continue;
  if(!left++)key=k;
 }
 if(!left)return nullptr;
 const Site at=atHome(t,p);
 const Routine r=route(t,at,T);
 auto &o=minds::find(key);
 const bool known=o.id==key&&o.impacts>=0&&T>=o.stamp&&T-o.stamp<600;
 residentAt[0]=t;residentAt[1]=p.id;residentAt[2]=at.x;residentAt[3]=at.y;residentAt[4]=left;residentAt[5]=key;
 residentAt[6]=known?o.x:r.center.x;residentAt[7]=known?o.y:r.center.y;
 residentAt[8]=known&&T-o.stamp<3?o.action:-1;residentAt[9]=known?o.rest:r.rest;
 residentAt[10]=sizeOf(t);residentAt[11]=r.asleep;
 return residentAt;
}
// Who lives in this 41 m cell, if anyone.
API(wildHome) double* wildHome(int i,int j){
 init();
 Site p;const int t=localSpecies(i,j,X,Y,1e12f,p);
 return t<0?nullptr:residence(t,p);
}
// The named grounds of one kind.
API(wildGround) double* wildGround(int t){
 init();
 return t<0||t>=N||planet::id?nullptr:residence(t,places[t]);
}
// Could it walk here? Open ground, dry, unbuilt and not a town.
API(wildFooting) int wildFooting(float x,float y){
 return !modified(fl(x),fl(y))&&commons::which(x,y)<0&&land(x,y)>.16f&&waterDepth(x,y)<.12f;
}
}
