// Render-only waterworks. Every active stream starts at the physical
// outlet or nozzle and ends at the position passed to the water solver.
namespace plumbingArt {
struct Part {V a,b;float kind,value,flags;};
constexpr int limit=48*28;
Part rows[limit];
int size;
API(plumbingBatch) Part* plumbingBatch(){return rows;}
API(plumbingCount) void plumbingCount(int n){
 size=mn(limit,mx(n,0));carry::nozzle={};
 for(int i=0;i<size;i++){
  auto &p=rows[i];
  if(p.kind==6&&(int(p.flags)&2))carry::nozzle={p.a.x,p.a.y,p.a.z,1,.05f,.085f,1};
 }
}
constexpr V brass=rgb(0xd49c47),gold=rgb(0xffcc65),red=rgb(0xd83e29),iron=rgb(0x33434a),
 pipe=rgb(0x718e8b),rubber=rgb(0x108151),water=rgb(0x56c7f7),foam=rgb(0xd6f7ff),
 up={0,0,1};
void tube(V a,V b,float r,V c,int n=7){
 if(dot(a-b,a-b)>.000001f)rod(a,b,r,r,c,n);
}
void collar(V a,V along,float r,float width,V color){
 V e=a+along*(width*.5f),s=a-along*(width*.5f);
 tube(s,e,r,color,9);
 rod(e,e+along*.003f,r,0,color,9);rod(s,s-along*.003f,r,0,color,9);
}
void well(V a,V u,bool wet,float depth){
 V v=cross(up,u),base=a+u*.9f,port=base+up*.82f,spout=port-v*.209f;
 // A stave lid and iron bore cap inside the open timber surround.
 V lid=a+up*.279f;
 for(int i=-6;i<=6;i++){
  V c=lid+v*(i*.145f),half=u*root(sq(1.012f)-sq(i*.145f));
  tube(c-half,c+half,.078f,rgb(i%2?0x75422a:0x814c34),7);
 }
 collar(lid+up*.094f,up,.304f,.046f,iron);
 collar(lid+up*.121f,up,.246f,.019f,rgb(0x151e26));
 // The joinery supplies the shaft and timber canopy. A hanging rope
 // and bucket follow the crank without closing the open centre.
 V bucket=a+up*(wet?.85f:.73f);
 tube(a+up*1.4f,bucket+up*.16f,.014f,rgb(0xc4a372));
 rod(bucket-up*.275f,bucket,.136f,.173f,rgb(0x995c31),12);
 tube(bucket-up*.04f,bucket,.179f,iron,12);
 tube(bucket-up*.24f,bucket-up*.21f,.15f,iron,12);
 V rope=bucket+up*.16f;
 for(int k=-1;k<=1;k+=2)tube(bucket+u*(k*.17f),rope,.014f,iron);
 V c=bucket-up*.072f;
 rod(c-up*.004f,c,.158f,0,wet?water:rgb(0x362923),12);
 // A capped intake runs down the bore to the surveyed depth.
 tube(base-up*mx(.12f,depth),port,.058f,pipe,9);
 collar(port-up*.107f,up,.088f,.065f,brass);
 // Offset the control wheel so the crank post never hides it.
 tube(port,spout,.055f,brass);
 collar(port,up,.066f,.105f,brass);
 tube(spout,spout+up*.16f,.039f,brass);
 collar(spout+up*.145f,up,.054f,.047f,gold);
 tube(spout-u*.066f,spout+u*.151f,.068f,brass);
 collar(spout+u*.152f,u,.084f,.046f,gold);
 collar(spout+u*.182f,u,.051f,.012f,iron);
 V centre=spout+up*.194f,prev=centre+u*.135f;
 for(int i=1;i<=12;i++){
  V next=centre+(u*cos1(TAU*i/12)+v*sin1(TAU*i/12))*.135f;
  tube(prev,next,.024f,red,6);
  if(i%3==0)tube(centre,next,.015f,red);
  prev=next;
 }
 collar(centre,up,.038f,.068f,gold);
}
void pump(V at,V u,float flow){
 V v=cross(up,u),c=at+v*.364f;
 tube(at,c,.05f,pipe);collar(at+v*.111f,v,.073f,.086f,brass);
 V foot=c-up*.174f;
 collar(foot,up,.23f,.059f,iron);
 collar(c,v,.152f,.307f,red);
 for(int j=-2;j<=2;j++)collar(c+v*(j*.05f),v,.172f,.016f,rgb(0xb83423));
 collar(c+v*.17f,v,.136f,.04f,iron);
 for(int j=-2;j<=2;j++){
  V f=c+v*.2f+up*(j*.041f);
  tube(f-u*.084f,f+u*.084f,.008f,pipe);
 }
 V dial=c+up*.279f;
 tube(c,dial,.026f,brass);collar(dial,u,.102f,.078f,brass);
 V face=dial+u*.043f;
 collar(face,u,.085f,.006f,rgb(0xfff3d5));face=face+u*.008f;
 float k=flow>0?.8f+.033f*sin1(T*23):-1.f;
 tube(face,face+(up*cos1(k)+v*sin1(k))*.073f,.008f,red);
}
void hose(V a,V b,bool held){
 V d=b-a,u=norm(V{d.x,d.y,0});
 if(dot(u,u)<.5f)u={1,0,0};
 float span=root(dot(d,d));
 V lateral=cross(up,u),prev=a;
 if(!held&&span<2.2f){
  // A loose roll on the ground, with separate windings.
  V q=b+u*.29f;
  q.z=footing(q.x+modelTile.x,q.y+modelTile.y,b.z+.21f)+.031f;
  V first=q-u*.29f+up*.103f;
  tube(a,mix(a,first,.48f)+u*.096f,.025f,rubber);
  tube(mix(a,first,.48f)+u*.096f,first,.025f,rubber);prev=first;
  for(int i=1;i<=48;i++){
   float f=float(i)/48,angle=f*3*TAU,r=.29f+.057f*f;
   V p=q-(u*cos1(angle)+lateral*sin1(angle))*r+up*((1-f)*.103f);
   tube(prev,p,.025f,rubber,6);prev=p;
  }
 }else{
  // Let a deployed hose sag onto the actual ground between its ends.
  const int n=mn(36,mx(6,int(span*1.6f)));
  for(int i=1;i<n;i++){
   float f=float(i)/n;
   V p=mix(a,b,f)+lateral*(mn(.26f,.06f*span)*sin1(TAU*f));
   float floor=footing(p.x+modelTile.x,p.y+modelTile.y,p.z+.11f)+.026f;
   p.z=mx(floor,p.z-mn(8,span*.48f)*4*f*(1-f));
   tube(prev,p,.025f,rubber);prev=p;
  }
 }
 tube(prev,b,.025f,rubber);
}
void nozzle(V a,V b,float flow,bool bare){
 V delta=b-a;
 float length=root(dot(delta,delta)),lift=mn(3,length*.48f);
 V dir=norm(delta+up*lift);
 if(!bare){
  collar(a-dir*.102f,dir,.041f,.067f,brass);
  collar(a,dir,.047f,.147f,iron);
  collar(a+dir*.094f,dir,.056f,.05f,gold);
  collar(a+dir*.13f,dir,.044f,.023f,brass);
  collar(a+dir*.146f,dir,.024f,.009f,iron);
 }
 if(flow<=0||length<.08f)return;
 // A parabolic stream with sliding highlights and spray at the impact.
 V last=a;
 float r=.009f+.017f*sat(flow*.2f);
 for(int i=1;i<=20;i++){
  float f=float(i)/20;
  V p=mix(a,b,f)+up*(lift*f*(1-f));
  float wave=.5f+.5f*sin1(T*23-f*38);
  tube(last,p,r*(.89f+.17f*wave),mix(water,foam,.5f*wave),6);
  last=p;
 }
 for(int j=0;j<13;j++){
  float angle=j*2.4f,f=T*2.4f+.38f*j;f-=fl(f);
  V v={cos1(angle),sin1(angle),0};
  V drop=b+v*(.21f*f)+up*(.53f*f*(1-f));
  tube(drop,drop+v*.023f+up*(.02f-.041f*f),.009f,foam,4);
 }
}
void draw(){
 if(!size)return;
 LocalRig tile;
 for(int i=0;i<size&&count<vertexLimit-48000;i++){
  auto &p=rows[i];int k=int(p.kind),flags=int(p.flags);
  bool span=k==3||k==5||k==6;
  V center=span?mix(p.a,p.b,.5f):p.a;
  float bound=span?1+root(dot(p.b-center,p.b-center)):1.5f;
  if(!visible(center,bound))continue;
  float d=root(dot(center-eye,center-eye));
  if(d>bound+48)continue;
  space(center,0,1,d);
  V a=p.a-modelTile,b=p.b-modelTile;
  switch(k){
   case 1:well(a,p.b,flags&1,p.value);break;
   case 2:collar(a,up,.142f,.18f,iron);collar(a,up,.149f,.036f,brass);break;
   case 3:
    if(dot(a-b,a-b)<.0001f)break;
    tube(a,b,.05f,pipe,9);
    collar(a,norm(b-a),.068f,.092f,brass);collar(b,norm(b-a),.068f,.092f,brass);break;
   case 4:pump(a,p.b,p.value);break;
   case 5:hose(a,b,flags&2);break;
   case 6:nozzle(a,b,p.value,flags&4);break;
  }
 }
}
}
