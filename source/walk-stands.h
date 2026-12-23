namespace walkTrees {
// Called at renderer initialization, outside all draw passes. Generate the
// meshes in a ten-metre local frame with no terrain or journal dependencies.
API(enableWalkTrees) int enableWalkingModels(){
 if(!used){
  float x=X,y=Y,height=h;
  X=Y=h=0;baking=true;
  for(int k=0;k<groups;k++){
   int start=used;
   reduced=k>=families;
   species=(k%families)/variants;
   pineModel(0,0,10,hash(k%families+357),0);
   length[k]=used-start;
  }
  reduced=baking=false;X=x;Y=y;h=height;
 }
 enabled=true;viewChanged=true;
 return used;
}

int selected=-1;
// Range is measured to the standing tree, including ground relief. An
// observer beside the crown is as close as one beside the base. Looking
// around changes the frustum, never the amount of detail at a given site.
float distance2(V base,float height){
 V v=geographic((base-eye)-cameraTail);
 return sq(v.x)+sq(v.y)+sq(mx(0,mx(v.z,-v.z-height)));
}
constexpr float band=4,outer=200;
float range;
int tier(int group,float radius,float d2){
 int variant=group%families;
 return variant+(d2>sq(radius+(group<families?band:-band))?families:0);
}
// Preserve both handoffs across retained-batch refreshes. The history
// lasts one rebuild, keyed by actual plots rather than visible indices.
struct Previous {V base;int group,next;};
Previous prior[capacity];
int buckets[4096];
int bucket(V p){return seed(fl(p.x),fl(p.y))&4095;}
void begin(){
 collecting=personal()&&(cachedGrove||!gpu);
 if(collecting){
  range=mx(.90f,mn(1.25f,root(root(treeScale()))));
  memset(buckets,0,sizeof buckets);
  for(int i=0;i<size;i++){
   auto &e=entries[i];
   if(grovePart::part>=0&&e.part!=grovePart::part)continue;
   auto &head=buckets[bucket(e.site.base)];
   prior[i]={e.site.base,e.group,head};head=i+1;
  }
 }
 // Trees of the other parts stay in the list until their own refresh.
 int kept=0;
 if(collecting&&grovePart::part>=0)
  for(int i=0;i<size;i++)if(entries[i].part!=grovePart::part)entries[kept++]=entries[i];
 size=kept;selected=-1;++stamp;
}
bool add(Fir t,U id,float z,float d,float cover){
 if(!collecting||d>outer||size>=capacity)return false;
 V base={t.x,t.y,z};
 float d2=distance2(base,t.h);
 // Same thresholds on both renderers. Stable variation spreads changes
 // across a stand. The detail control stretches distance, not population.
 float radius=(76+20*rand1(id^0xb58a3u))*range;
 // Spread the less frequent handoff into the retained canopy across
 // several grove refreshes, even for a vertical climb over level ground.
 float end=radius+(32+28*rand1(id^0x73a27u))*range;
 if(d2>sq(end+band))return false;
 int old=-1;
 for(int i=buckets[bucket(base)];i;i=prior[i-1].next){
  auto &p=prior[i-1];
  if(p.base.x==t.x&&p.base.y==t.y){old=p.group;break;}
 }
 if(d2>sq(end+(old>=0?band:-band)))return false;
 if(grove::gone(t.x,t.y)||grove::active(t.x,t.y))return false;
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
 int group=kind*variants+int(hash(id+583)%variants);
 if(old>=families||(old<0&&d2>sq(radius)))group+=families;
 group=tier(group,radius,d2);
 entries[size++]={{{t.x,t.y,z},t.h*root(cover),leaf*(1.f/255),rand1(id+10)*TAU,
                   variation::spread(id),girth,fog(root(d*d+sq(z-Z))),0},group,radius,grovePart::part};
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
 if(!personal()||!gpu)return 0;
 int n=0;
 static int list[capacity];
 for(int k=0;k<size;k++){
  auto &e=entries[k];
  V p=e.site.base;float r=e.site.height;
  e.group=tier(e.group,e.radius,distance2(p,r));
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
