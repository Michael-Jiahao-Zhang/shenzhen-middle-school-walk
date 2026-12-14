import * as T from 'three'
const {sin,cos,PI,asin,acos,hypot,atan2,max,min}=Math,turn=2*PI
const clamp=(x,m=0,n=1)=>min(n,max(m,x))
const V=(...x)=>new T.Vector3(...x)
const Q=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const mat=(p,q)=>new T.Matrix4().makeRotationFromQuaternion(q).setPosition(p)
export function locate(a,sec){
 if(!a.route)return [a.x,a.y,a.z,a.yaw]
 let [x,z,heading,r,l]=a.route
 let d=(a.start+sec*a.speed)%(2*(l+r*PI))
 let y=a.y
 if(a.profile){
  let H=a.profile,u=d*H.length/(2*(l+r*PI)),i=Math.floor(u)
  y=(H[i]+(H[(i+1)%H.length]-H[i])*(u-i))*.001
 }
 const opposite=d>=l+r*PI
 if(opposite)d-=l+r*PI
 const A=opposite?-1:1,theta=max(0,d-l)/r
 const u=A*(r+a.offset)*cos(theta),v=A*((d<=l?d:l+(r+a.offset)*sin(theta))-l/2)
 return [x+u*cos(heading)+v*sin(heading),y,z+v*cos(heading)-u*sin(heading),heading-theta+(opposite?PI:0)]
}
// The ankle moves back at the ground speed while planted. Two-link inverse
// kinematics keeps the trailing knee flexed as the sole leaves the ground.
export function pose(a,sec){
 const t=sec,run=a.role==='run',move=!!a.route,read=a.role==='read'
 const speed=move?a.speed/a.size:0
 const Hz=run?1.44+.068*(speed-2.6):.96+.18*(speed-1.19)
 const phase=move?(t*Hz+a.phase)%1:0,cy=phase*turn
 const idle=sin(1.63*t+a.phase*turn),sway=move?sin(cy):.18*idle
 const rise=move?(run?.025:.016)+(run?.037:.022)*(-cos(cy*2)):.048+.0015*idle
 const base=V(sway*.018,rise+(run?.003:0),0)
 const result={}
 function part(k,piv,q,to){const off=piv.clone().applyQuaternion(q);result[k]=mat(to.clone().sub(off),q)}
 const bend=run?.175:read?.068:.018
 const b=Q(bend+.007*idle,move?.109*cos(cy):.061*idle,-.025*sway)
 const pelvis=V(0,.917,0)
 part('body',pelvis,b,pelvis.clone().add(base))
 const neck=V(0,1.51,0)
 const gaze=(read?.036:move?.12:.21)*sin(t*.87+a.phase*turn)+a.gaze
 part('head',neck,Q((read?.54:.066)+.023*sin(t*2.3+a.phase*6),gaze,-.034*idle),neck.clone().applyMatrix4(result.body))
 for(const s of [-1,1]){
  let f=(phase+(s===1?.5:0))%1
  const duty=run?.365:.541,stride=speed/Hz
  let footZ=.054*s,up=0,ankle=0
  if(move){
   let shaft=clamp((f-duty)/(1-duty)),foot=sin(PI*shaft)
   let span=stride*duty
   if(f<duty)footZ=span*(.5-f/duty)
   else footZ=-span*.5+span*shaft*shaft*(3-2*shaft)-foot*(run?.28:.087)*cos(PI*shaft)
   up=(run?.296:.092)*foot*(1+.35*cos(PI*shaft))
   ankle=(run?.89:.43)*foot*cos(shaft*PI*.71)
  }
  let L=.441,l=.436
  const hip=V(.094*s,.917,0),root=hip.clone().add(base)
  let dy=root.y-.093-up
  let r=clamp(hypot(footZ,dy),.12,L+l-.0004)
  const stretch=hypot(footZ,dy)/r
  const angle=atan2(footZ,dy)
  const thigh=-angle-acos(clamp((L*L+r*r-l*l)/(2*L*r),-1,1))
  const lower=-angle+acos(clamp((l*l+r*r-L*L)/(2*l*r),-1,1))
  const knee=root.clone().add(V(0,-L*cos(thigh)*stretch,-L*sin(thigh)*stretch))
  const foot=knee.clone().add(V(0,-l*cos(lower)*stretch,-l*sin(lower)*stretch))
  part('thigh'+s,hip,Q(thigh),root)
  part('shin'+s,V(.094*s,.476,0),Q(lower),knee)
  part('shoe'+s,V(.094*s,.093,0),Q(ankle,.067*s),foot)
  const sh=V(a.sx*.211*s,1.369,0),el=sh.clone();el.y=1.079
  const handBook=s<0&&a.book
  let swing=(move?(run?.68:.365)*cos(f*turn):.052*idle)
  let gesture=!move&&s>0&&a.role==='talk'?.5+.5*Math.sin(t*2.1+a.phase*9):0
  const upper=read?-.22:handBook?-.061:run?.45+swing:.068+swing-.228*gesture
  const fore=read?-1.74:handBook?-.04:run?upper-1.36:upper-.205-.8*gesture-(move?.11*(1-cos(f*turn)):0)
  const q=Q(upper,0,s*((read?.086:.123)+.024*sway)),shoulder=sh.clone().applyMatrix4(result.body)
  const elbow=shoulder.clone().add(V(0,-.29,0).applyQuaternion(q))
  part('upper'+s,sh,q,shoulder)
  part('lower'+s,el,Q(fore,read?-s*.057:-s*gesture*.43,-s*.068),elbow)
 }
 return result
}
