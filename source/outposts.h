// Stable survey sites are selected in the same world grid as the village.
// Build their geometry on the dynamic pass so both depth paths occlude it.
namespace outposts {
float objects[64][8];
API(trailObjects) float* trailBuffer(){return objects[0];}
void render(){
 for(int i=0;i<int(params[247])&&i<64;i++){
  auto q=objects[i];int kind=q[0];
  float x=q[1],y=q[2],z=q[3],d=root(sq(X-x)+sq(Y-y)),a=q[4];
  if(count>CAP-22000||!visible({x,y,z+2},7))continue;
  float grow=sm(310,219,d)*sm(320,190,h);
  if(grow<.01f)continue;
  LocalRig tile;modelTail={q[6],q[7],0};
  space({x,y,z},a,grow,d);
  const V rock=rgb(0x6c767b),trim=rgb(0xeabb68),night=rgb(0x1a3041),cyan=rgb(0x71efed);
  if(kind==1){
   // A spring with a shallow travertine rim and animated surface.
   oval(pos(0,0,.02f),{3.25f,3.25f,.47f},rock,10);
   oval(pos(0,0,.33f),{2.82f,2.82f,.18f},rgb(0x229eb5),12);
   for(int j=0;j<23;j++){
    float u=j*TAU/23,s=sin1(u),c=cos1(u),k=.35f+.31f*rand1(j+52);
    oval(pos(2.97f*c,2.97f*s,.29f),{k,k,k*.63f},rock*(.87f+.53f*rand1(j)),5);
    float r=1.9f+.33f*sin1(T*2);
    V p=pos(r*c,r*s,.48f);
    rod(p,p+V{-.23f*s,.23f*c,.023f*sin1(T+u)},.019f,.007f,cyan,3);
   }
   for(int j=0;j<4;j++){
    V base=pos(-.83f+j*.3f,0,.49f);
    rod(base,base+axisZ*(.36f+.22f*sin1(T*3+j)),.078f,.019f,cyan,5);
   }
  }else if(kind==2){
   for(int j=-1;j<=1;j+=2){
    V b=pos(j*2,0,-1),p=pos(j*2,0,5);
    rod(b,p,.83f,.46f,rock,6);rod(p-axisZ*.4f,p,.62f,.62f,trim,6);
    rod(p,pos(0,0,6.1f),.58f,.36f,rock,6);
    rod(pos(j*2,-.57f,1),pos(j*2,-.57f,4),.061f,.053f,cyan,4);
   }
   oval(pos(0,0,5.05f+.13f*sin1(T*1.7f)),{.39f,.39f,.68f},cyan,4);
  }else{
   // Ranger / sentinel. Separate limbs, visor, pack, boots and scarf.
   float stride=sin1(T*8)*q[5],bob=.023f*sin1(T*1.88f)+.038f*ab(stride);
   V coat=kind==3?rgb(0xa34235):kind==4?rgb(0xd78234):kind==5?rgb(0x218b7c):rgb(0x555aaf);
   contact(x,y,.39f,.27f,d,z,rgb(0x464635));
   for(int j=-1;j<=1;j+=2){
    V f=pos(j*.24f*stride,j*.129f,.095f+mx(0.f,j*stride)*.12f);
    rod(f,pos(0,j*.12f,.93f),.077f,.122f,night,6);
    oval(f,{.16f,.096f,.10f},night,6);
    V hand=pos(.09f-stride*.22f*j,.31f*j,.88f+bob);
    rod(pos(0,j*.21f,1.32f+bob),hand,.106f,.073f,coat,7);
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
  modelTail={};
 }
}
}
