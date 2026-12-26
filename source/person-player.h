// The player and their friends. The suit rig in camp.h works out where the
// joints are for every way to walk, swim, ride, climb and fly. It hands them
// over one limb at a time, and finish() puts a person on them.
int flightFrom=-1,flightPose=0;V flightBody;   // the arms and tools that lean into flight
int leanSkip[2];                  // the person, who leans already
struct Lean {
 V r0=norm(V{right.x,right.y,0}),f0={-r0.y,r0.x,0},r,f,u,origin;
 Lean(){
  const float turn=pilot[11],lean=pilot[12],fly=pilot[10];
  const V travel=f0*cos1(turn)+r0*sin1(turn);r=r0*cos1(turn)-f0*sin1(turn);
  f=travel*cos1(lean)-V{0,0,sin1(lean)};u=travel*sin1(lean)+V{0,0,cos1(lean)};
  origin=flightBody+u*(.77f*fly)-V{0,0,.755f*fly};
 }
 V turned(V v)const{return r*dot(v,r0)+f*dot(v,f0)+u*v.z;}
 V place(V v)const{return origin+turned(v-flightBody);}
 // The same for a point of the rig, which is not yet seen from the eye.
 V rig(V v)const{V q=place(geographic(v-(eye-modelTile)));q.x/=chartEast;return q+(eye-modelTile);}
};
namespace person {
// The ten outfits as looks. Colors come from the livery.
struct Role {int cut,face;float woman;};
constexpr Role roles[]={{people::Bald,0,0},{people::Ponytail,3,1},{people::Swept,6,0},{people::Ponytail,5,1},{people::Swept,1,0},{people::Ponytail,3,1},{people::Swept,7,0},{people::Short,8,0},{people::Bob,5,1},{people::Jagged,4,1},{people::Short,2,0}};
constexpr int crewFace[]={6,3,2,3,6,3,0,4,1,7,4,2};
constexpr bool crewWoman[]={0,1,0,1,0,1,0,1,0,0,1,0};
// The characters that players wear, by slot. Without constinit the module fills
// them in again at every call from the page, and a worn face or build is lost.
constinit Wear guests[12]={};
Wear player(int style){
 Wear w;const U skin=skinTone(style,pilot[40])&0xffffff;
 if(style==11){
  if(people::guise){w=guests[people::slotNow];if(w.gear==Binoculars)w.gear=None;if(w.gear!=Air)w.gloved=0;}
  else{w=dress(people::crew[people::chosen],{},.30f,.13f,Pack,crewFace[people::chosen],crewWoman[people::chosen]);}
  w.look.skin=skin;
 }else{
  const Livery kit=livery(style);const outfit::Look &l=outfit::looks[style];const Role &r=roles[style];
  w.look={skin,l.hair,l.streak,l.iris,kit.cloth,kit.shell,kit.shell,kit.sole,kit.sole,kit.trim,r.cut,people::Bare,0,.4f};
  w.woman=r.woman;w.face=r.face;w.gear=None;w.parts=Suit|Face;w.costume=style;w.open=0;w.hem=0;
  if(!style){w.heavy=1;w.shape.shoulders=1.16f;w.parts=Suit;} // The pioneer wears a pressure suit and helmet.
 }
 return w;
}
}
bool sealed(int style,V &hide,V &cuff){
 (void)style;if(!people::guise||person::guests[people::slotNow].gear!=person::Air)return false;
 const auto &l=person::guests[people::slotNow].look;hide=rgb(l.boots);cuff=rgb(l.coat);return true;
}
namespace person {
// A hand that hangs free. It is only drawn if no tool asks for that arm later.
struct Idle {bool on;V at,along,in,elbow;float curl;int side,style;};
struct Doll {
 Idle idle[2];
 bool open=false,whole=false,arm[2],leg[2];int style;float pace,sit;
 V shoulder[2],elbow[2],wrist[2],hip[2],knee[2],ankle[2],toe[2],level_[2];
 V eyes,hips,across,up,gaze,tail;float guarded;
 void start(int s){*this=Doll{};open=true;style=s;tail=modelTail;guarded=guard;for(int k=0;k<2;k++)arm[k]=leg[k]=idle[k].on=false;}
 void finish(int level=-1);
} doll;
// Draw whoever the rig has described, when the rig is done with them.
struct Finish {~Finish(){doll.finish();}};
void Doll::finish(int level){
 if(!open)return;
 open=false;
 if(!whole&&!leg[0]&&!leg[1])return;
 Wear w=player(style);
 if(!whole)w.parts=w.parts&~Face|Low;
 if(whole&&style&&equipment::kit[equipment::Head])w.parts&=~Face;
 if(w.parts&Low)w.gear=None,w.costume=0;
 const bool masked=whole&&style==11&&people::guise&&people::guise->mask;
 if(masked)w.parts&=~Face;
 const V look=eyes-(eye-modelTile);
 if(level<0)level=portrait::active||!whole||dot(look,look)<sq(people::closeUp())?2:1;
 const Joints j=joints(w);const V rest=headRest(w);
 const Model *m=model(w,level);if(!m)return;
 const float s=1.72f/rest.z,tall=(rest.z-j.hips.z)*s;
 const V oldTail=modelTail;const float oldGuard=guard;modelTail=tail;guard=guarded;
 Pose p;p.size=s;
 const V U_=norm(eyes-hips),F_=norm(cross(up,across)),axis=whole?U_:up;
 const V ahead=norm(cross(axis,across)),R=norm(cross(ahead,axis));(void)F_;
 // Eyes and boots stay where the rig has them. A person on foot has longer
 // legs than the old suit, and a seated one keeps their seat.
 const float long_=whole?root(dot(eyes-hips,eyes-hips)):.82f,stretch=mix(1,mx(.9f,mn(1.16f,long_/tall)),sit);
 const V H=whole?eyes-ahead*((rest.y-j.hips.y)*s)-axis*(tall*stretch):hips+axis*(.82f-tall);
 p.body={H,R*s,ahead*s,axis*(s*stretch),1};
 V side=leg[0]&&leg[1]?norm(hip[0]-hip[1]):R;
 p.pelvisR=side;p.pelvisF=norm(cross(axis,side));p.pelvisR=norm(cross(p.pelvisF,axis));
 for(int k=0;k<2;k++){
  const float q=k?-1:1;
  p.hip[k]=H+p.pelvisR*(j.hip.x*q*s);
  if(leg[k]){
   const V rise=norm(cross(level_[k],toe[k]));
   p.ankle[k]=ankle[k]-rise*(.111f-j.ankle.z*s);p.toe[k]=toe[k];
   p.kneeAhead[k]=norm(knee[k]-mix(hip[k],ankle[k],.5f)+toe[k]*.03f);
  }else{p.toe[k]=ahead;p.ankle[k]=p.hip[k]-axis*(.86f*s);p.kneeAhead[k]=ahead;}
  p.knee[k]=bend(p.hip[k],p.ankle[k],span(j.hip,j.knee)*s,span(j.knee,j.ankle)*s,p.kneeAhead[k],9);
  V o=p.body.at((j.shoulder.x)*q,j.shoulder.y-j.hips.y,j.shoulder.z-j.hips.z);
  if(arm[k]){
   const V d=wrist[k]-o;const float up_=dot(norm(d),axis);
   o=o+axis*(.045f*s*sm(.0f,.9f,up_))+ahead*(.03f*s*sm(.3f,1,dot(norm(d),ahead)));
   p.wrist[k]=wrist[k];p.elbowBack[k]=norm(elbow[k]-mix(shoulder[k],wrist[k],.5f)-ahead*.004f);
  }else{p.wrist[k]=o-axis*(.52f*s)+ahead*(.05f*s)+R*(.05f*s*q);p.elbowBack[k]=ahead*-1;}
  p.shoulder[k]=o;p.elbow[k]=bend(o,p.wrist[k],span(j.shoulder,j.elbow)*s,span(j.elbow,j.wrist)*s,p.elbowBack[k],9);
 }
 for(const Idle &q:idle)if(q.on)figure::open(q.at,q.along,q.in,q.curl,q.side,gloves(q.style,false),q.elbow);
 const people::Guise *g=style==11?people::guise:nullptr;
 const V nape=visages[w.face].skull,collar=p.body.at(0,rest.y+nape.y-j.hips.y,rest.z+nape.z-j.hips.z);
 people::Frame h;h.s=s*headSize(g?g->head:1);
 h.f=whole?norm(gaze):ahead;h.r=norm(cross(h.f,axis));h.u=cross(h.r,h.f);
 if(g){h.r=h.r*g->wide;h.u=h.u*g->tall;}
 h.p=collar-(h.f*nape.y+h.u*nape.z)*h.s;p.head=h;p.gaze=h.f;
 p.blink=sm(.988f,.998f,cos1(T*1.21f+people::chosen*1.7f+style));p.smile=g?mn(1,g->smile+.25f):.8f;
 Bone4 bone[Bones];bones(w,j,p,bone);
 const int from=count;
 // Level with the ground, whichever way the body leans.
 const V flatR=norm(V{R.x,R.y,0}),flatF={-flatR.y,flatR.x,0};
 air={flatR*pilot[73]+flatF*pilot[74],pilot[72]};
 draw(*m,bone,p.blink,p.smile,guestStance||pilot[0]==4?0:dustCoat);
 air={};
 if(masked&&!equipment::kit[equipment::Head]){people::Frame f=h;f.p=f.p-h.u*(.050f*h.s);f.s*=1.13f/s;people::mask(f,h.f,pace,level);}
 modelTail=oldTail;guard=oldGuard;
 if(flightFrom>=0){leanSkip[0]=from;leanSkip[1]=count;}
}
}
