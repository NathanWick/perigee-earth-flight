// A town laid out from a plan while a game runs: level ground beside rivers, a
// grid of streets and small tiled houses of wood. The plan is data that comes
// with the game (docs/games.md, "A town for the scene"), and nothing of it is
// saved. Rivers, ground, colour, planting and houses all read the same plan.
//
// Local axes: u east and v north, in metres from the middle of the town. A
// float this far from the start of the chart counts in steps of a metre or
// more, so take the middle off first.
namespace quarter {
struct Way {float x,y,u,v,from,to;}; // a stretch and its half width at both ends
struct Clearing {float x,y,r;};
constexpr int side=128,most=96;
Way rivers[most],roads[most];Clearing clearings[most];
int nRivers,nRoads,nClear;
bool on;U stamp;
double zeroX,zeroY;
float reach,blend,level,turnC=1,turnS,deep,wide,lane;U salt;
// How deep its water gets, and whether that is an arm of the sea.
float sound=3.2f;bool salty;
// How many of its lots have a house, and the colour of its ground, below zero
// for the trodden earth of a town.
float homes=1;int lawn=-1;
// Which houses of a block stand: eight along the street, two rows of them.
unsigned short stands[side*side];
constexpr int along=8;
// A pressure wave that has come this far, and how far it brings houses down.
float burstX,burstY,front=-1,ruin,burnt;
float plan[2048];
API(quarterPlan) float *quarterPlan(){return plan;}

bool near(double x,double y,float margin=0){
 return on&&sq(float(x-zeroX))+sq(float(y-zeroY))<sq(reach+blend+margin);
}
float beside(const Way &w,float u,float v){
 const float a=w.u-w.x,b=w.v-w.y,t=sat(((u-w.x)*a+(v-w.y)*b)/mx(1e-3f,a*a+b*b));
 return root(sq(u-w.x-a*t)+sq(v-w.y-b*t))-mix(w.from,w.to,t);
}
// Metres to the nearest quay, below zero on the water.
float bank(float u,float v){
 float d=9999;
 for(int i=0;i<nRivers;i++)d=mn(d,beside(rivers[i],u,v));
 return d;
}
float street(float u,float v){
 float d=9999;
 for(int i=0;i<nRoads;i++)d=mn(d,beside(roads[i],u,v));
 return d;
}
bool cleared(float u,float v,float r){
 for(int i=0;i<nClear;i++)if(sq(u-clearings[i].x)+sq(v-clearings[i].y)<sq(clearings[i].r+r))return true;
 return false;
}
// The shared shoreline stands at .046. Stone quays rise straight from it.
float soil(double x,double y){
 const float d=bank(x-zeroX,y-zeroY);
 return d<0?mx(0,.046f+d/2200):.046f+.074f*sat(d/1.5f)+.88f*sm(1.5f,5,d);
}
float height(double x,double y,float rock){
 const float u=x-zeroX,v=y-zeroY,d=bank(u,v);
 if(d<=0)return 0;
 const float r=root(u*u+v*v);
 return mix(level*sm(.8f,2.6f,d),rock,sm(reach,reach+blend,r)*sm(0,80,d));
}
float depth(double x,double y,float ocean){return near(x,y)?mn(sound,.35f-(salty?.4f:.12f)*bank(x-zeroX,y-zeroY)):ocean;}
V water(double x,double y,V sea){
 if(!near(x,y)||salty)return sea;
 // Tidal river water is green and a little muddy.
 return mix(rgb(0x3f5f5a),rgb(0x6f7a66),.5f*sm(-14,0,bank(x-zeroX,y-zeroY))+.3f*noise(float(x-zeroX)*.02f,float(y-zeroY)*.02f));
}
// Blocks lie along the turned axes p and q.
void turned(float u,float v,float &p,float &q){p=u*turnC+v*turnS;q=v*turnC-u*turnS;}
V placed(float p,float q,float z){return {p*turnC-q*turnS,p*turnS+q*turnC,z};}
// How far a house at this distance from the burst has come down, 0 to 1.
float fallen(float u,float v,U id){
 if(front<0)return 0;
 const float d=root(sq(u-burstX)+sq(v-burstY));
 if(d>ruin*(.88f+.24f*rand1(id+31)))return 0;
 const float t=sat((front-d)/(343*(1.1f+.9f*rand1(id+32))));
 return t*t*(3-2*t);
}
V ground(double x,double y,V wild){
 const float u=x-zeroX,v=y-zeroY,r=root(u*u+v*v),d=bank(u,v);
 float p,q;turned(u,v,p,q);
 const float a=noise(u*.21f+3,v*.21f+3),b=noise(u*.031f+7,v*.031f+1);
 const float i=p-wide*fl(p/wide+.5f),j=q-deep*fl(q/deep+.5f);
 const float path=mx(sm(lane*.5f+.8f,lane*.5f-.4f,mn(ab(i),ab(j))),sm(1,-1,street(u,v)));
 V c=mix(mix(rgb(0x8c7a5f),rgb(0x6f6a4c),b),rgb(0xa39a83),.35f*a);
 if(lawn>=0)c=rgb(U(lawn))*(.82f+.3f*b)+V{.07f,.06f,.03f}*a;
 c=mix(c,mix(rgb(0xb3a487),rgb(0xc4b698),a),lawn>=0&&cleared(u,v,0)?sm(1,-1,street(u,v)):path);
 c=mix(c,rgb(0x8f8d84),sm(3.2f,2.2f,d));
 if(front>=0){
  const float s=root(sq(u-burstX)+sq(v-burstY));
  const float ash=sm(ruin*1.15f,ruin*.7f,s)*sat((front-s)/500);
  c=mix(c,mix(mix(rgb(0x7d6d5a),rgb(0x574d43),b),rgb(0x2e2a27),.6f*burnt),.8f*ash);
 }
 return mix(c,wild,sm(reach,reach+.35f*blend,r));
}
// Wild plants keep out of the town and come back across the rim.
bool tame(double x,double y){
 if(!near(x,y))return false;
 const float u=x-zeroX,v=y-zeroY;
 return root(u*u+v*v)<reach+blend*(.15f+.5f*noise(u*.01f,v*.01f))||bank(u,v)<6;
}
struct House {float p,q,hp,hq,eave,ridge;U id;bool plaster,tall;};
House house(int i,int j,int k){
 const int row=k/along,n=k%along;
 const U id=seed(i*131+n,j*17+row)^salt;
 const float slot=(wide-lane)/along;
 House h;h.id=id;
 h.hp=slot*(.36f+.11f*rand1(id+1));h.hq=(deep-lane)*.25f*(.62f+.26f*rand1(id+2));
 h.p=(i+.5f)*wide-(wide-lane)*.5f+slot*(n+.5f);
 // Fronts stand on the street, yards lie between the two rows.
 h.q=(j+(row?1.f:0.f))*deep+(row?-1:1)*(lane*.5f+.5f+h.hq);
 h.tall=rand1(id+3)<.58f;h.plaster=rand1(id+4)<.3f;
 h.eave=h.tall?5.1f+.5f*rand1(id+5):2.9f+.3f*rand1(id+5);h.ridge=h.eave+.42f*h.hq+.5f;
 return h;
}
int cellOf(int i,int j){return U(i+side/2)<U(side)&&U(j+side/2)<U(side)?(i+side/2)+(j+side/2)*side:-1;}
void lay(){
 memset(stands,0,sizeof stands);
 for(int j=-side/2;j<side/2;j++)for(int i=-side/2;i<side/2;i++){
  const V m=placed((i+.5f)*wide,(j+.5f)*deep,0);
  if(sq(m.x)+sq(m.y)>sq(reach+wide))continue;
  const float room=wide+deep,shore=bank(m.x,m.y)-room,path=street(m.x,m.y)-room;
  U bits=0;
  for(int k=0;k<2*along;k++){
   const auto h=house(i,j,k);const V c=placed(h.p,h.q,0);const float r=root(h.hp*h.hp+h.hq*h.hq);
   if(rand1(h.id+9)<.05f||rand1(h.id+10)>homes||sq(c.x)+sq(c.y)>sq(reach*(.9f+.1f*rand1(h.id+8))))continue;
   if((shore<0&&bank(c.x,c.y)<r+3)||(path<0&&street(c.x,c.y)<h.hq+1)||cleared(c.x,c.y,r))continue;
   bits|=1u<<k;
  }
  stands[cellOf(i,j)]=bits;
 }
}
// The house over a spot, if one stands there.
bool over(double x,double y,House &h){
 if(!near(x,y))return false;
 float p,q;turned(x-zeroX,y-zeroY,p,q);
 const int i=int(fl(p/wide)),j=int(fl(q/deep)),c=cellOf(i,j);
 if(c<0||!stands[c])return false;
 for(int k=0;k<2*along;k++)if(stands[c]>>k&1){
  h=house(i,j,k);
  if(ab(p-h.p)<h.hp&&ab(q-h.q)<h.hq){const V m=placed(h.p,h.q,0);return fallen(m.x,m.y,h.id)<.05f;}
 }
 return false;
}
float floor(double x,double y,float below,float under){
 House h;return on&&over(x,y,h)&&level+h.eave<=below+.0001f?mx(under,level+h.eave):under;
}
float ceiling(double x,double y,float feet,float sky){
 House h;return on&&over(x,y,h)&&level+h.eave>feet+.001f?mn(sky,level-.3f):sky;
}
}
