// Adapter for the ecology profile table. Invoked at world mount, before
// territories are seeded. A slot retains the same rig, IDs and save format.
namespace lives {
constexpr int roster=sizeof(all)/sizeof(*all);
float dash[roster];
API(contentAnimal) int configure(int t,int low,int high,float radius,float scale,int diet,int cycle,int response,int hostile,float speed){
 if(t<0||t>=roster||low<1||high<low||high>48||!(radius>=1&&radius<=24)||
    !(scale>0&&scale<=4)||diet<0||diet>7||cycle<0||cycle>3||
    response<0||response>2||!(speed>=.1f&&speed<=30))return 0;
 Profile& p=all[t];
 p.lo=low;p.hi=high;p.radius=radius;p.scale=scale;
 // Another diet eats what that diet finds. The kind's own menu fits only its own.
 if(p.food!=diet){p.food=Diet(diet);p.menu=diet==graze||diet==browse||diet==forage?15:0;}
 p.active=Active(cycle);p.response=Response(response);p.territorial=hostile!=0;
 dash[t]=speed;
 return 1;
}
}
