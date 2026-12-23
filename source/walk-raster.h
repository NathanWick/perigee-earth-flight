// Software draws the same resident models against the completed opaque
// depth buffer. A wholly hidden bounding box costs no branch triangles.
namespace walkTrees {
bool buried(V p,float radius){
 if(p.z<=radius+.06f)return false;
 float scale=fov/(p.z-radius);
 float x=W*.5f+p.x*fov/p.z,y=H*.5f-p.y*fov/p.z;
 float dx=radius*scale*(1+ab(p.x)/p.z)+1,dy=radius*scale*(1+ab(p.y)/p.z)+1;
 int l=mx(0,fl(x-dx)),r=mn(W,fl(x+dx)+1),t=mx(0,fl(y-dy)),b=mn(H,fl(y+dy)+1);
 float near=1/(p.z-radius);
 for(int j=t;j<b;j++)for(int i=l;i<r;i++)if(depth[j*W+i]<near)return false;
 return true;
}
void paint(){
 if(!personal()||!size)return;
 count=landEnd=blockEnd=0;
 interaction::used=0;
 int starts[groups],offset=0;
 for(int i=0;i<groups;i++){starts[i]=offset;offset+=length[i];}
 const bool swayed=weather::swaying();
 for(int i=0;i<size;i++){
  auto &e=entries[i];auto &s=e.site;
  float height=s.height,r=height*mx(1,chartEast);
  e.group=tier(e.group,e.radius,distance2(s.base,height));
  V centre=toCam(s.base+V{0,0,height*.5f});
  if(!visibleCam(centre,r)||behindRidge(s)||buried(centre,r))continue;
  V o=toCam(s.base),a=projectRay(geographic({cos1(s.turn),sin1(s.turn),0}))*height;
  V b=projectRay(geographic({-sin1(s.turn),cos1(s.turn),0}))*height;
  V z=projectRay({0,0,height});
  if(swayed){
   // A blast tips the whole model about its foot.
   V lean=weather::shockLean(s.base.x,s.base.y);
   float angle=root(dot(lean,lean));
   if(angle>.02f){
    V dir=lean*(1/angle),along=projectRay(geographic(dir))*height,up=z;
    float sine=sin1(.8f*angle),less=1-cos1(.8f*angle);
    auto tip=[&](V side,float k){return side-(along*less+up*sine)*k;};
    a=tip(a,cos1(s.turn)*dir.x+sin1(s.turn)*dir.y);
    b=tip(b,-sin1(s.turn)*dir.x+cos1(s.turn)*dir.y);
    z=up*(1-less)+along*sine;
   }
  }
  auto model=models+starts[e.group];
  int start=count;
  for(int j=0;j<length[e.group];j+=3){
   auto point=[&](V p){
    float spread=mix(s.girth,s.width,sm(.04f,.17f,root(p.x*p.x+p.y*p.y)));
    return o+(a*p.x+b*p.y)*spread+z*p.z;
   };
   V u=point(model[j].p),v=point(model[j+1].p),w=point(model[j+2].p);
   if(u.z>.055f&&v.z>.055f&&w.z>.055f){
    // Projected samples cannot cover any pixel if they fit between
    // consecutive pixel centres on either axis.
    auto line=[&](float x,float z){return fl(x*fov/z+.5f);};
    if(!(W&1)&&line(u.x,u.z)==line(v.x,v.z)&&line(v.x,v.z)==line(w.x,w.z))continue;
    if(!(H&1)&&line(u.y,u.z)==line(v.y,v.z)&&line(v.y,v.z)==line(w.y,w.z))continue;
   }
   V n=model[j].normal;
   n={n.x*cos1(s.turn)-n.y*sin1(s.turn),n.x*sin1(s.turn)+n.y*cos1(s.turn),n.z};
   U pigment=model[j].color;
   V base=unpack(pigment);
   if(!(pigment>>24))base=base*s.leaf*(255.f/128);
   U ink=pack(mix(light(base,sat(dot(n,sun)*.78f+.2f+n.z*.18f)),haze,s.mist));
   tri(u,v,w,ink,ink,ink);
  }
  if(interaction::kind==1&&interaction::x==s.base.x&&interaction::y==s.base.y)interaction::add(start,count);
  if(count>24000){raster(0,count);count=0;interaction::used=0;}
 }
 raster(0,count);count=0;interaction::used=0;
}
}
