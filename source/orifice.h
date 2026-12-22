// SI units. Differential pressure across a sharp-edged opening is rho*g*h.
// Air below the lip contributes no suction. Submerged outlets feel tailwater.
namespace orifice {
constexpr float gravity=9.81f,contraction=.62f;
float speed(float head){return root(2*gravity*mx(0,head));}
float discharge(float head,float area){return contraction*area*speed(head);}
}
// The yard's enclosed tanks have uniform cross sections. Store upper depth
// and derive the collector from the conserved inventory, even on long runs.
API(stepYard) void stepYard(float dt){
 using namespace station;
 using namespace station::yard;
 if(state[0]!=3||!(dt>=0))return;
 for(int i=0;i<lanes();i++){
  float *p=lane(i);
  float area=.7853981634f*p[3]*p[3];
  float head=mx(0,p[0]-mx(0,lowerZ+p[1]-outletZ));
  if(p[4]&&head>0){
   // Exact integral of A dh/dt = -Cd a sqrt(2gh) for a free jet.
   float h=root(head),rate=orifice::discharge(1,area)/8;
   float s=mx(0,h-rate*dt);
   p[0]=mx(0,p[0]-(h-s)*(h+s));
   if(s==0)p[0]=0;
   p[1]=(p[5]-p[0])*4/14.4f;
   p[6]+=rate>0?mn(dt,h/rate):0;
  }
  p[2]=p[4]?orifice::speed(p[0]):0;
  p[7]=p[4]?orifice::discharge(p[0],area):0;
 }
}
