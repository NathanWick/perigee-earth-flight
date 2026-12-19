// Retain one-metre hydraulic detail around edits when the camera pulls
// back. Both sides of an LOD seam evaluate the same absolute vertices.
// Unedited land stays on the normal terrain rings.
namespace bankMesh {
struct Vertex{int x,y;U frame;Grid point;};
Vertex cache[256][256];
// Surface pigments depend on the bed and wetness band. Keep wave phase
// in the dynamic overlay. Moving water does not rebake the whole slope.
struct Pigment {int x,y,band;U stamp;float season;Surface s;};
Pigment paint[128][128];
U frame;
bool active(int x,int y){
 int k=runoff::get(x>>3,y>>3);
 return k>=0&&(runoff::tile[k].core||runoff::tile[k].bank);
}
bool interior(int x,int y){
 return active(x,y)&&((x&7)||active(x-1,y))&&((y&7)||active(x,y-1))
        &&((x&7)||(y&7)||active(x-1,y-1));
}
float weight(int x,int y){
 if(!interior(x,y))return 0;
 return sm(255,174,mx(ab(X-x),ab(Y-y)))*sm(396,210,h);
}
bool refine(int x,int y,int span){
 if(!runoff::tiles||h>=396||span<=1||span>16||ab(x-X)>255+span||ab(y-Y)>255+span)return false;
 for(int j=y;j<y+span;j+=8)for(int i=x;i<x+span;i+=8)
  if(active(i,j))return true;
 return false;
}
Grid vertex(int x,int y,Grid parent){
 auto &v=cache[x&255][y&255];
 if(v.frame==frame&&v.x==x&&v.y==y)return v.point;
 float k=weight(x,y);
 if(k>0){
  auto &node=runoff::cells[runoff::index(x,y)];
  auto f=runoff::sample(x,y);
  float d2=sq((x-X)*chartEast)+sq(y-Y),d=root(d2);
  float z=node.z+sculpt::offset(x,y)+f.lift;
  // The water pass samples this exact same bed. Fade the floor down
  // only where waves are visible so the far river retains its colour.
  auto &p=paint[x&127][y&127];
  int band=f.depth>.28f?32+int(mn(15,f.depth*2)):int(mx(0,f.depth)*100);
  if(p.x!=x||p.y!=y||p.stamp!=revision||p.band!=band||p.season!=params[131])
   p={x,y,band,revision,params[131],colorAt(x,y,z,sm(100,490,d),0)};
  V col=p.s.lit();
  if(f.depth>0&&d<78&&h<108){
   float a=sm(78,22,d)*sm(108,15,h);
   z-=a*f.depth;
   V sand=mix(rgb(0xe4cc94),rgb(0x549481),sat(f.depth*.086f+.33f*noise(x*.122f,y*.122f)));
   col=mix(col,sand,a*a*sm(0,.24f,f.depth)*sm(12,3,f.depth));
  }
  parent.local.z=mix(parent.local.z,z-d2/12742000,k);
  parent.p=toCam(parent.local);
  parent.col=mix(parent.col,mix(col,haze,fog(d)),k);
 }
 v={x,y,frame,parent};return parent;
}
void draw(Grid a,Grid b,Grid c,Grid e,int span){
 int x=int(a.local.x),y=int(a.local.y);
 Grid row[2][17];
 for(int j=0;j<=span;j++)for(int i=0;i<=span;i++){
  float f=float(mn(i,j))/span,g=float(ab(i-j))/span;
  auto &side=i>=j?b:c;
  Grid p;
  p.local=a.local+(e.local-a.local)*f+(side.local-a.local)*g;
  p.p=toCam(p.local);p.cover=1;
  p.col=a.col+(e.col-a.col)*f+(side.col-a.col)*g;
  auto &curr=row[j&1],&prev=row[1-(j&1)];
  curr[i]=vertex(x+i,y+j,p);
  if(!j||!i)continue;
  groundFace(prev[i-1],prev[i],curr[i]);
  groundFace(prev[i-1],curr[i],curr[i-1]);
 }
}
// Expose precisely the same triangulation for anchors and diagnostics.
bool read(float x,float y,float &z){
 if(!frame||!runoff::tiles)return false;
 int i=fl(x),j=fl(y);
 float u=x-i,v=y-j;
 auto get=[&](int x,int y,float &h){
  auto &a=cache[x&255][y&255];
  if(a.frame!=frame||a.x!=x||a.y!=y)return false;
  h=a.point.local.z;return true;
 };
 float a,b,d;
 if(!get(i,j,a)||!get(i+1,j+1,d)||!get(i+(u>=v),j+(v>u),b))return false;
 z=a+mn(u,v)*(d-a)+ab(u-v)*(b-a);
 return true;
}
}
