// Ship-local metres, +Y toward the nose. The production fuselage is
// several overlapping closed shells. Cut all of them at the same rim,
// leaving the belly intact, and hinge the actual windscreen skin aft.
namespace cockpit {
constexpr float half=.558f,aft=.12f,fore=1.68f,sill=.876f,floor=-.454f;
struct Bay{
 V base,r,f,u;
 float ca,sa;
 V dark=rgb(0x111d2b),trim=rgb(0x849eac),copper=rgb(0xf07628),glass=rgb(0x143952);
 Bay(V p,V right,V front,V up,float open):base(p),r(right),f(front),u(up){
  float a=open*1.39f;
  ca=cos1(a);sa=sin1(a);
 }
 V world(V p)const{return base+r*p.x+f*p.y+u*p.z;}
 V swing(V p)const{
  float y=p.y-aft,z=p.z-sill;
  return {p.x,aft+ca*y-sa*z,sill+sa*y+ca*z};
 }
 void facet(V a,V b,V c,V color)const{
  V x=world(a),y=world(b),z=world(c);
  if(shadowPass){castFace(x,y,z);return;}
  V n=norm(cross(y-x,z-x));
  U shade=tint(color,sat(dot(n,sun)*.65f+.34f+n.z*.27f));
  tri(projectRay(x),projectRay(y),projectRay(z),shade,shade,shade);
 }
 void panel(V p,V x,V y,V color)const{
  facet(p,p+x,p+x+y,color);facet(p,p+x+y,p+y,color);
 }
 // At most one extra vertex per half-plane. Fan the portion outside
 // the well immediately, then continue clipping just its intersection.
 bool cut(int index)const{
  V poly[10],next[10],out[10];
  for(int i=0;i<3;i++){
   const auto &v=craft[index+i];
   poly[i]=V{float(v.x),float(v.y),float(v.z)}*.00025f;
  }
  auto distance=[](V p,int side){
   switch(side){
    case 0:return p.x+half;
    case 1:return half-p.x;
    case 2:return p.y-aft;
    case 3:return fore-p.y;
    case 4:return p.z-floor;
    default:return p.z-sill;
   }
  };
  for(int side=0;side<5;side++)
   if(distance(poly[0],side)<0&&distance(poly[1],side)<0&&distance(poly[2],side)<0)return false;
  const auto &v=craft[index];
  V color={float(v.r),float(v.g),float(v.b)};
  int n=3;
  for(int side=0;side<6&&n>=3;side++){
   int keep=0,external=0;
   V p=poly[n-1];float d=distance(p,side);
   for(int i=0;i<n;i++){
    V q=poly[i];float e=distance(q,side);
    if((d<0)!=(e<0)){
     V edge=mix(p,q,d/(d-e));out[external++]=edge;next[keep++]=edge;
    }
    if(e<0)out[external++]=q;else next[keep++]=q;
    p=q;d=e;
   }
   if(side<5)for(int j=2;j<external;j++)facet(out[0],out[j-1],out[j],color);
   n=keep;for(int i=0;i<n;i++)poly[i]=next[i];
  }
  for(int i=2;i<n;i++)facet(swing(poly[0]),swing(poly[i-1]),swing(poly[i]),glass);
  return true;
 }
 void interior()const{
  V across={2*half,0,0},along={0,fore-aft,0},up={0,0,sill-floor};
  V a={-half,aft,floor};
  panel(a,across,along,dark);panel(a,up,across,dark);panel(a+along,across,up,dark);
  panel(a,along,up,dark);panel(a+across,up,along,dark);
  panel({-.315f,.413f,.039f},{.63f,0,0},{0,.71f,0},trim);
  panel({-.326f,.38f,.06f},{0,-.09f,.717f},{.652f,0,0},rgb(0x304c5c));
  panel({-.464f,1.41f,.465f},{.928f,0,0},{0,.267f,.176f},dark);
  // Dark pressure seal, orange grab rails and a blue instrument strip.
  for(int i=-2;i<=2;i++)panel({i*.165f-.064f,1.49f,.527f},{.13f,0,0},{0,.124f,.083f},i?rgb(0x24cedb):copper);
  V hinge={-half,aft,sill};
  panel(hinge,across,swing(hinge+along)-hinge,glass*.65f);
  // Join the curved glazing to the flat inner liner. The open
  // thickness is visible from the wing while boarding from either side.
  V rim=swing(hinge+along);
  panel(rim,across,V{0,-sa*.226f,ca*.226f},glass);
  for(int j=-1;j<=1;j+=2){
   V p={j*half,aft,sill};
   V a=swing(p),b=swing(p+along);
   V top=swing({j*.393f,aft,1.153f}),end=swing({j*.343f,fore,1.12f});
   facet(a,b,top,glass);facet(top,b,end,glass);
  }
  if(shadowPass)return;
  // Rods expect local world coordinates rather than eye-relative ones.
  LocalRig local;
  V offset=eye-modelTile+cameraTail;
  auto beam=[&](V a,V b,float w,V col){rod(world(a)+offset,world(b)+offset,w,w,col,8,true);};
  beam(hinge,hinge+across,.061f,trim);
  for(int i=0;i<3;i++){
   V start={-.196f,fore-.197f-i*.062f,sill-.008f};
   beam(swing(start),swing(start+V{.392f,0,0}),.013f,i?trim:rgb(0x46f6fc));
  }
  beam(swing(hinge+along),swing(hinge+along+across),.054f,copper);
  for(int j=-1;j<=1;j+=2){
   V p={j*half,aft,sill};
   beam(p,p+along,.046f,trim);beam(p,swing(p+along),.044f,trim);
   beam(p+along*.43f,p+along*.85f,.033f,copper);
   V a=p+along*.42f,b=swing(p+along*.215f);
   a.x=b.x=j*.503f;
   beam(a,mix(a,b,.57f),.043f,dark);
   beam(mix(a,b,.55f),b,.024f,trim);
   beam({j*.36f,.462f,.18f},{j*.36f,1.05f,.23f},.074f,dark);
  }
 }
};
}
