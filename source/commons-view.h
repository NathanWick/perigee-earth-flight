// 0 structure, 1 rails, 2 furniture, 3 foliage, 4 facade trim, 5 skyline.
// Static geometry shares the village batch. No work per distant resident.
namespace commons {
void drawMember(const framewood::Timber &q){
  if(q.lost())return;
  float r=radius(q);
  float d2=dot(eye-q.center,eye-q.center);
  float limit=shadowPass?57:ranges[q.style];
  if(d2>sq(limit+r)||!visible(q.center,r))return;
  float d=root(d2);
  space(q.center,0,1,d);
  V col=rgb(q.tint);
  if(q.style==3){
   oval(q.center,{q.w,q.t,q.length*.5f},col,d<40?7:5);
  }else if(!q.t){
   // Close the circular dials and the ends of the rail posts.
   int sides=q.w>1?24:d<33?7:4;
   rod(q.a,q.b,q.w,q.w,col,sides);
   if(q.w>1||d<38){
    V p=dot(eye-q.center,q.axis)>0?q.b:q.a;
    V previous=p+q.side*q.w;
    for(int j=1;j<=sides;j++){
     float angle=TAU*j/sides;
     V end=p+(q.side*cos1(angle)+q.normal*sin1(angle))*q.w;
     surface(p,previous,end,col);previous=end;
    }
   }
  }else{
   V u=q.side*q.w,v=q.normal*q.t,l=q.axis*(.5f*q.length);
   auto faceAt=[&](V n,V a,V b){
    V p=q.center+n;
    if(!shadowPass&&dot(eye-p,n)<-guard*root(dot(n,n)))return;
    surface(p-a-b,p+a-b,p+a+b,col);surface(p+a+b,p-a+b,p-a-b,col);
   };
   for(int s=-1;s<=1;s+=2){
    faceAt(u*s,v,l*s);faceAt(v*s,l,u*s);faceAt(l*s,u,v*s);
   }
  }
}
void moving(){
 if(!ready||!nMovable||distance2(X,Y,1)>225)return;
 float saved=fade;
 for(int i=0;i<nMovable;i++){
  auto &q=parts[movable[i]];
  if(dot(q.center-eye,q.center-eye)<sq(45))drawMember(q);
 }
 fade=saved;
}
void draw(){
 if(!ready||h>2200)return;
 bool inRange=false;
 for(int i=0;i<nSites;i++)if(distance2(X,Y,i)<2350){inRange=true;break;}
 if(!inRange)return;
 float saved=fade;
 int k=0;

 for(int i=0;i<size&&count<CAP-125000;i++){
  if(i%batch==0){
   const auto &b=bounds[i/batch];
   V to=eye-b.center;
   if(dot(to,to)>sq(b.radius+(shadowPass?57:b.distance))||!visible(b.center,b.radius)){
    i+=batch-1;continue;
   }
  }
  while(k<buildings&&i>=blocks[k].end)k++;
  auto &q=parts[i];
  if(q.style==Moving)continue;
  if(k<buildings&&i>=blocks[k].begin){
   // Re-evaluate on entry even when the first batch was culled.
   V delta=blocks[k].center-eye;
   bool near=dot(delta,delta)<sq(114);
   if((q.style==Wall&&!near)||(q.style==Proxy&&near))continue;
  }
  drawMember(q);

 }
 fade=saved;
}
}
