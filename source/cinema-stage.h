// Gamora pass. Camera, cast and light grading belong to the sequence.
// Everything here, including the lettering, is world-space geometry.
#pragma once
namespace cinestage {
constexpr V ex={1,0,0},ey={0,1,0},ez={0,0,1};
constexpr V oak=rgb(0x8e4c2a),wood=rgb(0x5a2e20),pitch=rgb(0x291b20),gilt=rgb(0xe1a242),
 stone=rgb(0x766562),iron=rgb(0x39343c),red=rgb(0xaa2633),slate=rgb(0x3e4c5d);
float clock,ash;
void flat(V a,V b,V c,V color){face(a,b,c,pack(color));}
void panel(V a,V b,V c,V d,V color){
 flat(a,b,c,color);flat(a,c,d,color);
}
void box(V p,V x,V y,V z,V col){
 V axes[]={x,y,z};
 for(int j=0;j<3;j++)for(int k=-1;k<=1;k+=2){
  V a=axes[(j+1)%3]*k,b=axes[(j+2)%3],o=p+axes[j]*k;
  surface(o-a-b,o+a-b,o+a+b,col);surface(o-a-b,o+a+b,o-a+b,col);
 }
}
void block(V p,float w,float d,float h,V color){box(p,ex*(w*.5f),ey*(d*.5f),ez*(h*.5f),color);}
void beam(V a,V b,float w,float d,V col){
 V length=(b-a)*.5f,n=norm(length),side=norm(cross(ab(n.y)>.96f?ez:ey,n));
 box((a+b)*.5f,side*(w*.5f),cross(n,side)*(d*.5f),length,col);
}
void gem(V p,V a,V b,V col){
 flat(p+a,p-b,p-a,col);flat(p-a,p+b,p+a,col*.82f);
}

V groundAt(V p,float lift=0){return {p.x,p.y,cineFloor(p.x,p.y)+lift};}
// Start on the old plaza, fly in world space and hit the excavated surface.
// Sampling the arc at the cut time also supports scrubbing through the blast.
V hurled(V start,V end,float seconds){
 if(clock<18)return start;
 float t=sat((clock-18)/seconds);
 return mix(start,groundAt(end,end.z),t)+ez*(4.905f*sq(seconds)*t*(1-t));
}
// Six joinery marks painted with a broad brush. The baseline, stems,
// serifs, shadow and gilded edge follow the plank as the right post breaks.
struct Board {
 V center,x,z;
 float feet,settled;
 V at(float a,float b,float depth=0)const{return center+x*a+z*b-ey*depth;}
 void stroke(float ox,float a,float b,float c,float d,float ra,float rb,int layer)const{
  float ds=layer==0?.018f:0,raise=layer==0?-.028f:0;
  float h=.149f+.004f*layer;
  V p=at(ox+(a-.5f)*.588f+ds,(b-.5f)*.827f+raise,h);
  V q=at(ox+(c-.5f)*.588f+ds,(d-.5f)*.827f+raise,h);
  V e=norm(q-p),n=cross(e,ey);
  ra+=layer==0?.019f:layer==1?.006f:0;
  rb+=layer==0?.019f:layer==1?.006f:0;
  p=p-e*(ra*.28f);q=q+e*(rb*.28f);
  V paint=layer==0?rgb(0x180e14):layer==1?rgb(0xd49349):rgb(0xffe69e);
  panel(p+n*ra,q+n*rb,q-n*rb,p-n*ra,paint);
 }
 void word()const{
  const char text[]="GAMORA";
  for(int layer=0;layer<3;layer++)for(int i=0;i<6;i++){
   float dx=(i-2.5f)*.737f;
   auto s=[&](float a,float b,float c,float d,float w=.045f,float v=.045f){stroke(dx,a,b,c,d,w,v,layer);};
   auto foot=[&](float x,float z){s(x-.14f,z,x+.14f,z,.019f,.023f);};
   char ch=text[i];
   if(ch=='G'||ch=='O'){
    s(.49f,1,.18f,.91f,.032f,.051f);s(.18f,.91f,.05f,.64f,.054f,.061f);
    s(.05f,.64f,.06f,.34f,.062f,.058f);s(.06f,.34f,.2f,.105f,.058f,.045f);
    s(.2f,.105f,.49f,0,.046f,.03f);s(.49f,0,.805f,.095f,.03f,.044f);
    s(.49f,1,.81f,.912f,.032f,.04f);
    if(ch=='O'){
     s(.81f,.912f,.95f,.65f,.039f,.062f);s(.95f,.65f,.94f,.36f,.062f,.057f);
     s(.94f,.36f,.805f,.095f,.057f,.044f);
    }else{
     s(.81f,.912f,.916f,.77f,.038f,.023f);s(.914f,.77f,.908f,.989f,.023f,.012f);
     s(.805f,.095f,.92f,.12f,.038f,.04f);s(.896f,.07f,.896f,.45f,.051f,.055f);
     s(.568f,.45f,1.02f,.45f,.03f,.026f);
    }
   }else if(ch=='A'){
    s(.047f,0,.5f,1.03f,.035f,.029f);s(.5f,1.03f,.958f,0,.042f,.069f);
    s(.2f,.34f,.8f,.34f,.024f,.032f);foot(.07f,0);foot(.918f,0);
   }else if(ch=='M'){
    s(.047f,0,.047f,.98f,.036f,.042f);s(.047f,.98f,.49f,.205f,.057f,.048f);
    s(.49f,.205f,.944f,.98f,.032f,.027f);s(.944f,.98f,.944f,0,.056f,.057f);
    foot(.05f,0);foot(.93f,0);foot(.05f,.98f);foot(.93f,.98f);
   }else{
    s(.1f,0,.1f,.98f,.056f,.054f);s(-.04f,.98f,.63f,.98f,.023f,.029f);
    s(.63f,.98f,.864f,.891f,.028f,.05f);s(.864f,.891f,.897f,.73f,.052f,.057f);
    s(.897f,.73f,.787f,.57f,.055f,.038f);s(.787f,.57f,.57f,.486f,.037f,.028f);
    s(.57f,.486f,.12f,.486f,.028f,.023f);s(.48f,.486f,.856f,.035f,.049f,.061f);
    s(.856f,.035f,1.06f,-.006f,.058f,.016f);foot(.1f,0);
   }
  }
 }
 void plank(float x0,float z0,float w,float h,float thickness,V col,float d=0)const{
  box(at(x0,z0,d),x*(w*.5f),ey*(thickness*.5f),z*(h*.5f),col);
 }
 void draw()const{
  for(int k=-1;k<=1;k+=2){
   float a=k*2.253f;
   V p=at(a,.8f,-.16f);
   // The two feet come to rest at different heights on the slope.
   auto sole=[&](float dx,float dy){
    V q={p.x+dx,p.y+dy,feet};
    q.z=mix(feet,cineFloor(q.x,q.y),settled);
    return q;
   };
   V foot=sole(0,0);
   block({p.x,p.y,(p.z+foot.z)*.5f},.202f,.226f,p.z-foot.z,wood);
   block(p,.253f,.277f,.092f,iron);
   rod(p,p+ez*.202f,.152f,.001f,gilt,4);
   beam(sole(k*.617f,.05f),at(a,-.31f,-.21f),.13f,.186f,oak);
   block(foot+ez*(.126f-.05f*settled),.343f,.38f,.25f,stone);
  }
  plank(0,0,5.13f,1.374f,.172f,pitch);
  for(int j=0;j<5;j++){
   float y=(j-2)*.26f;
   V base=mix(rgb(0x5b2a1c),rgb(0x813d20),rand1(j+5))*(1-.28f*ash);
   plank(0,y,5.19f+rand1(j+4)*.11f,.25f,.081f,base,.084f);
   for(int i=0;i<28;i++){
    U id=seed(j,i);float u=rand1(id)*4.8f-2.4f,v=y+(rand1(id+1)-.5f)*.22f;
    V o=at(u,v,.126f);
    flat(o-x*.173f,o+z*(.003f+rand1(id+2)*.009f),o+x*(.075f+.18f*rand1(id+3)),base*(.43f+.77f*rand1(id+4)));
   }
  }
  for(int k=-1;k<=1;k+=2){
   plank(0,k*.658f,5.39f,.122f,.296f,wood);
   plank(0,k*.614f,5.25f,.032f,.024f,gilt,.142f);
   plank(k*2.477f,0,.155f,1.41f,.069f,iron,.164f);
   for(int j=-1;j<=1;j++){
    V c=at(k*2.477f,j*.51f,.204f);
    gem(c,x*.087f,z*.09f,gilt);gem(c-ey*.006f,x*.039f,z*.047f,rgb(0xffe3a4));
   }
   gem(at(2.303f*k,0,.136f),x*.052f,z*.218f,gilt);
  }
  word();
 }
};
void sign(){
 V place=hurled({-3,3.4f,0},{-4.2f,16.6f,0},2.23f);
 float s=sm(18,20.23f,clock),settled=sm(20.12f,20.23f,clock);
 float kick=settled*(1-sm(20.23f,21,clock))*sin1(18*(clock-20.23f));
 float turn=-.187f*s+.65f*sin1(PI*s)+.071f*kick;
 V x={cos1(turn),0,sin1(turn)},z={-x.z,0,x.x};
 Board b{place+ez*(2-.51f*s+.068f*kick),x,z,place.z,settled};
 b.draw();
}

// Three broken strata ring the valley. The highest peaks retain the last
// rose light along their snow line. The near spur is a dark pine silhouette.
void panorama(){
 for(int layer=0;layer<3;layer++){
  float distance=90-30*layer;
  for(int i=0;i<48;i++){
   float angle=TAU*i/48;
   V axis={sin1(angle),cos1(angle),0},right={axis.y,-axis.x,0};
   U id=seed(i,layer+310);
   V foot=axis*(distance*(.96f+.09f*rand1(id)));
   float height=distance*(.19f+.34f*rand1(id+1)+.09f*sin1(angle*7))*(layer==2?.63f:1);
   V tip=foot+ez*height+right*(distance*.096f*(rand1(id+2)-.5f));
   V tone=layer==0?rgb(0x72627a):layer==1?rgb(0x584e65):rgb(0x343447);
   V prev=foot-right*(.303f*distance)-ez*2;
   for(int j=-2;j<4;j++){
    V base=foot+right*(j*.106f*distance)-axis*(distance*(.12f*rand1(id+j+9)))-ez*2;
    float face=.69f+rand1(id+j+17)*.63f;
    flat(prev,base,tip,tone*face);
    if(layer==0&&height>30){
     V a=mix(tip,prev,.17f+.24f*rand1(id+j+18)),b=mix(tip,base,.12f+.21f*rand1(id+j+19));
     V offset=axis*(-.27f);
     flat(a+offset,b+offset,tip+offset,mix(rgb(0x9c8393),rgb(0xffd7af),sat(1-face+.69f)));
    }
    prev=base;
   }
  }
 }
 for(int j=0;j<145;j++){
  U id=seed(j,45);float angle=TAU*(j+.55f*rand1(id))/145;
  V dir={sin1(angle),cos1(angle),0},side={dir.y,-dir.x,0};
  float distance=21+rand1(id+1)*8;
  V base=dir*distance;
  if(base.x>8&&ab(base.y)<12)continue;
  float h=2.3f+5.7f*rand1(id+2),w=.19f*h;
  V q=base+ez*h;
  V dark=mix(rgb(0x192331),rgb(0x333647),rand1(id+3));
  rod(base,q,.09f,.012f,dark,3);
  for(int n=0;n<4;n++){
   float k=1-.18f*n;
   V a=base+ez*(h*(.1f+.177f*n));
   V top=a+ez*(.36f*h),front=a-dir*(w*k*.72f)-ez*.12f;
   flat(a-side*(w*k),front,top,dark*.78f);flat(front,a+side*(w*k),top,dark*1.18f);
  }
 }
}
void ground(){
 V dirt=mix(rgb(0x4d4047),rgb(0x352934),ash);
 panel({-110,-110,-.09f},{110,-110,-.09f},{110,110,-.09f},{-110,110,-.09f},dirt);
 // The cast has a flat plane. The paving is laid in shallow, staggered
 // courses so feet and their contact shadows never float above it.
 for(int j=-13;j<=14;j++)for(int i=-13;i<=16;i++){
  float x=i*1.65f,y=1.55f*j;
  U id=seed(i,j);
  float r=root(sq(x-2.3f)+sq(y));
  float lane=sm(8,2,ab(x+.11f*y));
  V base=mix(rgb(0x786256),rgb(0x655358),lane);
  base=mix(base,rgb(0x655159),sm(11,23,r));
  base=mix(base,rgb(0x403138),ash*sm(13,6,r));
  if(y>5)base=base*(1-.35f*sm(5,9,y));
  auto edge=[](int i,int j){
   U id=seed(i,j);
   return V{1.65f*i+.35f*(rand1(id)-.5f),1.55f*j+.31f*(rand1(id+1)-.5f),0};
  };
  V a=edge(i,j),b=edge(i+1,j),c=edge(i+1,j+1),d=edge(i,j+1);
  flat(a,b,c,base*(.91f+.14f*rand1(id+21)));
  flat(c,d,a,base*(.92f+.14f*rand1(id+22)));
 }
 for(int j=-16;j<=14;j++)for(int i=-4;i<=4;i++){
  U id=seed(i,j+57);
  V p={(i+(j&1)*.5f)*.97f+.093f*sin1(j),j*.61f,.003f};
  if(rand1(id)<.05f+.5f*sm(2,4,ab(p.x)))continue;
  V paint=mix(rgb(0x655358),rgb(0x403138),ash)*(.9f+.2f*rand1(id+1));
  V w=ex*(.396f+.081f*rand1(id+2)),d=ey*(.225f+.067f*rand1(id+4));
  panel(p-w-d*.79f,p+w*.91f-d,p+w+d*.9f,p-w*.9f+d,paint);
  flat(p-w-d*.79f,p-w*.88f-d,p+w*.91f-d,paint*1.33f);
 }
}
void rock(V p,float r,float height,V color,U id){
 V top=p+ez*height+ex*(r*(rand1(id)-.5f));
 auto edge=[&](int k){
  float angle=TAU*k/6;return (ex*cos1(angle)+ey*sin1(angle))*(r*(.81f+.31f*rand1(id+k)));
 };
 V a=p+edge(0),c=mix(a,top,.39f);
 for(int j=1;j<=6;j++){
  V b=p+edge(j%6),d=mix(b,top,.36f+.32f*rand1(id+j+7))+edge(j%6)*.16f;
  if(j==6)d=mix(b,top,.39f);
  surface(a,b,c,color);surface(b,d,c,color);surface(c,d,top,color*1.15f);
  a=b;c=d;
 }
}
void verge(){
 for(int i=0;i<445;i++){
  U id=seed(i,431);
  float x=rand1(id)*24-13,y=rand1(id+1)*20-9;
  if(x>8&&y<8)continue;
  if(ab(x)<4.4f&&y<5&&rand1(id+2)<.9f)continue;
  V p={x,y,.004f};
  float size=.032f+.21f*sq(rand1(id+3));
  if(i<205){
   if(ab(x)<4.4f&&y<5)size*=.34f;
   rock(p,size,size*.78f,mix(rgb(0x4a404c),rgb(0x9c856e),rand1(id+4))*(1-.39f*ash),id);
  }else if(ab(x)>4.2f||y>5){
   float w=size*(1-.74f*ash);
   for(int j=-2;j<=2;j++){
    float u=w*j*.53f;
    V tip=p+V{u+w*.32f*sin1(3*clock+x),u*.4f,w*(1.37f+.62f*rand1(id+j+12))};
    flat(p+ex*(.42f*u-.016f),tip,p+ex*(.42f*u+.016f),
     mix(rgb(0x675841),rgb(0xb78e4f),rand1(j+id))*(1-.63f*ash));
   }
  }
 }
}


// Frames rotate as solid units around the remaining load-bearing members.
struct Frame {
 V o,x=ex,y=ey,z=ez;
 V p(float u,float v,float h)const{return o+x*u+y*v+z*h;}
 void timber(float u,float v,float h,float w,float d,float length,V color)const{
  box(p(u,v,h),x*(w*.5f),y*(d*.5f),z*(length*.5f),color);
 }
};
void flame(V p,float height,U id){
 float t=clock*8+rand1(id)*14;
 float k=height*(.88f+.12f*sin1(t)+.056f*sin1(t*2.3f));
 for(int j=0;j<5;j++){
  V edge={cos1(j*1.26f),sin1(j*1.26f),0};
  V a=p+edge*(.091f*height);
  V middle=a+ez*(.31f*k)+ex*(.083f*k*sin1(t+j));
  V tip=middle+V{.178f+.133f*sin1(1.43f*t+j),.05f*cos1(t+j),.36f+.39f*rand1(j+id)}*k;
  V glow=j%2?rgb(0xffd553):rgb(0xf85a0d);
  flat(a-edge*(.143f*k),middle+ey*(.19f*k),tip,glow);
  flat(a+edge*(.118f*k),middle-ex*(.08f*k),tip,j%2?rgb(0xfff6a2):rgb(0xff8e19));
 }
 for(int i=0;i<4;i++){
  float age=clock*1.46f+rand1(id+i+11);age-=fl(age);
  V c=p+V{age*(.35f+.28f*sin1(i*44)),.03f*sin1(t+i),1.53f*age}*k;
  gem(c,ex*.006f,ez*.016f,rgb(0xffba54));
 }
}
void brazier(V p,float size){
 V q=p+ez*(.8f*size);
 rod(p,q,.071f*size,.098f*size,iron,7);
 rod(q,q+ez*(.26f*size),.096f*size,.245f*size,pitch,9);
 rod(q+ez*(.21f*size),q+ez*(.27f*size),.259f*size,.259f*size,gilt,9);
 for(int j=0;j<5;j++){
  V a=ex*cos1(j*TAU/5)+ey*sin1(j*TAU/5);
  rod(q+a*(.09f*size),q+(a*.245f+ez*.32f)*size,.019f*size,.022f*size,iron);
 }
 flame(q+ez*(.243f*size),size*.788f,seed(int(p.x*24),int(p.y*9)));
}
void banner(Frame mount,int side,float fall){
 V start=mount.p(0,0,.61f),p=mount.p(0,0,2.73f);
 rod(start,p,.051f,.036f,wood,7);
 rod(p,p+mount.z*.311f,.109f,.003f,gilt,6);
 float beat=clock*4.31f+side;
 auto corner=[&](int i,int j){
  float u=i/10.f,v=j/6.f;
  float reach=u*(2.41f-(i>7?.53f*(1-ab(v*2-1)):0));
  float wave=sin1(beat-7*u+v);
  return p+mount.x*(reach*.955f)+mount.y*(u*.21f*wave)+
   mount.z*(-.058f-v*1.06f-u*(.11f+.24f*fall)+.107f*wave*u);
 };
 for(int j=0;j<6;j++)for(int i=0;i<10;i++){
  V a=corner(i,j),b=corner(i+1,j),c=corner(i+1,j+1),d=corner(i,j+1);
  V paint=(j==0||j==5?gilt:red)*(1+.19f*sin1(beat-i*.7f))*(1-.53f*fall);
  panel(a,b,c,d,paint);
 }
 gem(corner(3,3)-ey*.055f,mount.x*.247f,mount.z*.313f,gilt);
}
void tower(int s){
 float x=s*5.07f,y=9.09f;
 U id=seed(s,823);
 float fall=sm(18.36f,19.83f+.16f*(s<0),clock),tilt=(s<0?-.336f:1.87f)*fall;
 float age=s<0?.28f*fall:fall;
 V smoke=mix(V{1,1,1},V{.62f,.54f,.56f},ash);
 // A battered masonry drum, with overlapping courses and slit windows.
 V base=hurled({x,y,0},{9.2f*s,s<0?22.3f:23.7f,-.83f},s<0?1.85f:1.69f);
 rod(base,base+ez*2.76f,1.91f,1.58f,iron*smoke,12);
 for(int j=0;j<7;j++)for(int i=0;i<12;i++){
  float angle=TAU*(i+.5f*(j&1))/12;
  V n={sin1(angle),-cos1(angle),0},side={cos1(angle),sin1(angle),0};
  if(j>=4&&rand1(id+374+i)<.24f*(j-3)*fall)continue;
  float r=1.89f-j*.051f+rand1(id+i+55*j)*.049f;
  V a=base+ez*(.2f+.395f*j)+n*r;
  V blockTone=mix(rgb(0x655964),rgb(0xa98f79),rand1(id+11*j+i));
  box(a,side*(.264f*r),n*.136f,ez*.19f,blockTone*smoke);
 }
 for(int i=-1;i<=1;i++){
  float angle=i*TAU/6;
  V n={sin1(angle),-cos1(angle),0},side={cos1(angle),sin1(angle),0};
  V a=base+ez*1.94f+n*1.89f;
  box(a,side*.12f,n*.071f,ez*.399f,pitch);
  if(!ash)box(a+n*.074f,side*.043f,n*.021f,ez*.318f,rgb(0xffab41));
  box(a+ez*.431f,side*.253f,n*.104f,ez*.09f,stone*smoke);
 }
 // The right lookout shears off. Its floor slab pivots and lands behind
 // the parapet, retaining the dimensions of its roof and guard platform.
 V lateral={cos1(tilt),0,-sin1(tilt)},vertical={sin1(tilt),0,cos1(tilt)};
 Frame room{base+V{3.01f*age,.42f*age,2.89f-.39f*age},lateral,ey,vertical};
 room.timber(0,0,0,3.84f,3.77f,.236f,wood*smoke);
 for(int j=-1;j<=1;j+=2){
  room.timber(0,j*1.86f,.13f,3.93f,.153f,.145f,oak*smoke);
  room.timber(j*1.87f,0,.13f,.153f,3.89f,.145f,oak*smoke);
  for(int k=-1;k<=1;k+=2){
   room.timber(j*1.48f,k*1.48f,1.24f,.246f,.246f,2.44f,wood*smoke);
   beam(room.p(j*1.48f,k*1.48f,1.35f),room.p(j*.62f,k*1.48f,2.27f),.158f,.162f,oak*smoke);
   beam(room.p(j*1.48f,k*1.48f,1.44f),room.p(j*1.48f,k*.72f,2.27f),.158f,.162f,oak*smoke);
  }
  room.timber(0,j*1.61f,.5f,3.48f,.13f,.68f,oak*smoke);
  room.timber(j*1.61f,0,.5f,.13f,3.48f,.68f,wood*smoke);
  room.timber(0,j*1.62f,.88f,3.59f,.221f,.142f,wood*smoke);
  room.timber(j*1.62f,0,.88f,.221f,3.59f,.142f,wood*smoke);
  for(int u=-4;u<=4;u++){
   room.timber(u*.366f,j*1.681f,.456f,.036f,.037f,.671f,pitch*smoke);
   if(!(u%2))room.timber(u*.366f,j*1.69f,.462f,.046f,.053f,.067f,gilt*smoke);
  }
  room.timber(0,j*1.61f,2.27f,3.71f,.251f,.237f,wood*smoke);
 }
 room.timber(0,.15f,1.27f,2.386f,1.62f,1.87f,pitch*smoke);
 for(int j=-1;j<=1;j+=2){
  V glow=mix(rgb(0xffb549),pitch,ash);
  room.timber(j*.573f,-.687f,1.49f,.539f,.085f,.78f,glow);
  room.timber(j*.573f,-.758f,1.49f,.045f,.082f,.84f,wood);
  room.timber(j*.573f,-.758f,1.54f,.62f,.082f,.06f,wood);
 }
 // Tapered, overlapping courses of slate, with copper-capped hips.
 for(int j=0;j<4;j++){
  V along=(j&1)?room.y:room.x,out=(j&1)?room.x:room.y;
  out=out*(j<2?1:-1);
  V eave=room.p(0,0,2.34f)+out*2.176f;
  V peak=room.p(0,0,4.03f);
  for(int i=0;i<6;i++){
   float a=i/6.f,b=(i+1)/6.f;
   V lo=mix(eave,peak,a),hi=mix(eave,peak,b);
   V lip=along*((1-a)*2.176f),cap=along*((1-b)*2.176f);
   V shingle=slate*smoke*(.827f+.059f*i+.11f*(j==2));
   panel(lo-lip,lo+lip,hi+cap,hi-cap,shingle);
   beam(lo-lip,lo+lip,.066f,.084f,i?slate*.59f:oak*smoke);
  }
  rod(eave-along*2.176f,peak,.064f,.041f,oak*smoke);
  rod(eave+along*2.176f,peak,.064f,.041f,oak*smoke);
 }
 if(s<0||clock<18.85f)banner({room.p(0,0,3.27f),room.x,room.y,room.z},s,age);
 else rod(room.p(0,0,3.86f),room.p(0,0,4.44f),.061f,.014f,pitch);
}
void gate(){
 float fall=sm(18.35f,20.09f,clock);
 V smoke=mix(V{1,1,1},V{.49f,.43f,.48f},ash);
 V crown={};
 for(int s=-1;s<=1;s+=2){
  V hinge=hurled({s*3.11f,8.07f,.064f},{s*3.11f,20.6f,-.16f},2.09f);
  float bow=s>0?1.351f*fall:-.193f*fall;
  Frame post{hinge,{cos1(bow),0,-sin1(bow)},ey,{sin1(bow),0,cos1(bow)}};
  if(s<0)crown=post.p(0,0,4.16f);
  post.timber(0,0,2.09f,.486f,.51f,4.25f,wood*smoke);
  for(int n=0;n<5;n++)post.timber(0,0,.34f+.892f*n,.555f,.596f,.171f,iron*smoke);
  post.timber(0,.08f,4.11f,.8f,.96f,.268f,oak*smoke);
  float a=.82f+.048f*sin1(1.4f*clock+s)*(1-fall)+fall*.21f;
  V span={-s*cos1(a),sin1(a),0},back={s*sin1(a),cos1(a),0};
  float b=fall*(s>0?1.28f:1.22f);
  V leaf=back*sin1(b)+ez*cos1(b);
  Frame door{hinge+ey*.25f+ez*(fall*.25f),span,back*cos1(b)-ez*sin1(b),leaf};
  if(fall){
   door.x=norm(span+ez*(.31f*fall));
   door.y=norm(cross(door.x,leaf))*s;
   door.z=cross(door.y,door.x)*s;
  }
  for(int n=0;n<9;n++){
   float l=(n+.5f)*.326f;
   float top=3.18f+.647f*sm(0,2.92f,l);
   door.timber(l,0,top*.5f,.319f,.161f,top,mix(wood,oak,rand1(5*s+n))*smoke);
   for(int j=0;j<4;j++){
    float h=.31f+.817f*j;
    V p=door.p(l,-.171f,h);
    gem(p,door.x*.046f,door.z*.065f,gilt*smoke);
   }
  }
  for(int j=0;j<4;j++)door.timber(1.49f,-.103f,.31f+.817f*j,2.94f,.1f,.13f,iron*smoke);
  door.timber(2.816f,-.137f,1.87f,.19f,.094f,3.72f,wood*smoke);
  beam(post.p(0,0,2.83f),post.p(-s*1.18f,0,4.1f),.236f,.283f,oak*smoke);
  if(!ash){
   rod(post.p(0,0,1.21f),post.p(0,-.663f,1.41f),.087f,.082f,iron);
   brazier(post.p(0,-.662f,1.36f),.8f);
  }
 }
 float tilt=fall*.68f;
 V span={cos1(tilt),0,-sin1(tilt)};
 Frame arch{clock<18?V{0,7.99f,4.24f}:crown+span*3.11f-ey*.08f,span,ey,{sin1(tilt),0,cos1(tilt)}};
 arch.timber(0,0,0,7.1f,.67f,.46f,oak*smoke);
 arch.timber(0,-.35f,-.12f,6.72f,.07f,.058f,gilt*smoke);
 arch.timber(0,0,.231f,7.21f,.986f,.187f,wood*smoke);
 arch.timber(0,0,.392f,7.37f,1.147f,.167f,slate*smoke);
 arch.timber(0,0,.55f,7.21f,.833f,.147f,slate*.76f*smoke);
 V shield=arch.p(0,-.617f,.052f);
 gem(shield,arch.x*.57f,arch.z*.676f,gilt*smoke);
 gem(shield-ey*.009f,arch.x*.464f,arch.z*.541f,red*smoke);
 gem(shield-ey*.018f,arch.x*.185f,arch.z*.33f,gilt*smoke);
}


void walls(){
 for(int s=-1;s<=1;s+=2){
  // The stone courses separate where the palisade shears away.
  for(int j=0;j<11;j++){
   float x=(7.3f+j*.78f)*s,y=8.92f+j*.358f;
   U id=seed(j+72,s);
   V start={x,y,0},end={x+s*(4.1f+rand1(id)),y+13.6f+rand1(id+1),-.19f};
   float flight=1.37f+.54f*rand1(id+2);
   V toe=hurled(start,end,flight);
   x=toe.x;y=toe.y;
   int rows=1+int(5*sq(rand1(id)))+(j<3?2:0);
   float n=1-.38f*ash;
   for(int i=0;i<rows;i++){
    U a=id+31*i;
    V c={x+.08f*rand1(a+13),y,toe.z+.173f+.344f*i};
    V face={.931f,.379f*s,0},side={-.379f*s,.931f,0};
    V tone=mix(rgb(0x625461),rgb(0x9b7a66),rand1(a+38))*n;
    box(c,face*.398f,side*.361f,ez*.162f,tone);
   }
   V base={x,y+.34f,toe.z+.06f};
   float top=(.95f+.92f*rand1(id+27)+rows*.21f)*(1-.43f*ash);
   for(int k=0;k<2;k++){
    V a=base+ex*(.325f*k-.19f);
    V b=a+V{.42f*(rand1(id+14)-.5f),.16f+.46f*ash,top-.22f*k};
    rod(a,b,.164f,.151f,wood*n,6);rod(b,b+ez*.39f,.154f,.001f,oak*n,6);
   }
   for(int k=0;k<3;k++){
    float r=.23f+.46f*rand1(id+k);
    float dx=.64f*rand1(id+k+8),dy=1.35f*rand1(id+k+23);
    V p={start.x+dx,start.y-.63f-dy,0},q={end.x+dx,end.y-.63f-dy,-.4f*r};
    rock(hurled(p,q,flight),r,r*(.84f+.21f*ash),stone*n,id+7*k);
   }
  }
  V c={s<0?-6.46f:5.99f,s<0?2.8f:4.52f,0};
  c=hurled(c,{s*17.41f,6.92f,.01f},1.52f);
  for(int j=0;j<3;j++){
   float k=.88f-j*.128f;
   block(c+ez*(.136f+.266f*j),k,k,.261f,stone*(1-.32f*ash));
  }
  if(ash<1)brazier(c+ez*.754f,1.12f);
  else{
   V a=c+ey*.72f+ez*.164f;
   V b=a+ex*1.26f;
   float rest=sm(19.38f,19.52f,clock);
   beam(mix(a,groundAt(a,.09f),rest),mix(b,groundAt(b,.09f),rest),.236f,.224f,iron);
   flame(c+ez*.78f,.376f,seed(s,3));
  }
 }
}
// A polar mesh lets the burned streaks and broken strata radiate from
// the strike. Each spoke ends on the square seam of the river terrace.
constexpr V strike={hitX,0,0};
constexpr int spokes=128,rings=36;
struct Patch{V p,ink;float warmth;};
Patch bed[spokes][rings+1];
bool prepared;
void basin(){
 if(!prepared){
  prepared=true;
  for(int i=0;i<spokes;i++){
   constexpr int side=spokes/4;
   float f=72.f*(i%side)/side-36;
   V edge=i<side?V{36,f,0}:i<side*2?V{-f,36,0}:i<side*3?V{-36,-f,0}:V{f,-36,0};
   V outward=norm(edge-strike),across={-outward.y,outward.x,0};
   float ray=rand1(seed(i,914));
   for(int j=0;j<=rings;j++){
    U id=seed(i+272,j);
    float r=j+(j?.56f*(rand1(id)-.5f):0);
    V p=strike+outward*r+across*(r*.016f*(rand1(id+1)-.5f));
    if(j>31)p=mix(strike+outward*31,edge,(j-31)/float(rings-31));
    if(j==rings)p=edge;
    p=groundAt(p);
    r=root(sq(p.x-hitX)+sq(p.y));
    float grit=noise(p.x*.48f,p.y*.48f),sweep=noise(p.x*.17f,p.y*.21f);
    float layer=r+3.97f*sweep+2.1f*grit-1.3f*ray-1.52f;
    // Glassy dark centre, a band of fractured rock and pale ash streaks,
    // then the original river terrace where the pressure front ran out.
    V c=mix(rgb(0x322831),rgb(0x695254),sweep*.61f+grit*.39f);
    c=mix(c,rgb(0x221c27),sm(9,16,layer)*sm(26,17,layer)*.66f);
    c=mix(c,rgb(0xc08a68),sm(16,28,layer)*(.14f+.63f*grit));
    c=c*(.75f+.26f*ray+.24f*rand1(id+3));
    V grass=mix(rgb(0x3c6651),rgb(0x8e9954),noise(p.x*.027f,p.y*.02f));
    c=mix(c,light(grass,.68f),sm(27,34,layer+3*sweep-4*ray));
    float hot=sm(22,2,r)*(.13f+.56f*sq(ray)+.22f*grit)+sm(5,0,r)*.82f;
    bed[i][j]={p,c,hot};
   }
  }
 }
 float heat=sm(34,19,clock);
 for(int i=0;i<spokes;i++){
  auto a=bed[i],b=bed[(i+1)%spokes];
  for(int j=1;j<=rings;j++){
   V u=a[j-1].p,v=a[j].p,w=b[j].p,q=b[j-1].p;
   V color=a[j].ink+V{161,47,6}*(a[j].warmth*heat);
   flat(u,v,w,color);
   if(j>1)flat(w,q,u,mix(color,b[j-1].ink,.25f)*1.04f);
  }
 }
}
// Fired paving fractures in a few long seams and many cooler short ones.
// The inlaid glow lies below the film's cast and landing-gear shadows.
void fissures(){
 float hot=sm(39,19,clock);
 for(int j=0;j<39;j++){
  U id=seed(85,j);
  float angle=TAU*(j+.65f*rand1(id))/39;
  V axis={cos1(angle),sin1(angle),0},side={-axis.y,axis.x,0};
  float start=.16f+7.3f*sq(rand1(id+1)),length=4+14*rand1(id+2);
  float size=.07f+.16f*rand1(id+3);
  float after=sm(0,1,rand1(id+4))*sm(50,29,clock);
  auto point=[&](float r,float offset){
   return groundAt(strike+axis*r+side*offset,.005f+.026f*sm(13,17,r));
  };
  V a=point(start,0);
  float w=size;
  int n=int(length)+1;
  for(int k=1;k<=n;k++){
   float t=k/float(n),r=start+length*t;
   V b=point(r,(rand1(id+k*63)-.5f)*1.43f);
   float v=size*(1-t)*(.36f+rand1(id+k*99));
   panel(a-side*w,b-side*v,b+side*v,a+side*w,rgb(0x180f19));
   float strength=(.41f*after+.84f*hot)*(.55f+.45f*rand1(id+34*k));
   if(j%4&&strength>.04f){
    V h=ez*.003f;
    V glow=mix(rgb(0x75302a),rgb(0xff7a1c),sat(2*strength));
    glow=mix(glow,rgb(0xffde72),sm(.52f,1,strength));
    panel(a-side*(w*.61f)+h,b-side*(v*.61f)+h,b+side*(v*.61f)+h,a+side*(w*.61f)+h,glow);
   }
   if(rand1(id+k*143)<.16f){
    V spur=point(r+.8f,(j%2?2:-2)*rand1(id+k*51));
    flat(b-axis*v,b+axis*v,spur,rgb(0x1d171e));
   }
   a=b;w=v;
  }
 }
 // Fine wind-scoured marks on the flat surface, including the exit route.
 for(int i=0;i<840;i++){
  U id=seed(37,i);
  float a=rand1(id)*TAU;
  V x={sin1(a),cos1(a),0},y={x.y,-x.x,0};
  V p=groundAt(strike+x*(.14f+14.14f*root(rand1(id+1))),.003f);
  float w=.018f+sq(rand1(id+2))*.134f;
  V patina=mix(rgb(0x221722),rgb(0x937364),rand1(id+3));
  flat(p-y*(w*.67f),p+y*(w*.84f),p+x*(w*(1.3f+4*rand1(id+4))),patina);
 }
}
void cinders(){
 float age=clock-18,hot=sm(38,19,clock);
 // Larger clasts break up the rim. Fire catches in the charcoal and
 // timber between them. Leave the approach corridor to the south clear.
 for(int i=0;i<336;i++){
  U id=seed(56,i);
  float phi=(i+rand1(id))*TAU/336;
  V dir={sin1(phi),cos1(phi),0},side={dir.y,-dir.x,0};
  float r=.16f+1.13f*sq(rand1(id+1));
  float range=13.62f+16*rand1(id+2);
  if(i%3==0){range=25+5.7f*rand1(id+3);r*=1.67f;}
  V end=strike+dir*range;
  if(end.x<0&&end.y<0&&ab(dir.x+.58f)<.23f&&range<26)continue;
  if(end.y>0&&end.y<18.6f&&ab(end.x+4.2f)<4.1f)continue;
  if(!visible(end,7))continue;
  // Exposed fragments on the floor cool sooner than the piles of
  // combustible debris collected on the lip.
  float burn=mix(1,sm(17,25,range),sm(36,47,clock));
  float caught=sm(.24f+.028f*range,1.42f+.033f*range,age)*burn;
  V tone=mix(rgb(0x302530),rgb(0x90736a),rand1(id+9));
  rock(groundAt(end,-.44f*r),r,r*(.88f+rand1(id+4)),tone,id);
  for(int j=0;j<3;j++){
   float s=r*(.16f+rand1(id+j+41)*.48f);
   V p=end+side*(r*(j-1)*1.03f)-dir*(.84f*r);
   rock(groundAt(p,-.46f*s),s,s*1.19f,tone*(.72f+.62f*rand1(id+j+52)),id+6*j);
  }
  float fuel=noise(end.x*.195f,end.y*.195f)*.76f+rand1(id+7)*.48f;
  if(fuel>.84f&&caught>0){
   V p=groundAt(end-dir*(.8f*r),r*.06f);
   float h=(.97f+2.5f*rand1(id+8))*caught*(.63f+.37f*hot);
   flame(p,h,id);
   flame(groundAt(p+side*(.23f*h)),h*.74f,id+47);
   if(fuel>.93f)flame(groundAt(p-side*(.27f*h)),h*.57f,id+77);
  }
 }
 // Split beams settle on the north slope with both ends on the grade.
 for(int i=0;i<79;i++){
  U id=seed(i,198);
  float phi=(rand1(id)-.5f)*3.68f;
  V p=strike+V{sin1(phi),cos1(phi),0}*(14.8f+14.3f*rand1(id+1));
  if(p.y<18&&ab(p.x+4.2f)<4.1f)continue;
  float yaw=rand1(id+3)*TAU,l=.49f+rand1(id+5)*1.38f;
  V span={cos1(yaw)*l,sin1(yaw)*l,0};
  // The broad timbers fall in the wake of the leading shock.
  float flight=1.2f+.77f*rand1(id+6);
  V origin={p.x*.5f,9,.57f+2.9f*rand1(id+9)};
  V a=hurled(origin-span,p-span+ez*.094f,flight);
  V b=hurled(origin+span,p+span+ez*.094f,flight);
  beam(a,b,.25f,.273f,mix(wood,pitch,rand1(id+8)));
  if(i%3==0){
   beam(mix(a,b,.93f),b,.26f,.281f,rgb(0xb44b22));
   if(age>flight)flame(b,(.62f+rand1(id+9))*(.68f+.32f*hot),id);
  }
 }
 for(int j=0;j<466;j++){
  U id=seed(j,299);
  float t=age*(.12f+.21f*rand1(id))+rand1(id+1);t-=fl(t);
  float a=rand1(id+2)*TAU,b=t*TAU+clock*.72f;
  V p=groundAt(strike+V{sin1(a),cos1(a),0}*(15.5f+13*rand1(id+4)));
  p=p+V{3.5f*t+.38f*cos1(b),.47f*sin1(b),.43f+(6.3f+3*hot)*t};
  float w=.018f+.026f*rand1(id+6);
  V tone=j%3?rgb(0xff8732):rgb(0xc4b39d);
  gem(p,ex*w,(ez+ex*.42f)*(w*2.4f),tone*(1-.53f*t));
 }
}

void draw(float t){
 clock=t;ash=sm(18.04f,18.51f,t);
 if(t<18){panorama();ground();verge();}
 else{basin();fissures();cinders();}
 tower(-1);tower(1);gate();walls();sign();
}
}
