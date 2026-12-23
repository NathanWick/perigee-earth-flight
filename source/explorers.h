// Rig-space gear. All distances are metres from the moving helmet and pack.
// Zero uses the original pilot colours. The remote kit reserves bits 0..2
// for armor as before. Unknown styles use the original pilot.
struct Livery { U cloth,shell,sole,trim,glass; };
constexpr Livery expedition[]={
 {0x274255,0x85aab2,0x112435,0xec803c,0x12374b},
 {0x962b29,0xff8035,0x321d30,0xffedbf,0x221833},
 {0x146466,0x69e0cb,0x142943,0xffbc56,0x143155},
 {0x4d3078,0xca99fe,0x251c4b,0x73fffa,0x342162},
 {0x344d39,0x87b355,0x252f30,0xffc669,0x233c39},
 {0x872751,0xff80a7,0x432044,0xffe7ad,0x461543},
 {0x233366,0x508df3,0x101838,0xffdb48,0x112240},
 {0x5d412e,0xe3a051,0x261f2b,0x68e8d1,0x27203c},
 {0x2a6b8a,0xe0f5fd,0x192942,0x66f5fb,0x174479},
 {0x342735,0x673e47,0x190e23,0xff6723,0x2d1521},
 {0x32745c,0x9dde69,0x193834,0xffcc47,0x193e38}
};
// Style 11 is a co-op player without a chosen outfit. The colours come from
// the person drawn at the moment, so everyone in a room looks different.
Livery guestLivery=expedition[0];
// The skin of the character being worn, or zero. A mask keeps its own colour.
U wornSkin=0;bool wornMask=false;
Livery livery(int id){return id==11?guestLivery:expedition[id];}
int styleIndex(int id){return id>=1&&id<=11?id:0;}
// Bevelled hard-shell plates. The face normal follows the moving bone,
// rather than the viewing direction. The back is buried in the suit.
void plate(V p,V side,V up,V out,V col){
 V v[]={side*.73f+up,up*.66f+side,side-up*.66f,side*.73f-up,side*(-.73f)-up,side*(-1)-up*.66f,up*.66f-side,up-side*.73f};
 bool flip=dot(cross(side,up),out)<0;
 for(int i=0;i<8;i++){
  V a=v[i],b=v[(i+1)%8];if(flip){V t=a;a=b;b=t;}
  V x=p+a,y=p+b,l=p+out+a*.81f,h=p+out+b*.81f;
  surface(y,x,l,col*.85f);surface(y,l,h,col*.85f);surface(p+out,h,l,col);
 }
}
void cuff(V elbow,V hand,Livery kit){
 V shell=rgb(kit.shell),ink=rgb(kit.sole),stripe=rgb(kit.trim);
 auto band=[&](float a,float b,float r,float e,V col){rod(mix(elbow,hand,a),mix(elbow,hand,b),r,e,col,10);};
 band(.12f,.2f,.081f,.089f,ink);band(.20f,.58f,.089f,.073f,shell);
 band(.58f,.63f,.073f,.07f,stripe);band(.63f,.72f,.071f,.068f,ink);
 band(.72f,.79f,.068f,.062f,stripe);
}
void flightKit(Livery kit,V o,V hip,V f,V r,V u,V back,V gaze){
 V shell=rgb(kit.shell),ink=rgb(kit.sole),trim=rgb(kit.trim),ice=rgb(0xb7fcff),glass=rgb(kit.glass);
 V helmet=o-u*.05f,cheek=norm(cross(gaze,u));
 auto panel=[&](V p,float w,float h,float depth,V color){plate(p,r*w,u*h,f*depth,color);};
 // Thermal insulation, visor seals and curved polarised lens.
 rod(o-u*.259f,o-u*.21f,.187f,.168f,ink,14);
 rod(o-u*.23f,o-u*.205f,.169f,.179f,shell,14);
 oval(helmet,{.195f,.192f,.199f},shell,14);
 float levels[]={-.123f,-.104f,-.073f,-.022f,.034f,.047f,.062f,.074f};
 V colors[]={ink,glass*.7f,glass,mix(glass,ice,.14f),mix(glass,ice,.47f),glass,ink};
 auto lens=[&](int i,int j){
  float z=levels[j],t=(i/7.f-1)*1.28f;
  float q=root(1-sq((z+.018f)/.165f));
  return helmet+gaze*(.077f+.171f*cos1(t)*q)+cheek*(.183f*sin1(t)*q)+u*z;
 };
 for(int i=0;i<14;i++)for(int j=0;j<7;j++){
  V a=lens(i,j),b=lens(i+1,j),c=lens(i+1,j+1),d=lens(i,j+1);
  V col=colors[j]*(1-.025f*ab(i-6.f));
  face(a,b,c,tint(col,.78f));face(a,c,d,tint(col,.78f));
 }
 for(int j=-1;j<=1;j+=2){
  V k=r*float(j),ear=helmet+cheek*(.18f*j)-u*.035f;
  V end=ear+cheek*(.04f*j);
  rod(ear,end,.076f,.061f,ink,10);rod(end,end+cheek*(.012f*j),.05f,0,trim,10);
  V rail=helmet+cheek*(.061f*j);
  for(int i=0;i<6;i++){
   auto band=[&](int n){float t=n*.447f-.58f;return rail+(u*cos1(t)-gaze*sin1(t))*.185f;};
   rod(band(i),band(i+1),.015f,.015f,j>0?trim:ink,6);
  }
  V shoulder=o+k*.284f-u*.338f;
  oval(shoulder,{.159f,.135f,.14f},shell,10);
  plate(shoulder+k*.097f,f*.094f,u*.091f,k*.036f,ink);
  for(int i=0;i<2;i++)plate(shoulder+k*.133f+u*(.022f-i*.041f),f*.06f,u*.012f,k*.006f,trim);
  V harness=o+k*.156f+f*.191f-u*.295f;
  V belt=hip+u*.115f+k*.091f+f*.193f;
  rod(harness,belt,.044f,.041f,ink,7);
  rod(mix(harness,belt,.24f),mix(harness,belt,.36f),.051f,.049f,trim,7);
  V pouch=hip+k*.217f+u*.041f;
  plate(pouch,f*.092f,u*.084f,k*.068f,ink);
  plate(pouch+k*.067f+u*.026f,f*.076f,u*.037f,k*.015f,shell);
  V tank=back+k*.167f-u*.477f-f*.031f;
  rod(tank-u*.152f,tank+u*.151f,.062f,.062f,shell,9);
  for(int n=-1;n<=1;n+=2){
   V lid=tank+u*(.15f*n);
   rod(lid,lid+u*(.026f*n),.062f,0,ink,9);
   rod(lid-u*(.025f*n),lid,.065f,.064f,trim,9);
  }
  V hose=tank+u*.163f;
  rod(hose,hose+u*.065f+f*.07f,.018f,.018f,ink,7);
  rod(hose+u*.065f+f*.07f,o+k*.176f-u*.30f+f*.07f,.018f,.018f,ink,7);
 }
 V chest=o+f*.249f-u*.423f;
 panel(chest,.138f,.124f,.039f,shell);
 panel(chest+f*.038f,.098f,.056f,.015f,ink);
 panel(chest+f*.055f,.064f,.012f,.005f,ice);
 panel(hip+f*.226f+u*.044f,.077f,.042f,.016f,trim);
 // The pressure pack faces the chase camera. Inset fan, light ring,
 // paired oxygen bottles, drain vents and a flexible radio aerial.
 V pack=back-u*.498f-f*.146f;
 panel(pack,.165f,.212f,-.057f,shell);
 panel(pack-f*.057f,.122f,.17f,-.013f,ink);
 V core=pack-f*.071f+u*.025f;
 rod(core,core-f*.025f,.109f,.096f,trim,14);
 rod(core-f*.025f,core-f*.028f,.096f,0,glass,14);
 for(int i=0;i<8;i++){
  float t=i*TAU/8;
  V ray=r*cos1(t)+u*sin1(t);
  rod(core-f*.032f+ray*.036f,core-f*.032f+ray*.077f,.009f,.012f,shell,5);
 }
 rod(core-f*.032f,core-f*.043f,.039f,0,ice,12);
 for(int i=0;i<3;i++)panel(pack-f*.072f-u*(.098f+.026f*i),.081f,.007f,-.008f,i? shell:ice);
 V aerial=back-u*.319f+r*.146f;
 rod(aerial,aerial+u*.206f,.012f,.006f,ink,6);
 rod(aerial+u*.197f,aerial+u*.221f,.01f,.01f,trim,6);
}
void gear(int id,V o,V f,V r,V u,V back,float pace){
 if(!id)return;
 auto kit=expedition[id];
 V a=rgb(kit.cloth),b=rgb(kit.shell),c=rgb(kit.sole),t=rgb(kit.trim);
 auto at=[&](float x,float y,float z){return o+r*x+f*y+u*z;};
 auto spike=[&](V x,V y,float width,V ink){rod(x,y,width,.003f,ink,6);};
 float wave=.034f*sin1(3*T)+.066f*pace;
 // Headphones, waist harness, illuminated visor and chest closure.
 for(int j=-1;j<=1;j+=2){
  rod(at(.141f*j,0,-.08f),at(.21f*j,0,-.08f),.092f,.081f,c,9);
  rod(at(.209f*j,0,-.08f),at(.222f*j,0,-.08f),.062f,.051f,t,8);
  V eye=at(.063f*j,.221f,-.047f);
  if(id==7||id==2){
   rod(eye-f*.045f,eye+f*.012f,.081f,.067f,t,10);
   rod(eye,eye+f*.021f,.057f,.052f,c,10);
   eye=eye+f*.025f;
  }
  oval(eye,{.017f,.013f,.032f},t,7);
  rod(at(.21f*j,.15f,-.32f),at(.03f*j,.224f,-.57f),.033f,.027f,c,6);
  rod(at(.184f*j,.19f,-.39f),at(.016f*j,.259f,-.51f),.018f,.023f,t,6);
  V p=back+r*(j*.117f)-u*.31f;
  rod(p,p-u*.32f,.074f,.087f,a,7);
  rod(p-u*.09f,p-u*.126f,.078f,.08f,t,7);
  if(id==1||id==5){ // Fox and hare
   float z=id==1?.241f:.39f;
   V base=at(.103f*j,0,.035f),tip=at(.19f*j,-.058f+wave,z);
   rod(base,tip,.105f,id==1?.004f:.039f,b,6);
   rod(base+f*.066f,mix(base,tip,.86f)+f*.041f,.052f,.012f,id==1?c:t,6);
   if(id==5)oval(tip,{.042f,.046f,.065f},b,7);
  }else if(id==2){ // Twin dive cylinders
   rod(p+u*.13f,p-u*.39f,.094f,.09f,b,9);
   rod(p+u*.02f,p-u*.038f,.10f,.10f,c,9);
   rod(p,p+r*(.18f*j)+f*.15f,.036f,.034f,t,7);
   rod(p+r*(.18f*j)+f*.15f,at(.19f*j,.01f,-.08f),.035f,.027f,t,7);
  }else if(id==3||id==8){ // Faceted energy wings or glacial crystal fans
   for(int i=0;i<3;i++){
    float length=id==3?.64f:.40f;
    V tip=p+r*(j*(length-.085f*i))-f*(.18f+i*.05f)+u*(.39f-i*.24f+wave);
    V root=p-u*(.045f*i);
    rod(root,mix(root,tip,.62f),.047f,.105f,i==1?a:b,5);
    spike(mix(root,tip,.62f),tip,.105f,i==1?t:b);
   }
   spike(at(.082f*j,-.015f,.068f),at(.165f*j,-.12f,.243f),.065f,t);
  }else if(id==4||id==9){ // Branches or ember horns
   V joint=at(j*.268f,-.03f,.121f);
   rod(at(.122f*j,0,0),joint,.061f,.045f,id==4?t:b);
   spike(joint,at(.294f*j,.025f,.284f),.045f,t);
   if(id==4)for(int k=0;k<2;k++)spike(mix(at(.12f*j,0,0),joint,.4f+k*.4f),at((.125f+.067f*k)*j,.041f,.17f+k*.06f),.032f,t);
   else for(int i=0;i<3;i++)spike(at(.24f*j,-.04f,-.27f-i*.044f),at(.47f*j,-.16f,-.10f-i*.12f),.07f,i==1?t:b);
  }else if(id==6){
   V q=p+r*(.092f*j);
   rod(q+u*.18f,q-u*.43f,.112f,.123f,b,8);
   rod(q-u*.37f,q-u*.45f,.126f,.093f,c,8);
   spike(q-u*.44f,q-u*(.69f+wave),.071f,t);
   spike(q,q+r*(.22f*j)-f*.11f+u*.31f,.103f,t);
  }else if(id==10){
   V ball=at(.12f*j,.052f,.099f);
   oval(ball,{.103f,.105f,.115f},b,8);
   oval(ball+f*.074f,{.076f,.058f,.076f},c,8);
   oval(ball+f*.119f+u*.022f,{.023f,.02f,.025f},t,6);
   for(int i=0;i<3;i++)rod(p,p+r*(j*(.32f-i*.07f))+u*(.22f-i*.19f+wave)-f*.14f,.092f,.021f,i==1?t:b,6);
  }
 }
 if(id==7){
  rod(at(0,0,.038f),at(0,0,.077f),.344f,.339f,a,14);
  rod(at(0,0,.079f),at(0,0,.215f),.194f,.131f,b,10);
  rod(at(0,0,.081f),at(0,0,.119f),.201f,.183f,t,10);
 }
 if(id==1||id==4||id==5||id==7){
  rod(at(0,0,-.26f),at(0,0,-.205f),.216f,.197f,t,11);
  V start=back-u*.21f,mid=start-f*.256f-u*.058f;
  rod(start,mid,.085f,.063f,t);
  rod(mid,mid-f*(.12f+.12f*ab(pace))-u*(.39f+wave)+r*.087f,.064f,.044f,t);
 }
}
