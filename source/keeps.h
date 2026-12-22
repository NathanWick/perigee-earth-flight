// Gate origins in the same local metre frame as the survey sites. The near
// arch stays open down to the terrain. No edits are added to the voxel log.
namespace keeps {
constexpr bool enabled=false;
constexpr float site[][2]={{-268,136},{3660,3630},{120,-3570}};
API(gates) const float *gates(){return site[0];}
API(keepDestroyed) bool destroyed(int id){
 return U(id)<3&&impactBox(site[id][0],site[id][1]+19,36,28);
}
bool inside(float x,float y){
 for(auto &p:site)if(ab(x-p[0])<36&&y>p[1]-8&&y<p[1]+47)return true;
 return false;
}
bool treeless(float x,float y){
 if(!enabled)return false;
 if(inside(x,y))return true;
 for(auto &p:site)if(ab(x-p[0])<15&&y>p[1]-68&&y<p[1])return true;
 return false;
}
V cloth,ash,limestone,slate,brass;
float dist;
void block(float x,float y,float z,float a,float b,float h,V c){rooms::box(pos(x,y,z),a*.5f,b*.5f,h*.5f,c);}
void panel(V a,V b,V c,V d,V col){surface(a,b,c,col);surface(a,c,d,col);}
void banner(float x,float y,float z,float w,float t){
 rod(pos(x-w*.67f,y,z),pos(x+w*.67f,y,z),.086f,.086f,brass);
 for(int j=-5;j<5;j++){
  float a=j*.1f,b=a+.1f;
  auto q=[&](float u,float v){return pos(x+u*w,y-.12f*cos1(17*u),z-v*(t-ab(u)*w*.83f));};
  panel(q(a,1),q(b,1),q(b,0),q(a,0),j==-5||j==4?brass:cloth);
 }
 for(int j=0;j<8;j++){
  float a=j*TAU/8,b=(j+1)*TAU/8;
  V p=pos(x,y-.18f,z-t*.43f);
  face(p,p+V{w*.42f*cos1(a),0,w*.56f*sin1(a)},p+V{w*.15f*cos1(b),0,w*.19f*sin1(b)},pack(rgb(0xffdc86)));
 }
}
void turret(float x,float y,float r,float z,bool cap,int id){
 int n=dist<185?16:10;
 V base=pos(x,y,0);
 auto band=[&](float lo,float hi,float a,float b,V c){rod(base+axisZ*lo,base+axisZ*hi,r*a,r*b,c,n);};
 band(-5,z,1,1,ash);
 band(-3,2.35f,1.21f,1.04f,limestone);
 band(z-2,z-.55f,1,1.14f,limestone);
 band(z-.58f,z+.36f,1.16f,1.16f,ash);
 if(dist<510){
  band(2.3f,2.7f,1.09f,1.09f,ash);band(z*.57f,z*.57f+.38f,1.05f,1.05f,limestone);
  band(z-.58f,z-.31f,1.17f,1.17f,brass);
  for(int j=0;j<n;j++){
   float a=(j+.5f)*TAU/n;
   V out={cos1(a),sin1(a),0},u={-sin1(a),cos1(a),0};
   if(!cap&&j%2==0)rooms::box(base+out*r+axisZ*(z+.9f),.64f,.66f,.89f,limestone);
   if(dist>225&&j%2)continue;
   V p=base+out*(r*cos1(TAU/(2*n))+.049f);
   for(int l=0;l<2;l++){
    V center=p+axisZ*(l?z-4.35f:z*.39f);
    V left=u*.29f,up=axisZ*1.06f;
    panel(center-left-up,center+left-up,center+left+up,center-left+up,rgb(0x1b1c2a));
    V v=center+out*.03f;
    face(v-left*.64f-up*.91f,v+left*.64f-up*.91f,v+left*.64f+up*.72f,0x404998ff);
    face(v-left*.64f-up*.91f,v+left*.64f+up*.72f,v-left*.64f+up*.72f,0x404998ff);
    if(dist<124)rod(center-left*1.7f-up,center+left*1.7f-up,.13f,.15f,limestone);
   }
  }
 }
 if(cap){
  float ht=r*(2.14f+id*.42f);
  band(z+.33f,z+ht,1.27f,0,slate);
  if(dist<270)for(int j=0;j<n;j+=2){
   float a=j*TAU/n;
   rod(base+V{1.268f*r*cos1(a),1.268f*r*sin1(a),z+.32f},base+axisZ*(z+ht),.092f,.035f,brass);
  }
  band(z+ht-.84f,z+ht+3.2f,.044f,.016f,brass);
  V top=base+axisZ*(z+ht+2.98f);
  face(top,top-axisZ*2.4f,top+axisX*5-axisZ*1.2f,pack(cloth));
 }else{
  for(int j=0;j<n;j++)face(base+axisZ*(z+.35f),base+V{1.16f*r*cos1(TAU*j/n),1.16f*r*sin1(TAU*j/n),z+.35f},base+V{1.16f*r*cos1(TAU*(j+1)/n),1.16f*r*sin1(TAU*(j+1)/n),z+.35f},pack(slate));
 }
}
void draw(){
 if(!enabled||h>2400)return;
 for(int id=0;id<3;id++){
  float x=site[id][0],y=site[id][1];
  dist=root(sq(x-X)+sq(y-Y)+h*h);
  if(dist>2200||destroyed(id)||!visible({x,y+18,terrainZ(x,y)+24},65))continue;
  space({x,y,terrainZ(x,y)},0,1,dist);
  cloth=rgb(id==0?0xa32138:id==1?0x0b796d:0x682896);
  ash=rgb(id==0?0x757684:id==1?0x567675:0x686076);
  limestone=rgb(id==0?0xb6aca2:id==1?0xa8b2ab:0xa19daf);
  slate=rgb(id==0?0x263555:id==1?0x164148:0x352442);
  brass=rgb(0xe8ac54);
  block(0,24,9,48,35,25,ash);block(0,25,22,34,28,20+3*id,ash);
  block(0,7,13.45f,23,15,8.35f,limestone);
  block(0,7,17.5f,24,15.5f,1.4f,ash);
  block(0,6.9f,2,10,1,12,rgb(0x201928));
  for(int s=-1;s<=1;s+=2){
   block(s*16.75f,5,4,26.5f,8,19,ash);
   block(s*27,22,4,6,33,19,ash);
   block(s*6.75f,2,4,6.5f,6,18,limestone);
   turret(s*26,4.5f,5.32f,18+2*id,id!=1,id);
   turret(s*25,34,5.1f,26,id!=0,id);
   turret(s*11,0,5.29f,22+id*2,id!=2,id);
   turret(s*13,16,4.88f,32+3*id,true,id);
   if(dist<450){
    for(int j=0;j<7;j++)block(s*(16.6f+j*1.5f),1.56f,14,1.01f,1.25f,2,limestone);
    for(int j=0;j<5;j++)block(s*(.95f+1.87f*j),-.15f,18.75f,1.16f,1.44f,1.7f,limestone);
    banner(s*10.94f,-5.53f,19+id*2,3.61f,8.2f);
    banner(s*19,0.72f,12.8f,3.68f,7.2f);
    for(int j=0;j<3;j++){
     float px=s*(3.6f+j*1.75f);
     block(px,-.68f,13.2f,.89f,.42f,3.64f,slate);
     block(px,-.923f,13.2f,.55f,.08f,3.33f,rgb(0xf4ab56));
    }
    for(int j=0;j<12;j++)block(s*3.95f,-1.07f,j*.69f-.85f,.94f,.55f,.65f,j%2?ash:limestone);
    for(int j=0;j<6;j++){
     float v=-3-j*5.3f;
     V t=pos(s*4.94f,v,terrainZ(x+s*4.94f,y+v)-terrainZ(x,y));
     rooms::box(t+axisZ*.79f,.36f,.36f,.94f,ash);
     rod(t+axisZ*1.7f,t+axisZ*2.05f,.38f,.59f,brass,8);
     for(int k=-1;k<=1;k++){
      V f=t+axisX*(k*.25f)+axisZ*2;
      int a=count;rod(f,f+axisZ*(k?.7f:1.23f)+axisX*.09f,.25f,.009f,k?rgb(0xff6513):rgb(0xffe265),6);
      for(;a<count;a++)verts[a].c=k?0x401958ff:0x4076faff;
     }
    }
   }
  }
  turret(0,27,7.95f,38+3*id,true,id);
  // Stone voussoirs, open throat and raised portcullis.
  for(int j=0;j<17;j++){
   auto arc=[](float a,float r,float y){return pos(cos1(a)*r,y,4.7f+sin1(a)*r*1.28f);};
   float a=TAU*j/34,b=TAU*(j+1)/34;
   V l=arc(a,3.51f,-1.37f),r=arc(b,3.51f,-1.37f),u=arc(a,4.45f,-1.37f),v=arc(b,4.45f,-1.37f);
   panel(l,u,v,r,j==8?brass:j%2?limestone:ash);
   panel(l,r,r+axisY*6,l+axisY*6,ash*.43f);
   panel(u,pos(u.x,-1,11),pos(v.x,-1,11),v,limestone);
  }
  if(dist<165){
   for(int j=-6;j<7;j++)rod(pos(j*.5f,.26f,9.6f),pos(j*.5f,.26f,6.6f-.055f*j*j),.093f,.018f,slate);
   for(int s=-1;s<=1;s+=2)for(int j=0;j<4;j++){
    V p=pos(s*3.11f,j*1.71f,2.6f);
    rod(p-axisZ*.96f,p,.083f,.132f,brass);
    oval(p,{.2f,.2f,.45f},rgb(0xffb33c));
   }
   banner(0,6.19f,7.3f,3.2f,5.4f);
  }
 }
}
}
