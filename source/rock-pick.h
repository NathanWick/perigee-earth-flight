// The skin is displaced and rounded after constructing each column. A ray
// down the voxel grid can miss a visible lip, or hit the wall behind it.
// Keep the pick index with the retained mesh and address edits by the
// original, unrelaxed face. Heads are no longer used for welding after shade.
int nextFace[maxFaces];
void indexFaces(){
 memset(heads,0,sizeof heads);
 for(int j=0;j<nf;j++){
  const auto &f=faces[j];
  const auto &a=nodes[f.a],&c=nodes[f.c];
  int &head=heads[index(a.x<c.x?a.x:c.x,a.y<c.y?a.y:c.y)];
  nextFace[j]=head;head=j+1;
 }
}
// Room for the camera, asked by lens.h. The skin may bulge up to a third of a
// metre past the columns that stop the body. Works out the smallest move that
// leaves `room` metres between the lens and every drawn face near it, also from
// a little way behind one. In a gap too narrow for that it settles in the
// middle. False when nothing is drawn here for this revision, which says
// nothing about where the rock is.
V closest(V p,V a,V b,V c){
 V u=b-a,v=c-a,w=p-a;
 float d1=dot(u,w),d2=dot(v,w);if(d1<=0&&d2<=0)return a;
 w=p-b;float d3=dot(u,w),d4=dot(v,w);if(d3>=0&&d4<=d3)return b;
 float vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0)return a+u*(d1/(d1-d3));
 w=p-c;float d5=dot(u,w),d6=dot(v,w);if(d6>=0&&d5<=d6)return c;
 float vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0)return a+v*(d2/(d2-d6));
 float va=d3*d6-d5*d4;if(va<=0&&d4>=d3&&d5>=d6)return b+(c-b)*((d4-d3)/((d4-d3)+(d5-d6)));
 float k=1/(va+vb+vc);return a+u*(vb*k)+v*(vc*k);
}
bool clearance(double x,double y,double z,float room,V &move){
 const auto &r=retained;
 if(!r.valid||r.rev!=revision)return false;
 const V origin={float(x-r.eye.x)-r.tail.x,float(y-r.eye.y)-r.tail.y,float(z-r.eye.z)};
 constexpr float behind=.5f;
 const float span=room+behind;
 struct Side {V a,b,c,n;};
 static Side sides[1024];
 int many=0;
 auto side=[&](V a,V b,V c){
  V n=cross(b-a,c-a);
  float size=root(dot(n,n));
  if(size<1.e-7f||many==1024)return;
  a=a-origin;b=b-origin;c=c-origin;
  if(mn(a.x,mn(b.x,c.x))>span||mx(a.x,mx(b.x,c.x))< -span||
     mn(a.y,mn(b.y,c.y))>span||mx(a.y,mx(b.y,c.y))< -span||
     mn(a.z,mn(b.z,c.z))>span||mx(a.z,mx(b.z,c.z))< -span)return;
  sides[many++]={a,b,c,n*(1/size)};
 };
 const int cx=fl(float(x-r.x)),cy=fl(float(y-r.y));
 for(int j=cy-2;j<=cy+2;j++)for(int i=cx-2;i<=cx+2;i++)
 for(int link=heads[index(i,j)];link;link=nextFace[link-1]){
  const auto &f=faces[link-1];
  const auto &p=nodes[f.a],&q=nodes[f.b],&s=nodes[f.c],&t=nodes[f.d];
  if((p.x<s.x?p.x:s.x)!=i||(p.y<s.y?p.y:s.y)!=j)continue;
  V centre=(p.adj+q.adj+s.adj+t.adj)*.25f,rel=centre-origin;
  if(dot(rel,rel)>9)continue;
  auto edge=[&](const Node &a,const Node &b){
   return roundedEdge(a.adj,b.adj,a.normal,b.normal,a,b,(r.eye-eye)+(r.tail-cameraTail));
  };
  V e=edge(p,q),g=edge(q,s),h=edge(s,t),l=edge(t,p);
  centre=(e+g+h+l)*.25f;
  side(l,p.adj,centre);side(p.adj,e,centre);side(e,q.adj,centre);side(q.adj,g,centre);
  side(g,s.adj,centre);side(s.adj,h,centre);side(h,t.adj,centre);side(t.adj,l,centre);
 }
 move={};
 for(int step=0;step<12&&many;step++){
  // The nearest face, and how far the lens is on its open side. Where two
  // faces share the nearest edge, the one seen more squarely knows the side.
  float best=1e9f,squarely=0,lensGap=0;V away={};
  for(int k=0;k<many;k++){
   const auto &t=sides[k];
   V p=closest(move,t.a,t.b,t.c),d=move-p;
   float gap=root(dot(d,d)),turn=dot(d,t.n);
   if(gap>best+.0005f)continue;
   float facing=gap>.0001f?ab(turn)/gap:1;
   if(gap<best-.0005f||facing>squarely){
    squarely=facing;
    // Straight off the edge it is on, or back out through the face.
    away=gap>.0001f?d*((turn<0?-1:1)/gap):t.n;
    best=mn(best,gap);
    lensGap=turn<0?-gap:gap;
   }
  }
  float lack=room-lensGap;
  if(best>span||lack<.0005f)break;
  move=move+away*(lack*(step<4?1.f:.5f));
 }
 return true;
}
double surfaceHit[13];
API(digFace) double* digFace(double x,double y,double z,float u,float v,float w,float reach){
 const auto &r=retained;
 if(!r.valid||r.rev!=revision||reach<=0)return nullptr;
 // adj stores the final displaced vertex in the frame of the last bake.
 // Preserve the camera residual separately even across the date line.
 V origin={float(x-r.eye.x)-r.tail.x,float(y-r.eye.y)-r.tail.y,float(z-r.eye.z)};
 // The sling traces short chords from successive positions along
 // its 84 m arc. A valid chord can start far from the bake camera.
 if(dot(origin,origin)>112*112)return nullptr;
 V dir={u,v,w},normal={};
 float best=reach;
 int selected=-1;
 auto triangle=[&](V a,V b,V c,int j){
  V e=b-a,g=c-a,p=cross(dir,g);
  float det=dot(e,p);
  if(ab(det)<1.e-8f)return;
  V d=origin-a;
  float i=dot(d,p)/det;
  if(i<-.00001f||i>1.00001f)return;
  V q=cross(d,e);
  float k=dot(dir,q)/det;
  if(k<-.00001f||i+k>1.00001f)return;
  float t=dot(g,q)/det;
  if(t<.015f||t>best)return;
  best=t;selected=j;normal=norm(cross(e,g))*(det>0?1.f:-1.f);
 };
 // Walk the narrow band around the cursor. Each bucket is visited once,
 // regardless of how much of a large chamber happens to be visible.
 // Clip the traversal to the retained grid, never the hit distance.
 // Scan a constant-width strip along its major axis. A long ray must
 // check full coordinates when distant faces share a hash bucket.
 bool swap=ab(v)>ab(u);
 float a=float(swap?y-r.y:x-r.x),b=float(swap?x-r.x:y-r.y);
 float along=swap?v:u,across=swap?u:v;
 const int edge=extent+1;
 float end=a+along*reach;
 int first=fl(mx(-edge,mn(a,end)-2)),last=fl(mn(edge,mx(a,end)+2));
 for(int major=first;major<=last;major++){
  float mid=b+(major+.5f-a)*(along?across/along:0);
  int lo=fl(mx(-edge,mid-3)),hi=fl(mn(edge,mid+3));
  for(int minor=lo;minor<=hi;minor++){
  int cx=swap?minor:major,cy=swap?major:minor;
  for(int link=heads[index(cx,cy)];link;link=nextFace[link-1]){
   int j=link-1;
   const auto &f=faces[j];
   const auto &p=nodes[f.a],&q=nodes[f.b],&s=nodes[f.c],&t=nodes[f.d];
   if((p.x<s.x?p.x:s.x)!=cx||(p.y<s.y?p.y:s.y)!=cy)continue;
   V centre=(p.adj+q.adj+s.adj+t.adj)*.25f;
   V rel=centre-origin;
   float along=dot(dir,rel);
   if(along< -2.5f||along>best+2.5f||dot(rel,rel)-along*along>6.25f)continue;
   V cam=centre+(r.eye-eye)+(r.tail-cameraTail);
   if(p.pin||q.pin||s.pin||t.pin||dot(cam,cam)<324){
    auto edge=[&](const Node &a,const Node &b){
     return roundedEdge(a.adj,b.adj,a.normal,b.normal,a,b,(r.eye-eye)+(r.tail-cameraTail));
    };
    V e=edge(p,q),g=edge(q,s),h=edge(s,t),l=edge(t,p);
    centre=(e+g+h+l)*.25f;
    triangle(l,p.adj,centre,j);triangle(p.adj,e,centre,j);
    triangle(e,q.adj,centre,j);triangle(q.adj,g,centre,j);
    triangle(g,s.adj,centre,j);triangle(s.adj,h,centre,j);
    triangle(h,t.adj,centre,j);triangle(t.adj,l,centre,j);
   }else{
    triangle(p.adj,q.adj,s.adj,j);triangle(s.adj,t.adj,p.adj,j);
   }
  }
  }
 }
 if(selected<0)return nullptr;
 const auto &f=faces[selected];
 const auto &p=nodes[f.a],&q=nodes[f.b],&s=nodes[f.c],&t=nodes[f.d];
 auto delta=[&](const Node &n){return V{float(n.x-p.x),float(n.y-p.y),float(n.k-p.k)};};
 // The winding before smoothing points from rock into air. A wall
 // belongs to the column on its solid side, even at a grazing angle.
 V n=cross(delta(q),delta(t));
 int nx=(n.x>0)-(n.x<0),ny=(n.y>0)-(n.y<0),nz=(n.z>0)-(n.z<0);
 int i=r.x+(p.x<s.x?p.x:s.x)-(nx>0),j=r.y+(p.y<s.y?p.y:s.y)-(ny>0);
 double hitZ=z+w*best;
 // The visual point anchors lights and effects. Only the tool stamp
 // is clamped to the original rock. Guessing the layer from p.k or hitZ
 // can put a cut in a different ledge while leaving this one intact.
 float cutZ=mx(f.bottom,mn(f.top,float(hitZ)));
 // A closed mesh has end curtains at the edge of the retained cells.
 // If the next column is actually air, return control to digRay so it
 // continues along the opening instead of stamping empty space.
 if(!nz&&best>24){
  const auto &column=probe(i,j,cutZ);
  for(int k=0;k<column.n;k++){
   const auto &air=column.air[k];
   if(cutZ>air.lo+.001f&&cutZ<air.hi-.001f)return nullptr;
  }
 }
 surfaceHit[0]=x+u*best;surfaceHit[1]=y+v*best;surfaceHit[2]=hitZ;
 surfaceHit[3]=i;surfaceHit[4]=j;surfaceHit[5]=nx;surfaceHit[6]=ny;surfaceHit[7]=nz;
 surfaceHit[8]=best;surfaceHit[9]=cutZ;
 surfaceHit[10]=normal.x;surfaceHit[11]=normal.y;surfaceHit[12]=normal.z;
 return surfaceHit;
}
