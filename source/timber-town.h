namespace joinery {
// Logs have curved bark, two bands of exposed end grain and a slight
// overhang. Horizontal beams and floorboards are hewn, with chamfered
// corners. Gables keep their true rise along the edge of each course.
void model(const Member &t,V a,V b,float d,int id){
 V f=direction(t),side=t.axis==2?V{1,0,0}:V{-f.y,f.x,0},up=cross(f,side);
 float r=radius(t),variation=rand1(hash(id*811+9)),h=thickness(t)*.5f;
 bool close=d<(quick?17:32)&&!shadowPass;
 bool square=t.profile>=2||d>68;
 V wood=rgb(t.profile==1?0x78432b:t.mat==10?0x59392b:t.mat==4?0x90462c:
    t.mat==9?0xbb8552:t.mat==5?0x935033:t.mat==2?0x97673e:0xa2683d)*(.83f+.28f*variation);
 V sap=rgb(0xd99b5a)*(.87f+.22f*variation);
 if(t.profile<2){a=a-f*.055f;b=b+f*.055f;}
 int n=square?(close&&t.profile!=3?8:4):close?10:6;
 V prev={},first={};
 auto section=[&](int i){
  if(!square)return side*(cos1(TAU*i/n)*r)+up*(sin1(TAU*i/n)*r);
  const int sx[]={1,1,1,-1,-1,-1,-1,1},sy[]={-1,1,1,1,1,-1,-1,-1};
  int j=n==4?i*2:i;
  float w=sx[j]*(.499f-((j%4>=2&&n==8)?.044f:0));
  float v=sy[j]*(h-((j%4<2&&n==8)?.035f:0));
  if(t.profile==3&&sy[j]>0)v=topAt(t.mat,.5f+side.x*w,.5f+side.y*w)-.5f;
  return side*w+up*v;
 };
 first=prev=section(0);
 for(int i=1;i<=n;i++){
  V p=i==n?first:section(i);
  V normal=cross(p-prev,f);
  if(shadowPass||dot(eye-a-prev,normal)>-guard){
   V c=wood*(.88f+.20f*rand1(hash(id*711+i)));
   surface(a+prev,a+p,b+prev,c);surface(b+prev,a+p,b+p,c);
   if(close&&dot(p-prev,p-prev)>.025f){
    V lift=norm(normal)*.002f;
    for(int j=0;j<(d<11?3:1);j++){
     float t0=.16f+.67f*rand1(id*71+i*19+j*7);
     V line=mix(prev,p,t0)+lift,wide=(p-prev)*.031f;
     float start=.4f*rand1(id*51+i*7+j*145);
     surface(mix(a,b,start)+line,mix(a,b,start+.18f)+line+wide,mix(a,b,start+.57f)+line,c*.62f);
    }
   }
  }
  if(shadowPass||dot(eye-a,f)<guard)surface(a,a+p,a+prev,sap);
  if(shadowPass||dot(eye-b,f)>-guard)surface(b,b+prev,b+p,sap);
  prev=p;
 }
 if(close&&t.profile<2){
  for(int end=-1;end<=1;end+=2){
   V cap=end<0?a:b;
   if(dot(eye-cap,f)*end< -guard)continue;
   for(int k=0;k<3;k++){
    float rad=r*(.73f-k*.21f);
    V u=cap+f*(.003f*end*(k+1));
    rod(u,u+f*(.001f*end),rad,0,sap*(k%2?1.03f:.73f),8);
   }
  }
 }
}
void draw(){
 if(!total||h>2200)return;
 float old=fade;
 for(int i=0;i<total;i++){
  auto &t=stock[i];if(t.removed)continue;
  if(i>=townEnd){
   int ix=mn(6,mx(0,int((t.x-210)/20))),iy=mn(7,mx(0,int((t.y+80)/20)));
   float x=220.5f+20*ix,y=-69.5f+20*iy;
   if(sq(X-x)+sq(Y-y)+sq(Z-14)>sq(shadowPass?83:76))continue;
  }
  V a=start(t),f=direction(t),b=a+f*t.len,mid=(a+b)*.5f;
  float d2=dot(mid-eye,mid-eye);
  if(d2>sq(shadowPass?110:1800)||!visible(mid,t.len*.5f+1)||obscuresShip(mid))continue;
  float d=root(d2);fade=fog(d);
  if(intact(t)){model(t,a,b,d,i);continue;}
  // Damage from a landing or a legacy edit can break a run in the middle.
  int first=-1;
  for(int j=0;j<=t.len;j++){
   if(j<t.len&&solidAt(t.x+(t.axis==0?j:0),t.y+(t.axis==1?j:0),t.z+(t.axis==2?j:0))==t.mat){
    if(first<0)first=j;
   }else if(first>=0){model(t,a+f*first,a+f*j,d,i);first=-1;}
  }
 }
 fade=old;
}
}
