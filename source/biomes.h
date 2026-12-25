// Eight contiguous watersheds around Pinecrest. Coordinates are metres east
// and north. Edge weights match the unmodified relief with zero slope.
struct Habitat {
 int kind;float x,y,w;
 bool river()const{return kind==1||kind==2||kind==4||kind==8;}
};
Habitat habitat(float x,float y){
 if(planet::id||blank::kind)return {0,x,y,0};
 int i=fl(x/3600+.5f),j=fl(y/3600+.5f);
 if(i==2&&!j)return {9,x-7200,y,sm(1800,1140,mx(ab(x-7200),ab(y)))};
 // Unzoned land still has coordinates. Only the actual village centre
 // should be treated as (0,0) for the wildlife buffer.
 if(ab(i)>1||ab(j)>1||(!i&&!j))return {0,x,y,0};
 constexpr int ids[]={5,3,7,1,0,2,8,4,6};
 x-=i*3600;y-=j*3600;
 float w=sm(1800,1140,mx(ab(x),ab(y)));
 return {ids[4+i+3*j],x,y,w};
}
API(region) int region(float x,float y){return habitat(x,y).kind;}
#include "tributaries.h"
// A reserve has a finite survey, with no downstream link outside it.
// Round off each spring and discharge into a broad level pool. Leave
// enough dry shoulder to rejoin the neighbouring relief at the boundary.
namespace reserveWater {
constexpr float spring=1720,mouth=-1700,radius=64,lip=mouth+2*radius;
float bank(float x,float y,float axis,float width){
 float d=ab(x-axis)-width;
 if(y>spring)return root(sq(x-axis)+sq(y-spring))-width;
 if(y>lip)return d;
 // Let the channel fan out around its last bends. A rounded bank
 // closes the basin before the edge of the terrain survey.
 float spread=sm(lip,mouth,y);
 float shore=radius*(.78f+.08f*sin1(.078f*y+.02f*x)+.12f*sin1(.043f*x-.04f*y));
 return root(sq(x-axis)+sq(mn(0,y-mouth)))-mix(width,shore,spread);
}
float weight(Habitat b,float edge){
 // Retain a sloping shoulder on high relief without moving the
 // drainage divide at the limit of the survey.
 return b.river()?mx(b.w,sm(136,4,edge)*sm(1800,radius-mouth,ab(b.y))):b.w;
}
// Preserve the last metre of bank relief where it defines the lip
// of shallow inlets, including openings into roofed channels.
float submerged(float edge){return sm(-1,-2,edge);}
float ripple(float x,float y){
 return .038f*sin1(1.25f*y+.48f*x)+.019f*sin1(2.5f*y-.4f*x);
}
}
// The main channel alone, without its side streams.
float trunk(int kind,float x,float y){
 float t=mn(reserveWater::spring,mx(reserveWater::mouth,y));
 float width=kind==1?19+4*sin1(t*.034f):kind==2?19+6*sin1(t*.026f):
             kind==4?10:8+2*sin1(.08f*t);
 float d=reserveWater::bank(x,y,reserveAxis(kind,t),width);
 return kind==2?mn(d,reserveWater::bank(x,y,96-63*sin1(.008f*t),8)):d;
}
float stream(Habitat b){
 float x=b.x,y=b.y;
 switch(b.kind){
 case 9:return root(sq(x*.78f)+sq(y-135))-133+3*sin1(x*.074f);
 case 7:return root(sq(x*.78f)+sq(y*.68f))-47-5*sin1(.068f*y);
 default:break;
 }
 if(!b.river())return 9999;
 return tributaries::bank(b.kind,x,y,trunk(b.kind,x,y));
}
namespace ponds{float bank(float,float);} // ponds.h
float shoreDistance(float x,float y){if(planet::id)return 9999;return mn(mn(ponds::bank(x,y),commons::bank(x,y)),mn(stream(habitat(x,y)),district::channel(x,y)));}
float wildGround(Habitat b,float z){
 if(!b.w)return z;
 float x=b.x,y=b.y,r=stream(b),d=mx(0,r);
 // Only blend the banks into the mountains. The wet cross-section
 // keeps its hydraulic grade even where the surrounding biome fades.
 // Waves belong to the moving mesh, never to the source head.
 float grade=mn(reserveWater::spring,mx(reserveWater::lip,y));
 if(b.river()&&ab(y)>610&&ab(y)<1100)grade=tributaries::grade(b.kind,y);
 float river=b.river()?.009f*grade:0;
 if(b.river()&&r<=-2)return 17+river;
 float broad=noise(.004f*x+17,.004f*y+19),fine=noise(x*.053f,y*.053f),m=noise(x*.018f,y*.018f);
 float hills=sm(55,630,root(x*x+y*y));
 float s=0;
 switch(b.kind){
 case 1:{
  float t=d+13*(m-.5f)+21*(broad-.5f);
  // Stepped walls and isolated caprock towers.
  s=sm(0,19,d)*5+sm(20,52,t)*16+sm(47,65,t)*66+sm(75,83,t)*13
    +sm(126,198,t)*(38+54*broad)+sm(252,302,t)*42+sm(333,350,t)*28;
  s+=sm(.51f,.67f,broad)*sm(162,201,t)*(77+26*m)+8*m*sm(16,110,d);
  s+=sm(10,3,ab(d-217))*6;break;
 }
 case 2:s=.085f*d+sm(10,67,d)*(2*m+2*broad)+hills*sm(53,220,d)*65*broad;break;
 case 3:s=8+2.5f*m+12*broad+hills*(87*broad+sm(.63f,.85f,broad)*94);break;
 case 4:{
  float t=d+9*m-4;
  s=sm(0,11,d)*7+sm(15,23,t)*43+sm(41,80,t)*17+sm(91,230,d)*(89+115*m)
    +sm(180,520,d)*(310*broad+180*ab(2*m-1))+sm(10,79,d)*m*6;break;
 }
 case 9:s=d*.14f+sm(9,85,d)*broad*16;break;
 case 5:s=5+1.1f*m+4*broad+hills*(82*broad+10*m)+sm(95,0,root(sq(x)+sq(y+42)))*8;break;
 case 6:s=6+2.6f*m+8*broad+hills*(121*broad+12*m);break;
 case 7:s=.115f*d+sm(7,87,d)*(20+17*sin1(.031f*x+.021f*y+2*broad)+17*broad)+sm(90,540,d)*80*broad;break;
 case 8:{
  float t=d+6*m-3;
  s=sm(0,8,d)*3+sm(10,19,t)*31+sm(23,28,t)*16+sm(46,72,t)*(20+22*broad)
   +sm(70,213,d)*(136*broad+32*m);break;
 }
 }
 if(river&&d>12&&ab(y)>205){
  // Ridged octaves follow the same rock fields used to route the forks.
  float folds=sq(1-ab(2*broad-1))+.47f*sq(1-ab(2*m-1))+.19f*sq(1-ab(2*fine-1));
  s+=sm(205,420,ab(y))*sm(12,170,d)*folds*(b.kind==4?47:b.kind==2?12:26);
 }
 float ripple=reserveWater::ripple(x,y);
 if(b.river())ripple*=1-reserveWater::submerged(r);
 return mix(z,17+river+s+mix(ripple,(fine-.5f)*.48f,sm(0,5,d)),reserveWater::weight(b,r));
}
// The reserves under the second land recipe. Water keeps its place and its
// level, so dams, fish and gauges are the same in both. Only the land beside
// it differs. Height follows the distance to the nearest water of any size.
float reserveLevel(int kind,float y){
 float grade=mn(reserveWater::spring,mx(reserveWater::lip,y));
 if(ab(y)>610&&ab(y)<1100)grade=tributaries::grade(kind,y);
 return 17+.009f*grade;
}
float reserveGround(float px,float py,float z){
 if(planet::id||mx(ab(px),ab(py))>9000)return z;
 Habitat b=habitat(px,py);
 const float x=b.x,y=b.y,r=stream(b);
 if(b.river()&&r<=-2)return reserveLevel(b.kind,y);
 // Open the surrounding ranges into a valley around each river, also
 // where it ends at the border of its reserve.
 float t=9999,v=9999,near=9999;
 constexpr int rivers[4][3]={{1,-1,0},{2,1,0},{4,0,1},{8,-1,1}};
 for(auto &o:rivers){
  float u=px-3600*o[1],w=py-3600*o[2],out=mx(ab(u),ab(w))-1800;
  if(out>=460)continue;
  float main=mx(0,trunk(o[0],u,w)),side=tributaries::away(o[0],u,w),d=mn(main,side);
  // Every bend in a bank would run on as a groove to the top of the slope,
  // and two slopes would meet in a crease. Round both off with distance.
  if(d>4&&d<620){
   float reach=.42f*mn(d,330),sum=d,a=mn(1,d/60)*26;
   auto n=landform::wave(px*.0052f,py*.0052f),k=landform::wave(px*.0131f+3,py*.0131f+8);
   float p=u+a*(n.x+.22f*k.x),q=w+a*(n.y+.22f*k.y);
   sum=0;
   // Far from the main channel the lookups for side streams are enough.
   const bool nearMain=main<side+2*reach+80;
   for(int c=0;c<4;c++){
    constexpr float ring[4][2]={{.92f,.39f},{-.39f,.92f},{-.92f,-.39f},{.39f,-.92f}};
    float e=p+reach*ring[c][0],f=q+reach*ring[c][1];
    float v=tributaries::away(o[0],e,f);
    sum+=nearMain?mn(mx(0,trunk(o[0],e,f)),v):v;
   }
   float soft=mix(d,sum/4,sm(4,60,d)*sm(620,480,d));
   d=soft;
  }
  if(o[0]==b.kind){t=main;v=side;near=d;}
  z=mix(landform::valley(z,reserveLevel(o[0],w),d,.70f),z,sm(280,460,out));
 }
 if(b.w<=0&&!b.river())return z;
 // A reserve ends along a wandering line and not at a square.
 float edge=mx(ab(x),ab(y))+210*landform::even(px*.0023f+5,py*.0023f)+60*landform::even(px*.011f,py*.011f);
 float inside=sm(1800,1080,edge);
 float d=b.river()?near:mx(0,r);
 float broad=landform::even(.004f*x+17,.004f*y+19),fine=landform::even(x*.053f,y*.053f),m=landform::even(x*.018f,y*.018f);
 float hills=sm(55,630,root(x*x+y*y)),s=0;
 // Beds of rock stand back from a side stream more gently than from
 // the main canyon, and leave no thin wall between two of them.
 float wall=mn(t,.55f*v);
 switch(b.kind){
 case 1:{
  float a=wall+15*(m-.5f)+24*(broad-.5f),rock=landform::massif(x*.0031f+4,y*.0031f+9,5);
  s=sm(0,19,d)*5+sm(20,54,a)*16+sm(47,69,a)*58+sm(75,87,a)*13
    +sm(126,215,a)*(38+110*rock)+sm(252,322,a)*42+sm(333,372,a)*28;
  s+=8*m*sm(16,110,d);break;
 }
 case 2:s=.085f*d+sm(10,67,d)*(2*m+2*broad)+hills*sm(53,320,d)*65*broad;break;
 case 3:s=8+2.5f*m+12*broad+hills*(60*broad+120*landform::massif(x*.0016f+3,y*.0016f,5));break;
 case 4:{
  // Ice cliffs along the gorge, then a shelf, then alpine flanks that
  // rise at the slope of scree and end in broad summits.
  float a=t+10*(m-.5f)*sm(30,150,root(x*x+y*y));
  float cliff=(sm(9,21,a)*34+sm(46,90,a)*15)*sm(50,190,v);
  float peak=105+590*landform::massif(px*.0017f+31,py*.0017f+12,6);
  float ramp=.74f*mx(0,d-16-26*sm(50,190,v))*(.78f+.5f*broad);
  s=sm(0,11,d)*3+cliff+landform::under(ramp,peak,120)+3*m*sm(10,79,d);break;
 }
 case 9:s=d*.14f+sm(9,85,d)*broad*16;break;
 case 5:s=5+1.1f*m+4*broad+hills*(82*broad+10*m)+sm(95,0,root(sq(x)+sq(y+42)))*8;break;
 case 6:s=6+2.6f*m+8*broad+hills*(150*landform::massif(x*.0019f,y*.0019f+6,5)+8*m);break;
 case 7:{
  // Dune crests bend and fork, steeper on the side away from the wind.
  float p=.031f*x+.021f*y+4.6f*landform::wave(.0031f*x,.0031f*y+4).z+1.1f*landform::wave(.011f*x,.011f*y).z;
  s=.115f*d+sm(7,87,d)*(20+15*sin1(p+.45f*sin1(p))*(.35f+.9f*broad)+17*broad)+sm(90,540,d)*80*broad;break;
 }
 case 8:{
  float a=wall+8*(m-.5f);
  s=sm(0,8,d)*3+sm(10,24,a)*25+sm(24,34,a)*12+sm(46,84,a)*(18+20*broad)
   +sm(70,330,d)*170*landform::massif(x*.0024f+8,y*.0024f,5);break;
 }
 }
 const float level=b.river()?reserveLevel(b.kind,y):17;
 float ripple=reserveWater::ripple(x,y);
 if(b.river())ripple*=1-reserveWater::submerged(r);
 return mix(z,level+s+mix(ripple,(fine-.5f)*.48f,sm(0,5,d)),b.river()?mx(inside,sm(24,2,d)):inside);
}
V wildTint(Habitat b,float z,float f,float a,float slope){
 float r=stream(b);
 V c;
 switch(b.kind){
 case 1:{
  float strata=z+.022f*b.x+1.7f*sin1(b.y*.035f)+f*1.7f;
  c=mix(rgb(0x9c3c2e),rgb(0xf39a55),.5f+.5f*sin1(strata*.32f));
  c=mix(c,rgb(0xffcd86),sm(.69f,.93f,sin1(strata*.77f))*.68f);
  c=mix(c,rgb(0xd46836),.35f*a);break;
 }
 case 9:c=mix(rgb(0xede0ac),rgb(0x50b573),sm(5,23,r));break;
 case 2:c=mix(rgb(0x336835),rgb(0x9ecd53),a);break;
 case 3:c=mix(rgb(0xae712e),rgb(0xffda63),f*.53f+.45f*a);break;
 case 4:c=mix(rgb(0xe9f6ff),mix(rgb(0x305374),rgb(0x86c6da),f),sm(.09f,.49f,slope));break;
 case 5:c=mix(rgb(0x73832b),rgb(0xf4c453),a);break;
 case 6:c=mix(rgb(0x92511e),rgb(0xdca442),f);break;
 case 7:c=mix(rgb(0xe69242),rgb(0xffdb8b),f*.56f+.28f+.13f*sin1(b.x*.8f+b.y*1.3f+a*2));break;
 default:c=mix(mix(rgb(0x205331),rgb(0x9fc453),a),rgb(0x46515a),sm(.11f,.61f,slope));break;
 }
 if(r<10&&b.kind!=4)c=mix(rgb(0xfad99e),c,sm(0,9,r));
 return c;
}
