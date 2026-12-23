// Parallel sun rays all have the same light-space coordinates. The map
// window scrolls in whole texels and depth is measured in world metres.
float shade[512*512],lightX,lightY;
bool shadowPass;
API(shadows) float* shadows(){return shade;}
V projectSun(V p,V local={}){
 return {float(double(p.x)*6-lightX)+(local.x-p.z*(sun.x/sun.z))*6,
         float(double(p.y)*6-lightY)+(local.y-p.z*(sun.y/sun.z))*6,p.z};
}
// WebGL rasterises the same silhouettes itself, at several resolutions
// and for lamps too. Collect every nearby face once, relative to a shared
// whole-metre origin. Software rendering keeps the map above.
namespace casters {
// Timber is dealt into four hands, so walking through a town refreshes a
// quarter of it at a time.
enum Part {Plants,Buildings,Moving=5,Stands,Parts};
constexpr int hands=4,first[Parts+1]={0,330000,440000,535000,630000,725000,810000,930000};
V points[first[Parts]];
struct Range {int start,count;U stamp;} parts[Parts];
int x,y,part;
bool active;
// Keep one hand of a long list of building pieces.
bool skips(int i){return active&&part>=Buildings&&part<Moving&&(i&(hands-1))!=part-Buildings;}
API(casters) V* casterPoints(){return points;}
API(casterParts) Range* casterParts(){return parts;}
API(casterX) int casterOriginX(){return x;}
API(casterY) int casterOriginY(){return y;}
void begin(int id){part=id;active=true;parts[id]={first[id],0,parts[id].stamp+1};}
void add(V a,V b,V c,V tile){
 auto &r=parts[part];
 if(r.start+r.count>first[part+1]-3)return;
 float dx=tile.x-x,dy=tile.y-y;
 V *p=points+r.start+r.count;
 p[0]={a.x+dx,a.y+dy,a.z};p[1]={b.x+dx,b.y+dy,b.z};p[2]={c.x+dx,c.y+dy,c.z};
 r.count+=3;
}
}
void castFace(V a,V b,V c,V tile={}){
 if(casters::active){casters::add(a,b,c,tile);return;}
 auto project=[&](V p){return projectSun({tile.x,tile.y,p.z},p);};
 if(tile.x||tile.y){a=project(a);b=project(b);c=project(c);}
 else{a=projectSun(a);b=projectSun(b);c=projectSun(c);}
 auto swap=[](V &p,V &q){if(p.y>q.y){V t=p;p=q;q=t;}};
 swap(a,b);swap(b,c);swap(a,b);
 if(c.y<0||a.y>=512||c.y==a.y)return;
 V span=(c-a)*(1/(c.y-a.y));
 for(int s=0;s<2;s++){
  V u=s?b:a,v=s?c:b;if(u.y==v.y)continue;
  V step=(v-u)*(1/(v.y-u.y));
  int lo=mx(0,fl(u.y+.5f)),hi=mn(512,fl(v.y+.5f));
  for(int j=lo;j<hi;j++){
   V p=a+span*(j+.5f-a.y),q=u+step*(j+.5f-u.y);
   if(p.x>q.x){V t=p;p=q;q=t;}
   int l=mx(0,fl(p.x+.5f)),r=mn(512,fl(q.x+.5f));if(l>=r)continue;
   float dz=(q.z-p.z)/(q.x-p.x),z=p.z+(l+.5f-p.x)*dz;
   for(int i=l;i<r;i++,z+=dz)shade[j*512+i]=mx(shade[j*512+i],z);
  }
 }
}
float occlusion(V p,float d,V local={},V bias={}){
 V uv=projectSun(p,local);
 float x=uv.x-.5f,y=uv.y-.5f;
 int i=fl(x),j=fl(y);if(U(i)>=511||U(j)>=511)return 0;
 int k=j*512+i;float z=p.z+.115f;
 float u=x-i,v=y-j,off=-bias.x*u-bias.y*v;
 auto tap=[&](int a,float h){return float(shade[a]>z+mn(.85f,mx(0,h)));};
 float oc=mix(mix(tap(k,off),tap(k+1,off+bias.x),u),mix(tap(k+512,off+bias.y),tap(k+513,off+bias.x+bias.y),u),v);
 return oc*sm(41,31,mx(ab(x-256),ab(y-256))/6)*sm(64,33,d)*(1-.68f*wet);
}
