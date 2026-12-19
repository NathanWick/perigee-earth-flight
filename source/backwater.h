// A river has an inlet and an outlet. Only use a backwater stage if a
// real obstacle cuts off the lowest route to the downstream boundary.
// Pools, ocean and streams without measurable fall keep their tidal level.
void backwater(int size){
 float low=-dry,high=dry;
 bool wall=false;
 for(int q=0;q<size;q++)for(int j=0;j<64;j++){
  int i=queue[q]*64+j;auto &n=cells[i];
  if(n.depth<=.001f)continue;
  if(n.bed>=n.z-.001f)wall=true;
  for(int k=0;k<4;k++)if(neighbour(i,k)<0){
   low=mn(low,n.z);high=mx(high,n.z);break;
  }
 }
 if(!wall||high-low<.145f)return;
 // A second priority flood, this time from downstream and dry escape
 // saddles only. Save the first pass for unconstrained surface drainage.
 static float original[N*64];
 len=0;
 for(int q=0;q<size;q++)for(int j=0;j<64;j++){
  int i=queue[q]*64+j;auto &n=cells[i];
  original[i]=n.spill;n.spill=-dry;n.slot=0;
  if(n.depth>.001f&&n.z>low+(high-low)*.28f)continue;
  for(int a=0;a<4;a++)if(neighbour(i,a)<0){
   n.spill=n.bed;put(i,false);break;
  }
 }
 while(len){
  int i=pop(false);
  for(int j=0;j<4;j++){
   int a=neighbour(i,j);
   if(a<0||cells[a].slot)continue;
   cells[a].spill=mx(cells[a].bed,cells[i].spill);put(a,false);
  }
 }
 // Cap the stage at the actual inlet. An opening through or around
 // the dam immediately gives the next solve a lower saddle.
 float inlet=mn(high,low+1.5f);
 for(int q=0;q<size;q++)for(int j=0;j<64;j++){
  int i=queue[q]*64+j;auto &n=cells[i];
  if(n.depth>.001f&&n.bed<n.z-.001f)
   n.head=mx(n.z,mn(inlet,n.spill));
  n.spill=original[i];n.slot=0;
 }
}
