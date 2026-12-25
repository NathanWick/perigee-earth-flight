// A render-only extension to the encounter neighbourhood. Keep the
// territory search inside the 21x21 removal journal page (41 m cells).
namespace wildlifeView {
constexpr int surveyRadius=360,routeMargin=45;
// A drawn rifle looks farther, but only along the view. The circle around
// the player stays as it is, so distant herds cost a wedge and not a disc.
// A crowded reserve draws in the far end a little at a time, so the herds in
// front stay whole and the frame stays short. Open country gets it all.
float sightAsked,crowd=.5f,crowdClock;
API(huntRange) void huntRange(float metres){
 sightAsked=metres>0?mn(1600,metres):0;
 if(!sightAsked)crowd=.5f;
 sightReach=sightAsked*crowd;
}
API(huntReach) float huntReach(){return sightReach;}
void settle(int vertices,int targets){
 const float dt=T-crowdClock;crowdClock=T;
 if(!sightAsked||dt<=0||dt>1)return;
 const float load=mx(vertices/120000.f,targets/800.f);
 if(load>1||load<.7f)crowd=mn(1,mx(.35f,crowd*(1+mn(6*dt,.25f)*mx(-1,mn(.35f,.85f/mx(.1f,load)-1)))));
 sightReach=sightAsked*crowd;
}
float localReach(){return surveyView?surveyRadius:bonds::wide()?275:235;}
float reach(){return hunting()?mx(localReach(),sightReach):localReach();}
// Does a circle on the map meet the view? Allow for relief above and below
// the eye. A pitched view widens in plan toward its far corners.
bool ahead(float dx,float dy,float r){
 const float level=root(sq(front.x)+sq(front.y));
 if(level<.05f)return false;
 const float along=(front.x*dx+front.y*dy)/level,side=ab(front.x*dy-front.y*dx)/level;
 const float spread=aspect/mx(.2f,level-ab(front.z)*viewScale);
 return along>-r&&side<mx(0,along)*spread+r*(1+spread);
}
// Is a territory searched this frame? Residents may have left their home.
bool searched(float x,float y,float pad=0){
 const float dx=x-X,dy=y-Y,d2=sq(dx)+sq(dy);
 if(d2<=sq(localReach()+routeMargin+pad))return true;
 return hunting()&&d2<=sq(sightReach+routeMargin+pad)&&ahead(dx,dy,routeMargin+pad);
}
// How large an animal looks through this lens, in pixels of a 1080-line
// view. The drawing resolution moves with the frame rate and must not
// decide who is worth drawing.
float apparent(float k){return 1.5f*k*540/viewScale;}
// Too small to make out, so not worth a route or a target.
bool noticeable(float k,float d2){return sq(apparent(k))>12*d2;}
float ceiling(){return surveyView?680:420;}
API(animalReach) float animalReach(){return reach();}
API(animalCeiling) float animalCeiling(){return ceiling();}
bool enabled(){return h<ceiling()&&!planet::barren();}
bool water(int t){return !casts::has(t)&&lives::all[t].aquatic;}
bool wing(int t){return t==139||t==10||t==11||(t>=21&&t<=23)||(t>=79&&t<=86)||(t>=126&&t<=131);}
V coat(int t){
 if(casts::has(t))return casts::tone(t);
 if(t>=27)return rgb(zoo::animals[t-27].color);
 if(t>=13&&t<26)return rgb(migration::coats[t-13]);
 constexpr U colors[]={0xc57b42,0xb46b31,0x704328,0xd95b21,0x858886,0x613822,
                       0x998171,0x92512c,0xe1dbc0,0x674335,0x49382a,0xe79846,0x427994};
 return rgb(t==26?0xdce6f5:colors[t]);
}
// Through a sight, keep the real animal for as long as it covers more than
// a few pixels. A weak zoom gives way to the shape sooner.
float sighted(float end,float k){
 return hunting()?mx(end,mn(sightReach,apparent(k)/8)):end;
}
// The far shape has taken over from every skin past this distance.
float skinRange(){
 const float end=bonds::wide()?122:75;
 return params[254]?mn(142,end*bonds::detail()):end;
}
// An oriented body with a light back and a darker head. It participates
// in normal terrain depth testing. Bring it up inside the distant rig
// before retiring the skin, using a stable interval per individual.
// Return true when this animal no longer needs articulated triangles.
bool distant(U id,int t,V foot,V tail,float k,float yaw,float rest,bool ambient=false,float phase=0){
 V delta=geographic((foot-eye)+(tail-cameraTail));
 float d2=sq(delta.x)+sq(delta.y),dist=root(d2+sq(delta.z));
 float stagger=rand1(id^0x22d61u);
 float end=bonds::wide()?98+24*stagger:58+17*stagger;
 if(params[254])end=mn(142,end*bonds::detail());
 end=mx(end,sighted(end,k)*(.86f+.14f*stagger));
 float blend=ambient?1:sm(.78f*end,end,dist);
 if(blend<=0)return false;
 float limit=reach()*(.88f+.12f*rand1(id+76));
 float top=ceiling()*(.87f+.13f*rand1(id+58));
 int look=avian::lookOf(t);
 const bool air=wing(t)||look>=0;
 // A high bird is close to a high camera, however far down the ground is.
 float strength=sm(limit,.69f*limit,root(d2))*sm(top,.66f*top,air?mn(h,ab(delta.z)):h);
 if(strength<=.002f||count>vertexLimit-60)return true;
 bool wet=water(t);
 float back=wet?0:air?.21f:t==0||t==1||t==7||t==26?.96f:t==14?1.34f:t==6?.32f:t>=27?.39f:.68f;
 float length=t==6?.38f:t==13?.87f:t>=27?.53f:.65f;
 // A few pixels at survey scale, without displacing the footprint or
 // inflating tiny insects to the size of elk. Ease away at the edges.
 float angular=surveyView?mx(.005f,mn(.008f,3/mx(1,fov))):.0022f;
 float apparent=dist*angular*sm(.07f,.64f,k);
 float scale=root(k*k+apparent*apparent)*blend*strength;
 if(scale<.008f)return blend>=1;
 V mid=delta+V{0,0,k*back*(1-.38f*rest)};
 if(!visibleCam(projectRay(mid),2*scale)||hiding::sphere(foot+tail,2*scale+k))return true;
 // Wings are what anyone sees of a far bird, so it keeps them, and beats.
 if(look>=0&&!surveyView){
  look=avian::dress(look,id,t,k);
  if(avian::twoShapes(look))foot.z-=avian::sunk(look,k,rest>.5f&&waterDepth(foot.x,foot.y)>.24f*k);
  const int detail=crowdLOD;const V priorTail=modelTail;
  LocalRig tile;modelTail=tail;crowdLOD=2;
  space(foot,yaw,scale,dist);avian::tilt(1-rest);
  if(scale<.008f*dist)avian::mark(look,1-rest,phase);else avian::draw(look,t,dist,scale,id,1-rest,phase);
  crowdLOD=detail;modelTail=priorTail;
  return blend>=1;
 }
 float co=cos1(yaw),si=sin1(yaw);
 V forward={co,si,0},side={-si,co,0},up={0,0,1};
 V a=projectRay(mid-forward*(length*scale)),b=projectRay(mid+forward*(length*.82f*scale));
 V l=projectRay(mid-side*((air?.72f:.31f)*scale)),r=projectRay(mid+side*((air?.72f:.31f)*scale));
 V high=projectRay(mid+up*(.32f*scale)),low=projectRay(mid-up*(.31f*scale));
 V nose=projectRay(mid+(forward*(length*1.37f)+up*(wet||air?0:.23f-.33f*rest))*scale);
 V color=coat(t);
 float hazeWeight=fog(dist);
 U topCoat=pack(mix(light(color,.84f),haze,hazeWeight));
 U flank=pack(mix(light(color,.35f),haze,hazeWeight));
 U dark=pack(mix(light(color*.49f,.26f),haze,hazeWeight));
 auto face=[](V p,V q,V r,U c){tri(p,q,r,c,c,c);};
 face(a,l,high,flank);face(l,b,high,topCoat);face(b,r,high,topCoat);face(r,a,high,flank);
 face(a,l,low,dark);face(l,b,low,dark);face(b,r,low,dark);face(r,a,low,dark);
 face(l,high,nose,flank);face(r,high,nose,dark);face(l,low,nose,dark);face(r,low,nose,dark);
 return blend>=1;
}
}
