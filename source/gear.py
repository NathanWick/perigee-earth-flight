# Telescoping main undercarriage and nose skid. The pad soles are z = -1.8.
def landing_gear():
 before=set(s.objects)
 for k in (-1,0,1):
  x=2.52*k
  y=-2.2 if k else 2.65
  box((x,y,-1.73),(.79,1.42,.14),D,.053)
  box((x,y,-1.62),(.67,1.27,.11),L,.04)
  box((x,y,-1.53),(.5,.67,.19),G,.06)
  box((x,y,-1.42),(.36,.54,.12),O)
  for slope,span,h,m in [(1,.44,.47,W),(.65,.3,.74,L),(0,.24,1.05,G)]:
   angle=-.44*k
   box((x-.46*k*slope,y,-1.4+slope), (span,.44,h),m,.032,(0,angle,0))
  box((x-.34*k,y,-.69),(.465,.46,.145),O,.012,(0,-.44*k,0))
  box((x-.26*k,y+.45,-.95),(.16,.17,1.34),G,.025,(-.8,-.48*k,0))
 for ob in set(s.objects)-before:ob['gear']=1
landing_gear()
