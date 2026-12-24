// Legacy members exist only while replaying older timber operations.
// Live stock uses the oriented parts in framework.h.
namespace joinery {
struct Member{int x,y,z,len,axis,mat,profile;bool removed;};
constexpr int maxParts=49152;
Member stock[maxParts];
int total,townEnd;
U mask[MAXCOL];
constexpr U colors[]={0x70432a,0x693c25,0xcac6aa,0x755137};
U bit(int z){return U(z+1)<32?1u<<(z+1):0;}
bool built(Column *c,int z){return c&&bool(mask[c-columns]&bit(z));}
void reset(){total=townEnd=0;memset(mask,0,sizeof mask);}
bool structural(int m){
 int k=matOf(m);
 return k==2||k==3||k==4||k==5||k==9||k==10;
}
int run(int x,int y,int z,int axis,int m){
 int n=1;
 for(;n<18;n++){
  int h=z+(axis==2?n:0);
  auto *c=lookup(x+(axis==0?n:0),y+(axis==1?n:0));
  if(!bit(h)||!c||built(c,h)||c->get(h)!=m)break;
 }
 return n;
}
void make(int x,int y,int z,int n,int axis,int m,int profile){
 if(total>=maxParts)return;
 stock[total++]={x,y,z,n,axis,m,profile,false};
 for(int j=0;j<n;j++){
  auto c=lookup(x+(axis==0?j:0),y+(axis==1?j:0));
  mask[c-columns]|=bit(z+(axis==2?j:0));
 }
}
void assemble(int start,int end){
 // Each pass scans west to east and south to north. The order is part
 // of the world format, independent of renderer visibility or camera.
 int left=1000,right=-1000,south=1000,north=-1000;
 for(int i=start;i<end;i++){
  auto &c=columns[i];left=mn(left,c.x);right=mx(right,c.x);
  south=mn(south,c.y);north=mx(north,c.y);
 }
 for(int pass=0;pass<2;pass++)for(int y=south;y<=north;y++)for(int x=left;x<=right;x++){
  auto *c=lookup(x,y);
  if(!c||c-columns<start||c-columns>=end)continue;
  for(int z=mx(-1,c->lo);z<c->hi&&z<=30;z++){
   int m=c->get(z);
   if(!structural(m)||built(c,z))continue;
   int up=run(x,y,z,2,m);
   if(!pass){
    // Take out the uprights first so that rails terminate at a post.
    if(up>=3&&!formOf(m)&&(m==3||m==10||x>200||up>=5)&&
     !(x>200&&(z==9||z==14)))make(x,y,z,up,2,m,1);
    continue;
   }
   int a=run(x,y,z,0,m),b=run(x,y,z,1,m);
   int axis=b>a,span=mx(a,b);
   if(up>span&&up>=2){make(x,y,z,up,2,m,1);continue;}
   bool floor=z<=0||(x>200&&(z==9||z==14||z==15||y< -76))||a>=3&&b>=3;
   int profile=formOf(m)>=4?3:floor||formOf(m)||m==10?2:0;
   make(x,y,z,span,axis,m,profile);
  }
 }
}
bool intact(const Member &t){
 if(t.removed)return false;
 for(int j=0;j<t.len;j++){
  auto *c=lookup(t.x+(t.axis==0?j:0),t.y+(t.axis==1?j:0));
  if(!c||c->get(t.z+(t.axis==2?j:0))!=t.mat)return false;
 }
 return true;
}
V direction(const Member &t){return t.axis==0?V{1,0,0}:t.axis==1?V{0,1,0}:V{0,0,1};}
float thickness(const Member &t){return formOf(t.mat)&&formOf(t.mat)<4?.25f*formOf(t.mat):1;}
V start(const Member &t){
 V p={t.x+.5f,t.y+.5f,t.z+thickness(t)*.5f};
 return p-direction(t)*.5f;
}
float radius(const Member &t){return t.profile==1?.46f:t.profile==0?.505f:mn(.49f,thickness(t)*.5f);}
U color(const Member &t){return colors[t.mat==4?1:t.mat==10?3:t.mat==9?3:0];}
// Old journals used positive addresses below 65536. Preserve their
// original dimensions solely to reconstruct already harvested timber.
float out[14];int candidates[384];
API(stockCount) int stockCount(){return framewood::total;}
API(stockBase) int stockBase(){return framewood::base;}
API(stockData) float* stockData(int id){
 memset(out,0,sizeof out);
 if(id>=framewood::base){
  int i=id-framewood::base;
  if(i>=framewood::total||framewood::parts[i].lost()||framewood::parts[i].style>5)return nullptr;
  auto &t=framewood::parts[i];
  out[0]=t.a.x;out[1]=t.a.y;out[2]=t.a.z;out[3]=t.b.x;out[4]=t.b.y;out[5]=t.b.z;
  out[6]=t.w;out[7]=float(t.bark);out[8]=4;out[9]=t.style;
  if(t.t){out[10]=t.side.x;out[11]=t.side.y;out[12]=t.side.z;out[13]=t.t;}
  return out;
 }
 if(U(id)>=U(total)||stock[id].removed)return nullptr;
 auto &t=stock[id];V a=start(t),b=a+direction(t)*t.len;
 out[0]=a.x;out[1]=a.y;out[2]=a.z;out[3]=b.x;out[4]=b.y;out[5]=b.z;
 out[6]=radius(t);out[7]=float(color(t));out[8]=4;out[9]=t.profile;
 return out;
}
API(stockCell) int stockCell(int x,int y,int z){return framewood::solid(x+.5f,y+.5f,z,1);}
API(stockNearby) int* stockNearby(float x,float y,float z,int wide){
 float range=wide?12:4;
 int n=0;
 if(ab(y)<110&&(ab(x)<66||ab(x-280)<100)){
  // The village fittings follow the park in the list (fittings.h).
  const int park=framewood::parkEnd?framewood::parkEnd:framewood::total;
  int first=x<100?0:framewood::townEnd,last=x<100?framewood::total:park;
  V p={x,y,z};
  for(int i=first;i<last&&n<383;i++){
   if(x<100&&i==framewood::townEnd)i=park;
   if(i>=last)break;
   auto &t=framewood::parts[i];if(t.style>5||t.lost())continue;
   V v=p-t.center;
   if(dot(v,v)>sq(range+t.length*.5f+t.w+t.t))continue;
   V d=v-t.axis*mx(-t.length*.5f,mn(t.length*.5f,dot(v,t.axis)));
   if(dot(d,d)<=sq(range+t.w+t.t))candidates[++n]=framewood::base+i;
  }
 }
 candidates[0]=n;return candidates;
}
// Every fixed member of a village or a public ground close to a vehicle, in
// the same layout as a placed timber. Thin posts cannot fall between samples.
float fixtures[1+384*13];
API(solidMembers) float* solidMembers(float x,float y,float z,float range){
 int n=0,seen[384];
 auto take=[&](const framewood::Timber &q,int key){
  if(q.lost()||n>=384)return;
  for(int i=0;i<n;i++)if(seen[i]==key)return;
  float tall=q.extent({0,0,1});
  if(q.center.z+tall<z-2||q.center.z-tall>z+6)return;
  auto o=fixtures+1+13*n;seen[n++]=key;
  o[0]=q.a.x;o[1]=q.a.y;o[2]=q.a.z;o[3]=q.b.x;o[4]=q.b.y;o[5]=q.b.z;
  o[6]=q.w;o[7]=0;o[8]=4;o[9]=q.side.x;o[10]=q.side.y;o[11]=q.side.z;o[12]=q.t;
 };
 for(int i=fl((x-range)/2);i<=fl((x+range)/2);i++)
 for(int j=fl((y-range)/2);j<=fl((y+range)/2);j++){
  int k=framewood::slot(i+32,j+56);
  if(k>=0)for(int l=framewood::head[k];l;l=framewood::next[l])
   take(framewood::parts[framewood::member[l]],framewood::member[l]);
 }
 int site=commons::which(x,y);
 if(U(site)<commons::nSites){
  auto &s=commons::sites[site];
  for(int i=commons::cell(x-range-s.x);i<=commons::cell(x+range-s.x);i++)
  for(int j=commons::cell(y-range-s.y);j<=commons::cell(y+range-s.y);j++){
   if(U(i)>=commons::grid||U(j)>=commons::grid)continue;
   for(int l=commons::head[site][i][j];l;l=commons::next[l])
    take(commons::parts[commons::piece[l]],-1-commons::piece[l]);
  }
 }
 // The concrete rail along a bridge.
 highways::bridges(x,y,range,[&](V a,V b,V side,int){
  for(int sign=-1;sign<=1&&n<384;sign+=2){
   V p=a+side*(10.55f*sign),q=b+side*(10.55f*sign);
   const float mid=(highways::rail-.78f)*.5f;
   p.z=highways::level(p.x,p.y)+mid;q.z=highways::level(q.x,q.y)+mid;
   if(p.z<z-3||p.z>z+7)continue;
   const float row[13]={p.x,p.y,p.z,q.x,q.y,q.z,.19f,0,4,side.x,side.y,0,(highways::rail+.78f)*.5f};
   memcpy(fixtures+1+13*n,row,sizeof row);seen[n++]=0x7fffffff;
  }
 });
 fixtures[0]=n;return fixtures;
}
API(unfastenStock) int unfastenStock(int id){
 const float *s=stockData(id);
 if(!s)return 0;
 const V a={s[0],s[1],s[2]},b={s[3],s[4],s[5]};
 if(id>=framewood::base)framewood::parts[id-framewood::base].removed=true;
 else stock[id].removed=true;
 ++revision;bedCache::brush(fl((a.x+b.x)*.5f),fl((a.y+b.y)*.5f),int(root(sq(a.x-b.x)+sq(a.y-b.y))*.5f)+4);
 framewood::fittings::settle();
 stored=false;
 return 1;
}
}
