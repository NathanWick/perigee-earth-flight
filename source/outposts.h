// Only independently existing rangers and sentinels use this pass.
namespace outposts {
float objects[64][8],pose[64][3],phase[64];
API(trailPhases) float* trailPhases(){return phase;}
API(trailGestures) float* trailGestures(){return pose[0];}
API(trailObjects) float* trailBuffer(){return objects[0];}
int speaking=-1;
API(targetRanger) void targetRanger(int i){speaking=i;}
void render(){
 for(int i=0;i<int(params[247])&&i<64;i++){
  auto q=objects[i];int kind=q[0];
  float x=q[1],y=q[2],z=q[3],d=root(sq(X-x)+sq(Y-y)),a=q[4];
  if(count>vertexLimit-22000||!visible({x,y,z+2},7))continue;
  float grow=sm(310,219,d)*sm(320,190,h);
  if(grow<.01f)continue;
  LocalRig tile;modelTail={q[6],q[7],0};
  int start=count;bool fallen=q[5]<0;
  if(fallen)rollBody=-q[5];
  space({x,y,z},a,grow,d);
  rollBody=0;
  const V trim=rgb(0xeabb68),night=rgb(0x1a3041),cyan=rgb(0x71efed);
  if(kind>=3){
   // Foot phase follows distance covered. Only the swing foot leaves
   // the floor. Opposite arm swing blends continuously into a greeting.
   float t=fallen?0:T,gait=fallen?0:q[5],cycle=phase[i];
   float lift=pose[i][0],signal=pose[i][1],duck=pose[i][2];
   if(fallen)lift=signal=duck=0;
   float pace=sin1(cycle)*gait,step=cos1(cycle)*gait;
   float breath=fallen?0:sin1(t*2.14f+kind);
   float brace=fallen?0:catchStep(0xf4010000u+i,x,y,z,grow,d);
   float bob=.014f*breath+.047f*pace*pace-duck*.29f;
   float sway=.031f*step+.012f*breath*(1-gait);
   bool close=d<32,guard=kind==3;
   V coat=guard?rgb(0xaf423b):kind==4?rgb(0xee8932):kind==5?rgb(0x248b72):rgb(0x7261bc);
   V scarf=guard?trim:kind==4?rgb(0x54eee3):kind==5?rgb(0xffb341):rgb(0xf49aba);
   V cream=rgb(0xffedd0),sole=rgb(0x473339);
   if(!fallen)contact(x,y,.39f,.27f,d,z,rgb(0x464635),true);
   for(int j=-1;j<=1;j+=2){
    float swing=mx(0,j*step);
    V boot=pos(.042f+j*.285f*pace,j*.129f,.102f+swing*swing*.165f);
    if(close&&!fallen)boot.z=legSupport(boot.x,boot.y,z,.19f)+.102f+swing*swing*.165f;
    V hip=pos(.02f*gait+j*.025f*pace,j*.118f+sway,.865f+bob*.77f);
    V knee=mix(boot,hip,.49f)+axisX*(.055f+.105f*swing+.126f*duck);
    // Heel down first, roll across the sole, then push off the toe.
    float roll=grove::bootRoll(.34f*j*pace-.01f,fallen?0:sat(gait*1.4f));
    V toe=norm(axisX)*cos1(roll)+norm(axisZ)*sin1(roll),shin=norm(knee-boot);
    if(roll<0)boot=boot+axisZ*(-.13f*sin1(roll));
    int sides=close?10:7;
    figure::limb(hip,knee,axisX,.129f*grow,.096f*grow,1.03f,0,night,night,sides);
    figure::limb(knee,boot,axisX,.098f*grow,.083f*grow,1.05f,-.006f*grow,night,night,sides);
    V side=norm(axisY);
    figure::boot(boot+axisZ*.022f,toe,norm(cross(toe,side)),side,1.12f*grow,sole,night,mix(sole,coat,.22f));
    if(close)rod(boot+shin*(.092f*grow),boot+shin*(.168f*grow),.111f*grow,.106f*grow,coat,10);
    float raise=mx(lift,j>0?signal:0);
    V arm=pos(.015f-j*.044f*pace,j*.211f+sway,1.284f+bob+.044f*raise);
    V elbow=pos(.013f-pace*.132f*j,(.30f+.155f*raise)*j,1.074f+bob+.245f*raise);
    V hand=pos(.113f-pace*.276f*j,.321f*j,.872f+bob+.045f*pace*pace);
    hand=hand+axisY*(j*brace*.18f)+axisZ*(brace*.17f);
    hand=mix(hand,pos(.145f+.072f*cos1(t*7),(.47f+signal*.125f*sin1(t*7))*j,1.59f+bob+.043f*cos1(t*14)),raise);
    figure::limb(arm,elbow,axisY*float(j),.121f*grow,.091f*grow,1.02f,0,coat,coat,sides);
    figure::limb(elbow,hand,axisY*float(j),.092f*grow,.070f*grow,1.04f,0,coat,coat,sides);
    if(close)rod(mix(elbow,hand,.62f),mix(elbow,hand,.82f),.087f*grow,.083f*grow,cream,10);
    const figure::Glove mitten={night,mix(night,scarf,.35f),scarf,1.5f*grow,d<7};
    V reach=norm(hand-elbow);
    if(j==1&&guard)figure::grip(hand,axisX*.54f+axisZ*.28f,elbow,.040f*grow,-j,mitten);
    else{
     // Waving turns the palm to the visitor and opens the fingers.
     V palm=norm(axisY*(-.9f*j)*(1-raise)+axisX*(raise*1.2f-.15f));
     figure::open(hand+reach*(.05f*grow),reach,palm,mix(.5f,.06f,raise),-j,mitten);
    }
    if(j==1&&guard)rod(hand,hand+axisX*.54f+axisZ*.28f,.046f,.008f,trim,5);
   }
   oval(pos(0,0,1.10f+bob),{.235f,.276f,.37f},coat,10);
   oval(pos(-.185f,0,1.12f+bob),{.156f,.237f,.294f},night,8);
   oval(pos(.005f,0,1.401f+bob),{.239f,.236f,.096f},scarf,9);
   if(close){
    oval(pos(-.285f,0,1.13f+bob),{.086f,.198f,.219f},coat,7);
    rod(pos(0,0,.90f+bob),pos(0,0,.973f+bob),.249f,.263f,sole,10);
    oval(pos(.243f,0,.94f+bob),{.032f,.069f,.047f},trim,6);
    // The zip follows the curve of the chest.
    rod(pos(.234f,0,.99f+bob),pos(.226f,0,1.2f+bob),.014f,.013f,cream,5);
    rod(pos(.226f,0,1.2f+bob),pos(.186f,0,1.34f+bob),.013f,.012f,cream,5);
    oval(pos(.194f,-.11f,1.214f+bob),{.031f,.064f,.063f},night,7);
    oval(pos(.216f,-.116f,1.221f+bob),{.016f,.041f,.041f},scarf,6);
    rod(pos(-.18f,.108f,1.407f+bob),pos(-.39f,.132f,1.23f+bob+.047f*breath),.074f,.046f,scarf,5);
   }
   // Individual helmets, ear protectors and an expressive glass face.
   V top=pos(.022f+.026f*gait,sway,1.641f+bob+.011f*breath);
   float glance=fallen?0:.12f*sin1(.94f*t+kind)*sm(.2f,.9f,sin1(t*.56f+kind))*(1-gait)+.08f*signal;
   V look=axisX*cos1(glance)+axisY*sin1(glance),side=axisY*cos1(glance)-axisX*sin1(glance);
   auto at=[&](float x,float y,float z){return top+look*x+side*y+axisZ*z;};
   V shell=kind==4?cream:coat;
   oval(top,{.258f,.267f,.267f},shell,11);
   oval(at(.135f,0,-.009f),{.172f,.242f,.196f},guard?sole:cream,11);
   oval(at(.158f,0,-.011f),{.17f,.224f,.177f},night,11);
   float blink=fallen?0:sm(.994f,.976f,cos1(t*(1.36f+.076f*kind)+kind*2.17f));
   for(int j=-1;j<=1;j+=2){
    oval(at(0,j*.245f,-.02f),{.114f,.059f,.117f},night,8);
    if(close)oval(at(0,j*.28f,-.02f),{.077f,.034f,.08f},scarf,7);
    oval(at(.313f,.086f*j,.009f),{.019f,.029f,.009f+blink*(guard?.026f:.046f)},guard?trim:cyan,8);
    if(close&&!fallen){
     if(blink>.2f)oval(at(.327f,.082f*j,.009f+.026f*blink),{.009f,.013f,.012f*blink},cream,5);
     if(!guard){
      oval(at(.283f,j*.126f,-.054f),{.014f,.031f,.014f},rgb(0xf58a76),6);
      rod(at(.32f,0,-.077f),at(.319f,.041f*j,-.061f+.016f*signal),.008f,.009f,cyan,5);
     }
    }
    if(kind==5){
     oval(at(-.03f,j*.19f,.188f),{.077f,.09f,.094f},sole,8);
     if(close)oval(at(.023f,j*.192f,.189f),{.035f,.056f,.057f},trim,6);
    }
   }
   if(kind==4){
    oval(at(.097f,0,.157f),{.27f,.275f,.046f},coat,10);
    oval(at(.157f,0,.208f),{.03f,.048f,.048f},scarf,7);
   }else if(kind==6){
    rod(at(-.06f,-.241f,.04f),at(-.1f,-.277f,.302f),.023f,.012f,night,6);
    oval(at(-.1f,-.277f,.302f),{.046f,.046f,.046f},scarf,6);
    oval(at(.129f,0,.166f),{.094f,.084f,.084f},trim,7);
    oval(at(.203f,0,.18f),{.037f,.055f,.054f},cyan,7);
   }else if(guard){
    oval(at(.063f,0,.17f),{.246f,.264f,.06f},sole,9);
    rod(at(.055f,0,.235f),at(-.091f,0,.35f),.067f,.025f,trim,7);
   }
  }
  if(kind>=3)care::marks(start,care::people[i],true,toCam({x,y,z}),
    projectRay({cos1(a),sin1(a),0}),projectRay({-sin1(a),cos1(a),0}),projectRay({0,0,1}),grow);
  if(fallen)settleRig(start,x,y,1,z);
  if(i==speaking&&!fallen)bonds::tint(start);
  modelTail={};
 }
}
}
