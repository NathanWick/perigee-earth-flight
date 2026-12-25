// A rod, its line and what hangs on it. public/fishing.js decides where the
// float lies and which fish has the hook. Here they are only drawn, for any
// water and any animal that swims.
namespace angling {
constexpr int Item=17; // The hand number of the rod, see wield in trail.js.
// 0 rod in hand, 1 how far it is raised, 2 to the side, 3 bend, 4 reel turn
// 5 line out, 6 to 8 its far end, 9 how much it hangs, 10 float, 11 its lean
// 12 ring on the water, 0 to 1, 13 to 15 where, 16 fish and 17 its size
// 18 heading, 19 how far it hangs nose up, 20 stroke, 21 twist
// 24 to 26 the tip of the rod, written here
double row[32]={0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-1};
API(angler) double* angler(){return row;}
bool held(){return params[248]==Item;}
// The tip, as the last frame's camera saw it. The rod is posed after the line.
float tip[3];bool tipped=false;
V blank(V base,V axis,V pull,float bend,float length,bool draw){
 constexpr int n=14;
 const V red=rgb(0x7c2a22),dark=rgb(0x33211c),wrap=rgb(0xe2b252);
 V p=base,d=axis;
 for(int i=0;i<n;i++){
  const float t=(i+1)/float(n),a=bend*.21f*t;
  d=norm(d+(pull-d*dot(pull,d))*a);
  const V q=p+d*(length/n);
  const float r=mix(.0085f,.0021f,(i)/float(n)),s=mix(.0085f,.0021f,t);
  if(draw){
   rod(p,q,r,s,mix(red,dark,t),8);
   if(i%3==1||i==n-1)rod(q-d*.012f,q+d*.004f,s+.0022f,s+.0022f,wrap,8);
  }
  p=q;
 }
 return p;
}
void drawLine(V a,V b,float sag){
 const V line=rgb(0xe9f3f2);
 const float reach=root(dot(b-a,b-a));
 const int n=mx(4,mn(22,int(reach*1.5f)+4));
 V last=a;
 for(int i=1;i<=n;i++){
  const float t=float(i)/n;
  const V q=mix(a,b,t)-V{0,0,4*sag*t*(1-t)},m=q-(eye-modelTile);
  // About a pixel wide wherever it is.
  const float r=mx(.0011f,.0008f*root(dot(m,m))*(viewScale/.6175f));
  rod(last,q,r,r,line,3,true);last=q;
 }
}
// A float at the far end of a cast must still be seen going under, so it is
// drawn larger the farther away it lies.
float distant(V p){const V d=p-(eye-modelTile);return root(dot(d,d))*(viewScale/.6175f);}
void bobber(V p,float lean){
 const float k=mx(1,distant(p)/3.6f);
 const V up=norm(V{.75f*lean,.35f*lean,1})*k;
 rod(p-up*.10f,p-up*.04f,.008f*k,.016f*k,rgb(0x2e3338),7,true);
 oval(p,V{.052f,.052f,.052f}*k,rgb(0xf7f3e8),10);
 oval(p+up*.024f,V{.050f,.050f,.044f}*k,rgb(0xe2342a),10);
 rod(p+up*.05f,p+up*.21f,.010f*k,.007f*k,rgb(0xf7f3e8),6,true);
 rod(p+up*.17f,p+up*.24f,.013f*k,.011f*k,rgb(0xff7a1c),6,true);
}
void ring(V p,float t){
 if(t<=0||t>=1)return;
 const float thin=.0018f*distant(p);
 for(int k=0;k<2;k++){
  const float u=t*1.25f-.25f*k;if(u<=0||u>=1)continue;
  const float r=.08f+.95f*u,w=mx(thin,.012f)*(1-u)+.002f;V last=p+V{r,0,0};
  for(int i=1;i<=18;i++){
   const float a=TAU*i/18;const V q=p+V{r*cos1(a),r*sin1(a),0};
   rod(last,q,w,w,rgb(0xd9eef2),3,true);last=q;
  }
 }
}
// Remember where the tip is seen, and tell the page where that is.
void reached(V p){
 const V d=(p-(eye-modelTile))+(modelTail-cameraTail);
 tip[0]=dot(d,right);tip[1]=dot(d,up);tip[2]=dot(d,front);tipped=true;
 row[24]=double(X)+cameraTail.x+d.x;row[25]=double(Y)+cameraTail.y+d.y;row[26]=Z+d.z;
}
}
// How far it is to the bank of a natural river, below zero in its bed. Ponds
// and dug pits are not rivers.
API(streamBank) float streamBank(float x,float y){return planet::id?9999:mn(stream(habitat(x,y)),district::channel(x,y));}
// Pools of the zoo have animals of their own.
API(zooWater) int zooWater(float x,float y){return commons::which(x,y)==0;}
