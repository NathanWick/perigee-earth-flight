// Small themed districts on one shared pad. public/townland.js lays level
// pads, ground covers, ponds and lasting snow as plain patches, so a new
// district is data and never a new rule here. Height, water, soil colour,
// grass and snow all read this one list, so they cannot disagree.
// Distances run u metres north and v metres east of the middle of the pad.
namespace townland {
// Several pads can be open at once, each with its own size and place.
enum Cover {Lawn,Paving,Earth,Sand,Rock,Ice,Covers};
constexpr int side=348,capacity=160,most=12,pads=9;
constexpr float mid=side*.5f;
struct Patch {float u,v,w,d,level,margin;U color;B cover,round;};
Patch patches[capacity];
struct Pond {float u,v,w,d,drop;};
struct Drift {float u,v,w,d,depth,edge;};
struct Pad {
 Patch patches[capacity];Pond ponds[most];Drift drifts[most];
 int count,nPonds,nDrifts,site;
 float X0,Y0,Z0,half;
 U wild; // colour of the open ground, zero for the usual meadow
 B zone[side*side],under[side*side]; // patch index + 1 for each square metre, and the one it covers
 bool inside(float u,float v)const{return ab(u)<half&&ab(v)<half;}
 int patchAt(float u,float v)const{return inside(u,v)?zone[int(u+mid)+side*int(v+mid)]-1:-1;}
 float bank(float x,float y)const;
 float level(float x,float y)const;
 float snow(float x,float y)const;
 V soil(float x,float y,V base)const;
 bool meadow(float x,float y)const;
};
Pad pad[pads];int opened;
void clear(){opened=0;}
// The pad that owns a ground site, if any.
const Pad *at(int site){for(int i=0;i<opened;i++)if(pad[i].site==site)return pad+i;return nullptr;}
// Metres outside the patch, negative within.
float beyond(const Patch &p,float u,float v){
 u=ab(u-p.u);v=ab(v-p.v);
 if(!p.round)return mx(u-p.w,v-p.d);
 float a=u/p.w,b=v/p.d;return (root(a*a+b*b)-1)*mn(p.w,p.d);
}
float Pad::bank(float x,float y)const{
 float u=y-Y0,v=x-X0,d=9999;
 if(!inside(u,v))return d;
 for(int i=0;i<nPonds;i++){
  auto &p=ponds[i];float a=(u-p.u)/p.w,b=(v-p.v)/p.d;
  d=mn(d,(root(a*a+b*b)-1)*mn(p.w,p.d)-.4f*sin1(.31f*u+.23f*v));
 }
 return d;
}
float Pad::level(float x,float y)const{
 float u=mx(-half,mn(half,y-Y0)),v=mx(-half,mn(half,x-X0)),z=Z0;
 for(int i=0;i<count;i++){
  auto &p=patches[i];
  if(p.margin<=0)continue;
  float d=beyond(p,u,v);
  if(d<p.margin)z=mix(z,Z0+p.level,sm(p.margin,0,d));
 }
 float b=bank(x,y);
 if(b<1.5f)z-=.45f*sm(1.5f,0,b);
 return z;
}
// Snow that lasts all year, breaking up into drifts at its edge.
float Pad::snow(float x,float y)const{
 float s=0,u=y-Y0,v=x-X0;
 if(!inside(u,v))return 0;
 for(int i=0;i<nDrifts;i++){
  auto &p=drifts[i];
  float d=mx(ab(u-p.u)-p.w,ab(v-p.v)-p.d)+5*(noise(x*.11f,y*.11f)-.5f);
  s=mx(s,p.depth*sm(p.edge,0,d));
 }
 return s;
}
V Pad::soil(float x,float y,V base)const{
 float u=y-Y0,v=x-X0,n=noise(x*.42f,y*.42f);
 V color=wild?rgb(wild)*(.88f+.24f*noise(x*.06f,y*.06f)):mix(rgb(0x5f9440),rgb(0x86b050),.2f+.6f*noise(x*.06f,y*.06f));
 // The lower of two covers shows through the worn rim of the upper one.
 const int cell=inside(u,v)?int(u+mid)+side*int(v+mid):-1;
 for(int top=0;cell>=0&&top<2;top++){
  const int k=(top?zone:under)[cell]-1;if(k<0)continue;
  auto &p=patches[k];V c=rgb(p.color);
  if(p.cover==Lawn)c=mix(c*.86f,c*1.1f,noise(x*.13f,y*.13f));
  const float soft=p.cover==Paving||p.cover==Ice?.12f:1.1f;
  color=mix(color,c,top?sm(0,-soft,beyond(p,u,v)+.7f*soft*(noise(x*.9f,y*.9f)-.5f)):1);
 }
 return mix(base,color*(.92f+.14f*n),sm(0,9,half-mx(ab(u),ab(v))-9*noise(x*.09f,y*.09f)));
}
// Natural grass and flowers fill whatever is not paved or trodden.
bool Pad::meadow(float x,float y)const{
 float u=y-Y0,v=x-X0;
 if(!inside(u,v)||bank(x,y)<.35f)return false;
 int k=patchAt(u,v);return k<0||patches[k].cover==Lawn;
}
float bank(float x,float y){float d=9999;for(int i=0;i<opened;i++)d=mn(d,pad[i].bank(x,y));return d;}
float snow(float x,float y){float s=0;for(int i=0;i<opened;i++)s=mx(s,pad[i].snow(x,y));return s;}
bool meadow(float x,float y){for(int i=0;i<opened;i++)if(pad[i].meadow(x,y))return true;return false;}
// The calls below shape the pad that was opened last.
API(townOpen) int townOpen(int index,float x,float y,float z,float half,U wild){
 if(opened>=pads||half<=0||half>mid)return 0;
 Pad &p=pad[opened++];memset(&p,0,sizeof p);
 p.site=index;p.X0=x;p.Y0=y;p.Z0=z;p.half=half;p.wild=wild;return opened;
}
// A positive margin grades the patch to one level, blending outwards.
API(townPatch) int townPatch(int cover,float u,float v,float w,float d,float height,float margin,U color,int round){
 if(!opened)return 0;
 Pad &t=pad[opened-1];
 if(t.count>=capacity||U(cover)>=Covers||w<=0||d<=0)return 0;
 t.patches[t.count]={u,v,w,d,height,margin,color,B(cover),B(round)};
 auto &p=t.patches[t.count++];
 if(color)for(int j=mx(0,fl(v-d+mid));j<mn(side,v+d+mid);j++)for(int i=mx(0,fl(u-w+mid));i<mn(side,u+w+mid);i++)
  if(beyond(p,i+.5f-mid,j+.5f-mid)<=0){t.under[i+side*j]=t.zone[i+side*j];t.zone[i+side*j]=B(t.count);}
 return t.count;
}
API(townPond) int townPond(float u,float v,float w,float d){
 if(!opened||pad[opened-1].nPonds>=most||w<=0||d<=0)return 0;
 Pad &t=pad[opened-1];t.ponds[t.nPonds++]={u,v,w,d,0};return t.nPonds;
}
API(townSnow) int townSnow(float u,float v,float w,float d,float depth,float edge){
 if(!opened||pad[opened-1].nDrifts>=most||edge<=0)return 0;
 Pad &t=pad[opened-1];t.drifts[t.nDrifts++]={u,v,w,d,depth,edge};return t.nDrifts;
}
API(townLevel) float townLevel(float x,float y){return opened?pad[opened-1].level(x,y):0;}
}
