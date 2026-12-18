void canopy(int kind,float x,float y,float z,float ht,float d,U id){
 float k=ht*sm(1450,860,d)*sm(1750,650,h);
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
 if(d>370){
  V tip=pos(lean,0,1),base=pos(lean,0,flat||palm?.63f:.35f);
  V a=axisX*(flat?.55f:.28f),b=axisY*(flat?.55f:.28f);
  if(!palm)face(origin-axisX*.03f,origin+axisX*.03f,top,tint(bark,.5f));
  for(int i=0;i<4;i++){V c=a;a=b;b=c*(-1);surface(tip,top+c,top+a,leaf);surface(base,top+a,top+c,leaf*.75f);}
  return;
 }
 grove::trunk(pos(0,0,-.08f),top,k*.035f,k*.014f,bark,d<90?7:4,z,d);
 if(palm){
  for(int i=0;i<10;i++){
   float a=i*2.4f;
   V u=axisX*cos1(a)+axisY*sin1(a),v=axisY*cos1(a)-axisX*sin1(a);
   V mid=top+u*.19f+axisZ*(.085f-.009f*i),tip=top+u*.35f-axisZ*(.01f+.027f*i);
   V color=leaf*(.8f+i*.057f);
   for(int j=-1;j<=1;j+=2){
    V edge=mid+v*(.059f*j)-axisZ*.03f;
    surface(top,edge,mid,color);surface(mid,edge,tip,color*.93f);
   }
  }
  return;
 }
 int n=d<140?6:4;
 oval(top+axisZ*.1f,{flat?.48f:.265f,flat?.47f:.255f,flat?.14f:.32f},leaf,n);
 if(d>165)return;
 for(int i=0;i<6;i++){
  float a=i*2.4f,spread=flat?.4f:.2f;
  V p=pos(lean+spread*cos1(a),spread*sin1(a),.67f+.04f*i-(flat?.02f:.13f));
  rod(pos(0,0,.32f),p,k*.023f,k*.009f,bark,4);
  if(kind==13&&d<90)for(int j=0;j<3;j++){
   V end=p+axisX*(.13f*cos1(a+j*.5f))+axisY*(.15f*sin1(a+j*.5f))-axisZ*(.23f+rand1(id+i*3+j)*.24f);
   surface(p-axisX*.06f,p+axisX*.056f,end,leaf*(.83f+j*.16f));
   surface(p-axisY*.069f,p+axisY*.049f,end,leaf*.95f);
  }
  if((kind==10||kind==11)&&d<43){
   float f=.13f+i*.059f;
   V scar=mix(origin,top,f);
   rod(scar,scar+axisZ*.008f,k*(.036f-.019f*f),k*(.036f-.019f*f),rgb(0x463a34),6);
  }
  oval(p,{.19f,.18f,flat?.1f:.183f},leaf*(.75f+.09f*i),n);
 }
}
