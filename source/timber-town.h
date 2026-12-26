#include "fittings-view.h"
namespace framewood {
// One member. `i` moves on past the ones it could be drawn together with. A
// loose one is a copy that stands elsewhere (adrift-view.h).
void plank(const Timber &q,int &i,bool loose,bool map,float reach,float damp){
  float d2=dot(eye-q.center,eye-q.center);
  if(!loose&&!shadowPass&&!timberPart::owns(i,d2,18*root(detailScale)))return;
  // Distant elevated decks need their load-bearing posts beneath the
  // roof. Keep long planks as one broad face and omit only fine trim.
  bool support=(q.style==2&&q.length>5&&q.w>=.2f)||(q.style==1&&q.w>.25f);
  float limit=shadowPass?casters::active?q.w>.2f||q.style==3?112:52:68:q.style==3?1650:support?860:q.w>.215f?420:q.style==2?205:q.w<.1f?78:150;
  // A single exposed face per surviving structural board preserves
  // the real footprint, including missing planks and collapsed lots.
  if(q.style==5)limit=shadowPass?0:q.length+q.w>1?34:24;
  else if(q.style==7)limit=shadowPass?0:20;
  else if(i>=parkEnd&&q.style==2&&!shadowPass)limit=q.w<.06f?60:95;
  bool broad=map&&(q.style==3||support);
  if(d2>sq(broad?reach:shadowPass?limit:limit*rangeScale)||(!shadowPass&&!visible(q.center,q.length*.5f+q.w+.2f))||obscuresShip(q.center))return;
  float d=root(d2);space(q.a,0,1,d);
  if(q.style==7){fittings::glint(q);return;}
  // Rooms are swept and doors oiled. Everything outside greys with the years.
  ages::Wearing coat(q.tint?ages::Painted:ages::Timber,i*9871,damp,q.style==5||q.style==6?regions::day:0);
  V a=q.a,b=q.b;
  if(broad&&d>reach*.78f){
   V half=q.axis*(.5f*q.length*sm(reach,.78f*reach,d));
   a=q.center-half;b=q.center+half;
  }
  if(broad&&!q.t&&d>650){
   // A narrow upright silhouette replaces the round support.
   V side=norm(cross(q.axis,eye-q.center))*q.w;
   V col=grove::heartwood(q.bark);
   surface(a-side,b-side,b+side,col);surface(a-side,b+side,a+side,col);
   return;
  }
  bool near=d<18*root(detailScale)&&!shadowPass;
  float k=.89f+.19f*rand1(i*9871);
  if(q.t){
   V u=q.side*q.w,v=q.normal*q.t;
   V col=(q.tint?ages::worn(rgb(q.tint)):grove::heartwood(q.bark))*k;
   if(q.style==3&&winterCover(a.x,a.y)>.01f)col=mix(col,rgb(0xe8f2f4),winterCover(a.x,a.y)*.8f);
   if(!shadowPass&&d>58*detailScale&&((broad&&d>650)||ab(dot(eye-q.center,q.normal))>q.t+guard+q.w*2)){
    // Keep the outward normal of the visible face. The two pitches of
    // a roof have opposite local axes, even when both face the sky.
    float sign=dot(eye-a,v)>0?1:-1;
    // Merge touching courses at distance. A cut or a different
    // footprint ends the run, so no proxy spans an edited opening.
    if(broad&&d>650){
     V shift={};
     while(!loose&&i+1<total){
      auto &next=parts[i+1];
      if(next.style!=q.style||next.lot!=q.lot||next.tint!=q.tint||next.bark!=q.bark||
         next.w!=q.w||next.t!=q.t||i+1==held||next.lost())break;
      V step=next.center-parts[i].center;
      if(ab(dot(step,q.side)-2*q.w)>.002f||ab(dot(step,q.normal))>.001f||
         ab(dot(step,q.axis))>.001f||ab(next.length-q.length)>.001f||
         dot(next.axis,q.axis)<.99999f||dot(next.side,q.side)<.99999f)break;
      shift=next.center-q.center;++i;
     }
     a=a+shift*.5f;b=b+shift*.5f;u=u+shift*.5f;
    }
    V w=v*sign,across=u*sign;
    surface(a+w-across,b+w-across,b+w+across,col);
    surface(a+w-across,b+w+across,a+w+across,col);return;
   }
   if(near&&!q.tint&&(i<parkEnd||!parkEnd||d<7)){
    float p[16]={};p[6]=q.w;p[7]=float(q.bark);p[9]=q.side.x;p[10]=q.side.y;p[11]=q.side.z;p[12]=q.t;
    grove::sawnBoard(a,b,p);return;
   }
   auto panel=[&](V c,V e,V f,V tint){
    if(!shadowPass&&dot(eye-c,c-q.center)<-guard*root(dot(c-q.center,c-q.center)))return;
    surface(c-e-f,c+e-f,c+e+f,tint);surface(c-e-f,c+e+f,c-e+f,tint);
   };
   V l=q.axis*(.5f*q.length);
   for(int s=-1;s<=1;s+=2){
    panel(q.center+v*s,l,u*s,col);
    panel(q.center+u*s,v,l*s,col*.76f);
    panel(q.center+l*s,u,v*s,col*1.06f);
   }
  }else if(q.style==4&&near){
   float p[14]={};p[6]=q.w;p[7]=float(q.bark);p[11]=q.length;
   grove::turnedWood(a,b,p,q.length);
  }else{
   // A structural log is closed at both ends. Never send it through
   // decorative rod simplification (three sides on compact displays).
   float pixels=q.w*fov*root(detailScale)/mx(.2f,d-q.length*.5f);
   int sides=shadowPass?casters::active&&d>26?6:10:pixels>=5?16:pixels>=2?12:8;
   grove::timber(a,b,q.w,q.style==4?0xd69a54:q.bark,0,sides,pixels>=3);
  }
}
// Returns whether every piece in sight found room in the buffer.
bool draw(){
 const bool map=surveyView&&!shadowPass;
 const float reach=mx(mx(3600,1.25f*detailTop),1750*rangeScale);
 if(!total||h>(map?reach:1750*rangeScale))return true;
 float old=fade;
 const float damp=ages::shown()?1-dryland(X,Y):0;
 // Large assemblies share a vertex budget with other batches. Submit all
 // roof courses before the fine spindles so a turn cannot cut a roof in half.
 for(int pass=0;pass<2;pass++)for(int i=0;i<total&&(shadowPass||count<CAP-74000);i++){
  auto &q=parts[i];if(casters::skips(i)||(q.style==3)!=(pass==0)||q.lost()||i==held||q.style==6)continue;
  plank(q,i,false,map,reach,damp);
 }
 fade=old;
 return shadowPass||count<CAP-74000;
}
}
