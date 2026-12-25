// Inside nature::minds. The one decision model. Facts go in as needs from 0 to
// 1, every drive that has something to do gets a weight, and the strongest one
// that can act wins. What a kind is like is a row in natures.h, and each animal
// lies somewhere within the range of its kind. There is no code for a kind.
//  weight = base + (1 - base) * need^rise, scaled by the animal's own nature
// `base` is how much a drive matters when little presses. A full need outweighs
// all else: a starving animal walks past a lion. natures.js has the same rule.
#include "natures.h"
namespace drives {
constexpr natures::Row plain={{{.55f,1},{.3f,1},{.3f,1},{.2f,1},{.3f,1},{.3f,1},{.3f,1},{.15f,1},{.06f,1},{.4f,1},{.5f,1},{0,1}},{24,24},{{.3f,.7f},{.1f,.3f},{.2f,.6f},{0,.2f},{.3f,.7f},{.3f,.7f}}};
const natures::Row &kind(int t){return t>=0&&t<int(sizeof(natures::rows)/sizeof(*natures::rows))?natures::rows[t]:plain;}
// need^rise, straight between whole powers. The page does the same.
float lift(float n,float rise){
 n=mx(0,mn(1,n));const int k=int(rise);float a=n;
 for(int i=1;i<k;i++)a*=n;
 return a+(rise-k)*(a*n-a);
}
// Its own place in the range of its kind, for life.
float nature(U id,int t,int n){
 const auto &r=kind(t).nature[n];
 return r[0]+(r[1]-r[0])*rand1(id*31u+U(n)*0x9e3779b9u+1601);
}
// How its nature turns a drive up or down. Halfway is neutral.
float leaning(U id,int t,int d){
 switch(d){
  case natures::safety:return 1.4f-.8f*nature(id,t,natures::bold);
  case natures::defend:return .7f+.6f*nature(id,t,natures::fierce);
  case natures::company:return .6f+.8f*nature(id,t,natures::social);
  case natures::look:return .5f+nature(id,t,natures::curious);
  case natures::play:return .5f+nature(id,t,natures::playful);
  default:return .88f+.24f*rand1(id*17u+U(d)*0x85ebca6bu);
 }
}
float weigh(U id,int t,int d,float need){
 const auto &r=kind(t).drives[d];
 const float base=mn(.97f,r[0]*leaning(id,t,d));
 return base+(1-base)*lift(need,r[1]);
}
// How long it keeps at one thing, 1 for most.
float patience(U id,int t){return .5f+nature(id,t,natures::patient);}
// Shares of a day in which hunger and thirst fill up, against the usual.
float parching(int t){return 24/kind(t).hours[0];}
float hungering(int t){return 24/kind(t).hours[1];}
}
