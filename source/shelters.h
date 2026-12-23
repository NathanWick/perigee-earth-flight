// Stable landmarks at the centre of each wild territory. Nest cups and
// hive entrances share their local height with the returning animals.
namespace shelters {
constexpr V bark=rgb(0x755137),twig=rgb(0xb08045),straw=rgb(0xe8c273),
 leaf=rgb(0x6f9c3a),shade=rgb(0x17151b),slate=rgb(0x706b69);

// A home is a branch of the same live tree that the axe can target.
// Its address belongs to the animal's territory, independent of the eye.
struct Branch {U id;Fir tree;float x,y,height,checked;};
Branch hosts[1024];
bool livesInTree(int t){
 auto type=lives::all[t].home;
 return type==lives::nest||type==lives::roost;
}
Branch& branch(float x,float y,U id){
 auto& b=hosts[hash(id)&1023];
 auto alive=[](Fir p){
  return p.h>=5&&!modified(fl(p.x),fl(p.y))&&!grove::gone(p.x,p.y)&&!grove::active(p.x,p.y)&&!woodland::blocked(p);
 };
 if(b.id==id&&(b.tree.h?alive(b.tree):T>=b.checked&&T-b.checked<1))return b;
 float best=64*64;
 b={id,{},x,y,0,T};
 auto consider=[&](Fir tree){
  float d=sq(tree.x-x)+sq(tree.y-y);
  if(d>=best||!alive(tree))return false;
  float a=TAU*rand1(id+401),r=mn(1.83f,.147f*tree.h);
  float u=tree.x+r*cos1(a),v=tree.y+r*sin1(a);
  float z=terrainZ(tree.x,tree.y)+.42f*tree.h-elevation(u,v);
  if(z<1.72f||modified(fl(u),fl(v)))return false;
  b={id,tree,u,v,z,T};best=d;
  return false;
 };
 for(auto tree:trees)consider(tree);
 for(int j=fl((y-64)/19);j<=fl((y+64)/19);j++)for(int i=fl((x-64)/19);i<=fl((x+64)/19);i++){
  Fir p;if(firAt(i,j,p))consider(p);
 }
 woodland::visit(x,y,mn(48,root(best)),[&](Fir p,U){return consider(p);});
 return b;
}

float perch(int type,U id){
 if(livesInTree(type)){
  auto& b=hosts[hash(id)&1023];return b.id==id?b.height:0;
 }
 auto a=lives::all[type].home;
 return (a==lives::nest||a==lives::roost||a==lives::hive)?1.42f:0.f;
}

// A shelter stands at its own chart address, not at the fractional offset
// that the last animal left behind.
struct Site {
 LocalRig rig;V tail=modelTail;
 Site(){modelTail={};}
 ~Site(){modelTail=tail;}
};
void draw(int type,float x,float y,U id,float k){
 auto home=lives::all[type].home;
 if(home==lives::shoal||(home==lives::range&&lives::all[type].area==9)||sq(x-X)+sq(y-Y)>55*55||modified(fl(x),fl(y))||count>vertexLimit-20000)return;
 if(sculpt::offset(x,y)<-.08f||hollows::near(x,y)&&rockCover(x,y)<=0)return;
 float z=groundAt(x,y);
 if(!grove::bend&&!visible({x,y,z+1},3.9f))return;
 float d=root(sq(x-X)+sq(y-Y)+sq(z-Z)),f=sm(55,38,d);
 if(f<.004f)return;
 bool near=d<16,mid=d<26;
 bool perched=perch(type,id)>0;
 if(livesInTree(type)&&!perched)return;
 float size=f*(perched?1.f:mn(1.6f,mx(.61f,.48f+.59f*k))*(.92f+.15f*rand1(id+47)));
 // Shape the shelter in metres around the eye. Corners rounded to planet
 // coordinates are up to 2 m apart, which squashes a den into a flat slab.
 Site site;
 if(grove::bend)grove::pivot=grove::pivot+(site.rig.oldTile-modelTile);
 space({x,y,z},TAU*rand1(id+401),size,d);
 int n=near?7:5;
 auto ball=[&](float a,float b,float c,float u,float v,float w,V color){
  oval(pos(a,b,c),{u,v,w},color,n);
 };
 auto stem=[&](V a,V b,float r,float q,V col){
  rod(a,b,r*size,q*size,col,near?5:4);
 };
 auto panel=[&](V a,V b,V c,V e,V col){surface(a,b,c,col);surface(c,e,a,col);};
 auto grass=[&](float u,float v,float length,V col,int blades){
  for(int i=0;i<blades;i++){
   float a=2.4f*i,b=length*(.57f+.53f*rand1(id+i));
   V p=pos(u+.22f*length*cos1(a),v+.22f*length*sin1(a),-.05f);
   V t=(axisX*sin1(a)-axisY*cos1(a))*(.108f*length);
   V dir=(axisX*cos1(a)+axisY*sin1(a))*.55f;
   surface(p-t,p+t,p+(axisZ+dir)*b,col*(.81f+.13f*(i%4)));
  }
 };
 if(perched){
  // The old hive remains the home of the ground-level bee colony.
  bool bees=home==lives::hive;
  if(!bees){
   auto &b=hosts[hash(id)&1023];
   float level=elevation(x,y)+b.height;
   space({x,y,level-1.42f},TAU*rand1(id+401),1,d);
   stem({b.tree.x-modelTile.x,b.tree.y-modelTile.y,level-.79f},pos(.22f,0,1.28f),.105f,.034f,bark);
  }else{
  V root=pos(-.61f,.03f,-.29f),fork=pos(-.52f,0,1.03f),crown=pos(-.79f,.17f,2.47f);
  const float u=root.x+modelTile.x,v=root.y+modelTile.y;
  grove::perchAt(u,v,id,x,y,type);
  if(!grove::bend&&grove::gone(u,v)){
   if(!tracks::hit(u,v)&&!grove::cell(fl(u),fl(v)).removed)
    grove::trunk(root,fork,.105f,.074f,bark,near?6:4,z,d,true);
   return;
  }
  if(!grove::bend&&grove::active(u,v))return;
  grove::trunk(root,fork,.105f,.074f,bark,near?6:4,z,d);
  stem(fork,crown,.115f,.046f,bark);
  V start=bees?pos(-.68f,.1f,1.8f):fork,limb=pos(.38f,0,bees?1.98f:1.29f);
  stem(start,limb,.082f,.028f,bark*1.23f);
  stem(fork,pos(-1.36f,-.25f,1.83f),.075f,.037f,bark*1.12f);
  V foliage=lives::all[type].area==6?rgb(0xd17728):rgb(0x458144);
  ball(-.84f,.13f,2.5f,.83f,.68f,.68f,foliage);
  ball(-1.34f,-.25f,1.98f,.56f,.56f,.39f,foliage*1.25f);
  if(mid){
   ball(-.31f,.46f,2.47f,.58f,.51f,.4f,foliage*1.29f);
   if(!grove::severed)for(int j=-1;j<=1;j+=2)stem(pos(-.6f,0,.29f),pos(-.69f,.4f*j,-.05f),.082f,.018f,bark);
  }
  }
  if(bees){
   V honey=type==81?rgb(0xb3a190):rgb(0xefaa31);
   ball(0,0,1.59f,.27f,.27f,.38f,honey);
   if(mid)for(int i=-2;i<=2;i++){
    float r=.292f-.026f*i*i;
    ball(0,0,1.59f+.115f*i,r,r,.091f,honey*(1+.077f*i));
   }
   ball(.248f,0,1.463f,.052f,.069f,.062f,shade);
  }else if(home==lives::nest){
   stem(pos(0,0,1.24f),pos(0,0,1.447f),.173f,.34f,bark);
   ball(0,0,1.408f,.355f,.355f,.05f,twig);
   if(mid){
    for(int i=0;i<15;i++){
     float a=TAU*i/15,b=a+.66f;
     stem(pos(.32f*cos1(a),.32f*sin1(a),1.435f),pos(.36f*cos1(b),.36f*sin1(b),1.48f),.023f,.012f,i%2?twig:straw);
    }
    for(int i=0;i<3;i++)ball(.089f*cos1(2.1f*i),.089f*sin1(2.1f*i),1.5f,.063f,.06f,.083f,rgb(0xb7dcd4));
   }
  }else{
   stem(pos(-.25f,0,1.218f),pos(.1f,0,1.41f),.053f,.037f,twig);
   if(mid)grass(-.6f,0,.48f,leaf,10);
  }
  return;
 }
 if(home==lives::den||home==lives::reef||home==lives::rock||home==lives::ice){
  bool reef=home==lives::reef,ice=home==lives::ice;
  V stone=ice?rgb(0xacd9e5):reef?rgb(0x346873):lives::all[type].area==1?rgb(0xa2593b):slate;
  if(ice){
   ball(0,0,-.08f,1.61f,1.13f,.37f,stone);
   ball(-.43f,.28f,.13f,.86f,.74f,.32f,rgb(0xe5f6ff));
   ball(.85f,-.53f,.044f,.6f,.5f,.215f,rgb(0xe4f0ff));
   return;
  }
  if(home==lives::rock){
   for(int j=0;j<3;j++){
    float a=j*2.1f;
    ball(.39f*cos1(a),.31f*sin1(a),.014f,.52f,.34f,(.29f+.15f*j)*(lives::all[type].area==9?.41f:1.f),stone*(.85f+j*.21f));
   }
   if(mid&&lives::all[type].area!=9&&lives::all[type].area!=4)grass(.44f,.23f,.31f,leaf,8);
   return;
  }
  float height=reef?.45f:1;
  ball(-.41f,0,.19f*height,.85f,1,.85f*height,stone*.67f);
  ball(.045f,0,.19f*height,.16f,.55f,.66f*height,shade);
  for(int j=-1;j<=1;j+=2)ball(.31f,j*.68f,.26f*height,.63f,.52f,.8f*height,stone*(1+.15f*j));
  ball(.065f,0,.91f*height,.77f,.85f,.48f*height,stone*1.29f);
  if(reef){
   // Branching coral, backed by a dark crevice.
   for(int j=-1;j<=1;j+=2){
    V feet=pos(.37f,j*.72f,.17f),tip=pos(.43f,j*.69f,.61f+.072f*j);
    V col=j<0?rgb(0xe3675c):rgb(0xf6af68);
    stem(feet,tip,.054f,.029f,col);
    for(int i=-1;i<=1;i+=2){
     V fork=mix(feet,tip,.51f)+axisY*(i*.13f);
     stem(mix(feet,tip,.25f),fork,.041f,.029f,col);
     stem(fork,fork+axisZ*.149f,.031f,.019f,col*1.24f);
    }
   }
  }else if(mid){
   grass(.52f,-.8f,.52f,leaf,10);grass(-.33f,.89f,.37f,leaf,8);
   ball(.71f,.65f,.03f,.49f,.38f,.31f,stone*1.28f);
  }
  return;
 }
 if(type==90){
  // Carpenter ants hollow dead wood. The dark centre is recessed
  // inside the broken end of a fallen log.
  V end=pos(.82f,0,.335f);
  stem(pos(-.98f,0,.23f),end,.35f,.32f,bark);
  stem(pos(-.05f,0,.39f),pos(-.21f,.18f,.82f),.13f,.075f,bark);
  ball(.81f,0,.336f,.067f,.315f,.315f,twig);
  ball(.856f,0,.35f,.05f,.187f,.197f,shade);
  if(mid)grass(-.39f,-.26f,.46f,leaf,8);
  return;
 }
 if(home==lives::burrow||home==lives::mound){
  bool ants=home==lives::mound;
  V soil=mix(rgb(0x855239),rgb(0xc99051),rand1(id+73));
  ball(-.16f,0,.034f,.75f,.58f,ants?.66f:.41f,soil);
  if(ants){
   ball(-.16f,0,.545f,.28f,.28f,.149f,soil*1.15f);
   ball(-.16f,0,.687f,.117f,.117f,.024f,shade);
  }else{
   ball(.345f,0,.125f,.19f,.264f,.241f,soil*1.24f);
   ball(.417f,0,.117f,.147f,.202f,.208f,shade);
  }
  if(mid){
   for(int i=0;i<7;i++){
    float a=i*2.4f,r=.58f+.25f*rand1(id+i);
    ball(r*cos1(a),r*sin1(a),0,.122f,.11f,.089f,soil*(.87f+.48f*rand1(id+i+3)));
   }
   grass(-.54f,.23f,.49f,leaf,8);
  }
  return;
 }
 if(home==lives::lodge){
  V roof=rgb(0xb14836),timber=rgb(0x995730);
  for(int j=-1;j<=1;j+=2){
   for(int i=-1;i<=1;i+=2)stem(pos(.76f*i,.65f*j,-.3f),pos(.76f*i,.65f*j,1.15f),.089f,.089f,bark);
   panel(pos(-.78f,.66f*j,.03f),pos(.78f,.66f*j,.03f),pos(.78f,.66f*j,.83f),pos(-.78f,.66f*j,.83f),timber);
   panel(pos(-.99f,0,1.57f),pos(-.99f,j*.9f,1.03f),pos(.99f,j*.9f,1.03f),pos(.99f,0,1.57f),roof);
   stem(pos(.99f,0,1.57f),pos(.99f,j*.9f,1.03f),.055f,.055f,straw);
   if(mid)for(int i=1;i<=4;i++)stem(pos(-.77f,.674f*j,.2f*i),pos(.77f,.674f*j,.2f*i),.027f,.027f,twig);
  }
  panel(pos(-.75f,-.65f,0),pos(-.75f,.65f,0),pos(-.75f,.65f,1.16f),pos(-.75f,-.65f,1.16f),bark);
  stem(pos(-1,0,1.58f),pos(1,0,1.58f),.071f,.071f,roof*1.4f);
  ball(0,0,.03f,.85f,.75f,.13f,straw);
  return;
 }
 if(home==lives::reed){
  if(type==17||type==124||type==125){
   bool mud=type==17;
   V rim=mud?rgb(0x936045):straw;
   stem(pos(.58f,0,-.052f),pos(.58f,0,.278f),mud?.48f:.269f,.371f,rim*.78f);
   ball(.58f,0,.258f,.399f,.399f,.079f,rim);
   ball(.58f,0,.31f,.256f,.256f,.038f,bark);
   if(mid){
    if(mud)ball(.58f,0,.407f,.063f,.061f,.092f,rgb(0xfff9ee));
    else for(int i=0;i<4;i++)ball(.58f+.117f*cos1(i*1.57f),.117f*sin1(i*1.57f),.39f,.073f,.073f,.079f,rgb(0xffefce));
   }
  }
  grass(0,0,.86f,leaf,14);
  for(int j=0;j<5;j++){
   float a=2.4f*j,r=.29f*rand1(id+j),t=.74f+.46f*rand1(id+j+11);
   V base=pos(r*cos1(a),r*sin1(a),-.11f),tip=base+axisZ*t+axisY*(.115f*cos1(a));
   stem(base,tip,.015f,.013f,leaf);
   stem(tip,tip+axisZ*.18f,.043f,.036f,bark);
  }
  return;
 }
 if(home==lives::flower){
  constexpr V petals[]={rgb(0xffcb30),rgb(0xcdb6fa),rgb(0xf37e79),rgb(0xfffeeb)};
  grass(0,0,.47f,leaf,12);
  for(int i=0;i<4;i++){
   float a=2.4f*i;
   V p=pos(.29f*cos1(a),.29f*sin1(a),0),top=p+axisZ*(.36f+.51f*rand1(id+i));
   stem(p-axisZ*.08f,top,.021f,.013f,leaf);
   V color=petals[(i+id)%4];
   if(near){
    for(int j=0;j<5;j++){
     V v=top+(axisX*cos1(j*1.257f)+axisY*sin1(j*1.257f))*.081f;
     oval(v,{.077f,.077f,.057f},color,4);
    }
    oval(top+axisZ*.04f,{.072f,.072f,.051f},rgb(0xe59d17),5);
   }else oval(top,{.16f,.16f,.068f},color,4);
  }
  return;
 }
 // Open ranges have no fixed shelter. Low tufts around a flattened
 // patch mark a resting site without putting huts on grasslands.
 V blades=lives::all[type].area==3||lives::all[type].area==7?straw:leaf;
 for(int i=0;i<6;i++){
  float a=i*1.0472f;
  grass(.91f*cos1(a),.69f*sin1(a),.26f+.23f*rand1(id+i),blades,mid?8:4);
 }
 if(home==lives::bed){
  ball(0,0,.014f,.94f,.77f,.108f,twig);
  if(mid)for(int i=0;i<7;i++){
   float a=i*2.4f;
   stem(pos(.71f*cos1(a),.52f*sin1(a),.09f),pos(.67f*cos1(a+.8f),.49f*sin1(a+.8f),.079f),.03f,.012f,straw);
  }
 }
}
}
