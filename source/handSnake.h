// Close-up rig in the same camera-local metre frame as the other tools.
void handSnake(V palm,float k){
 const figure::Glove worn=gloves(styleIndex(int(pilot[40])),true);
 V skin=worn.hide,tip=worn.pad,cloth=rgb(0x284051),trim=rgb(0xd88339);
 V u=up*k,r=right*(-k),f=front*k;
 V wrist=palm-u*.128f-r*.047f-f*.04f;
 rod(wrist-u*.24f-r*.16f,wrist,.089f*k,.061f*k,cloth,12);
 rod(wrist-u*.036f-r*.012f,wrist,.069f*k,.067f*k,trim,12);
 rod(wrist,palm,.054f*k,.067f*k,skin,10);
 axisX=right;axisY=front;axisZ=up;
 oval(palm,V{.094f,.05f,.083f}*k,skin,12);
 V thumb=palm-r*.093f+u*.023f-f*.028f;
 rod(palm-r*.046f-u*.025f,thumb,.039f*k,.027f*k,skin,9);
 rod(thumb,thumb+u*.047f-f*.022f,.027f*k,.021f*k,tip,9);
 oval(thumb+u*.049f-f*.022f,V{.021f,.021f,.023f}*k,tip,8);
 for(int i=0;i<4;i++){
  float x=.041f*(i-1.5f),curl=.036f+.008f*sin1(2*T+i*.57f);
  V base=palm+r*x+u*.036f,joint=base+u*(.098f-.01f*ab(i-1.f))+r*(x*.21f);
  V end=joint+u*(.045f-.007f*ab(i-1.f))-f*curl;
  rod(base,joint,.023f*k,.02f*k,skin,9);rod(joint,end,.0205f*k,.017f*k,tip,9);
  oval(end,V{.017f,.018f,.019f}*k,tip,8);
 }
 // A tapered, banded tube winds round two separate pairs of fingers.
 // The coils slide along the fingers as the suspended neck sways.
 V body[77];
 float drift=.009f*sin1(2.6f*T),sway=sin1(1.41f*T)+.41f*sin1(.81f*T);
 for(int i=0;i<=48;i++){
  float t=i/48.f,a=t*TAU*2-.5f*PI+.23f*sin1(T*1.27f);
  float x=mix(-.043f,.044f,sm(.38f,.63f,t));
  body[i]=palm+r*(x+.069f*cos1(a))+u*(.012f+.113f*t+drift*sin1(a+T))-f*(.064f*sin1(a));
 }
 V head=palm+r*(.126f+.034f*sway)+u*(.293f+.015f*sin1(1.82f*T))-f*(.055f+.017f*cos1(1.4f*T));
 V a=body[48],b=a+r*.17f+u*.04f,c=head-r*(.121f+.024f*sway)-u*.039f+f*.075f;
 for(int i=1;i<=28;i++){
  float t=i/28.f,q=1-t;
  body[i+48]=a*(q*q*q)+b*(3*q*q*t)+c*(3*q*t*t)+head*(t*t*t);
 }
 V prev[9],normal=up;
 for(int i=0;i<=76;i++){
  V tangent=norm(body[i<76?i+1:i]-body[i?i-1:i]);
  V side=norm(cross(tangent,normal));normal=cross(side,tangent);
  float rad=k*(.004f+.017f*sm(0,14,i)+.003f*sm(68,76,i));
  V ring[9];
  int band=(int(fl(i+2.5f*sin1(T*1.4f)))+16)%8;
  V col=rgb(band==0?0xffcf5e:band==1||band==7?0x10443c:band==2?0x51d793:0x219a72);
  for(int j=0;j<9;j++){
   float a=j*TAU/9;ring[j]=body[i]+(normal*cos1(a)+side*sin1(a))*rad;
  }
  if(i)for(int j=0;j<9;j++){
   int l=(j+1)%9;
   surface(prev[j],prev[l],ring[j],col);surface(ring[j],prev[l],ring[l],col);
  }
  memcpy(prev,ring,sizeof prev);
 }
 // The muzzle aims at the player's eyes, independently of world heading.
 V gaze=norm(eye-modelTile-head+r*(.042f*sin1(1.72f*T)));
 axisX=norm(cross(up,gaze));axisY=gaze;axisZ=cross(gaze,axisX);
 auto ball=[&](V p,V sz,U col){oval(p,sz*k,rgb(col),10);};
 ball(head,{.045f,.058f,.035f},0x23b580);
 ball(head+gaze*(k*.029f)-axisZ*(k*.013f),{.039f,.042f,.02f},0xffdb84);
 ball(head+gaze*(k*.032f),{.04f,.041f,.022f},0x4dd39c);
 for(int j=-1;j<=1;j+=2){
  V e=head+(axisX*(j*.031f)+axisZ*.015f+gaze*.025f)*k;
  ball(e,{.014f,.014f,.014f},0xfdb640);
  ball(e+gaze*(k*.008f),{.008f,.01f,.012f},0x101f25);
  ball(e+(gaze*.016f+axisZ*.005f+axisX*.003f)*k,{.003f,.003f,.003f},0xfaffff);
  ball(head+(gaze*.069f+axisX*(j*.013f)+axisZ*.007f)*k,{.003f,.003f,.002f},0x16443d);
 }
 float flick=sm(.53f,.89f,sin1(2.48f*T));
 if(flick>.01f){
  V start=head+(gaze*.068f-axisZ*.012f)*k;
  V mid=start+(gaze*.024f-axisZ*(.053f+.009f*sin1(38*T)))*(k*flick);
  V red=rgb(0xfd4251);
  rod(start,mid,.0035f*k,.0025f*k,red,5);
  for(int j=-1;j<=1;j+=2)rod(mid,mid+(axisX*(j*.011f)-axisZ*.019f)*(k*flick),.0025f*k,0,red);
 }
}
