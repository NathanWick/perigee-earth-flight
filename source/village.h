// Authored floor plan. Compile into addressable posts, beams and boards.
namespace lodge {
enum {Air=0,Turf=1,Stone,Oak,Brick,Copper,Lime=9,Slate,Light,Hedge,Pane,Pool};
void set(int x,int y,int z,int m){change(x,y,z,m);}
void fill(int x,int y,int z,int w,int d,int h,int m){
 for(int i=x;i<x+w;i++)for(int j=y;j<y+d;j++)for(int k=z;k<z+h;k++)set(i,j,k,m);
}
void post(int x,int y,int z,int h,int m){fill(x,y,z,1,1,h,m);}
void tile(int x,int y,int z,int w,int d,int m){fill(x,y,z,w,d,1,m);}
void lamp(int x,int y,int z=0,int h=2){
 post(x,y,z,h,Slate);set(x,y,z+h,Light);set(x,y,z+h+1,Copper);
}
void planter(int x,int y,int z,int w){
 tile(x,y,z,w,1,Lime);tile(x,y,z+1,w,1,Hedge);
}
void sofa(int x,int y,int z,int w,int fabric){
 tile(x,y,z,w,2,fabric);tile(x,y+1,z+1,w,1,fabric);
 for(int i=0;i<w;i+=w-1)set(x+i,y,z+1,Oak);
}
void bed(int x,int y,int z){
 tile(x,y,z,4,4,Lime);tile(x,y,z,4,2,Copper);tile(x,y+3,z+1,4,1,Oak);
 for(int i=-1;i<=4;i+=5){set(x+i,y+3,z,Oak);set(x+i,y+3,z+1,Light);}
}
void fire(int x,int y,int z,int height){
 fill(x-2,y,z,5,1,height,Brick);
 fill(x-2,y-1,z,5,1,4,Stone);
 tile(x-1,y-1,z+1,3,1,Light);tile(x-1,y-1,z+2,3,1,Slate);
 tile(x-3,y-1,z+3,7,1,Oak);
}
void dining(int x,int y,int z,int n){
 for(int i=0;i<n;i++){
  tile(x+i,y,z,1,2,Oak);
  if(i%2==0){set(x+i,y-2,z,Brick);set(x+i,y+3,z,Brick);}
 }
 set(x+n/2,y,z+1,Light);
}
// Cut slate gables, warm soffits, ridge caps and inset timber trusses.
void gable(int x,int y,int w,int d,int base,int roof,int wall,int high){
 for(int k=-w-2;k<=w+2;k++){
  int a=ab(k),rise=(w+2-a)*high/(w+2),z=base+rise;
  if(a<=w){
   for(int t=0;t<=1;t++){
    int j=y+t*(d-1);
    post(x+k,j,base,z-base+1,wall);
    if(high>4&&a<w-1){
     post(x+k,j,base+1,z-base-1,a%4?Pane:Oak);
     if(z>base+2)set(x+k,j,z-1,Oak);
    }
   }
  }
  // The low edge of a rising course meets the previous course's top.
  // Preserve the occupied cells and edit coordinates of the old village.
  int outside=(w+1-a)*high/(w+2);
  int cap=a&&rise>outside?piece(roof,k<0?4:6):roof;
  tile(x+k,y-2,z,1,d+4,cap);
  if(a==0)tile(x+k,y-2,z+1,1,d+4,roof);
  set(x+k,y-2,z-1,Oak);set(x+k,y-3,z,cap);
  if(a%3==0)set(x+k,y-2,z-1,Light);
  if(a<=w+1)set(x+k,y-1,z-1,Oak);
  if(a<=w&&a%3==0)set(x+k,y-1,base-1,Oak);
 }
}
void wing(int s){
 int x=14*s,y=s<0?29:31;
 tile(x-6,y-3,0,13,23,Stone);
 tile(x-5,y,0,11,18,Oak);
 // Two habitable storeys with wraparound verandas.
 for(int level=0;level<2;level++){
  int z=1+level*5;
  for(int j=y;j<=y+17;j++)for(int a=-5;a<=5;a++){
   if(ab(a)!=5&&j!=y&&j!=y+17)continue;
   bool beam=(ab(a)==5?((j-y)%4==0||j==y+17):a%4==0);
   post(x+a,j,z,4,beam?Oak:Lime);
   if(!beam)post(x+a,j,z+1,3,Pane);
   if(ab(a)==5&&(j==y||j==y+17))post(x+a,j,z,5,Slate);
  }
  fill(x-1,y,z,3,1,4,Air);
  fill(x-s*5,y+5,z,1,4,4,Air);
  if(level==0)fill(x-1,y+17,z,3,1,3,Air);
  for(int a=-5;a<=5;a+=10){
   post(x+a,y-2,z,5,Oak);set(x+a,y-2,z,Lime);
   set(x+a,y-2,z+3,Light);
  }
  tile(x-6,y-2,z+4,13,21,level?Slate:Oak);
  tile(x-6,y-3,z+4,13,1,level?Slate:Lime);
  for(int j=y+1;j<y+17;j++)set(x+6*s,j,z+4,Lime);
 }
 tile(x-4,y-3,6,9,1,Pane);
 planter(x-5,y-3,1,3);planter(x+3,y-3,1,3);
 for(int a=-1;a<=1;a+=2){
  post(x+3*a,y-1,1,4,Lime);
  post(x+3*a,y-1,6,4,Oak);
  set(x+2*a,y-1,8,Light);
 }
 gable(x,y,5,18,10,Slate,Oak,5);
 if(s<0){sofa(x-2,y+6,1,5,Copper);tile(x-1,y+4,1,3,1,Oak);fire(x,y+16,1,14);}
 else{dining(x-3,y+5,1,7);tile(x-4,y+14,1,9,2,Lime);tile(x+2,y+12,1,2,2,Slate);}
 bed(x-2,y+10,6);sofa(x-2,y+4,6,5,Brick);
 // Direct stairs from the rear of each wing to the second storey.
 for(int j=0;j<5;j++){
  int i=x+3*s;
  fill(i-(s<0),y+8+j,1,2,1,j+1,Oak);
  if(j>=2)tile(i-(s<0),y+8+j,5,2,1,j==4?Oak:Air);
 }
 int chimney=x+4*s;
 fill(chimney,y+13,10,2,2,6,Brick);tile(chimney-1,y+12,16,4,4,Slate);
 tile(chimney,y+13,17,2,2,Stone);
}
void hall(){
 tile(-8,31,0,17,20,Oak);tile(-3,31,0,7,20,Lime);
 for(int j=31;j<=50;j+=19){
  fill(-8,j,1,17,1,11,Lime);
  fill(-3,j,1,7,1,6,Air);
  for(int k=-7;k<=7;k++){
   post(k,j,7,5,k%3==0?Oak:Pane);
   if(ab(k)>4&&ab(k)<8)post(k,j,2,4,Pane);
  }
  for(int s=-1;s<=1;s+=2){
   post(s*4,j-1,1,11,Oak);post(s*8,j-1,1,12,Slate);
   post(s*5,j-1,1,5,Stone);set(s*4,j-1,1,Lime);
  }
  tile(-8,j-1,6,17,1,Oak);tile(-8,j-1,11,17,1,Oak);
 }
 // Deep four-column entry, central double-height opening to the north trail.
 for(int s=-1;s<=1;s+=2){
  for(int y=26;y<=29;y+=3){
   post(4*s,y,1,6,Oak);post(4*s,y,1,2,Stone);
   set(4*s,y,5,Lime);set(3*s,y,5,Oak);
  }
  tile(4*s-1,26,6,3,5,Oak);
  lamp(s*6,24,0,2);
  // The long gallery joins both bedroom wings.
  tile(s>0?4:-9,32,5,6,18,Oak);
  for(int y=32;y<49;y++)set(s*4,y,6,y%4?Pane:Oak);
  for(int z=1;z<=4;z++){
   int x=s>0?5:-7;
   fill(x,32+z,1,3,1,z,Oak);
   tile(x,32+z,5,3,1,Air);
  }
  for(int y=36;y<=48;y+=6){
   post(s*8,y,1,11,Oak);set(s*7,y,9,Light);
   tile(-8,y,11,17,1,Oak);
  }
  // Low benches recessed into the gallery.
  tile(s*3,39,1,1,5,Oak);
 }
 tile(-5,25,6,11,6,Slate);tile(-5,25,5,11,1,Lime);
 tile(-3,26,5,7,1,Oak);
 for(int i=-2;i<=2;i+=2)set(i,26,4,Light);
 tile(-5,25,7,11,1,Pane);
 for(int k=-5;k<=5;k+=10)set(k,25,7,Copper);
 tile(-6,30,6,13,1,Oak);
 for(int j=0;j<3;j++){
  tile(-4-j,23+j,0,9+2*j,1,Lime);
  for(int s=-1;s<=1;s+=2)set((4+j)*s,23+j,0,Copper);
 }
 tile(-6,26,0,13,5,Stone);tile(-3,26,0,7,5,Lime);
 tile(-3,31,0,7,1,Lime);
 gable(0,31,8,20,12,Slate,Oak,7);
 // Timber roof supports, roof lights and a hanging lantern ring.
 for(int y=33;y<51;y+=5){
  tile(-8,y,12,17,1,Oak);
  for(int x=-7;x<=7;x++)set(x,y,17-int(ab(x)*.7f),Oak);
 }
 post(0,41,8,11,Slate);
 for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){
  if(i*i+j*j<4||i*i+j*j>6)continue;
  set(i,41+j,8,Oak);set(i,41+j,7,Light);
 }
 tile(-2,41,8,5,1,Oak);tile(0,39,8,1,5,Oak);
 post(0,41,6,2,Light);
 // Inlaid compass rose and runners beneath the chandelier.
 for(int x=-2;x<=2;x++)for(int y=32;y<50;y++){
  int a=ab(x),b=ab(y-41);
  int mat=a==2?Slate:Brick;
  if(a+b==2||b==5)mat=Lime;
  if(!a&&b<4||!b)mat=Copper;
  set(x,y,0,mat);
 }
 set(0,41,0,Light);
 for(int s=-1;s<=1;s+=2){
  for(int y=32;y<50;y+=4){
   set(3*s,y,0,Copper);set(4*s,y,5,Lime);
  }
  for(int y=39;y<=43;y++)set(3*s,y,1,Oak);
  tile(s>0?5:-7,32,0,3,1,Slate);
  for(int j=0;j<4;j++)set(6*s,33+j,j+1,Lime);
  for(int j=0;j<2;j++)post(4*s,38+j*7,1,4,Oak);
  for(int j=0;j<2;j++)set(4*s,38+j*7,3,Light);
 }
 // Front crest.
 for(int i=-2;i<=2;i++)for(int k=-2;k<=2;k++){
  int d=ab(i)+ab(k);
  if(d<=2)set(i,30,14+k,d==2?Slate:d==1?Copper:Light);
 }
 // Inner walls enclosing the short connectors between the wings.
 for(int s=-1;s<=1;s+=2){
  fill(8*s,32,1,1,18,4,Lime);fill(8*s,32,6,1,18,6,Oak);
  for(int z=1;z<=6;z+=5)fill(8*s,s<0?34:36,z,1,4,4,Air);
  for(int j=39;j<49;j+=3){post(8*s,j,2,3,Pane);post(8*s,j,7,4,Pane);}
 }
}
void cottage(int x,int y,int wall,int roof){
 tile(x-5,y-2,0,11,12,Stone);tile(x-4,y,0,9,9,Oak);
 for(int a=-4;a<=4;a++)for(int j=0;j<9;j++){
  if(ab(a)!=4&&j!=0&&j!=8)continue;
  bool corner=ab(a)==4&&(j==0||j==8);
  post(x+a,y+j,1,4,corner?Oak:wall);
  if((ab(a)==4?(j==2||j==3||j==5||j==6):(ab(a)==2||ab(a)==3)))post(x+a,y+j,2,2,Pane);
 }
 fill(x-1,y,1,3,1,3,Air);
 for(int s=-1;s<=1;s+=2){
  post(x+4*s,y-2,1,4,Oak);planter(x+3*s-1,y-2,1,2);
  set(x+2*s,y-1,4,Light);
 }
 gable(x,y,4,9,5,roof,wall,4);
 tile(x-5,y-2,4,11,1,Oak);
 fill(x+2,y+5,5,2,2,5,Brick);tile(x+2,y+5,10,2,2,Slate);
 bed(x-2,y+3,1);tile(x-3,y+1,1,2,1,Oak);set(x,y+4,5,Light);
}
void stall(int x,int y,int color){
 tile(x-3,y,0,7,5,Oak);
 for(int i=-3;i<=3;i++){
  tile(x+i,y-1,4,1,7,i%2?Lime:color);
  set(x+i,y-1,3,i%2?Lime:color);
  if(ab(i)==3){post(x+i,y,1,3,Oak);post(x+i,y+4,1,3,Oak);}
 }
 tile(x-2,y+4,1,5,1,Oak);tile(x-3,y,1,7,1,Stone);
 for(int j=0;j<5;j++){
  set(x-2+j,y+4,2,x<0?(x<-10?j+1:9+j):(x<10?14-j:5-j));
  set(x-2+j,y,2,j+1);
 }
 set(x,y+2,3,Light);
}
void gardens(){
 // Pools with patterned coping and ornamental rows of topiary.
 for(int s=-1;s<=1;s+=2){
  int i=s>0?5:-11;
  tile(i,13,-1,7,9,Lime);
  tile(i+1,14,-1,5,7,Pool);
  for(int j=14;j<=20;j+=3)set(8*s,j,-1,Copper);
  for(int j=6;j<=22;j+=8){
   int k=s*4;
   set(k,j,0,Stone);set(k,j,1,Light);
   if(j!=6)set(k,j,2,Slate);
   for(int t=1;t<5;t++){set(k,j+t,0,Hedge);if(t==2)set(k,j+t,1,Hedge);}
  }
  for(int j=9;j<22;j++){
   set(s*3,j,-1,j%4?Stone:Copper);
   set(s*13,j,0,Hedge);
  }
  for(int j=11;j<=19;j+=8){
   int k=s*15;
   post(k,j,0,4,Oak);
   fill(k-1,j-1,4,3,3,3,Hedge);set(k,j,7,Hedge);
  }
  tile(s>0?4:-30,3,-1,27,3,Stone);
  tile(s>0?18:-31,20,-1,14,3,Stone);
  tile(s>0?22:-25,2,-1,4,54,Stone);
  for(int j=9;j<53;j+=12)lamp(21*s,j);
 }
}
void town(){
 wing(-1);wing(1);hall();gardens();
 // Twin lanes of chalets, with separate finishes.
 for(int s=-1;s<=1;s+=2){
  for(int j=0;j<3;j++){
   int x=s*(33+3*(j%2)),y=10+j*18;
   cottage(x,y,j==1?Brick:s>0?Lime:Oak,j==1?Slate:s>0?Brick:Copper);
   tile(x-1,y-6,-1,3,4,Stone);
   tile(s>0?26:x,y-6,-1,ab(x)-25,3,Stone);
   lamp(x-5*s,y-4);
  }
 }
 // Market green south of spawn, with an artisan's pavilion and clock tower.
 tile(-24,-9,-1,49,4,Stone);
 for(int s=-1;s<=1;s+=2){
  tile(s>0?22:-25,-10,-1,4,12,Stone);
  tile(s>0?7:-9,-32,-1,3,12,Stone);
  tile(s>0?7:-22,-41,-1,16,3,Stone);
  tile(s>0?7:-9,-39,-1,3,7,Stone);
  for(int j=-35;j<-20;j+=6)lamp(s*10,j);
  tile(s>0?25:-37,-22,-1,13,3,Stone);
  tile(s>0?25:-27,-19,-1,3,12,Stone);
 }
 for(int x=-18;x<=18;x+=12)stall(x,-19,x<0?Brick:Copper);
 tile(-20,-13,-1,41,3,Oak);
 for(int i=-4;i<=4;i++)for(int j=-4;j<=4;j++){
  int r=i*i+j*j;if(r<=18)set(i,j-27,0,r>10?Lime:Pool);
 }
 post(0,-27,1,4,Stone);set(0,-27,5,Light);tile(-1,-28,3,3,3,Pool);
 for(int s=-1;s<=1;s+=2){
  cottage(s*21,-37,Brick,Slate);
  cottage(s*35,-17,Oak,Brick);
  lamp(s*12,-9);
 }
 int y=-44;
 tile(-5,y-4,0,11,10,Stone);
 for(int k=-3;k<=3;k+=6)for(int j=-2;j<=2;j+=4)post(k,y+j,1,13,Oak);
 for(int i=0;i<3;i++)tile(-4,y-3,5+i*4,9,7,Slate);
 fill(-2,y-1,7,5,3,5,Lime);
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)if(i*i+j*j<=1)set(i,y+2,9+j,Light);
 set(0,y+2,9,Slate);set(0,y+2,10,Slate);set(1,y+2,9,Slate);
 for(int i=4;i>=0;i--)tile(-i,y-i,18-i,2*i+1,2*i+1,Copper);
 post(0,y,19,2,Light);
}
}
API(seedVillage) void seedVillage(){if(joinery::townEnd)return;int begin=used;lodge::town();joinery::assemble(begin,used);joinery::townEnd=joinery::total;}
