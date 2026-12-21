// In the local frame of migration::wings. Fold against the ribcage when
// perched. Fingered primaries flex behind the wrist on the downstroke.
bool close=d<19*bonds::detail()&&!crowdLOD,raptor=type==10;
V chalk=rgb(0xfff3d8),gold=rgb(0xf6aa23),ink=anatomy::ink;
if(butterfly){
 anatomy::butterfly(type,k,foldBody?1:flap,close,type==23?rgb(0xff7011):rgb(0xffc451),type==23?ink:rgb(0x843529));
 return;
}
if(!raptor&&!parrot)c=rgb(0x263d48);
anatomy::Expression expression(signature,type);
float length=raptor?.516f:parrot?.424f:.34f;
if(d<76*bonds::detail()){
 oval(p,{length,.171f,.182f},c,close?9:5);
 float peck=resting*feeding*sm(-.45f,.82f,sin1(8.3f*T+expression.breath));
 V head=pos(length*(.75f+.28f*peck),.013f*expression.breath,.123f+.017f*flap+.012f*expression.breath-.214f*peck);
 oval(head,{.183f,.164f,.175f},raptor?chalk:c,close?9:5);
 V bill=head+axisX*.126f;
 V end=bill+axisX*(raptor?.159f:.123f)-axisZ*.023f;
 rod(bill,end,.078f*k,.037f*k,parrot?chalk:gold,6);
 if(parrot||raptor)rod(end,end-axisZ*.094f-axisX*.032f,k*.042f,0,parrot?ink:gold,5);
 for(int j=-1;j<=1;j+=2){
  V mask=head+axisX*.071f+axisY*(j*.116f);
  if(parrot)oval(mask,{.092f,.045f,.098f},chalk,6);
  anatomy::eye(mask+axisY*(j*(parrot?.039f:.024f))+axisZ*.031f,j,.043f,raptor?gold:rgb(0x40556f),close,expression.blink);
  if(close){
   if(raptor)rod(mask+axisZ*.086f,mask+axisZ*.061f+axisX*.086f,.023f*k,.012f*k,chalk);
   if(parrot)for(int i=0;i<3;i++){
    V mark=mask+axisY*(j*.042f)-axisZ*(i*.021f);
    rod(mark,mark-axisX*.079f-axisY*(j*.029f),.006f*k,.004f*k,c,4);
   }
   if(!parrot&&!raptor)for(int i=0;i<7;i++)oval(pos(-.223f+.068f*i,.149f*j,.081f*sin1(4*i)),{.014f,.015f,.017f},chalk,4);
   V foot=pos(-.207f,j*.069f,-.193f);
   rod(pos(-.076f,j*.082f,-.119f),foot,k*.029f,.016f*k,gold);
   rod(foot,foot+axisX*.078f-axisZ*.015f,.018f*k,0,ink,5);
  }
 }
 for(int i=-2;i<=2;i++){
  V end=pos(parrot?-1.14f+.143f*ab(i):raptor?-.851f:-.57f,.093f*i,(parrot?-.276f:-.062f)+.038f*expression.breath-.053f*flap);
  anatomy::feather(pos(-.182f,0,0),end,axisY*.115f,raptor?chalk:parrot&&i%2?rgb(0x1c6fe4):c);
 }
}
for(int j=-1;j<=1;j+=2){
 float fold=mx(foldBody,resting),span=(raptor?1.46f:parrot?1.07f:.889f)*(1-.18f*sq(flap));
 V root=pos(.235f,0,.046f),back=pos(-.367f,0,0);
 V elbow=mix(pos(.107f,j*span*.48f,.104f+.33f*flap),pos(.084f,j*.162f,.082f),fold);
 V wrist=mix(pos(-.123f,j*span*.755f,.08f+.591f*flap),pos(-.222f,j*.179f,.061f),fold);
 V tip=mix(pos(-.242f,j*span,flap*.796f),pos(-.62f,j*.112f,-.036f),fold);
 V edge=mix(back,wrist,.54f)-axisX*.168f;
 V primary=parrot?rgb(0x175dda):raptor?rgb(0x241c22):ink;
 anatomy::vane(root,back,elbow,c);
 anatomy::vane(elbow,back,edge,parrot?gold:c);
 anatomy::vane(elbow,wrist,edge,parrot?gold:c);
 anatomy::vane(edge,wrist,tip,primary);
 if(d<63*bonds::detail())for(int i=0;i<8;i++){
  float u=i/8.f;
  V quill=mix(wrist,edge,u),point=mix(tip,back,u)-axisX*((.216f+.088f*sin1(u*PI))*(1-fold));
  point=point+axisZ*(.046f*sin1(u*PI+flap*2));
  anatomy::feather(quill,point,(tip-back)*.092f,i%2?primary*1.19f:primary);
 }
}
