if(f==octopus||f==jelly||f==squid){
 bool bell=f==jelly,reef=t==53||t==141,cuttle=t==54,blue=t==32;
 // Contract the bell quickly, let the skirt recover more slowly, and
 // delay each tentacle's response by its distance from the mantle.
 float turn=phase*(t==141?1.54f:t==51?2.16f:t==52?2.81f:blue?3.23f:reef?3.61f:2.52f);
 float pulse=.5f+.5f*sin1(turn+.41f*sin1(turn));
 float span=bell?.47f-.088f*pulse:(cuttle?.296f:reef?.194f:.321f)*(1+.044f*pulse);
 V mantle=pos(f==squid?-.26f:-.074f,0,bell?.24f:.265f);
 float rise=f==squid?.202f+.017f*pulse:.345f+.023f*pulse;
 if(!bell)oval(mantle,{reef?.561f:cuttle?.42f:span,span,rise},c,sides+2);
 if(bell){
  // Four violet lobes on the moon jelly, radiating gold wedges on the
  // nettle. The ribs share vertices with the rim even at full contraction.
  int rays=close?32:16;
  auto dome=[&](int i,float u){
   float a=(i%rays)*TAU/rays,r=span*sin1(1.77f*u);
   return pos(-.074f+r*cos1(a),r*sin1(a),.194f+(.236f+.087f*pulse)*cos1(1.77f*u)
      +sq(u)*.019f*sin1(8*a-turn));
  };
  V hub=pos(-.074f,0,.108f);
  for(int i=0;i<rays;i++){
   V a=dome(i,0),b=a;
   for(int j=1;j<=4;j++){
    V lo=dome(i,j*.25f),hi=dome(i+1,j*.25f);
    bool mark=t==51?j==2&&i%(rays/4)<rays/8:i%(rays/8)==0;
    V hue=mark?mix(c,m,.86f):mix(c,m,(4-j)*.106f);
    if(j>1)anatomy::vane(a,b,lo,hue);
    anatomy::vane(lo,b,hi,hue);a=lo;b=hi;
   }
   anatomy::vane(a,b,hub,mix(c,m,.69f));
   if(close&&i%2==0)oval(a,{.079f,.079f,.05f},i%4?m:c,5);
  }
 }else{
  ball(.135f,0,.194f,.217f,.234f,.193f,c);
  for(int j=-1;j<=1;j+=2){
   V e=pos(.225f,.173f*j,.245f);
   V out=axisY*(.64f*j)+axisX*.49f;
   oval(e,{.119f,.107f,.123f},mix(c,milk,.5f),7);
   V pupil=e+out*.093f;
   oval(pupil,{.079f,.069f,reef?.085f:cuttle?.042f:.064f},ink,7);
   if(close){
    oval(pupil+out*.07f+axisZ*.023f,{.024f,.023f,.024f},milk,5);
    if(cuttle)for(int i=-1;i<=1;i+=2)
     tube(pupil+out*.058f,pupil+out*.046f+axisX*(i*.066f)+axisZ*.039f,.015f,.009f,ink);
    if(f==octopus){
     V cheek=pos(.31f,.111f*j,.17f);
     oval(cheek,{.032f,.036f,.022f},mix(c,rgb(0xffac93),.76f),5);
    }
   }
   if(reef)anatomy::vane(pos(-.81f,0,.26f),pos(-.574f,j*.408f,.265f+.09f*wave),pos(-.19f,.105f*j,.271f),m);
   if(cuttle)for(int i=0;i<12;i++){
    float u=i*.06f-.59f;
    anatomy::feather(pos(u,.186f*j,.27f),pos(u-.041f,j*(.384f-.007f*sq(i-5)),.278f+.061f*sin1(i*.78f+phase*5)),axisX*.086f,i%2?c:m);
   }
  }
  if(close)for(int i=0;i<18;i++){
   float a=i*2.4f,h=(i+.5f)/18,b=root(1-h*h);
   V n=axisX*(cos1(a)*b)+axisY*(sin1(a)*b)+axisZ*h;
   V p=mantle+axisX*((reef?.55f:cuttle?.41f:.314f)*cos1(a)*b)+axisY*(span*sin1(a)*b)+axisZ*(rise*.972f*h);
   if(blue){
    oval(p,{.055f,.055f,.055f},m,6);oval(p+n*.039f,{.025f,.025f,.025f},ink,5);
   }else oval(p,{.031f,.032f,.026f},mix(c,m,.48f),5);
  }
 }
 int arms=f==squid?10:bell&&t==52?12:8;
 for(int j=0;j<arms;j++){
  float b=TAU*j/arms;
  V prev=pos(.11f*cos1(b),.11f*sin1(b),.143f);
  int sections=close?9:4;
  for(int i=1;i<=sections;i++){
   float u=float(i)/sections,delay=turn-3.8f*u+j*.927f;
   float curl=sm(.43f,1,u)*(.74f+.26f*sin1(delay));
   float r=.124f+u*(blue?.559f:.653f)-.13f*curl;
   float q=b+u*.38f*sin1(delay)+(j%2?1:-1)*.58f*curl;
   V p=pos(r*cos1(q),r*sin1(q),.13f-.24f*u+.093f*u*sin1(delay)+.133f*curl);
   if(bell){
    float trail=.088f*u*sin1(turn-4*u),skirt=span*(j%3?.71f:.45f);
    p=pos(-.074f+skirt*cos1(b)+trail,skirt*sin1(b)+.064f*u*sin1(delay),
      .12f-u*(t==51?.414f:.878f)*(1+.129f*sin1(delay)+.07f*sin1(j)));
   }
   if(f==squid)p=pos(.15f+u*(j%5==0?(t==141?1.46f:.91f):t==141?.86f:.536f),(.14f+.136f*u)*sin1(q),
      .169f+.133f*cos1(q)-.095f*u+.106f*u*sin1(delay));
   float r0=bell?(j%3?.017f:.054f):f==squid?.055f:.098f;
   tube(prev,p,r0*(1.15f-u+1.f/sections),r0*(1.15f-u),blue&&i%3==1?m:bell&&j%3?m:c);
   if(close&&f==octopus&&i<7)
    anatomy::spot(p-axisZ*(r0*(1.05f-u)),axisX*.029f,axisY*.029f,axisZ*(-.022f),blue?ink:m);
   if(f==squid&&i==sections&&j%5==0)oval(p,{.088f,.034f,.031f},m,5);
   prev=p;
  }
 }
 tag(0,.18f,span);return;
}
if(f==ray){
 bool manta=t==33;
 float stroke=phase*(manta?2.19f:3.28f);
 ball(0,0,0,.61f,.47f,.14f,c);
 ball(.063f,0,-.056f,.536f,.39f,.107f,mix(m,milk,.54f));
 for(int j=-1;j<=1;j+=2){
  V eye=pos(.395f,.188f*j,.109f);
  oval(eye,{.09f,.084f,.074f},c,7);
  anatomy::eye(eye+axisX*.049f+axisY*(.031f*j),j,.055f,manta?rgb(0x9ce4fb):rgb(0xfadd86),close,1,.79f,.43f);
  tube(pos(.526f,j*.192f,.013f),pos(.59f,0,-.044f),.012f,.014f,ink);
  if(manta){
   tube(pos(.43f,.207f*j,.044f),pos(.731f,.263f*j,.104f),.119f,.067f,c);
   tube(pos(.731f,.263f*j,.104f),pos(.817f,.197f*j,.157f),.068f,.017f,m);
  }
  // A broad, arched leading edge rolls into a delayed trailing edge.
  V a=pos(.58f,0,.019f),b=pos(-.53f,0,.021f),mid=pos(.116f,0,.123f);
  int steps=close?12:6;
  for(int i=1;i<=steps;i++){
   float u=float(i)/steps,w=u*(manta?1.23f:.822f);
   float lift=sq(u)*(manta?.51f:.24f)*sin1(stroke-1.76f*u);
   float arch=sin1(PI*u);
   V fore=pos(.58f-u*(manta?.756f:.54f)+arch*.111f,j*w,lift);
   V aft=pos(-.53f+u*(manta?.35f:.57f),j*w,lift+arch*(.092f*sin1(stroke-1.8f)-.068f));
   V ridge=mix(fore,aft,.386f)+axisZ*(.102f*(1-u));
   V stripe=mix(c,m,manta?.51f*sm(.84f,.34f,u):.22f*u);
   anatomy::vane(a,mid,fore,stripe);anatomy::vane(mid,ridge,fore,stripe);
   anatomy::vane(mid,b,ridge,c);anatomy::vane(b,aft,ridge,c);
   mid=ridge;
   if(close&&!manta&&i<11)anatomy::spot(mix(ridge,aft,.22f+.16f*sin1(i*34)),
     axisX*.035f,axisY*.034f,axisZ*.019f,m);
   a=fore;b=aft;
  }
  if(!manta&&close)for(int i=0;i<8;i++){
   float u=i*.098f-.38f,v=.2f+.082f*sin1(i*4.41f);
   anatomy::spot(pos(u,j*v,.135f*root(1-sq(u/.61f)-sq(v/.47f))),
     axisX*.034f,axisY*.034f,axisZ*.016f,m);
  }
 }
 V p=pos(-.38f,0,.02f);
 for(int i=1;i<=7;i++){
  float u=i/7.f;
  V q=pos(-.38f-1.19f*u,.23f*u*sin1(stroke-u*4),.08f*u);
  tube(p,q,.062f-.051f*u,.056f-.051f*u,u>.7f?m:c);p=q;
 }
 tag(.18f,0,.31f);return;
}
if(f==snake||f==cobra||t==46||t==47){
 bool hood=f==cobra,boa=t==63,corn=t==64,rattle=t==62,moray=t==46,electric=t==47;
 float girth=t==65?.159f:corn?.078f:boa?.11f:moray?.146f:.095f;
 int sections=close?36:18;
 anatomy::Skin spine(close);
 // The head leads a travelling wave that weakens at the neck. Heavy
 // constrictors move slowly, electric eels propel a separate ribbon fin.
 float turn=phase*(t==65?2.26f:hood?2.67f:electric?3.16f:corn?4.22f:3.34f);
 float breath=.5f+.5f*sin1(turn*.76f);
 V head={},tail={},last={},rim={};
 for(int i=0;i<=sections;i++){
  float u=float(i)/sections,b=sin1(PI*.83f*u),r=girth*(.163f+.832f*b);
  float s=sin1((corn?11.25f:hood?8.f:9.3f)*u+turn+.17f*sin1(turn));
  s*=1-(electric?.74f:moray?.59f:.49f)*sm(.62f,1,u);
  // Keep the short segment carrying the saddle centred as the rest
  // of the spine undulates.
  if(bonds::ridden())s*=sm(.03f,.24f,ab(u-.55f));
  float neck=hood?(.611f+.071f*breath)*sm(.66f,.98f,u):
   moray?(.155f+.053f*breath)*u:electric?.036f*sin1(5*u+turn):.046f*sm(.74f,1,u);
  V p=pos(-1+1.82f*u,(electric?.156f:.232f)*s,r+neck);
  if(i==0)tail=p;
  if(i==sections)head=p;
  float width=hood?(.154f+.019f*breath)*sin1(PI*sm(.73f,1,u)):0;
  spine.section(p,r+width,r*(electric?1.36f:1),[&](float z,bool){
   if(z<-.48f)return mix(c,milk,.597f);
   float v=sin1(u*64+z*(rattle?3.f:boa?4.f:.8f));
   if(hood)return z<0?m:u>.73f&&u<.83f?mix(c,m,.51f):c;
   if(rattle)return ab(sin1(24*u))+.81f*ab(z)<.85f?m:mix(c,milk,.173f);
   if(moray)return v+sin1(83*u-7*z)>.67f?m:c;
   if(electric)return z<.1f?m:c;
   if(corn)return v>.17f?rgb(0x8a2523):v>-.36f?ink:m;
   if(t==65)return sq(sin1(24*u))+.87f*sq(z-.28f)<.41f?m:c;
   if(boa)return sin1(41*u-4*ab(z))>.55f?m:c;
   return v>.05f?m:c;
  });
  if(electric||moray){
   float finHeight=(electric?-1.91f:1.44f)*r;
   V next=p+axisZ*finHeight+axisY*(r*.31f*sin1(turn*1.5f+22*u));
   V hue=mix(c,m,.62f+.19f*sin1(49*u));
   if(i){fin(p,last,next,hue);fin(next,last,rim,hue);}
   rim=next;
  }
  last=p;
 }
 if(close&&rattle)for(int i=0;i<5;i++){
  V tip=tail-axisX*(i*.038f)+axisZ*(.028f+i*.009f)+axisY*(i*.013f*sin1(turn*4));
  oval(tip,{.036f,.051f-.004f*i,.047f-.004f*i},i%2?m:rgb(0xdbc183),5);
 }
 if(close&&f!=eel){
  float flick=sm(.34f,.8f,sin1(T*2.76f+phase));
  V tip=head+axisX*(.145f+.169f*flick)-axisZ*.034f;
  tube(head,tip,.011f,.008f,rgb(0xe33151));
  for(int j=-1;j<=1;j+=2)tube(tip,tip+axisX*(.067f*flick)+axisY*(.028f*j*flick),.009f,0,rgb(0xff5070));
 }
 float w=boa||rattle||t==65?.158f:corn?.104f:.137f;
 float gape=moray?.071f+.058f*breath:.057f;
 oval(head,{.183f,w,.12f},c,sides);
 oval(head+axisX*.046f-axisZ*gape,{.149f,w*.91f,.063f},mix(c,milk,.54f),sides);
 for(int j=-1;j<=1;j+=2){
  if(hood)oval(head-axisZ*.113f+axisY*(.107f*j)-axisX*.033f,{.087f,.133f,.188f},m,7);
  V jaw=head+axisY*(j*w*.936f);
  V lip=jaw+axisX*.105f-axisY*(j*w*.152f)-axisZ*.043f;
  tube(jaw-axisZ*.017f,lip,.009f,.007f,ink);
  tube(lip,head+axisX*.191f-axisZ*.032f,.007f,.006f,ink);
  V iris=electric?rgb(0xffdc51):moray?rgb(0xa6ea88):corn?rgb(0xffae73):rgb(0xf5ad36);
  anatomy::eye(jaw+axisX*.056f+axisZ*.044f,j,corn?.043f:.048f,iris,close,1,electric||corn?.78f:.56f);
  if(close){
   oval(head+axisX*.166f+axisY*(j*.051f)+axisZ*.032f,{.015f,.013f,.012f},ink,4);
   if(hood){
    V mark=head-axisZ*.123f+axisY*(j*.163f)+axisX*.041f;
    oval(mark,{.036f,.069f,.081f},ink,6);
    oval(mark+axisX*.024f,{.022f,.039f,.051f},milk,5);
   }
  }
  if(moray&&close)for(int i=0;i<4;i++){
   V a=jaw+axisX*(.043f*i)-axisY*(j*.012f*i)-axisZ*.024f;
   tube(a,a-axisZ*.052f,.013f,0,milk);
  }
 }
 bonds::band(head-axisX*.1f,head,.12f*k,k,.25f);return;
}
if(f<=whale){anatomy::swim(t,k,phase,d,c,m,t==48?self.male()?.9f+.75f*self.grown:.85f:1);return;}
