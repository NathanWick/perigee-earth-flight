// Only independently existing rangers and sentinels use this pass.
namespace outposts {
float objects[64][8],pose[64][3],phase[64];
API(trailPhases) float* trailPhases(){return phase;}
API(trailGestures) float* trailGestures(){return pose[0];}
API(trailObjects) float* trailBuffer(){return objects[0];}
void render(){
 for(int i=0;i<int(params[247])&&i<64;i++){
  auto q=objects[i];int kind=q[0];
  float x=q[1],y=q[2],z=q[3],d=root(sq(X-x)+sq(Y-y)),a=q[4];
  if(count>CAP-22000||!visible({x,y,z+2},7))continue;
  float grow=sm(310,219,d)*sm(320,190,h);
  if(grow<.01f)continue;
  LocalRig tile;modelTail={q[6],q[7],0};
  int start=count;bool fallen=q[5]<0;
  if(fallen)rollBody=-q[5];
  space({x,y,z},a,grow,d);
  rollBody=0;
  const V trim=rgb(0xeabb68),night=rgb(0x1a3041),cyan=rgb(0x71efed);
  if(kind>=3){
   // Ranger / sentinel. Separate limbs, visor, pack, boots and scarf.
   float stride=sin1(phase[i])*q[5],bob=.023f*sin1(T*1.88f)+.038f*ab(stride);
   float lift=pose[i][0],signal=pose[i][1],duck=pose[i][2];bob-=duck*.29f;
   if(fallen){stride=bob=lift=signal=duck=0;}
   V coat=kind==3?rgb(0xa34235):kind==4?rgb(0xd78234):kind==5?rgb(0x218b7c):rgb(0x555aaf);
   if(!fallen)contact(x,y,.39f,.27f,d,z,rgb(0x464635));
   for(int j=-1;j<=1;j+=2){
    V f=pos(j*.24f*stride,j*.129f,.095f+mx(0.f,j*stride)*.12f);
    rod(f,pos(0,j*.12f,.93f),.077f,.122f,night,6);
    oval(f,{.16f,.096f,.10f},night,6);
    V hand=pos(.09f-stride*.22f*j,.31f*j,.88f+bob);
    float raise=mx(lift,j>0?signal:0);
    V joint=pos(.04f-stride*.11f*j,(.265f+.16f*raise)*j,1.10f+bob+.25f*raise);
    hand=mix(hand,pos(.145f,(.44f+signal*.08f*sin1(T*9))*j,1.61f+bob),raise);
    rod(pos(0,j*.21f,1.32f+bob),joint,.106f,.081f,coat,7);
    rod(joint,hand,.086f,.073f,coat,7);
    oval(hand,{.086f,.08f,.105f},night,6);
    if(j==1&&kind==3)rod(hand,hand+axisX*.54f+axisZ*.28f,.046f,.008f,trim,4);
   }
   oval(pos(0,0,1.13f+bob),{.208f,.264f,.38f},coat,8);
   oval(pos(-.18f,0,1.12f+bob),{.14f,.226f,.29f},night,7);
   oval(pos(0,0,1.43f+bob),{.21f,.21f,.079f},trim,8);
   oval(pos(.022f,0,1.633f+bob),{.212f,.204f,.223f},coat,9);
   oval(pos(.14f,0,1.626f+bob),{.143f,.183f,.138f},night,9);
   oval(pos(.265f,0,1.652f+bob),{.029f,.118f,.029f},kind==3?trim:cyan,7);
  }
  if(fallen)settleRig(start,x,y,1,z);
  modelTail={};
 }
}
}
