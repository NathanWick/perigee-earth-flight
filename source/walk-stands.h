namespace walkTrees {
// Called at renderer initialization, outside all draw passes. Generate the
// meshes in a ten-metre local frame with no terrain or journal dependencies.
API(enableWalkTrees) int enableWalkingModels(){
 if(!used){
  float x=X,y=Y,height=h;
  X=Y=h=0;baking=true;
  for(int k=0;k<groups;k++){
   int start=used;
   species=k/variants;
   pineModel(0,0,10,hash(k+357),0);
   length[k]=used-start;
  }
  baking=false;X=x;Y=y;h=height;
 }
 enabled=true;viewChanged=true;
 return used;
}

int selected=-1;
void begin(){
 size=0;selected=-1;
 collecting=enabled&&(cachedGrove||!gpu)&&grounded();
}
bool add(Fir t,U id,float z,float d,float cover){
 if(!collecting||size>=capacity||grove::gone(t.x,t.y)||grove::active(t.x,t.y))return false;
 if(grove::marked&&grove::cutLayers(t.x,t.y))return false;
 if(regions::cover(t.x,t.y)==2||succession::snag(id,t.x,t.y)||weather::bare(t.x,t.y))return false;
 if(cover<=.002f||modified(fl(t.x),fl(t.y))||(hollows::near(t.x,t.y)&&rockCover(t.x,t.y)<=0))return true;
 int kind=treeKind(t.x,t.y,t.h,id,z);
 V leaf=treeLeaf(kind,id,t.x,t.y,z);
 if(!kind){
  winter::ornaments(t.x,t.y,z,t.h,id,d);
  leaf=mix(leaf,rgb(0xe4f5ff),.29f*winterCover(t.x,t.y,z));
 }
 if(d<610)z=mix(z,groundAt(t.x,t.y),sm(610,395,d));
 float girth=grove::girth(t.x,t.y,t.h);
 if(!kind&&d<58)contact(t.x,t.y,.0493f*t.h*girth,.0408f*t.h*girth,d,z,rgb(0x35351b));
 // Only the stand's natural outer visibility envelope changes its size.
 // No distance tiers or frame-budget-dependent shape choice.
 int group=kind*variants+int(hash(id+583)%variants);
 entries[size++]={{{t.x,t.y,z},t.h*root(cover),leaf*(1.f/255),rand1(id+10)*TAU,
                   variation::spread(id),girth,fog(root(d*d+sq(z-Z))),0},group};
 return true;
}
// A whole model can be rejected only behind a continuous edge of the
// actual terrain mesh. Test every vertex across the projected width of
// its bounds. Skip the inner holes and never use a cut-away surface.
bool behindRidge(const Site &s){
 V rel=(s.base-eye)-cameraTail;
 bool east=ab(rel.x)>ab(rel.y);
 float along=east?rel.x:rel.y,across=east?rel.y:rel.x;
 float d=ab(along),r=s.height*1.14f+1;
 if(d<48+r||chartEast!=1||N<18)return false;
 V origin=(eye-terrainOrigin)+cameraTail;
 float high=rel.z+1.32f*s.height+1;
 float top=high/(high>0?d-r:d+r);
 for(int l=firstRing;l<=7;l++){
  V c=corner[l];
  float step=c.z;
  if(step<=0||step*(N-5)>d-r)break;
  int row=along>0?2*N-3:3;
  float at=(east?c.x-origin.x:c.y-origin.y)+row*step;
  float reach=ab(at);
  if(reach<12||reach>=d-r)continue;
  if(reach<150&&(strata::active||hollows::near(X,Y)))continue;
  float mid=(east?origin.y-c.y:origin.x-c.x)+across*reach/d;
  float span=r*(1+ab(across)/d)*reach/(d-r);
  int from=fl((mid-span)/step),to=fl((mid+span)/step)+1;
  if(from<0||to>2*N)continue;
  bool hidden=true;
  for(int i=from;i<=to;i++){
   V p=east?lattice[l][i][row]:lattice[l][row][i];
   if(p.z-Z<=top*reach+1){hidden=false;break;}
  }
  if(hidden)return true;
 }
 return false;
}
// The retained list surrounds the player. Re-cull against the current
// view each frame, including turns that do not rebuild the tree batch.
API(walkVisible) int visibleCount(){
 memset(totals,0,sizeof totals);selected=-1;
 if(!enabled||!grounded()||!gpu)return 0;
 int n=0;
 static int list[capacity];
 for(int k=0;k<size;k++){
  auto &e=entries[k];
  V p=e.site.base;float r=e.site.height;
  V q=toCam({p.x,p.y,p.z+.5f*r});
  if(!visibleCam(q,r*mx(1,chartEast))||behindRidge(e.site))continue;
  list[n++]=k;totals[e.group]++;
 }
 int at=0;
 for(int k=0;k<groups;k++){cursor[k]=at;at+=totals[k];}
 for(int k=0;k<n;k++){
  auto &e=entries[list[k]];
  int i=cursor[e.group]++;
  Site &v=visibleSites[i];v=e.site;
  if(interaction::kind==1&&interaction::x==v.base.x&&interaction::y==v.base.y)selected=i;
  v.base=geographic((v.base-eye)-cameraTail);
 }
 return n;
}
API(walkSelected) int selection(){return selected;}
}
API(walkHaze) V* walkHaze(){return &haze;}
