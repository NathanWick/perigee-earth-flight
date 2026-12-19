// Pinecrest Zoo. Each 15 m pavilion has four doors and an outdoor
// viewing gallery on top. Both levels link to the neighbouring houses.
namespace sanctuary {
using namespace lodge;
constexpr int houses=56;
int first[houses+1],last;
int cx(int i){return 220+20*(i%7);}
int cy(int i){return -70+20*(i/7);}
int accent(int i){
 constexpr int color[]={Copper,Brick,Oak,Hedge,Slate,Brick,Copper};
 return color[i%7];
}
bool open(){return last&&used>=last;}
void house(int i){
 int x=cx(i),y=cy(i),trim=accent(i);
 tile(x-7,y-7,9,15,15,Stone);
 tile(x-7,y-7,14,15,15,Oak);
 tile(x-5,y-5,14,11,11,(i==3||i==10||i==17||i==22||i==24||i==31||i==45||i==52)?Pool:i==2||i==4?Lime:Turf);
 // Timber cross inlays lead from every entrance to the next bridge.
 for(int s=-7;s<=7;s++){
  set(x+s,y,9,Oak);set(x,y+s,9,Oak);
 }
 for(int side=-1;side<=1;side+=2){
  for(int a=-7;a<=7;a++){
   for(int edge=0;edge<2;edge++){
    int u=x+(edge?side*7:a),v=y+(edge?a:side*7);
    if(ab(a)>=2){
     if(ab(a)==2||ab(a)>=6)post(u,v,10,4,ab(a)==7?Oak:Lime);
     else set(u,v,10,trim);
    }
    set(u,v,13,ab(a)==2?Light:trim);
    if(ab(a)>1)set(u,v,15,piece(Stone,1));
    u=x+(edge?side*5:a);v=y+(edge?a:side*5);
    if(ab(a)<5)set(u,v,15,piece(Lime,1));
    if(ab(a)==5){
     post(u,v,15,4,trim);set(u,v,19,Light);
    }
   }
  }
  for(int s=-1;s<=1;s+=2){
   int u=x+side*6,v=y+s*6;
   post(u,v,natural(u,v),9-natural(u,v),Stone);
   post(x+side*3,y+s*3,10,1,Oak);
   set(x+side*3,y+s*3,11,side==s?Hedge:Light);
   // Fitted bench seats in opposite corners, clear of the cross path.
   tile(x+side*4-1,y+s*5,10,3,1,piece(Oak,2));
  }
 }
 // Build both timber bridge decks, each span exactly once.
 if(i%7!=6)for(int z=9;z<=14;z+=5)tile(x+8,y-1,z,5,3,z==9?Stone:Oak);
 if(i<49)for(int z=9;z<=14;z+=5)tile(x-1,y+8,z,3,5,z==9?Stone:Oak);
 if(i<7){
  for(int j=0;j<5;j++)tile(x-1,y-12+j,10+j,3,1,Oak);
  tile(x-3,y-14,9,7,7,Stone);
  for(int j=0;j<6;j++)tile(x-1,y-20+j,4+j,3,1,Lime);
  // Block entrances below the gallery remain accessible beside the steps.
  for(int s=-1;s<=1;s+=2)lamp(x+s*3,y-12,10,3);
 }
}
API(seedPark) void seedPark(){
 if(open())return;
 for(int i=0;i<houses;i++){first[i]=used;house(i);}
 first[houses]=used;
 // Access road under the front flight of steps.
 tile(219,-85,9,123,3,Stone);
 for(int s=-1;s<=1;s+=2)lamp(280+5*s,-84,10,7);
 last=used;joinery::assemble(first[0],last);
 ++revision;stored=false;
}
}
