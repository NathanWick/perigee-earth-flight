// The player's phone. The game draws the live picture on top of the glass, so
// report where its corners land after the hand has finished moving.
namespace pocket {
constexpr int Item=16;
constexpr float Half=.058f,Tall=.118f,Thick=.0085f;
// In: 0 shutter press, 1 raise towards the eye, 2 lens clear for a photo.
// Out: 3 glass visible, then top left, top right, bottom right, bottom left
// as fractions of the view. 12 lifts the phone above touch controls.
float state[13];
V glass[4];
bool live=false;
API(pocketPose) float* pocketPose(){return state;}
bool held(){return params[248]==Item;}
void clear(){live=false;state[3]=0;}
void project(){
 state[3]=live;
 if(live)for(int i=0;i<4;i++){
  V p=glass[i];
  if(p.z<.055f){state[3]=0;return;}
  state[4+2*i]=.5f+.5f*p.x/(aspect*p.z);
  state[5+2*i]=.5f-.5f*p.y/(viewScale*p.z);
 }
}
void body(V c,V up,V out,V shell,V trim,bool lens){
 V side=cross(up,out);
 constexpr int n=20;
 auto ring=[&](int i,float grow,float z){
  float a=TAU*(i%n+.5f)/n,x=cos1(a),y=sin1(a),r=.017f;
  float px=(x>0?1:-1)*(Half-r)+x*(r+grow),py=(y>0?1:-1)*(Tall-r)+y*(r+grow);
  return c+side*px+up*py+out*z;
 };
 V dark=rgb(0x07111b);
 V front=c+out*Thick,rear=c-out*Thick;
 for(int i=0;i<n;i++){
  V a=ring(i,-.003f,Thick),b=ring(i+1,-.003f,Thick),d=ring(i,0,Thick*.6f),e=ring(i+1,0,Thick*.6f);
  V f=ring(i,0,-Thick*.6f),g=ring(i+1,0,-Thick*.6f),h=ring(i,-.003f,-Thick),j=ring(i+1,-.003f,-Thick);
  surface(front,a,b,dark);
  surface(a,d,b,trim);surface(b,d,e,trim);
  surface(d,f,e,shell);surface(e,f,g,shell);
  surface(f,h,g,shell);surface(g,h,j,shell);
  surface(rear,j,h,shell);
 }
 // Shutter key on the thumb side.
 V key=c+side*(Half+.0022f-.002f*state[0])+up*.018f;
 rod(key-up*.014f,key+up*.014f,.0036f,.0036f,trim,6);
 // Camera bump on the back, for friends and the chase view.
 V bump=c+up*(Tall-.034f)-side*(Half-.03f)-out*Thick;
 rod(bump,bump-out*.006f,.021f,.019f,trim,12);
 rod(bump-out*.006f,bump-out*.0085f,.013f,.012f,dark,12);
 rod(bump-out*.0085f,bump-out*.009f,.006f,.005f,rgb(0x3f7fb8),8);
 if(!lens){
  // Seen from outside, the glass glows with a simple picture.
  V z=out*(Thick+.001f),w=side*(Half-.008f),t=up*(Tall-.013f);
  V sky=rgb(0x7cc4ee),land=rgb(0x4f9a62),m=up*(-.018f);
  surface(c+z-w+m,c+z+w+m,c+z-w+t,sky);surface(c+z-w+t,c+z+w+m,c+z+w+t,sky);
  surface(c+z-w-t,c+z+w-t,c+z-w+m,land);surface(c+z-w+m,c+z+w-t,c+z+w+m,land);
 }
}
void aim(V c,V up,V out){
 V side=cross(up,out),z=out*(Thick+.0006f);
 constexpr float w=Half-.0065f,t=Tall-.0065f;
 glass[0]=modelCam(c+z-side*w+up*t);glass[1]=modelCam(c+z+side*w+up*t);
 glass[2]=modelCam(c+z+side*w-up*t);glass[3]=modelCam(c+z-side*w-up*t);
 live=true;
}
}
