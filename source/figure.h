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
struct Glove {V hide,pad,trim;float size;bool fine;bool bare=false;};
// Phalanges between explicit joints. The tip is closed and slightly padded.
void digit(const V *p,int n,float r,const Glove &g){
 int sides=g.fine?8:5;
 for(int i=0;i+1<n;i++){
  float a=r*(1-.10f*i),b=r*(1-.10f*(i+1));
  rod(p[i],p[i+1],a,b,g.hide,sides);
  V x=axisX,y=axisY,z=axisZ;axisX={1,0,0};axisY={0,1,0};axisZ={0,0,1};
  if(g.fine||i+2==n)oval(p[i+1],{b*1.03f,b*1.03f,b*1.03f},i+2==n?g.pad:g.hide,sides);
  axisX=x;axisY=y;axisZ=z;
 }
 if(!g.bare||!g.fine||n<3)return;
 // A nail sits on the outside of the bend.
 V d=norm(p[n-1]-p[n-2]),bend=norm(p[n-1]-p[n-2])-norm(p[n-2]-p[n-3]);
 V out=(bend-d*dot(bend,d))*-1;
 if(dot(out,out)<.0004f)return;
 float e=r*(1-.10f*(n-1));
 V x=axisX,y=axisY,z=axisZ;axisX=d;axisZ=norm(out);axisY=cross(axisZ,axisX);
 // The upper half is all that shows, so a small fan is enough.
 V c=p[n-1]+d*(e*.12f),top=c+axisZ*(e*1.10f);
 for(int i=0;i<8;i++){
  float u=TAU*i/8,v=TAU*(i+1)/8;
  V q=c+axisX*(cos1(u)*e*.80f)+axisY*(sin1(u)*e*.62f)+axisZ*(e*.80f),w=c+axisX*(cos1(v)*e*.80f)+axisY*(sin1(v)*e*.62f)+axisZ*(e*.80f);
  soft(bead(q,sheen(axisZ,g.trim),axisZ),bead(w,sheen(axisZ,g.trim),axisZ),bead(top,sheen(axisZ,g.trim),axisZ));
 }
 axisX=x;axisY=y;axisZ=z;
}
// Back of the hand between the wrist and the knuckles. Gloves carry a plate
// and stitched ridges, bare hands show soft tendons and knuckles.
void palm(V root,V along,V thumb,V out,const Glove &g){
 float s=g.size;
 Band r[]={{-.016f*s,.030f*s,.026f*s,0,g.hide},{.012f*s,.034f*s,.026f*s,0,g.hide},{.05f*s,.044f*s,.025f*s,0,g.hide},
  {.082f*s,.047f*s,.021f*s,0,g.hide},{.097f*s,.041f*s,.013f*s,0,g.hide},{.102f*s,.02f*s,.004f*s,0,g.hide}};
 loft(root,along,thumb,r,6,g.fine?12:7);
 if(!g.fine)return;
 V back=out*-1;
 for(int i=0;i<4;i++){
  V k=root+thumb*((1.5f-i)*.0225f*s)+back*(.017f*s);
  if(g.bare)rod(k+along*(.045f*s)-back*(.0045f*s),k+along*(.088f*s)-back*(.003f*s),.005f*s,.0085f*s,mix(g.hide,g.pad,.25f),6);
  else rod(k+along*(.04f*s),k+along*(.082f*s),.004f*s,.0075f*s,g.pad,6);
 }
 V plate=root+along*(.055f*s)+back*(.0095f*s);
 if(!g.bare)rod(plate-along*(.011f*s),plate+along*(.010f*s),.012f*s,.016f*s,g.trim,6);
 // A round wrist keeps a bent hand from ending in a corner past the sleeve.
 V x=axisX,y=axisY,z=axisZ;axisX=along;axisY=thumb;axisZ=back;
 oval(root+along*(.002f*s)+back*(.002f*s),{.036f*s,.040f*s,.036f*s},g.hide,12);
 axisX=x;axisY=y;axisZ=z;
}
// At a distance a hand is a few pixels wide. One rounded shape holds the pose.
V mitt(V center,V along,const Glove &g){
 V x=axisX,y=axisY,z=axisZ;axisX=along;axisY=across(V{0,0,1},along,V{1,0,0});axisZ=cross(axisX,axisY);
 oval(center,{.078f*g.size,.044f*g.size,.036f*g.size},g.hide,5);
 axisX=x;axisY=y;axisZ=z;
 return center-along*(.056f*g.size);
}
// Fingers close around a handle of the given radius. The thumb lies on the
// side of the tool head. Returns the wrist, where the sleeve must end.
V grip(V center,V handle,V elbow,float radius,int k,const Glove &g){
 float s=g.size;handle=norm(handle);
 V along=across(center-elbow,handle,front);
 V out=cross(handle,along)*float(k),back=out*-1;
 if(plain)return mitt(center,along,g);
 float R=radius+.0115f*s;
 V root=center+back*(radius+.020f*s)-along*(.058f*s);
 palm(root,along,handle,out,g);
 // Fingers have a fixed length, so they cover less of a wide object.
 float wide=sat((R-.058f)/.03f);
 auto turn=[&](float slim,float arc){return mix(slim,arc*s/R,wide);};
 auto around=[&](float a,float lift){return center+handle*lift+(back*cos1(a)+along*sin1(a))*R;};
 for(int i=0;i<4;i++){
  float lift=(1.5f-i)*.0225f*s,thick=(i==3?.0098f:.0115f)*s;
  V p[]={root+along*(.088f*s)+handle*lift,around(turn(1.32f,.075f),lift),around(turn(2.55f,.112f),lift),around(turn(3.72f-(i==3?.25f:0),i==3?.134f:.142f),lift)};
  digit(p,4,thick,g);
 }
 V p[]={root+along*(.022f*s)+handle*(.026f*s)+out*(.008f*s),around(turn(-1.35f,-.066f),.043f*s),around(turn(-2.55f,-.098f),.052f*s),around(turn(-3.45f,-.124f),.056f*s)};
 digit(p,4,.0132f*s,g);
 return root;
}
// An empty hand. Curl 0 is flat, 1 is a loose fist. The palm faces out.
V open(V center,V along,V out,float curl,int k,const Glove &g){
 float s=g.size;along=norm(along);if(plain)return mitt(center,along,g);out=across(out,along,front);
 V thumb=cross(along,out)*float(k),root=center-along*(.052f*s);
 palm(root,along,thumb,out,g);
 for(int i=0;i<4;i++){
  float lift=(1.5f-i)*.0225f*s,len=(i==3?.058f:i==1?.080f:.073f)*s,thick=(i==3?.0098f:.0115f)*s;
  float c=curl*(1+.13f*i)+.05f*i;
  V d=norm(along+thumb*((1.5f-i)*.055f*(1-curl)));
  V p[4]={root+along*(.092f*s)+thumb*lift};
  float a=.62f*c;
  for(int j=0;j<3;j++){
   p[j+1]=p[j]+(d*cos1(a)+out*sin1(a))*(len*(j==0?.44f:j==1?.32f:.24f));
   a+=(j?.72f:1.05f)*c;
  }
  digit(p,4,thick,g);
 }
 V base=root+along*(.02f*s)+thumb*(.027f*s)+out*(.008f*s);
 V a=base+(along*.62f+thumb*(.70f-.35f*curl)+out*.35f)*(.043f*s);
 V b=a+(along*.86f+thumb*(.30f-.5f*curl)+out*(.3f+.3f*curl))*(.032f*s);
 V p[]={base,a,b,b+(along*.9f-thumb*(.1f+.35f*curl)+out*(.25f*curl))*(.022f*s)};
 digit(p,4,.0132f*s,g);
 return root;
}
// A flat phone rests on the palm. Fingers wrap the far edge and the thumb lies
// along the near edge. Out is the direction the glass faces.
V cradle(V c,V up,V out,float w,float d,float press,int k,const Glove &g){
 float s=g.size;V side=cross(up,out)*float(k);
 V along=norm(up*.80f-side*.60f),thumb=norm(side*.80f+up*.60f);
 V root=c-up*.052f+side*.004f-out*(d+.025f*s)-along*(.060f*s);
 palm(root,along,thumb,out,g);
 for(int i=0;i<4;i++){
  float y=(.034f-.0255f*i)*s,thick=(i==3?.0098f:.0115f)*s;
  V p[]={root+along*(.088f*s)+thumb*((1.5f-i)*.0225f*s),c-side*(w*.72f)+up*(y-.004f)-out*(d+.017f*s),
   c-side*(w+.0085f*s)+up*y-out*(d*.2f),c-side*(w-.003f)+up*(y+.002f)+out*(d+.0085f*s)};
  digit(p,4,thick,g);
 }
 V p[]={root+along*(.020f*s)+thumb*(.028f*s)+out*(.006f*s),c+side*(w+.017f*s)-up*(.052f*s)-out*(d*.6f),
  c+side*(w+.0135f*s-.002f*press)-up*(.018f*s)+out*(.003f*s),c+side*(w+.0125f*s-.004f*press)+up*(.014f*s)+out*(.002f*s)};
 digit(p,4,.0132f*s,g);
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
