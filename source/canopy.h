void canopy(int kind,float x,float y,float z,float ht,float d,U id){
 float k=ht*sm(2240,1470,d)*sm(1780,710,h);
 if(k<.06f)return;
 space({x,y,z},id%23,k,d);
 V bark=rgb(0x693c25),leaf=mix(rgb(0x1e6937),rgb(0x91bb39),rand1(id+9));
 if(kind==6)leaf=mix(rgb(0xc52e1b),rgb(0xffc02a),rand1(id+3));
 if(kind==3)leaf=mix(rgb(0x4c5120),rgb(0xb2ac29),rand1(id+6));
 bool palm=kind==9||kind==2||kind==7,flat=kind==3||kind==5,cactus=kind==1;
 if(kind>=10){
  // White birch, aspen, oak, willow, maple and columnar poplar.
  int i=kind-10;
  constexpr U palette[]={0x78a13d,0xb9b64c,0x3e7135,0x668947,0xcf602f,0x456c35};
  leaf=rgb(palette[i])*(.82f+.37f*rand1(id+39));
  if(i<2)bark=rgb(0xcac6aa);
  if(i==2)flat=true;
  if(i==0||i==5){axisX=axisX*.60f;axisY=axisY*.64f;axisZ=axisZ*1.12f;}
 }
 if(cactus){
  axisZ.z*=.52f;
  V green=rgb(0x578952);
  rod(pos(0,0,-.08f),pos(0,0,1),.031f*k,.021f*k,green);
  for(int j=-1;j<=1;j+=2){
   V a=pos(.11f*j,0,.42f+j*.12f);
   rod(pos(0,0,.34f+j*.12f),a,.023f*k,.021f*k,green);
   rod(a,a+axisZ*.36f,.021f*k,.015f*k,green);
  }
  return;
 }
 float lean=palm?.16f:.04f;
 V top=pos(lean,0,palm?.93f:.68f);
 // One crown in world space. Branches withdraw into this volume before
 // culling. Stagger by tree so a stand never changes detail as a unit.
 float lod=mx(d,h*.59f)*(.88f+rand1(id+57)*.24f);
 float branch=sm(quick?143:224,quick?62:99,lod);
 float close=sm(265,95,lod);
 if(close<1){
  V a=axisX*(.026f*(1-close)),b=axisY*(.026f*(1-close));
  surface(origin-a,origin+a,top,bark);surface(origin-b,origin+b,top,bark);
 }
 if(close>.001f)grove::trunk(pos(0,0,-.08f),top,k*.035f*close,k*.014f*close,bark,d<90?7:4,z,d);
 if(palm){
  // Keep the broad fans at distance, fold intermediate fronds away.
  for(int i=0;i<10;i++){
   float frond=i%2?sm(440,170,lod):1;
   if(frond<=0)continue;
   float a=i*2.4f;
   V u=axisX*cos1(a)+axisY*sin1(a),v=axisY*cos1(a)-axisX*sin1(a);
   V mid=top+u*.19f+axisZ*(.085f-.009f*i),tip=top+u*.35f-axisZ*(.01f+.027f*i);
   V color=leaf*(.8f+i*.057f);
   for(int j=-1;j<=1;j+=2){
    V edge=mid+v*(.059f*j*frond)-axisZ*.03f;
    surface(top,edge,mid,color);surface(mid,edge,tip,color*.93f);
   }
  }
  return;
 }
 int n=5;
 V center=top+axisZ*(.08f-.045f*(1-branch));
 float width=flat?.56f:.33f,depth=flat?.205f:.343f;
 V high=center+axisZ*depth,low=center-axisZ*depth,prev;
 for(int j=0;j<=6;j++){
  float a=j*TAU/6;
  V p=center+(axisX*cos1(a)+axisY*sin1(a))*(width*(.92f+.13f*rand1(id+j%6)));
  if(j){surface(prev,p,high,leaf);surface(p,prev,low,leaf*.84f);}
  prev=p;
 }
 if(branch<.001f)return;
 for(int i=0;i<6;i++){
  float a=i*2.4f,spread=flat?.4f:.2f;
  V p=pos(lean+spread*cos1(a),spread*sin1(a),.67f+.04f*i-(flat?.02f:.13f));
  p=mix(center,p,branch);
  rod(pos(0,0,.32f),p,k*.023f*branch,k*.009f*branch,bark,4);
  if(kind==13&&d<90)for(int j=0;j<3;j++){
   V end=p+(axisX*(.13f*cos1(a+j*.5f))+axisY*(.15f*sin1(a+j*.5f))-axisZ*(.23f+rand1(id+i*3+j)*.24f))*sm(90,42,d);
   surface(p-axisX*.06f,p+axisX*.056f,end,leaf*(.83f+j*.16f));
   surface(p-axisY*.069f,p+axisY*.049f,end,leaf*.95f);
  }
  if((kind==10||kind==11)&&d<43){
   float f=.13f+i*.059f;
   V scar=mix(origin,top,f);
   rod(scar,scar+axisZ*.008f,k*(.036f-.019f*f),k*(.036f-.019f*f),rgb(0x463a34),6);
  }
  oval(p,V{.19f,.18f,flat?.1f:.183f}*branch,leaf*(.75f+.09f*i),n);
 }
}
