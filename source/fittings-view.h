// The moving and shining parts of the village fittings. Doors are drawn
// with the loose timber every frame, so one can swing without rebuilding
// any retained layer.
namespace adrift {void draw(bool flying);}
namespace framewood::fittings {
// A pane is clear. Two slanted streaks of sky show that it is there.
void glint(const Timber &q){
 V n=q.normal*(dot(eye-q.center,q.normal)>0?1.f:-1.f),c=q.center+n*.012f;
 float w=q.length*.5f,h=q.w;
 V col=rgb(0xc9dde4);
 auto streak=[&](float at,float wide){
  float lean=h*.3f,l=mx(-w,at-wide),r=mn(w,at+wide);
  V a=c+q.axis*(l-lean)-up*(h*.46f),b=c+q.axis*(r-lean)-up*(h*.46f),d=c+q.axis*(l+lean)+up*(h*.46f),e=c+q.axis*(r+lean)+up*(h*.46f);
  if(dot(cross(b-a,e-a),n)<0){V t=a;a=b;b=t;t=d;d=e;e=t;}
  surface(a,b,e,col);surface(a,e,d,col);
 };
 if(w<.2f)return;
 streak(-w*.1f,.011f);streak(w*.06f,.005f);
}
void slab(V c,V u,V v,V w,V col){
 // A leaf hung on the other end comes in mirrored. Its faces still look out.
 if(dot(cross(u,v),w)<0)w=w*-1;
 auto side=[&](V p,V q,V r,V tone){
  if(!shadowPass&&dot(eye-c-p,p)<0)return;
  surface(c+p-q-r,c+p+q-r,c+p+q+r,tone);surface(c+p-q-r,c+p+q+r,c+p-q+r,tone);
 };
 side(u,v,w,col*.8f);side(u*-1,w,v,col*.8f);side(v,w,u,col);side(v*-1,u,w,col);side(w,u,v,col*1.05f);side(w*-1,v,u,col*.7f);
}
// One leaf of any door, this far open.
void leaf(const doors::Door &d,int k,float turn,float dist){
 V hinge,along;doors::place(d,k,turn,hinge,along);
 V face=cross(up,along)*-float(d.side(k));hinge=hinge+d.shift();hinge.z+=.01f;
 const float W=d.width()-.006f,H=d.tall-.03f;
 V col=rgb(d.paint);
 auto part=[&](float x,float y,float z,float w,float t,float h,V tone){
  slab(hinge+along*x+face*y+up*z,along*(w*.5f),face*(t*.5f),up*(h*.5f),tone);
 };
 if(shadowPass||dist>22){part(W*.5f,0,H*.5f,W,.08f,H,col);return;}
 const int n=4;
 for(int i=0;i<n;i++)part(W*(i+.5f)/n,0,H*.5f,W/n-.008f,.05f,H,col*(.93f+.05f*((i*3+k)%4)));
 part(W*.5f,0,H*.5f,W,.03f,H,col*.6f);
 V trim=grove::heartwood(birch)*.92f;
 for(int f=-1;f<=1;f+=2){
  for(int j=0;j<3;j++)part(W*.5f,.038f*f,j==0?.13f:j==1?H*.47f:H-.13f,W-.02f,.028f,.17f,trim);
  // Pull bar and its plate, at hand height near the meeting edge.
  part(W-.11f,.034f*f,1.06f,.075f,.02f,.42f,rgb(iron));
  for(int j=-1;j<=1;j+=2)part(W-.11f,.075f*f,1.06f+.14f*j,.026f,.08f,.026f,rgb(brass));
  part(W-.11f,.115f*f,1.06f,.03f,.03f,.34f,rgb(brass));
 }
 for(int j=0;j<2;j++)part(.12f,0,j?H-.3f:.3f,.26f,.062f,.05f,rgb(iron));
}
void draw(){
 adrift::draw(true);
 winter::show(true);
 if(h>400)return;
 const bool home=doorCount&&((ab(X)<=560&&ab(Y)<=560)||adrift::size);
 // A small flame in each lantern. The tag keeps it bright after dark.
 if(home&&!shadowPass)for(int i=0;i<lanternCount;i++){
  V p=lanterns[i].p;float d=root(dot(eye-p,eye-p));
  if(d>46||!visible(p,.3f)||parts[groups[lanterns[i].group].first].lost())continue;
  space({0,0,0},0,1,d);int from=count;
  slab(p,east*.05f,north*.05f,up*.1f,rgb(0xffd98a)*1.5f);
  for(int j=from;j<count;j++)verts[j].c=(verts[j].c&0xffffff)|0x40000000;
 }
 // The small panels of the software picture are worth it nearby only.
 const float far=shadowPass?64:gpu?480:150;
 for(int i=home?0:doors::village;i<doors::village+doors::grounds;i++){
  auto &d=doors::list[i];
  if(!d.leaf[0])continue;
  const V at=d.at+d.shift();
  if(ab(at.x-X)>far||ab(at.y-Y)>far||!d.there())continue;
  V c=at+up*(d.tall*.5f);float dist=root(dot(eye-c,eye-c));
  if(!shadowPass&&(dist>far||!visible(c,2.4f+d.half)))continue;
  space({0,0,0},0,1,dist);
  for(int k=0;k<d.leaves;k++)leaf(d,k,d.swing,dist);
 }
}
// Same shadow stamp as loose timber: only the moving casters are redrawn.
API(swingDoor) void swingDoor(int i,float turn){
 auto *d=doors::find(i);if(!d||d->swing==turn)return;
 d->swing=turn;++grove::woodStamp;stored=false;
}
}
