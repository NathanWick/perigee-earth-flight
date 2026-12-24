// Farm hens and the cock. `coat` 3 is the cock. walk and peck run from 0 to 1.
// Included by farmland-view.h, before the wild animals, so avian.h is not here.
void hen(float x,float y,float a,float walk,float peck,float phase,int coat,float d){
 float z=footing(x,y,terrainZ(x,y)+.6f);
 LocalRig rig;space({x,y,z},a,coat==3?.92f:.8f,d);
 constexpr U body[]={0xb5652c,0xf1e4cc,0x5b4636,0x8c2f1c},wing[]={0x8f4a20,0xd9c7a8,0x3d3029,0x1f4a45};
 V c=rgb(body[coat]),w=rgb(wing[coat]),red=rgb(0xd8352a),gold=rgb(0xe7a63a);
 bool near=d<20;float bob=.012f*sin1(phase*2)*walk,tilt=.12f*peck;
 for(int j=-1;j<=1;j+=2){
  float s=sin1(phase+(j>0?PI:0))*walk;V hip=pos(-.01f,.055f*j,.19f+bob),foot=pos(.01f+.075f*s,.055f*j,.015f+.05f*mx(0,cos1(phase+(j>0?PI:0)))*walk);
  rod(hip,foot,.012f,.009f,gold,4);if(near)rod(foot,foot+axisX*.06f,.009f,.004f,gold,3);
 }
 oval(pos(0,0,.29f+bob),{.17f,.115f,.125f},c,near?7:5);
 oval(pos(.1f,0,.31f+bob-tilt*.4f),{.09f,.085f,.1f},c,5);
 for(int j=-1;j<=1;j+=2)oval(pos(-.03f,.095f*j,.3f+bob),{.125f,.035f,.08f},w,5);
 for(int j=-1;j<=1;j++){V t=pos(-.13f,.02f*j,.33f+bob),e=pos(-.27f-(coat==3?.06f:0),.05f*j,.5f+bob);surface(t-axisZ*.05f,t+axisZ*.06f,e,w*(j?1:.8f));surface(t+axisZ*.06f,t-axisZ*.05f,e-axisX*.06f,w*.9f);}
 V neck=pos(.13f,0,.35f+bob),head=pos(.21f+.09f*peck,0,.49f+bob-.41f*peck);
 rod(neck,head,.06f,.038f,c*1.06f,6);oval(head,{.045f,.038f,.045f},c*1.08f,5);
 rod(head+axisX*.03f,head+axisX*(.085f*(1-.5f*peck))-axisZ*(.012f+.05f*peck),.016f,.003f,gold,4);
 oval(head+axisZ*.05f,{.04f,.01f,.03f},red,4);oval(head+axisX*.025f-axisZ*.045f,{.014f,.012f,.025f},red,4);
 if(near)for(int j=-1;j<=1;j+=2)oval(head+axisX*.022f+axisY*(.034f*j)+axisZ*.01f,{.008f,.006f,.008f},rgb(0x120d0a),4);
}
