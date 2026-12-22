// Apparel follows the live gait, saddle, swim and free-flight joints. The
// same local axes work in the selector and on a nearby crew member.
namespace outfit {
struct Look {U skin,hair,streak,iris;bool mask;};
constexpr Look looks[]={
 {},{0xa75d40,0x411d2d,0xec6029,0xa4e956,false},
 {0x794538,0x182138,0x1f697c,0x94edeb,true},
 {0xd98b79,0x381957,0xf291fa,0x69faff,false},
 {0x91543e,0x292426,0x986242,0xe3ab48,false},
 {0xffc6a1,0x78204e,0xff90af,0x7ad9fa,false},
 {0xb6714e,0x232144,0x7caafc,0x73bfdb,false},
 {0xbd7451,0x412333,0xa34c30,0x73cdb8,false},
 {0xe6a48f,0x7888b2,0xf3f6ff,0xe64357,true},
 {0x764038,0x301c36,0xff5625,0xffb634,true},
 {0xab644a,0x153b43,0x52c497,0xfec952,false}
};
struct Ring {float height,width,depth,offset;V fabric;};
// Smooth lighting on continuous curved surfaces. Keep hard bevels at seams.
template<int n> void cut(V p,V r,V f,V u,const Ring (&pattern)[n],int sides=16){
 V prev[20];U lit[20];
 for(int j=0;j<n;j++){
  auto &s=pattern[j],&a=pattern[j?j-1:0],&b=pattern[j+1<n?j+1:j];
  V last={},old={};U x=0,y=0;
  for(int k=0;k<=sides;k++){
   float angle=TAU*k/sides,c=cos1(angle),d=sin1(angle);
   V q=p+u*s.height+r*(s.width*d)+f*(s.offset+s.depth*c);
   V normal=norm((r*(d*s.depth)+f*(c*s.width))*(b.height-a.height)
    -u*(s.depth*d*d*(b.width-a.width)+s.width*c*(c*(b.depth-a.depth)+b.offset-a.offset)));
   U ink=tint(s.fabric,.19f+.81f*sat(.19f+dot(normal,sun)*.81f+normal.z*.16f));
   V v=modelCam(q);
   if(k&&j){
    if(shadowPass){castFace(old,last,q,modelTile);castFace(old,q,prev[k],modelTile);}
    else{tri(modelCam(old),modelCam(last),v,x,y,ink);tri(modelCam(old),v,modelCam(prev[k]),x,ink,lit[k]);}
   }
   if(j){old=prev[k];x=lit[k];}
   last=prev[k]=q;y=lit[k]=ink;
  }
 }
}
// A continuous tapered lock follows a quadratic curve with a lighter ridge.
void sweep(V start,V through,V end,float radius,V dark,V high){
 V prev[7]={},axis=norm(end-start),side=norm(cross(axis,ab(axis.z)>.88f?V{1,0,0}:V{0,0,1}));
 for(int j=0;j<5;j++){
  float t=.25f*j;
  V a=mix(start,through,t),b=mix(through,end,t),p=mix(a,b,t),out=norm(cross(norm(b-a),side));
  float w=radius*(j==0?.62f:j==1?1.f:j==2?.89f:j==3?.54f:.014f);
  V old={},last={};
  for(int i=0;i<=6;i++){
   V q=p+side*(w*cos1(TAU*i/6))+out*(w*.73f*sin1(TAU*i/6));
   if(j&&i){
    V col=mix(dark,high,(i==2||i==5?.84f:.19f)+.14f*t);
    surface(old,prev[i],q,col);surface(old,q,last,col);
   }
   old=prev[i];last=prev[i]=q;
  }
 }
}
void head(int id,V p,V f,V u,float pace){
 auto kit=expedition[id];auto look=looks[id];V r=norm(cross(f,u));
 V skin=rgb(look.skin),hair=rgb(look.hair),line=rgb(look.streak),iris=rgb(look.iris);
 V ink=rgb(kit.sole),accent=rgb(kit.trim),shell=rgb(kit.shell),black=rgb(0x1c142a);
 auto pt=[&](float a,float b,float c){return p+r*a+f*b+u*c;};
 Ring faceForm[]={{-.157f,.031f,.037f,.059f,skin*.8f},{-.14f,.061f,.076f,.033f,skin},
 {-.098f,.103f,.105f,.009f,skin},{-.047f,.125f,.124f,.002f,skin*1.05f},
 {-.004f,.124f,.12f,0,skin},{.026f,.127f,.131f,-.002f,skin},
 {.086f,.11f,.112f,-.008f,skin},{.128f,.02f,.035f,-.02f,skin}};
 cut(p,r,f,u,faceForm,18);
 V shade=mix(hair,black,.53f);
 float blink=sm(.992f,.999f,cos1(1.78f*T+id*1.32f));
 for(int k=-1;k<=1;k+=2){
  oval(pt(.122f*k,.005f,-.037f),{.029f,.022f,.042f},skin,7);
  rod(pt(.134f*k,.018f,-.05f),pt(.136f*k,.016f,-.083f),.009f,.006f,accent,6);
  // Curved eye whites, irises, highlights and a separate brow.
  V a=pt(.016f*k,.127f,-.005f),b=pt(.052f*k,.121f,.014f),c=pt(.092f*k,.093f,.008f);
  V mid=pt(.053f*k,.127f,-.005f),low=pt(.052f*k,.124f,-.023f);
  if(blink<.86f){
   b=mix(b,mid,blink);low=mix(low,mid,blink);
   V ends[]={a,c};for(V v:ends){face(v,mid,b,tint(rgb(0xfff6ef),.95f));face(v,low,mid,tint(rgb(0xf3ece4),.86f));}
   auto lens=[&](float depth,float w,float h,V col){
    V center=pt(.048f*k,depth,-.004f);
    for(int j=0;j<10;j++){
     auto edge=[&](int i){return center+(r-f*(.28f*k))*(w*cos1(.1f*TAU*i))+u*(h*sin1(.1f*TAU*i)*(1-blink));};
     face(center,edge(j),edge(j+1),tint(col,.95f));
    }
   };
   lens(.13f,.0165f,.018f,black);lens(.132f,.013f,.016f,iris);lens(.134f,.007f,.011f,black);
   oval(pt(.048f*k-.004f,.138f,.002f),{.003f,.004f,.004f},rgb(0xffffff),5);
  }
  rod(a,b,.0028f,.0052f,black,6);rod(b,c,.0052f,.006f,black,6);
  rod(c,pt(.107f*k,.079f,.021f),.006f,0,black,5);
  rod(pt(.019f*k,.131f,.024f),pt(.063f*k,.118f,.039f),.0064f,.009f,shade,6);
  rod(pt(.063f*k,.118f,.039f),pt(.1f*k,.088f,.033f),.009f,0,shade,5);
 }
 if(look.mask){
  V edge=pt(0,.159f,-.024f),chin=pt(0,.119f,-.158f);
  for(int k=-1;k<=1;k+=2){
   V a=pt(.119f*k,.067f,-.047f),b=pt(.087f*k,.056f,-.14f);
   face(edge,a,b,tint(ink,.87f));face(edge,b,chin,tint(ink,.71f));
   rod(edge,a,.007f,.008f,shell,6);rod(a,b,.01f,.006f,ink,6);rod(b,chin,.006f,.006f,accent,6);
   for(int j=1;j<=3;j++)rod(mix(edge,a,.19f*j)-u*.023f+f*.007f,mix(chin,b,.16f*j)+u*.01f+f*.009f,.006f,.004f,j==3?accent:rgb(0x475475),5);
  }
  rod(edge,chin,.008f,.004f,rgb(0x475475),6);
 }else{
  rod(pt(0,.118f,-.012f),pt(0,.142f,-.06f),.007f,.013f,skin,8);
  oval(pt(0,.137f,-.061f),{.012f,.017f,.009f},skin,7);
  for(int k=-1;k<=1;k+=2)rod(pt(0,.12f,-.096f),pt(.035f*k,.112f,-.091f),.005f,.002f,rgb(0x732d40),6);
  rod(pt(-.018f,.117f,-.104f),pt(.018f,.117f,-.104f),.004f,.004f,mix(skin,rgb(0xb43747),.6f),6);
 }
 oval(pt(0,-.054f,.016f),{.123f,.148f,.145f},hair,12);
 for(int j=-3;j<=3;j++){
  float t=j/3.f;
  sweep(pt(0,-.02f,.135f),pt(.128f*t,-.222f,.087f),pt(t*.132f,-.138f+.063f*t*t,-.116f+(id==8?.046f:0)),.052f,hair,line);
 }
 for(int k=-1;k<=1;k+=2){
  sweep(pt(-.026f,.04f,.15f),pt(.153f*k,.143f,.124f),pt(.133f*k,.071f,id==8||id==3?-.191f:-.083f),.043f,hair,line);
  sweep(pt(.012f,.023f,.144f),pt(.151f*k,.072f,.117f),pt(.162f*k,-.076f,-.092f),.048f,hair,line);
  if(id==8||id==6||id==9){
   for(int i=0;i<3;i++)sweep(pt(.05f*k,-.02f,.125f-.04f*i),pt(k*(.12f+.028f*i),-.19f,.05f-.07f*i),
    pt(k*(.205f+.033f*i),-.246f,.208f-.12f*i+.015f*pace),.053f,hair,line);
  }
  if(id==1||id==5||id==9){
   V a=pt(.108f*k,-.074f,.117f),tip=pt(.191f*k,-.135f,id==5?.369f:.267f);
   rod(a,tip,.071f,id==5?.036f:0,ink,7);
   rod(a+f*.04f,tip+f*.012f-u*.02f,.043f,id==5?.028f:0,shell,7);
   if(id==5)oval(tip,{.036f,.036f,.041f},shell);
  }
  if(id==4){
   V base=pt(.123f*k,-.07f,.07f),fork=pt(.25f*k,-.071f,.17f);
   rod(base,fork,.034f,.027f,rgb(0x75422a),7);
   rod(fork,pt(.275f*k,-.09f,.293f),.026f,0,accent,7);rod(fork,pt(.342f*k,-.045f,.226f),.018f,0,accent,6);
  }
  if(id==2||id==6||id==10){
   V t=pt(.148f*k,-.022f,-.006f);
   rod(t-r*(.031f*k),t+r*(.019f*k),.072f,.066f,ink,12);
   rod(t+r*(.019f*k),t+r*(.024f*k),.057f,.054f,shell,12);
   rod(t+r*(.024f*k),t+r*(.026f*k),.034f,.009f,accent,12);
  }
 }
 if(id==7||id==2||id==10){
  float w=id==7?.29f:.183f;
  rod(pt(0,0,.073f),pt(0,0,.09f),w,w,id==7?rgb(0x78452d):ink,18);
  rod(pt(0,0,.09f),pt(0,0,.092f),w,0,shell,18);
  rod(pt(0,0,.08f),pt(0,0,.173f),.159f,.137f,shell,16);
  rod(pt(0,0,.172f),pt(0,0,.188f),.137f,0,shell,16);
  rod(pt(0,0,.097f),pt(0,0,.122f),.16f,.158f,accent,16);
  if(id==10)for(int k=-1;k<=1;k+=2)sweep(pt(0,0,.173f),pt(.124f*k,0,.315f),pt(.211f*k,.01f,.245f),.058f,ink,shell);
 }else{
  for(int j=0;j<3;j++)sweep(pt(.015f,-.015f,.141f),pt(-.076f+j*.037f,.144f,.166f),pt(-.12f+j*.031f,.121f,.012f+j*.017f),.028f,hair,line);
  if(id==1||id==3||id==5){
   V tie=pt(0,-.155f,.125f);
   oval(tie,{.071f,.08f,.081f},accent);
   for(int i=-1;i<=1;i++)sweep(tie,pt(i*.11f,-.356f,.19f),pt(i*.09f+pace*.046f,-.35f,-.32f+.079f*i),.078f,hair,line);
  }
 }
}
void body(int id,V o,V hip,V r,V u,V gaze,float pace){
 auto kit=expedition[id];V ink=rgb(kit.sole),shell=rgb(kit.shell),cloth=rgb(kit.cloth),trim=rgb(kit.trim);
 V f=norm(cross(u,r)),axis=norm(o-hip);
 bool runner=id==8||id==3||id==5||id==1;
 float scale=root(dot(o-hip,o-hip))/.82f;
 V top=id==8?shell:cloth;
 Ring suit[]={{-.113f,.091f,.072f,0,ink},{-.057f,.184f,.135f,0,ink},{.019f,.204f,.142f,0,ink},
 {.129f,.183f,.125f,0,ink},{.144f,.168f,.122f,0,top},
 {.235f,runner?.144f:.179f,.11f,0,top},{.327f,.178f,.131f,.004f,top},
 {.399f,.205f,.161f,.02f,shell},{.471f,.215f,.155f,.014f,top},{.527f,.245f,.122f,0,top},
 {.573f,.192f,.097f,0,top},{.601f,.085f,.078f,0,ink}};
 cut(hip,r,f,axis*scale,suit);
 auto locate=[&](float x,float y,float z){return hip+axis*(scale*z)+r*x+f*y;};
 V neck=locate(0,0,.57f);
 rod(neck,o-u*.082f,.093f,.078f,rgb(looks[id].skin),12);
 rod(neck-u*.042f,neck+u*.048f,.144f,.108f,ink,14);
 rod(neck+u*.031f,neck+u*.045f,.116f,.114f,trim,14);
 Ring belt[]={{.078f,.207f,.149f,0,ink},{.095f,.21f,.15f,0,trim},{.103f,.211f,.15f,0,ink},{.158f,.19f,.136f,0,ink}};
 cut(hip,r,f,axis*scale,belt);
 for(int k=-1;k<=1;k+=2){
  V side=r*k,shoulder=locate(.233f*k,0,.51f);
  oval(shoulder,{.113f,.103f,.101f},k==1||!runner?shell:ink,10);
  rod(shoulder-side*.031f,shoulder+side*.067f,.107f,.086f,ink,10);
  plate(shoulder+side*.058f,f*.071f,u*.08f,side*.037f,shell);
  V a=locate(k*.14f,.086f,.561f),b=locate(k*.178f,.111f,.44f),c=locate(.119f*k,.117f,.315f);
  rod(locate(k*.132f,-.139f,.467f),a,.029f,.032f,ink,8);
  rod(a,b,.033f,.029f,ink,8);rod(b,c,.029f,.021f,ink,8);
  rod(c,locate(0,.148f,.347f),.016f,.012f,trim,6);
  plate(mix(a,b,.56f)+f*.023f,r*.029f,u*.036f,f*.012f,rgb(0x60738a));
  V pouch=locate(.176f*k,.024f,.087f);
  plate(pouch,f*.081f,u*.076f,side*.056f,ink);
  plate(pouch+side*.056f+u*.028f,f*.061f,u*.026f,side*.013f,cloth);
  V root=locate(.092f*k,-.16f,.423f);
  rod(root,locate(.114f*k,-.114f,.16f),.035f,.023f,ink,8);
  if(id==3||id==8||id==9){
   for(int j=0;j<3;j++){
    V tip=root+side*((id==3?.60f:.338f)-j*.065f)+u*(.29f-j*.192f+pace*.027f)-f*.143f;
    V mid=mix(root,tip,.44f);
    rod(root,mid,.028f,.066f,cloth,5);rod(mid,tip,.066f,0,j==1?trim:shell,5);
   }
  }else if(id==2||id==6){
   V a=root+u*.158f-f*.084f,b=root-u*.226f-f*.064f;
   rod(a,b,.079f,.072f,ink,12);rod(a,mix(a,b,.66f),.072f,.081f,shell,12);
   rod(b,b-u*.056f,.083f,.058f,trim,10);oval(a,{.077f,.078f,.065f},ink);
  }else{
   V hem=locate(.229f*k,-.161f,-.19f)-f*(.054f+.037f*pace);
   V middle=locate(.016f*k,-.21f,-.23f);
   V a=locate(.169f*k,-.147f,.33f),b=locate(0,-.177f,.33f);
   V pts[]={a,b,middle,hem};
   for(int i=0;i<4;i++)surface(pts[i],pts[(i+1)%4],mix(b,hem,.5f)-f*.045f,cloth);
   rod(hem,middle,.014f,.014f,trim);
  }
 }
 for(int k=-1;k<=1;k+=2){
  V n=f*k,p=locate(0,.141f*k,.116f);
  plate(p,r*.063f,u*.044f,n*.023f,rgb(0x445066));plate(p+n*.024f,r*.039f,u*.022f,n*.009f,trim);
  V core=locate(0,k==1?.167f:-.134f,.442f);
  V diagonal=(r+u)*.055f,other=(u-r)*.055f;
  plate(core,diagonal,other,n*.042f,ink);plate(core+n*.043f,diagonal*.55f,other*.55f,n*.009f,trim);
  plate(core+n*.052f,diagonal*.31f,other*.31f,n*.006f,rgb(0xecffff));
 }
 if(id==1||id==4||id==7||id==10){
  V scarf=id==7?rgb(0xc44237):shell;
  rod(neck-u*.057f,neck+u*.071f,.167f,.149f,scarf,14);
  for(int k=0;k<2;k++)sweep(neck-f*.084f,neck-f*.316f+u*.042f,neck-f*(.42f+k*.06f)-u*(.336f-k*.064f)+r*(.108f*k+.105f*pace),.069f,cloth,scarf);
 }
 if(!equipment::kit[equipment::Head])head(id,o-u*.014f,gaze,u,pace);
}
void limb(int id,V shoulder,V elbow,V hand,int k,V f,V r,V u){
 auto kit=expedition[id];V dark=rgb(kit.sole),shell=rgb(kit.shell),gold=rgb(kit.trim);
 V fabric=id==8||id==3?shell:rgb(kit.cloth);
 V side=r*k,down=norm(hand-elbow);
 rod(shoulder,elbow,.088f,.061f,k<0&&id==8?rgb(looks[id].skin):fabric,10);
 rod(mix(shoulder,elbow,.35f),mix(shoulder,elbow,.453f),.084f,.081f,dark,10);
 oval(elbow,{.068f,.069f,.07f},dark,7);
 rod(elbow,hand,.071f,.044f,shell,10);
 rod(mix(elbow,hand,.29f),mix(elbow,hand,.88f),.076f,.062f,dark,10);
 rod(mix(elbow,hand,.69f),mix(elbow,hand,.76f),.071f,.069f,gold,9);
 plate(mix(elbow,hand,.48f)+side*.06f,norm(cross(side,down))*.038f,down*.061f,side*.014f,fabric);
 oval(hand,{.066f,.055f,.077f},dark,8);
 for(int i=0;i<4;i++){
  V d=hand+down*.046f+f*((i-1.5f)*.027f);
  rod(d,d+down*(.052f-.004f*i)-side*.014f,.016f,.013f,i==3?gold:dark,6);
 }
}
}
