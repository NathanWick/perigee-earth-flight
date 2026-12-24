// A ground-space filter over the same sites used by woodland::draw and
// forestScene. Twenty metres contains exactly 4x4 five-metre plots.
// Keep the tree area and radiance premultiplied until after filtering.
namespace crowns {
struct Coverage {V energy;float area;};
struct Tile {int i,j;U trees,bed;int prints;Coverage sum;};
Tile cache[64][64];
Coverage tile(int i,int j){
 auto &t=cache[U(i)&63][U(j)&63];
 float x=20*i+10,y=20*j+10;
 if(t.i==i&&t.j==j&&t.prints==tracks::serial&&
    grove::elsewhere(t.trees,[&](const grove::Spot &a){
      return mx(ab(x-a.x),ab(y-a.y))>18+a.r;
    })&&bedCache::allLocal(t.bed,[&](bedCache::Stroke a){
      return mx(ab(x-a.x),ab(y-a.y))>10+a.r;
    })){
  t.bed=revision;t.trees=grove::treeStamp;
  return t.sum;
 }
 t={i,j,grove::treeStamp,revision,tracks::serial,{}};
 auto add=[&](Fir p,U id,float z){
  if(grove::gone(p.x,p.y)||weather::bare(p.x,p.y)||regions::cover(p.x,p.y)==2||
     succession::snag(id,p.x,p.y))return;
  int kind=treeKind(p.x,p.y,p.h,id,z);
  // Same mature widths as the distant crown, scaled by actual growth.
  float radius=p.h*variation::spread(id)*crownWidth(kind);
  float area=PI*radius*radius;
  V leaf=treeLeaf(kind,id,p.x,p.y,z);
  t.sum.energy=t.sum.energy+leaf*leaf*area;
  t.sum.area+=area;
 };
 for(int v=4*j;v<4*j+4;v++)for(int u=4*i;u<4*i+4;u++)
  if(auto p=woodland::at(u,v))add(p->tree,p->id,p->ground);
 auto contains=[&](Fir p){
  return p.x>=x-10&&p.x<x+10&&p.y>=y-10&&p.y<y+10;
 };
 for(int v=fl((y-10)/19);v<=fl((y+10)/19);v++)
 for(int u=fl((x-10)/19);u<=fl((x+10)/19);u++){
  Fir p;
  if(naturalFirAt(u,v,p)&&contains(p)&&!woodland::blocked(p))add(p,seed(u,v),terrainZ(p.x,p.y));
 }
 woodland::grounds::near(x,y,15,[&](Fir p,U id){
  if(contains(p))add(p,id,terrainZ(p.x,p.y));
  return false;
 });
 planted([&](Fir p,U id,int){
  if(contains(p)&&!woodland::blocked(p))add(p,id,terrainZ(p.x,p.y));
  return false;
 });
 return t.sum;
}
Coverage blend(Coverage a,Coverage b,float f){
 return {mix(a.energy,b.energy,f),mix(a.area,b.area,f)};
}
V paint(V soil,float x,float y,float canopy){
 float u=(x-10)/20,v=(y-10)/20;
 int i=fl(u),j=fl(v);
 auto p=blend(blend(tile(i,j),tile(i+1,j),u-i),
              blend(tile(i,j+1),tile(i+1,j+1),u-i),v-j);
 if(p.area<.001f)return soil;
 // Approximate unoccluded area with the reciprocal of the second-order
 // exponential. Overlapping crowns never contribute more than a full tile.
 float density=p.area/400;
 float weight=canopy*(1-1/(1+density+.5f*density*density));
 V e=mix(soil*soil,p.energy*(1/p.area),weight);
 return {root(e.x),root(e.y),root(e.z)};
}
// Mean-age version of succession::foliage for unresolved stands.
// Match worldClimate.canopy without surveying district weather twice.
V seasonal(float z,float y,float wet){
 V base=rgb(0x16563d);
 if(!climate::enabled||wet<=.115f||z>=2200||planet::id)return base;
 auto sky=climate::at(y,z,wet);
 float stress=sat(.64f*sm(12.6f,9.5f,sky.hours)+.55f*sm(14,2,sky.temperature));
 float turn=.88f*stress*sm(.115f,.48f,wet)*(.34f+.75f*wet)*.55f*sm(2200,400,z);
 V dry=rgb(0xc97529)*(.52f+base.y/255);
 V e=mix(base*base,dry*dry,turn);
 return {root(e.x),root(e.y),root(e.z)};
}
}
