float angleOf(float,float);
// Shared body parts for the pilot, crew, rangers and animals. Everything here
// is drawn from the current joints, so a pose never has a second skeleton.
namespace figure {
V turned(V v,V axis,float a){
 float c=cos1(a),s=sin1(a);
 return v*c+cross(axis,v)*s+axis*(dot(axis,v)*(1-c));
}
V across(V v,V axis,V spare){
 V q=v-axis*dot(v,axis);
 return norm(dot(q,q)<.0001f?spare-axis*dot(spare,axis):q);
}
// One cross section: position along the bone in metres, half width, half
// depth, depth offset and colour. Equal positions make a crisp seam.
struct Band {float at,w,d,o;V col;};
// Set for one distant person at a time: six-sided limbs and closed hands.
bool plain=false;
void loft(V a,V axis,V side,const Band *r,int n,int sides=10){
 if(crowdLOD)sides=crowdLOD>1?4:5;
 else if(guard>0&&quick&&sides>6)sides=6;
 else if(plain&&sides>6)sides=6;
 if(sides>16)sides=16;
 V depth=cross(axis,side);
 const bool handed=bodyChip::openRings(sides,n);
 Corner prev[17]={};
 for(int j=0;j<n;j++){
  int lo=j,hi=j;
  while(lo>0&&(lo==j||r[j].at-r[lo].at<.0005f))lo--;
  while(hi<n-1&&(hi==j||r[hi].at-r[j].at<.0005f))hi++;
  float span=mx(.0005f,r[hi].at-r[lo].at);
  float dw=(r[hi].w-r[lo].w)/span,dd=(r[hi].d-r[lo].d)/span,o=(r[hi].o-r[lo].o)/span;
  V center=a+axis*r[j].at+depth*r[j].o;
  float w=mx(.0001f,r[j].w),d=mx(.0001f,r[j].d);
  if(handed){bodyChip::ring(center,axis,side,depth,w,d,dw,dd,o,r[j].col,r[j].col,sides,j&&r[j].at-r[j-1].at>.00005f);continue;}
  Corner last={},old={};
  for(int i=0;i<=sides;i++){
   float c=cos1(TAU*(i%sides)/sides),s=sin1(TAU*(i%sides)/sides);
   V out=side*(c*d)+depth*(s*w);
   float slope=(dw*c*c*d+(dd*s+o)*s*w);
   V n=norm(out-axis*slope);
   Corner q=bead(center+side*(w*c)+depth*(d*s),sheen(n,r[j].col),n);
   if(i&&j&&r[j].at-r[j-1].at>.00005f){soft(old,last,q);soft(old,q,prev[i]);}
   old=prev[i];prev[i]=last=q;
  }
 }
}
// A muscle with rounded ends. Swell is relative to the thicker joint and
// back moves the belly of the muscle along the depth axis.
void limb(V a,V b,V ahead,float r0,float r1,float swell,float back,V c0,V c1,int sides=9){
 V d=b-a;float len=root(dot(d,d));if(len<.0001f)return;
 V f=d*(1/len),depth=across(ahead,f,axisZ),side=cross(depth,f);
 float m=mx(r0,r1)*swell;
 Band r[]={{-.62f*r0,.42f*r0,.42f*r0,0,c0},{-.24f*r0,.86f*r0,.86f*r0,0,c0},
  {.05f*len,r0,r0,0,c0},{.30f*len,m,m*1.03f,back,c0},{.64f*len,mix(m,r1,.62f),mix(m,r1,.62f),back*.5f,mix(c0,c1,.5f)},
  {.96f*len,r1,r1,0,c1},{len+.28f*r1,.86f*r1,.86f*r1,0,c1},{len+.66f*r1,.38f*r1,.38f*r1,0,c1}};
 loft(a,f,side,r,8,sides);
}
// The colours of a hand and its size. Fine hands belong to the player's own
// view and to people close by, bare ones show skin, nails and a paler palm.
struct Glove {V hide,pad,trim;float size;bool fine;bool bare=false;};
// One sculpted human hand (source/human-hand.mjs) serves everyone. A pose
// only turns its joints: bones keep their length, and skin near a joint is
// carried by the two bones that meet there.
#include "hand-mesh.h"
struct Bone {V at,f,b,s;V operator()(V q)const{return s*q.x+f*q.y+b*q.z;}};
struct Hand {
 static Hand last;
 Bone palm,arm,bone[5][3];float size=1,mirror=1;
 static Bone along(V at,V f,V back,float mirror,V spare){
  f=norm(f);back=across(back,f,spare);return {at,f,back,cross(f,back)*mirror};
 }
 // The palm faces out. A left hand is a mirrored right one.
 Hand(){}
 Hand(V root,V way,V out,V elbow,int k,float s):size(s),mirror(float(-k)){
  palm=along(root,way,out*-1,mirror,V{0,0,1});
  // The skin of the wrist runs on into the sleeve.
  V line=dot(elbow,elbow)>.0001f?norm(root-elbow):palm.f;
  arm=along(root,line,palm.b,mirror,palm.f);
 }
 V knuckle(int i)const{return palm.at+palm(digits[i].at)*size;}
 V rest(int i)const{return palm(digits[i].axis);}
 float length(int i,int j)const{return digits[i].len[j]*size;}
 // Turn one digit toward three points. Back says which way each bone's nail
 // side looks. The points only steer, so a digit never stretches.
 void turn(int i,const V *to,const V *back){
  V at=knuckle(i),spare=palm.b;
  for(int j=0;j<3;j++){
   V way=to[j]-at;if(dot(way,way)<1e-8f)way=j?bone[i][j-1].f:rest(i);
   bone[i][j]=along(at,way,back[j],mirror,spare);
   at=at+bone[i][j].f*length(i,j);spare=bone[i][j].b;
  }
 }
 // A point about a joint, or a direction when the joint is left out. Mixing
 // the two bones shortens the reach, so stretch it back over the bend.
 static V carry(const Bone &a,V p,const Bone &b,V q,float t){
  V v=mix(a(p),b(q),t);
  return t<=0||t>=1?v:v*root(dot(p,p)/mx(1e-12f,dot(v,v)));
 }
 void follow(int i,int j,float t,V p,V n,V &at,V &normal)const{
  if(i>4){at=palm.at+carry(arm,p,palm,p,t)*size;normal=carry(arm,n,palm,n,t);return;}
  const Digit &d=digits[i];const V side=cross(d.axis,d.up);
  auto own=[&](V v){return V{dot(v,side),dot(v,d.axis),dot(v,d.up)};};
  V q=p-d.at,u=own(q),m=own(n);
  if(!j){at=bone[i][0].at+carry(palm,q,bone[i][0],u,t)*size;normal=carry(palm,n,bone[i][0],m,t);return;}
  for(int k=0;k<j;k++)u.y-=d.len[k];
  at=bone[i][j].at+carry(bone[i][j-1],u,bone[i][j],u,t)*size;normal=carry(bone[i][j-1],m,bone[i][j],m,t);
 }
 // Where a bone takes the sculpture, in centimetres and in the axes of the
 // view, for God mode's copy of these hands. Bones count as in divine.js.
 template<class F> void write(float *o,F view)const{
  auto put=[&](int n,V a,V b,V c,V at){
   const V v[]={a,b,c,at};
   for(int i=0;i<4;i++){V q=view(v[i],i==3);float *m=o+n*16+i*4;m[0]=q.x;m[1]=q.y;m[2]=-q.z;m[3]=i==3;}
  };
  put(0,arm.s,arm.f,arm.b,arm.at);put(1,palm.s,palm.f,palm.b,palm.at);
  for(int i=0;i<5;i++){
   const Digit &d=digits[i];const V side=cross(d.axis,d.up);V start=d.at;
   for(int j=0;j<3;j++){
    const Bone &t=bone[i][j];
    auto to=[&](V v){return t(V{dot(v,side),dot(v,d.axis),dot(v,d.up)});};
    put(2+i*3+j,to({1,0,0}),to({0,1,0}),to({0,0,1}),t.at-to(start)*size);
    start=start+d.axis*d.len[j];
   }
  }
 }
 // The colour of one point, before the light.
 static V tone(const Glove &g,const Point &a){
  const V pale=mix(g.hide,rgb(0xffe2d2),.20f);
  V col=g.hide;const float under=a.under/255.f,shade=a.shade/255.f;
  if(g.bare)col=a.nail?g.trim:mix(mix(col,pale,under),g.pad,a.blood/255.f);
  else col=mix(col,g.pad,.35f*under);
  // Light passes through skin, so a fold is warm before it is dark.
  return col*mix(g.bare?V{.80f,.60f,.54f}:V{.62f,.62f,.62f},V{1,1,1},shade);
 }
 // A hand in these colours, kept for the graphics card. Its bones count as in
 // write(). Points follow two bones, and a third by the last weight.
 static const kept::Model *model(const Glove &g){
  const float tones[]={g.hide.x,g.hide.y,g.hide.z,g.pad.x,g.pad.y,g.pad.z,g.trim.x,g.trim.y,g.trim.z};
  const unsigned long long key=bodyChip::Key().with(0x68616e64u).with(tones).with(int(g.fine)*2+int(g.bare)).v|1;
  kept::Model *m=kept::find(key,false);if(!m||m->key)return m;
  const Point *p=g.fine?nearPoints:farPoints;const unsigned short *f=g.fine?nearFaces:farFaces;
  const int n=g.fine?sizeof nearPoints/sizeof *nearPoints:sizeof farPoints/sizeof *farPoints,corners=g.fine?sizeof nearFaces/sizeof *nearFaces:sizeof farFaces/sizeof *farFaces;
  for(int i=0;i<n;i++){
   const Point &a=p[i];const int digit=a.joint>>2,j=a.joint&3,own=digit>4?1:2+3*digit+j;
   kept::points[kept::pointsUsed+i]={V{float(a.p[0]),float(a.p[1]),float(a.p[2])}*1e-5f,norm(V{float(a.n[0]),float(a.n[1]),float(a.n[2])}),{},tone(g,a),
    {(unsigned char)(digit>4?0:j?own-1:1),(unsigned char)own,(unsigned char)(a.share?2+3*a.other:0)},{a.follow,a.trail,a.share},0,(unsigned char)(255-a.shade)};
  }
  for(int i=0;i<corners;i++)kept::faces[kept::facesUsed+i/3][i%3]=f[i];
  kept::keep(*m,key,n,corners/3);return m;
 }
 bool hand(const Glove &g)const{
  if(!bodyChip::open())return false;
  const kept::Model *m=model(g);if(!m)return false;
  bodyChip::Limb b[17]={{arm.s*size,arm.f*size,arm.b*size,arm.at,{}},{palm.s*size,palm.f*size,palm.b*size,palm.at,{}}};
  for(int i=0;i<5;i++){
   const Digit &d=digits[i];const V side=cross(d.axis,d.up);V start=d.at;
   for(int j=0;j<3;j++){
    const Bone &t=bone[i][j];
    auto to=[&](V v){return t(V{dot(v,side),dot(v,d.axis),dot(v,d.up)})*size;};
    b[2+i*3+j]={to({1,0,0}),to({0,1,0}),to({0,0,1}),t.at-to(start),start};
    start=start+d.axis*d.len[j];
   }
  }
  return bodyChip::wearModel(*m,b,17,1,0,0,size,true);
 }
 void draw(const Glove &g)const{
  if(hand(g)){last=*this;return;}
  static Corner skin[sizeof nearPoints/sizeof *nearPoints];
  last=*this;
  const bool close=g.fine;
  const Point *p=close?nearPoints:farPoints;
  const int points=close?sizeof nearPoints/sizeof *nearPoints:sizeof farPoints/sizeof *farPoints;
  const unsigned short *f=close?nearFaces:farFaces;
  const int corners=close?sizeof nearFaces/sizeof *nearFaces:sizeof farFaces/sizeof *farFaces;
  for(int i=0;i<points;i++){
   const Point &a=p[i];
   V q=V{float(a.p[0]),float(a.p[1]),float(a.p[2])}*1e-5f,n=norm(V{float(a.n[0]),float(a.n[1]),float(a.n[2])}),at,normal;
   follow(a.joint>>2,a.joint&3,a.follow/255.f,q,n,at,normal);
   if(a.share){V b,m;follow(a.other,0,a.trail/255.f,q,n,b,m);float t=a.share/255.f;at=mix(at,b,t);normal=mix(normal,m,t);}
   normal=norm(normal);
   float l=sat(dot(normal,sun)*.78f+.2f+normal.z*.18f);
   skin[i]=bead(at,tint(tone(g,a),l*mix(.72f,1.f,a.shade/255.f)),normal);
  }
  for(int i=0;i<corners;i+=3)soft(skin[f[i]],skin[f[i+1]],skin[f[i+2]]);
 }
};
Hand Hand::last;
// At a distance a hand is a few pixels wide. One rounded shape holds the pose.
V mitt(V center,V along,const Glove &g){
 V x=axisX,y=axisY,z=axisZ;axisX=along;axisY=across(V{0,0,1},along,V{1,0,0});axisZ=cross(axisX,axisY);
 oval(center,{.078f*g.size,.044f*g.size,.036f*g.size},g.hide,5);
 axisX=x;axisY=y;axisZ=z;
 return center-along*(.056f*g.size);
}
bool simple(){return plain||crowdLOD;}
// A handle lies slanted across the palm, so that it can point well forward of
// the knuckles before the wrist has to bend. The slant follows the forearm.
// Only an outstretched arm, which has no elbow to give, opens the fist further.
float slant(V arm,V handle){
 const float lean=dot(norm(arm),norm(handle));
 return mx(-.09f,mn(.44f,lean)+mx(0,lean-.75f)*.6f);
}
// Where the elbow has to be for a wrist to hold this handle without strain. A
// forearm nearly in line with the handle would fold the hand sideways, so it
// swings out: down, and to its own side. `Reach` is the length of a forearm.
V elbowFor(V center,V handle,V elbow,int k,V right,V up,V front,float reach){
 handle=norm(handle);V arm=norm(center-elbow);
 const float lean=dot(arm,handle),most=.74f,least=-.36f;
 V off=arm-handle*lean;
 // Straight along the handle there is no side to swing to, so give it one.
 V side=up*.25f-right*(.62f*k)+front*.45f;side=side-handle*dot(side,handle);
 off=norm(off+side*(.25f+.75f*sat((lean-.6f)*2.5f)));
 const float to=mx(least,mn(most,lean));
 return center-(handle*to+off*root(1-to*to))*reach;
}
// The same for a whole arm: the elbow can only turn about the line from the
// shoulder to the hand. It turns no further than the wrist needs.
V elbowRound(V shoulder,V center,V handle,V elbow){
 const V axis=norm(center-shoulder),mid=shoulder+axis*dot(elbow-shoulder,axis),a=elbow-mid,b=cross(axis,a);
 handle=norm(handle);
 V best=elbow;float least=1e9f;
 for(int i=0;i<13;i++){
  // 0, 1, -1, 2, -2 ... steps of 15 degrees.
  const float turn=(i&1?1:-1)*((i+1)>>1)*.26f;
  const V e=mid+a*cos1(turn)+b*sin1(turn);
  const float lean=dot(norm(center-e),handle),bend=mx(0,mx(lean-.74f,-.36f-lean));
  const float cost=bend*6+ab(turn)*.12f;
  if(cost<least){least=cost;best=e;}
 }
 return best;
}
// Fingers close around a handle of the given radius. The thumb lies on the
// side of the tool head. Returns the wrist, where the sleeve must end.
V grip(V center,V handle,V elbow,float radius,int k,const Glove &g){
 float s=g.size;handle=norm(handle);
 V along=across(center-elbow,handle,front);
 V out=cross(handle,along)*float(k),back=out*-1;
 if(simple())return mitt(center,along,g);
 const float tilt=slant(center-elbow,handle);
 const V way=along*::root(1-tilt*tilt)+handle*tilt;
 V root=center+back*(radius+.020f*s)-way*(.058f*s);
 Hand hand(root,way,out,elbow,k,s);
 // Angles run around the handle from the back of the hand over the fingers.
 auto around=[&](float a){return back*cos1(a)+along*sin1(a);};
 const float core=mx(radius,.011f*s);
 // Each bone touches the handle at its middle, so its ends stand off it.
 V to[3],face[3];
 auto wrap=[&](int i,int from,V at,float way,float climb){
  V flat=at-center;float lift=dot(flat,handle);flat=flat-handle*lift;
  float a=angleOf(dot(flat,along),dot(flat,back)),far=::root(dot(flat,flat));
  for(int j=from;j<3;j++){
   float len=hand.length(i,j),r=core+digits[i].r[j+1]*s*.96f,next=j==2?r:(::root(r*r+len*len*.17f));
   float c=(far*far+next*next-len*len)/mx(1e-6f,2*far*next);
   float step=c>=1?.12f:c<=-1?PI:angleOf(::root(1-c*c),c);
   lift+=climb*len;to[j]=center+handle*lift+around(a+way*step)*next;face[j]=around(a+way*step*.5f);
   a+=way*step;far=next;
  }
 };
 for(int i=0;i<4;i++){wrap(i,0,hand.knuckle(i),1,0);hand.turn(i,to,face);}
 // The thumb comes round the other side and rests along the fingers.
 V base=hand.knuckle(4);
 to[0]=base+norm(center+around(-1.55f)*(core+.020f*s)+handle*(.036f*s)-base)*hand.length(4,0);
 face[0]=around(-1.15f)+handle*.6f;
 wrap(4,1,to[0],-1,.2f);hand.turn(4,to,face);
 hand.draw(g);
 return root;
}
// An empty hand. Curl 0 is flat, 1 is a loose fist. The palm faces out.
V open(V center,V along,V out,float curl,int k,const Glove &g,V elbow={}){
 float s=g.size;along=norm(along);if(simple())return mitt(center,along,g);out=across(out,along,front);
 V thumb=cross(along,out)*float(k),root=center-along*(.052f*s);
 Hand hand(root,along,out,elbow,k,s);
 for(int i=0;i<4;i++){
  float c=curl*(1+.13f*i)+.05f*i+.05f,a=.62f*c;
  V d=norm(along+thumb*((1.35f-i)*.075f*(1-.8f*sat(curl)))),at=hand.knuckle(i),to[3],face[3];
  for(int j=0;j<3;j++){
   to[j]=at=at+(d*cos1(a)+out*sin1(a))*hand.length(i,j);face[j]=d*sin1(a)-out*cos1(a);
   a+=(j?.72f:1.05f)*c;
  }
  hand.turn(i,to,face);
 }
 V at=hand.knuckle(4),to[3];
 V way[]={along*.70f+thumb*(.60f-.30f*curl)+out*(.30f+.25f*curl),along*.86f+thumb*(.34f-.5f*curl)+out*(.22f+.3f*curl),along*.92f+thumb*(.16f-.55f*curl)+out*(.12f+.25f*curl)};
 for(int j=0;j<3;j++)to[j]=at=at+norm(way[j])*hand.length(4,j);
 V nail=thumb*(.62f+.3f*curl)-along*.3f-out*(.72f-.4f*curl),face[]={nail,nail,nail};
 hand.turn(4,to,face);
 hand.draw(g);
 return root;
}
// A flat phone rests on the palm. Fingers wrap the far edge and the thumb lies
// along the near edge. Out is the direction the glass faces.
V cradle(V c,V up,V out,float w,float d,float press,int k,const Glove &g){
 float s=g.size;V side=cross(up,out)*float(k);
 V along=norm(up*.80f-side*.60f),thumb=norm(side*.80f+up*.60f);
 V root=c-up*.052f+side*.004f-out*(d+.025f*s)-along*(.060f*s);
 if(simple())return mitt(root+along*(.052f*s),along,g);
 Hand hand(root,along,out,{},k,s);
 for(int i=0;i<4;i++){
  float y=(.034f-.0255f*i)*s;
  V to[]={c-side*(w*.72f)+up*(y-.004f)-out*(d+.017f*s),
   c-side*(w+.0085f*s)+up*y-out*(d*.2f),c-side*(w-.003f)+up*(y+.002f)+out*(d+.0085f*s)};
  V face[]={out*-1-side*.3f,side*-1-out*.5f,out*.8f-side*.6f};
  hand.turn(i,to,face);
 }
 V to[]={c+side*(w+.017f*s)-up*(.052f*s)-out*(d*.6f),
  c+side*(w+.0135f*s-.002f*press)-up*(.018f*s)+out*(.003f*s),c+side*(w+.0125f*s-.004f*press)+up*(.014f*s)+out*(.002f*s)};
 V nail=side*.85f+out*.45f,face[]={nail,nail,nail};
 hand.turn(4,to,face);
 hand.draw(g);
 return root;
}
// A boot with a heel, arch and toe box. Pitch turns it about the ankle.
void boot(V ankle,V toe,V up,V side,float s,V hide,V sole,V trim){
 V heel=ankle-toe*(.092f*s)-up*(.018f*s);
 Band r[]={{0,.034f*s,.038f*s,-.012f*s,hide},{.018f*s,.058f*s,.063f*s,0,hide},{.075f*s,.067f*s,.079f*s,.012f*s,hide},
  {.14f*s,.069f*s,.068f*s,-.002f*s,hide},{.21f*s,.079f*s,.054f*s,-.018f*s,hide},{.262f*s,.074f*s,.046f*s,-.026f*s,trim},
  {.294f*s,.052f*s,.034f*s,-.034f*s,trim},{.308f*s,.0f,.0f,-.044f*s,trim}};
 // The depth axis is cross(toe,side). Keep it pointing out of the ground.
 if(dot(cross(toe,side),up)<0)side=side*-1;
 loft(heel,toe,side,r,8,10);
 V low=heel-up*(.062f*s);
 Band q[]={{-.012f*s,.03f*s,.018f*s,0,sole},{.012f*s,.063f*s,.021f*s,0,sole},{.12f*s,.066f*s,.019f*s,0,sole},
  {.225f*s,.086f*s,.021f*s,0,sole},{.292f*s,.066f*s,.019f*s,.003f*s,sole},{.322f*s,.0f,.0f,.006f*s,sole}};
 if(!crowdLOD)loft(low,toe,side,q,6,8);
}
}
