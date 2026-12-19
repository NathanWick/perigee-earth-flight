namespace sanctuary {
// Open ribs, netting and slats leave the exhibits visible from the air.
V jade=rgb(0x177576),umber=rgb(0x643d31),brass=rgb(0xf7b852),ivory=rgb(0xffedbe);
void sheet(V a,V b,V c,V d,V color){
 surface(a,b,c,color);surface(c,d,a,color);
}
void deck(V p,float w,float l,V color){
 V a={w,0,0},b={0,l,0};sheet(p-a-b,p+a-b,p+a+b,p-a+b,color);
}
void shell(int i,V p,float d,V trim){
 V e={7.5f,0,0},n={0,7.5f,0},a=p+V{0,0,9},b=p+V{0,0,15};
 for(int k=0;k<4;k++){
  V l=a+e-n,r=a+e+n,u=b+e+n,v=b+e-n;
  if(dot(eye-a,e)>54-guard*8){
   sheet(l,r,u,v,trim);
   if(d<180){
    V mid=a+e*1.01f+V{0,0,1.6f},z={0,0,2.6f};
    sheet(mid-n*.88f,mid+n*.88f,mid+n*.88f+z,mid-n*.88f+z,rgb(0x234452));
    for(int s=-1;s<=1;s+=2){
     V j=mid+n*(.34f*s)+e*.002f;
     sheet(j-n*.052f,j+n*.052f,j+n*.052f+z,j-n*.052f+z,ivory);
    }
    if(k==0&&i%7!=6)deck(b+V{10,0,0},2.52f,1.52f,umber);
    if(k==1&&i<49)deck(b+V{0,10,0},1.52f,2.52f,umber);
   }
  }
  V old=e;e=n;n=old*(-1);
 }
 deck(b,7.5f,7.5f,rgb(0x986139));deck(b+V{0,0,.04f},5.5f,5.5f,rgb(0x639447));
 if(d<185)for(int s=-1;s<=1;s+=2)for(int r=-1;r<=1;r+=2){
  V u=b+V{5.f*s,5.f*r,0};
  rod(u,u+V{0,0,4.7f},.33f,.33f,trim,4);
 }
}
void bough(V p,float size){
 V stem=p+V{0,0,size};
 rod(p,stem,.16f,.085f,umber,5);
 for(int i=0;i<9;i++){
  float r=2.4f*i;V b={cos1(r),sin1(r),0},e={-b.y,b.x,0};
  V mid=stem+(b*.31f+V{0,0,.17f})*size,end=stem+(b*.64f+V{0,0,.17f*(i%3-1)})*size;
  sheet(stem,mid-e*(.105f*size),end,mid+e*(.105f*size),i%2?rgb(0x34af67):rgb(0x89bc43));
 }
}
void galleries(){
 if(!open()||sq(X-280)+sq(Y)>sq(1830)||h>2200)return;
 for(int i=0;i<houses;i++){
  int x=cx(i),y=cy(i);
  V p={x+.5f,y+.5f,0},center=p+V{0,0,14};
  if(!visible(center,18))continue;
  float d=root(dot(eye-center,eye-center));
  if(d>1800)continue;
  space(p,0,1,d);
  V trim=i%7==2||i%7==4?rgb(0xa6412a):i%7==3?jade:rgb(0x248994);
  if(d>=62)shell(i,p,d,rgb(0x875232));
  if(d<62&&!solidAt(x,y,14))continue;
  float high=i==3?24:21.7f;
  V ridge=p+V{0,0,high};
  if(d<65){
   // Brass pendants hung from the centre rib. Keep lights and mesh fixed in the same frame.
   V hanger=p+V{0,-1.45f,18.58f};
   rod(ridge+V{0,-1.45f,0},hanger,.041f,.041f,umber,4);
   rod(hanger+V{0,0,.06f},hanger+V{0,0,.35f},.45f,.11f,brass,6);
   int firstBulb=count;
   oval(hanger,{.24f,.24f,.24f},ivory,6);
   for(int v=firstBulb;v<count;v++)verts[v].c=0x4094e2ff;
  }
  // Front and rear railings close the two previously open ends. Thin
  // rails leave the animal visible from the continuous viewing walkway.
  if(d<(quick?42:68))for(int side=-1;side<=1;side+=2){
   V base=p+V{0,5.12f*side,15.29f},width={5,0,0};
   for(int j=1;j<=3;j++){
    V a=base+V{0,0,j*1.43f};
    rod(a-width,a+width,j==3?.075f:.026f,j==3?.075f:.026f,j==3?brass:jade,4);
   }
   for(int j=-4;j<=4;j++){
    V a=base+V{float(j),0,0};
    rod(a,a+V{0,0,4.35f},.022f,.022f,j%2?jade:umber,4);
   }
  }
  // Striped shade canopies above the back third of each rooftop.
  for(int s=-1;s<=1;s+=2){
   V v=p+V{5.55f*s,0,19.65f},back={0,5.5f,0},a={0,d<145?2.4f:-5.5f,0};
   sheet(v+a,v+back,ridge+back,ridge+a,s>0?trim:trim*1.35f);
   if(d<(quick?76:116)){
    for(int j=-5;j<=5;j+=5){
     V g={0,float(j),0};
     rod(v+g,ridge+g,.096f,.096f,j?jade:brass,4);
     if(j)rod(p+V{0,float(j),19.65f},v+g,.087f,.087f,brass,4);
    }
    rod(v-back,v+back,.14f,.14f,trim,5);
    rod(ridge-back,ridge+back,.085f,.085f,brass,4);
    V start=p+V{0,5.42f*s,15.27f};
    rod(start+V{-5,0,0},start+V{5,0,0},.09f,.09f,trim,4);
    if(d<(quick?28:46)){
     V a={5.41f*s,0,15.34f};
     for(int j=-4;j<=4;j+=2){
      V post=p+a+V{0,float(j),0};
      rod(post,post+V{0,0,4.31f},.026f,.026f,jade,3);
      V knot=ridge+V{0,float(j),0};
      rod(knot,post+V{0,0,4.31f},.022f,.022f,brass,3);
     }
     for(int j=1;j<4;j++){
      V q=p+a+V{0,0,float(j)};
      rod(q-back,q+back,.021f,.021f,jade,3);
     }
    }
   }
  }
  if(d<(quick?53:90)){
   // High planting, rocky basking shelves and low branches along the back.
   V garden=p+V{0,0,15.06f};
   if(i==2||i==4){
    for(int t=-1;t<=1;t++){
     V c=garden+V{3.f*t,2.8f,.14f};
     oval(c,{1.f,.78f,.52f},rgb(0xcb8555),6);
     rod(c,c+V{0,0,1.8f},.19f,.16f,rgb(0x398754));
     rod(c+V{0,0,.6f},c+V{.42f,0,1.16f},.15f,.12f,rgb(0x53a249));
    }
   }else{
    bough(garden+V{-3.5f,3.16f,0},2.6f);
    bough(garden+V{3.3f,3.46f,0},1.97f);
    rod(garden+V{-3.5f,3.16f,1.75f},garden+V{3.3f,3.46f,1.22f},.124f,.093f,umber);
    if(i==3||i%7==1)for(int j=0;j<4;j++)oval(garden+V{j*1.92f-3.2f,3.67f,.08f},{1.3f,1.16f,.3f},rgb(0x82905e),6);
   }
  }
 }
 V base={280.5f,-84.45f,18.7f};
 if(visible(base,10)){
  space(base,0,1,root(dot(eye-base,eye-base)));
  V e={6,0,0},up={0,0,1.85f};
  sheet(base-e-up,base+e-up,base+e+up,base-e+up,jade);
  for(int k=-1;k<=1;k+=2)rod(base-e+up*k,base+e+up*k,.1f,.1f,brass);
  // Tubular marquee letters above the entrance.
  for(int i=0;i<3;i++){
   V c=base+V{3.25f*(i-1),-.22f,0},u={1.08f,0,0},v={0,0,1.1f};
   rod(c-u+v,c+u+v,.19f,.19f,ivory);rod(c-u-v,c+u-v,.19f,.19f,ivory);
   if(i){for(int j=-1;j<=1;j+=2)rod(c+u*j-v,c+u*j+v,.19f,.19f,ivory);}
   else rod(c+u+v,c-u-v,.19f,.19f,ivory);
  }
 }
}
}
