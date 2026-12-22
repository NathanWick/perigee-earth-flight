// Player rig adapter. The content packs provide materials and profiles.
// Slots are independent, including paired attachments on moving joints.
namespace equipment {
enum Socket { Head, Torso, Boots, Hands, Back, Blade, Guard, Total };
struct Finish {
 U color,accent,profile;
 operator bool()const{return profile!=0;}
 V shell()const{return rgb(color);}
 V trim()const{return rgb(accent);}
 V dark()const{return mix(rgb(0x0c1727),shell(),.16f);}
};
Finish kit[Total];
API(wearables) Finish* wearables(){return kit;}

void helm(V p,V f,V u){
 auto h=kit[Head];if(!h)return;
 V r=norm(cross(f,u)),coat=h.shell(),seal=h.dark(),rim=h.trim();
 p=p-u*.04f;
 oval(p,{.224f,.227f,.241f},coat,16);
 rod(p-u*.236f,p-u*.16f,.17f,.198f,seal,14);
 rod(p-u*.211f,p-u*.187f,.191f,.202f,rim,14);
 // Convex smoked glass wraps around the eyes. Highlight follows the visor.
 V glass=mix(seal,rim,.16f);
 float y[]={-.128f,-.101f,-.09f,-.011f,.034f,.052f,.073f,.095f,.116f};
 V colors[]={seal,rim,glass*.64f,glass,mix(glass,rim,.49f),glass,seal,coat};
 auto lens=[&](int i,int j){
  float t=(i-7)*.19f,z=y[j],scale=root(1-sq(z/.245f));
  return p+u*z+(r*(sin1(t)*.237f)+f*(.053f+.229f*cos1(t)))*scale;
 };
 for(int i=0;i<14;i++)for(int j=0;j<8;j++){
  V a=lens(i,j),b=lens(i+1,j),c=lens(i+1,j+1),d=lens(i,j+1);
  U col=tint(colors[j],.67f+.24f*cos1((i-4)*.32f));
  face(a,b,c,col);face(c,d,a,col);
 }
 for(int k=-1;k<=1;k+=2){
  V side=r*k,a=p+side*.193f-u*.024f,b=a+side*.061f;
  rod(a,b,.092f,.069f,seal,10);rod(b,b+side*.015f,.053f,.036f,rim,10);
  if(h.profile==2){
   V tip=a+u*.325f+side*.083f-f*.084f;
   rod(a,tip,.069f,.004f,coat,6);rod(a+f*.036f,tip+f*.012f,.027f,0,rim,6);
  }else if(h.profile==3){
   for(int i=0;i<3;i++){
    V base=a+u*(.048f*i);
    rod(base,base-f*(.26f+.043f*i)+u*(.02f+.046f*i),.046f,.002f,i==1?rim:coat,5);
   }
  }
  rod(p+side*.112f-f*.185f,p+side*.052f-f*.215f,.018f,.013f,rim,6);
 }
}
void body(V o,V hip,V r,V u,V gaze,bool pioneer){
 V f=norm(cross(u,r)),axis=norm(o-hip);
 helm(o,gaze,u);
 if(auto h=kit[Torso]){
  V coat=h.shell(),rim=h.trim(),seal=h.dark();
  V center=mix(hip,o,.48f);
  rod(center-axis*.234f,center+axis*.133f,pioneer?.26f:.207f,pioneer?.31f:.247f,coat,12);
  for(int k=-1;k<=1;k+=2){
   V side=r*k,cap=o+side*.278f-u*.319f;
   oval(cap,{.177f,.171f,.156f},coat,11);
   plate(cap+side*.116f,f*.122f,u*.117f,side*.066f,seal);
   plate(cap+side*.181f,f*.079f,u*.041f,side*.014f,rim);
   if(h.profile==2)rod(cap,cap+u*.218f+side*.123f,.097f,0,rim,6);
   if(h.profile==3)plate(cap+u*.119f,f*.15f,side*.18f,u*.068f,rim);
   V face=center+f*(k*(pioneer?.291f:.217f)),out=f*k;
   plate(face,r*.215f,u*.193f,out*.056f,coat);
   V top=face+out*.062f;
   for(int j=-1;j<=1;j+=2){
    V end=top+r*(.172f*j)+u*.133f;
    rod(top-u*.014f,end,.026f,.013f,rim,5);
    rod(top-u*.109f,end-u*.114f,.021f,.009f,seal,5);
   }
   plate(top,(r+u)*.06f,(r-u)*.06f,out*.029f,seal);
   plate(top+out*.031f,(r+u)*.037f,(r-u)*.037f,out*.012f,rim);
  }
 }
 if(auto h=kit[Back]){
  V p=o-f*(pioneer?.449f:.285f)-u*.436f;
  plate(p,r*.213f,u*.297f,f*(-.116f),h.shell());
  plate(p-f*.118f,r*.147f,u*.213f,f*(-.028f),h.dark());
  for(int k=-1;k<=1;k+=2){
   V cell=p+r*(k*.199f);
   rod(cell-u*.203f,cell+u*.213f,.073f,.076f,h.shell(),10);
   rod(cell-u*.216f,cell-u*.174f,.071f,.082f,h.trim(),10);
   if(h.profile>1)for(int j=0;j<3;j++){
    V root=cell+u*(.178f-j*.094f);
    V end=root+r*(k*(.38f-j*.063f))+u*(h.profile==2?.274f:.034f)-f*.142f;
    rod(root,end,.088f,.005f,j==1?h.trim():h.shell(),5);
   }
  }
  rod(p-f*.143f,p-f*.17f,.115f,.098f,h.trim(),12);
  rod(p-f*.17f,p-f*.176f,.073f,0,h.shell(),12);
  for(int j=-1;j<=1;j+=2)plate(p-f*.146f+u*(.153f*j),r*.081f,u*.012f,f*(-.013f),h.trim());
 }
}
void boots(V knee,V foot,V f,V r,V u){
 auto h=kit[Boots];if(!h)return;
 V high=norm(knee-foot);
 rod(foot,mix(foot,knee,.84f),.106f,.125f,h.shell(),10);
 for(float t=.42f;t<.84f;t+=.33f)rod(mix(foot,knee,t),mix(foot,knee,t+.083f),.127f,.128f,h.trim(),10);
 plate(knee+f*.137f,r*.096f,high*.104f,f*.039f,h.shell());
 rod(foot-f*.081f,foot+f*.189f,.112f,.094f,h.shell(),10);
 plate(foot+f*.187f,r*.09f,u*.08f,f*.046f,h.dark());
 plate(foot+f*.234f,r*.061f,u*.015f,f*.007f,h.trim());
 plate(foot+f*.054f-u*.073f,r*.109f,f*.171f,u*(-.036f),h.dark());
}
void wrist(V elbow,V palm,int k,V r,V f,V u,bool allowGuard=false){
 if(auto h=kit[Hands]){
  V dir=norm(palm-elbow);
  rod(mix(elbow,palm,.2f),palm,.104f,.08f,h.shell(),9);
  rod(palm-dir*.114f,palm-dir*.078f,.098f,.096f,h.trim(),10);
  oval(palm,{.088f,.086f,.097f},h.shell(),8);
  plate(palm+r*(.074f*k),f*.045f,u*.041f,r*(k*.016f),h.trim());
 }
 if(k<0&&allowGuard&&kit[Guard]){
  auto h=kit[Guard];V out=norm(f*.67f-r),side=norm(cross(out,u)),p=palm+out*.128f;
  rod(palm,p,.032f,.064f,h.dark(),7);
  int n=h.profile==1?14:h.profile==2?6:8;
  rod(p-out*.031f,p,.291f,.315f,h.dark(),n);
  rod(p,p+out*.021f,.316f,.298f,h.trim(),n);
  rod(p+out*.021f,p+out*.084f,.295f,.085f,h.shell(),n);
  rod(p+out*.084f,p+out*.127f,.084f,0,h.trim(),n);
  for(int i=0;i<n;i++)face(p-out*.031f,p-out*.031f+(side*cos1(TAU*i/n)+u*sin1(TAU*i/n))*.292f,
      p-out*.031f+(side*cos1(TAU*(i+1)/n)+u*sin1(TAU*(i+1)/n))*.292f,pack(h.dark()));
 }
}

float chest[4]; // east, north, floor, visible
API(gearCache) float* gearCache(){return chest;}
void cache(){
 if(!chest[3]||!params[128])return;
 LocalRig tile;V p={chest[0]-X,chest[1]-Y,chest[2]+.368f};
 if(!visibleCam(modelCam(p),1.2f))return;
 V r={1,0,0},f={0,1,0},u={0,0,1},bronze=rgb(0xd28239),gold=rgb(0xffc65d),iron=rgb(0x183643);
 auto box=[&](V q,float a,float b,float c,V col){
  for(int k=-1;k<=1;k+=2){
   plate(q+f*(b*k),r*a,u*c,f*(k*.019f),col);
   plate(q+r*(a*k),f*b,u*c,r*(k*.019f),col);
   plate(q+u*(c*k),r*a,f*b,u*(k*.019f),col);
  }
 };
 box(p,.55f,.352f,.348f,bronze);
 box(p+u*.207f,.569f,.367f,.11f,iron);
 for(int k=-1;k<=1;k+=2){
  box(p+r*(.356f*k),.044f,.39f,.37f,gold);
  V clasp=p+f*(k*.413f)+u*.084f;
  plate(clasp,r*.081f,u*.119f,f*(k*.028f),gold);
  V a=clasp+f*(k*.031f);
  face(a-u*.064f,a+r*.049f,a+u*.066f,pack(rgb(0x80fff4)));
  face(a-u*.064f,a-r*.049f,a+u*.066f,pack(rgb(0x80fff4)));
 }
}
}
