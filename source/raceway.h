// Pinecrest west loop. The road is shaped before sculpting, so the
// tyres, character, runoff and all camera distances sample the same dirt.
namespace raceway {
bool enabled=false;
constexpr float cx=-272,radius=102,straight=150;
bool nearby(float x,float y){
 return enabled&&ab(x-cx)<151&&ab(y)<302;
}
float offset(float x,float y){
 if(!nearby(x,y))return 999;
 // The west straight bends in around the rocky infield.
 float u=x-cx+(x<cx?-34*sm(125,0,ab(y)):0);
 return root(sq(u)+sq(mx(0,ab(y)-straight)))-radius;
}
bool lane(float x,float y){return ab(offset(x,y))<15;}
float height(float x,float y,float z){
 float d=offset(x,y);
 if(ab(d)>=46)return z;
 float curve=sm(108,162,ab(y));
 float west=sm(-180,-380,x);
 float grade=5+west*(10.5f-.042f*y)+.003f*y;
 // High outside berm, rolled shoulder and a wide, level landing zone.
 float road=grade+curve*(.133f*d+2.5f*sm(7,17,d))+.22f*sm(9,15,ab(d));
 if(x>cx){
  // Northbound takeoff. Smooth entry with positive slope at the lip.
  float run=sat((y+68)/31);
  road+=5.7f*run*run*sm(-25,-37,y)*sm(13,7,ab(d));
  road+=2.6f*sm(-21,7,y)*sm(65,11,y);
 }else{
  // Three offset dirt islands. Slalom through the gaps or jump them.
  for(int i=0;i<3;i++){
   float a=y-(86-77*i),b=d-(i==1?6:-6);
   road+=3.8f*sm(1,0,sq(a/16)+sq(b/9));
  }
 }
 return mix(z,road,sm(46,15,ab(d)));
}
V color(float x,float y,float d){
 float grit=.52f*noise(.29f*x,.29f*y)+.48f*noise(.061f*x,.061f*y);
 V clay=mix(rgb(0xa45a36),rgb(0xf7c37a),grit);
 float rut=sm(.94f,.12f,ab(ab(d)-1.2f))+.6f*sm(1,.19f,ab(ab(d)-5.3f));
 clay=clay*(1-.14f*rut);
 if(ab(d)>9.4f&&ab(d)<11.7f){
  float along=ab(y)<150?y:x+.42f*y;
  clay=(int(fl(along/5))&1)?rgb(0xf25828):rgb(0xffefd0);
 }
 if(x>cx&&ab(y+111)<2.6f)
  return (int(fl((d+12)/2)+fl((y+114)/2))&1)?rgb(0x203144):rgb(0xfff6e2);
 return clay;
}
}
