// Bikini Atoll. A reef ring around a lagoon, at its real place in the
// Pacific, drawn from one signed distance. Coast, terrain, depth, colour and
// planting all read it, so they cannot disagree about the waterline.
//
// Local axes: u east and v north, in metres from the anchorage where the
// bomb hung in 1946. Subtract the anchorage first. A float this far from the
// start of the chart only counts in steps of two metres.
namespace atoll {
constexpr double zeroX=25763640,zeroY=-2414042;
constexpr float ringU=-15000,ringA=17300,ringB=9800,lagoonDepth=55,reefHalf=330;
struct Islet {float angle,half,wide;};
// Angle round the ring from east, half length and half width. The first is
// Bikini Island, whose beach faces the anchorage.
constexpr Islet islets[]={
 {.06f,1750,235},{.42f,420,120},{.60f,260,95},{.93f,520,130},{1.31f,300,100},{1.74f,240,90},
 {2.05f,680,150},{2.38f,260,90},{2.92f,340,110},{3.52f,250,85},{3.95f,460,120},{4.30f,230,85},
 {4.71f,390,110},{5.02f,250,90},{5.33f,300,100},{5.66f,900,190},{5.94f,240,85}
};
bool near(double x,double y,float margin=0){
 return !blank::kind&&ab(float(x-zeroX)-ringU)<ringA+2600+margin&&ab(float(y-zeroY))<ringB+2600+margin;
}
struct Spot {
 float across; // metres from the middle of the reef, positive to the ocean side
 float inland; // metres from the waterline of the nearest islet, positive on land
};
Spot spot(float u,float v){
 const float a=(u-ringU)/ringA,b=v/ringB,rho=root(a*a+b*b)+1e-6f;
 // An angle from a polynomial, good to a thousandth.
 const float p=ab(a),q=ab(b),lo=mn(p,q)/mx(1e-6f,mx(p,q)),s=lo*lo;
 float t=((-.0464964749f*s+.15931422f)*s-.327622764f)*s*lo+lo;
 if(q>p)t=PI*.5f-t;
 if(a<0)t=PI-t;
 if(b<0)t=TAU-t;
 const float slope=root(sq(a/ringA)+sq(b/ringB))/rho;
 Spot out;
 out.across=(rho-1)/mx(1e-6f,slope)+130*sin1(5*t+1)+60*sin1(11*t);
 out.inland=-1e6f;
 const float along=root(sq(ringA*sin1(t))+sq(ringB*cos1(t)));
 for(auto &i:islets){
  float turn=t-i.angle;turn-=TAU*fl(turn/TAU+.5f);
  const float l=turn*along;
  if(ab(l)>i.half+700)continue;
  // Hooked ends and a gently uneven beach.
  const float n=l/i.half,edge=i.wide*root(mx(0,1-n*n)),wave=9*sin1(l*.013f+i.angle*9)+4*sin1(l*.041f);
  const float beyond=mx(0,ab(l)-i.half);
  const float d=ab(n)<1?edge-ab(out.across)+wave*mn(1,edge/40):-root(sq(beyond)+sq(out.across));
  out.inland=mx(out.inland,d);
 }
 return out;
}
// The shared shoreline stands at .046, and .12 is the edge of the sand.
float soil(double x,double y){
 const float d=spot(x-zeroX,y-zeroY).inland;
 return d<0?mx(0,.046f+d/2200):.046f+.074f*sat(d/26)+.88f*sm(20,95,d);
}
// A steep beach, a storm ridge behind it and low ground in the middle.
float height(double x,double y){
 const float u=x-zeroX,v=y-zeroY,d=spot(u,v).inland;
 if(d<=0)return 0;
 const float hump=noise(u*.021f+40,v*.021f+90)-.5f;
 return 2.5f*sm(0,34,d)+.35f*mn(1,d/6)+1.1f*sm(18,46,d)*sm(110,58,d)+sm(30,80,d)*(1.5f*hump+.5f*(noise(u*.09f+9,v*.09f+7)-.5f));
}
// Metres of water over the sea bed, blended into the surveyed ocean.
float depth(double x,double y,float ocean){
 const float u=x-zeroX,v=y-zeroY;
 const Spot q=spot(u,v);
 const float inside=-q.across-reefHalf,outside=q.across-reefHalf;
 float d=1.5f+.7f*noise(u*.017f+9,v*.017f+9);
 if(inside>0)d=mix(d,lagoonDepth-7*noise(u*.0013f+4,v*.0013f+8),sm(0,1900,inside));
 if(outside>0)d+=mn(outside*.85f,240)+mx(0,outside-280)*.32f;
 d=mn(d,mx(.4f,-q.inland*.09f+.4f));
 return mix(d,ocean,outside<0?0:sm(1400,7000,outside));
}
// Sand under shallow water shows through. This is the turquoise of an atoll.
V water(double x,double y,V sea){
 if(!near(x,y))return sea;
 const float u=x-zeroX,v=y-zeroY;
 const Spot q=spot(u,v);
 const float flat=sm(reefHalf+260,reefHalf-120,ab(q.across)),shelf=q.across<0?sm(-2600,-reefHalf,q.across):sm(reefHalf+420,reefHalf,q.across);
 const float patch=noise(u*.004f+3,v*.004f+5);
 V c=mix(sea,rgb(0x1b8fae),q.across<0?.5f:0);
 c=mix(c,rgb(0x2fb9bd),.75f*shelf);
 c=mix(c,mix(rgb(0x63d3c6),rgb(0x9a9f6f),.55f*sm(.5f,.8f,patch)),.85f*flat);
 // Surf along the outer edge of the reef.
 const float surf=sm(70,12,ab(q.across-reefHalf-20));
 return mix(c,rgb(0xe9f7f5),.55f*surf);
}
V ground(double x,double y,V color){
 const float u=x-zeroX,v=y-zeroY,d=spot(u,v).inland;
 const float a=noise(u*.11f+3,v*.11f+3),b=noise(u*.013f+7,v*.013f+1);
 const V sand=mix(rgb(0xd9c79c),rgb(0xf1e6c8),sm(2,20,d)*(.7f+.3f*a));
 const V scrub=mix(rgb(0x5f7a35),rgb(0x9aa055),.6f*a+.4f*b);
 return mix(sand,scrub,sm(36,78,d+26*(b-.5f)+10*(a-.5f))*.86f);
}
}
