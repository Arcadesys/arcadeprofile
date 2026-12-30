// The crash: a few simulated seconds of an elastic driver, a loose kart and everything they hit. Node or browser, no dependencies. The step uses only + - * / sqrt, so results are bit-identical in every JS engine.
// Axes: x right, y up, z forward (metres, s). Karter = 14 XPBD points; kart = rigid box + 4 wheels that come off; world = tilted plane + yawed boxes that may move.
(function(root){'use strict';
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const sq=Math.sqrt,mn=Math.min,mx=Math.max,ab=Math.abs;
const CFG={hz:480,g:38,S:.76,        // S = karter size x KART
 fwd:.62,pop:[9,.05,2.5],into:[4,.15],  // forward speed kept; pop up = base + k*closing + random; speed into the thing that was hit
 stick:{limb:3.3e-4,neck:2.4e-4,torso:7.5e-5,tail:9e-4},lo:.45,hi:1.8,damp:4,
 kc:9e-5,sq:.55,cd:2.5,mu:.28,          // contact compliance, deepest squash (share of radius), contact damping, friction
 seat:.085,                           // the seat holds hips and feet this long while the rest stretches away
 hop:[7,5.5,2.2],     // while there is flight left, a landing throws the driver up at least this fast: base, plus this much for each second left, up to so many
 rebound:.6,                // the driver is rubber: a hard landing throws the whole body back at this share of its speed
 vmax:75};
const NAME=['head','chest','bottom','shoulder','shoulder','elbow','elbow','hand','hand','knee','knee','foot','foot','tail'];
const WORTH=[1.5,1.2,1.35,.8,.8,.6,.6,.45,.45,.6,.6,.45,.45,.5];
const POSE=[[0,1.17,0],[0,.55,0],[0,0,0],[-.27,.56,0],[.27,.56,0],[-.56,.5,.1],[.56,.5,.1],[-.8,.55,.3],[.8,.55,.3],[-.18,-.2,.42],[.18,-.2,.42],[-.2,-.62,.5],[.2,-.62,.5],[0,.35,-.75]];
const RAD=[.5,.29,.29,.16,.16,.16,.16,.19,.19,.17,.17,.2,.2,.2],MASS=[1,1.1,1.1,.45,.45,.3,.3,.25,.25,.35,.35,.3,.3,.2],N=14;
const ST=[[0,1,'neck'],[1,2,'torso'],[1,3,'torso'],[1,4,'torso'],[3,4,'torso'],[2,3,'torso'],[2,4,'torso'],[0,3,'neck'],[0,4,'neck'],[3,5,'limb'],[4,6,'limb'],[5,7,'limb'],[6,8,'limb'],[2,9,'limb'],[2,10,'limb'],[9,11,'limb'],[10,12,'limb'],[2,13,'tail']];
const APART=[[9,10,.28],[11,12,.26],[11,2,.45],[12,2,.45],[7,1,.36],[8,1,.36],[9,1,.45],[10,1,.45],[5,0,.5],[6,0,.5],[7,0,.5],[8,0,.5],[0,2,.7]];
const HX=.62,HY=.24,HZ=1.3,KM=7,WM=.7,WH=[[-.63,-.12,.82],[.63,-.12,.82],[-.65,-.08,-.71],[.65,-.08,-.71]],WR=[.27,.27,.34,.34];
const AIM=8,PUSH=26; // how far a leap and a mid-air lean carry the driver sideways
const GROUND=0,KART=100,WHEEL=101; // object ids; boxes are 1..n

// sc: {kind,v,closing,n:[x,z] push direction,vx,boxes:[{x,y,z,hx,hy,hz,vx,vz,name,c,s}],bank:slope,steer}  la: {pop,side,yaw,pitch,roll,kyaw,wheel} launch perturbation in -1..1
// begin() sets a crash up and returns tick(steer), so it can be spread over several frames or steered while it runs. simulate() runs it in one go.
// la.aim: which way the driver leapt, -1 to 1. sc.gx: sideways pull of a leaning road, every 8 m from the kart on (or one number)
// sc.lift: extra speed upward. sc.over and sc.toward: thrown up over whatever is this high, then on down the road at this speed
// sc.mid and sc.hw: the middle and half width of the road, so a high flight curves back above it. The caller sets fuel: seconds of bouncing left
function begin(sc,la,opt={}){
 const C=opt.cfg||CFG,hz=opt.hz||C.hz,h=1/hz,steps=Math.round((opt.T||1)*hz),S=C.S,X=new Float64Array(N*3),Q=new Float64Array(N*3),V=new Float64Array(N*3),w=MASS.map(m=>1/m),r=RAD.map(x=>x*S);
 const L=ST.map(([a,b])=>{let d=0;for(let k=0;k<3;k++)d+=((POSE[a][k]-POSE[b][k])*S)**2;return sq(d)}),al=ST.map(s=>C.stick[s[2]]/(h*h)),kc=C.kc/(h*h);
 const cl=mn(sc.closing,55),nx=sc.n[0],nz=sc.n[1],T0={t:0};
 // Launch: the kart takes the full bounce. The karter keeps going the way they were going, softened by the seat, and pops up
 const kv=nz?[0,.8,sc.vf]:[0,.8,sc.v*.9],kb=[nx*(2+cl*.3),2.2+cl*.06+la.pop*.8,nz?nz*(2+cl*.3):-sc.v*(.12+.1*(la.wheel+1)/2)],kw=[(la.pitch*3+3),(la.kyaw*5+(nx>0?-1:1)*cl*.12),la.roll*4+nx*-3];
 const f=C.fwd,into=C.into[0]+cl*C.into[1],bv=[-nx*into+la.side*1.5+(la.aim||0)*AIM,C.pop[0]-(nz?1.5:0)+cl*C.pop[1]+(la.pop+1)/2*C.pop[2]+(sc.lift||0),sc.over?sc.vf+6:nz?sc.vf-nz*into:sc.v*f];
 const sp=[la.pitch*3+5+cl*.05,la.yaw*6,la.roll*4-nx*3],seat=[0,sc.driver?.y??.86,0];
 if(sc.driver){
   for(let j=0;j<3;j++)bv[j]=sc.driver.velocity[j];
   sp[0]*=sc.driver.dir;sp[2]=nx*6;
 }
 for(let i=0;i<N;i++){const p=POSE[i];for(let k=0;k<3;k++)X[i*3+k]=seat[k]+p[k]*S*(k===1?1:sc.driver?.dir??1);const a=X[i*3],b=(p[1]-.4)*S,c=X[i*3+2];V[i*3]=bv[0]+sp[1]*c-sp[2]*b;V[i*3+1]=bv[1]+sp[2]*a-sp[0]*c;V[i*3+2]=bv[2]+sp[0]*b-sp[1]*a}
 const kx=[0,.45,0],kq=[0,0,0,1],R=new Float64Array(9);const inv=1/KM,I=[3/(KM*(HY*HY+HZ*HZ)),3/(KM*(HX*HX+HZ*HZ)),3/(KM*(HX*HX+HY*HY))];
 const wh=WH.map((o,i)=>({on:1,x:[0,0,0],v:[0,0,0],r:WR[i],o}));let looseAt=[];
 const rot=()=>{const[x,y,z,s]=kq;R[0]=1-2*(y*y+z*z);R[1]=2*(x*y-z*s);R[2]=2*(x*z+y*s);R[3]=2*(x*y+z*s);R[4]=1-2*(x*x+z*z);R[5]=2*(y*z-x*s);R[6]=2*(x*z-y*s);R[7]=2*(y*z+x*s);R[8]=1-2*(x*x+y*y)};rot();
 const wat=i=>{const o=wh[i].o;for(let k=0;k<3;k++)wh[i].x[k]=kx[k]+R[k*3]*o[0]+R[k*3+1]*o[1]+R[k*3+2]*o[2]};for(let i=0;i<4;i++)wat(i);
 const drop=(i,t,kick)=>{const W=wh[i];if(!W.on)return;wat(i);W.on=0;looseAt.push([i,t]);const s=W.o[0]>0?1:-1,rx=[W.x[0]-kx[0],W.x[1]-kx[1],W.x[2]-kx[2]];W.v=[kv[0]+kw[1]*rx[2]-kw[2]*rx[1]+(R[0]*s)*kick*.35,mx(1,kv[1]+kw[2]*rx[0]-kw[0]*rx[2])+kick*.55,kv[2]+kw[0]*rx[1]-kw[1]*rx[0]+(R[6]*s)*kick*.35]};
 // which wheels go at once: nearest the blow, more as it gets harder
 const order=[0,1,2,3].sort((a,b)=>(nx*WH[a][0]+nz*WH[a][2])-(nx*WH[b][0]+nz*WH[b][2]));const lose=cl<7?0:cl<16?1:cl<30?2:3;for(let i=0;i<lose;i++)drop(order[(i+(la.wheel>0.3?1:0))%4],0,3+cl*.1+la.wheel*1.5);
 // The three large pieces use the wheel contact solver. Fine sparks
 // stay visual. Separate tracks preserve the original replay frame layout.
 const parts=[],ricochets=[],struck=new Set();
 if((sc.kind==='back'||sc.kind==='side') && cl>=12) {
   const speed=sc.vf||0,offset=sc.hitX||0;
   for(const side of [-1,0,1]) {
     const r=side?.19:.27, x=[offset+side*.82,side?1.12:.63,1.41-r];
     const v=[side*(5+la.roll*2)-offset*3,side?10+side*2:14+la.pop*2,speed-(side?5:2)];
     if(sc.kind==='side'){
       x[0]=-nx*(.7-r);x[2]=side*.82;
       v[0]=nx*(6+side*2);v[2]=sc.v*.64+side*5;
     }
     wh.push({on:0,x,v,r});parts.push([]);
   }
 }
 const B=sc.boxes,bank=sc.bank||0,gl=1/sq(1+bank*bank),gn=[-bank*gl,gl,0]; // ground: y = bank*x
 const gxs=sc.gx||0,flat=!gxs.length;let gx=0,fuel=0,flung=0;const clear=new Uint8Array(N*(wh.length+1));
 // contact bookkeeping: leaky impulse per (part, object); an episode closes after 80 ms apart
 const act=new Map(),eps=[],near=new Float64Array(N),stretch=new Float64Array(ST.length).fill(1),squeeze=new Float64Array(ST.length).fill(1),pinch=new Float64Array(N);let maxv=0,spun=0;
 const note=(i,o,dv,t,x)=>{const k=i*200+o;let e=act.get(k);if(!e){act.set(k,e={i,o,n:[n[0],n[1],n[2]],v0:-(V[i*3]*n[0]+V[i*3+1]*n[1]+V[i*3+2]*n[2]),t,a:0,peak:0,last:t,tp:t,sq:0,vt:0});if(i<3 && o>=0 && o<KART){
   const b=B[o-1],surface=[b?.vx||0,0,b?.vz||0];
   e.incoming=surface.map((v,q)=>(V[q]+V[q+3]+V[q+6])/3-v);
   e.v0+=surface[0]*n[0]+surface[2]*n[2];
  }
  eps.push(e)}e.last=t;e.a+=dv;if(e.a>e.peak){e.peak=e.a;e.tp=t}if(x>e.sq)e.sq=x};
 const kimp=(px,py,pz,jx,jy,jz)=>{kv[0]+=jx*inv;kv[1]+=jy*inv;kv[2]+=jz*inv;const tx=py*jz-pz*jy,ty=pz*jx-px*jz,tz=px*jy-py*jx;for(let k=0;k<3;k++){const l=(R[k]*tx+R[k+3]*ty+R[k+6]*tz)*I[k];kw[0]+=R[k]*l;kw[1]+=R[k+3]*l;kw[2]+=R[k+6]*l}};
 const kinv=(px,py,pz,n)=>{const tx=py*n[2]-pz*n[1],ty=pz*n[0]-px*n[2],tz=px*n[1]-py*n[0];let s=inv;for(let k=0;k<3;k++){const l=R[k]*tx+R[k+3]*ty+R[k+6]*tz;s+=l*l*I[k]}return s};
 const n=[0,0,0];let dep=0;
 // sphere against a yawed box: fills n and dep. prev decides the face, so a thin sign cannot be passed through
 const box=(b,t,x,y,z,px,py,pz,rr)=>{const bx=b.x+(b.vx||0)*t,bz=b.z+(b.vz||0)*t,c=b.c,s=b.s;let dx=x-bx,dz=z-bz;const a=dx*c+dz*s,e=-dx*s+dz*c,y0=y-b.y;if(ab(a)>b.hx+rr||ab(e)>b.hz+rr||ab(y0)>b.hy+rr)return 0;
  dx=px-bx+(b.vx||0)*h;dz=pz-bz+(b.vz||0)*h;const pa=dx*c+dz*s,pe=-dx*s+dz*c,pyy=py-b.y;
  const qa=ab(pa)-b.hx,qe=ab(pe)-b.hz,qy=ab(pyy)-b.hy;let la_=0,le=0,ly=0;
  if(qa<=0&&qe<=0&&qy<=0){if(qa>qe&&qa>qy)la_=pa<0?-1:1;else if(qe>qy)le=pe<0?-1:1;else ly=pyy<0?-1:1;dep=rr-(la_?ab(a)*(a*la_>0?1:-1)-b.hx:le?ab(e)*(e*le>0?1:-1)-b.hz:ab(y0)*(y0*ly>0?1:-1)-b.hy)}
  else{ // outside: nearest point on the box
   const ca=mx(-b.hx,mn(b.hx,a)),ce=mx(-b.hz,mn(b.hz,e)),cy=mx(-b.hy,mn(b.hy,y0));let ea=a-ca,ee=e-ce,ey=y0-cy;const d=sq(ea*ea+ee*ee+ey*ey);
   if(d<1e-6){const m=mx(qa,qe,qy);if(m===qa){la_=pa<0?-1:1;dep=rr+b.hx-a*la_}else if(m===qe){le=pe<0?-1:1;dep=rr+b.hz-e*le}else{ly=pyy<0?-1:1;dep=rr+b.hy-y0*ly}}
   else{if(d>=rr)return 0;la_=ea/d;le=ee/d;ly=ey/d;dep=rr-d}}
  n[0]=la_*c-le*s;n[1]=ly;n[2]=la_*s+le*c;return dep>0};
 // point i against a surface moving at (ux,uy,uz)
 const press=(i,o,t,lam)=>{const j=i*3,lim=r[i]*C.sq;let dl=dep/(w[i]+kc)*w[i];if(dep-dl>lim)dl=dep-lim;X[j]+=n[0]*dl;X[j+1]+=n[1]*dl;X[j+2]+=n[2]*dl;pinch[i]=mx(pinch[i],dep/r[i]);note(i,o,dl/h,t,mn(dep/r[i],C.sq));cont.push(i,n[0],n[1],n[2],o);return dl};
 let cont=[],free=0,out=0,sprung=0,firstBounce=true;const rec=opt.record?[]:null,hist=[];let bad=0,st=0;eps.push({i:2,o:-1,t:0,a:0,peak:3+cl*.5,last:0,tp:0,sq:0,vt:0,crash:1});
 // Comic luck: a bounce that could come down on somebody's roof does. Each vehicle once
 const met=new Set();
 const leap=(t,from)=>{met.add(from);const y=(X[1]+X[4]+X[7])/3,vy=(V[1]+V[4]+V[7])/3;let best=0,to=0,far=130,on=0;
  for(let b=0;b<B.length;b++){const q=B[b];if(q.car===undefined||q.first||met.has(b+1))continue;const gap=q.z+(q.vz||0)*t-X[8];if(gap>15&&gap<far){far=gap;on=q}const rise=q.y+q.hy+.35-y;let up=mx(vy,sq(mx(0,2*C.g*(rise+.6))));if(up>vy+10)continue;const T=(up+sq(mx(0,up*up-2*C.g*rise)))/C.g,vz=(q.z+(q.vz||0)*(t+T)-X[8])/T,vx=(q.x-X[6])/T;if(vz<(q.vz<0?4:14)||vz>66||ab(vx)>13)continue;const f=1/(1+ab(vx)*.12+ab(vz-V[8])*.03);if(f>best){best=f;to=[vx,up,vz]}}
  if(!to&&on)to=[mx(-7,mn(7,(on.x-X[6])*.6)),vy,mx(V[8],50)]; // too far for one bounce, so towards it
  if(!to)return;const a=[0,1,2].map(k=>to[k]-(V[k]+V[3+k]+V[6+k])/3);for(let i=0;i<N;i++)for(let k=0;k<3;k++)V[i*3+k]+=a[k]};
 const tick=lean=>{const t=(st+1)*h;cont.length=0;
  // --- karter
  gx=(flat?gxs:gxs[mx(0,mn(gxs.length-1,X[8]/8|0))])/hz;
  if(sc.over&&!flung&&X[7]>sc.over){flung=1;leap(t,-1);if(V[8]>sc.vf+8)flung=hz}if(flung&&flung<hz*.3){flung++;for(let i=0;i<N;i++)V[i*3+2]+=(sc.toward-V[i*3+2])*mn(1,h*12)}
  let push=(t>.1?lean*PUSH*h:0)+gx;if(sc.hw&&X[7]>3){const o=X[6]-sc.mid;if(ab(o)>sc.hw-3)push-=(o>0?60:-60)*h}
  const Bd=[],Bk=[];for(let b=0;b<B.length;b++){const z=B[b].z+(B[b].vz||0)*t;if(ab(z-X[8])<B[b].hz+5)Bd.push(b);if(ab(z-kx[2])<B[b].hz+4)Bk.push(b)}
  for(let j=0;j<N*3;j+=3){V[j+1]-=C.g*h;V[j]+=push;for(let k=0;k<3;k++){Q[j+k]=X[j+k];X[j+k]+=V[j+k]*h}}
  if(!sc.driver&&t<C.seat)for(const i of[2]){const j=i*3,p=POSE[i];for(let k=0;k<3;k++)X[j+k]+=(kx[k]+R[k*3]*p[0]*S+R[k*3+1]*((p[1])*S+.41)+R[k*3+2]*p[2]*S-X[j+k])*.12}
  for(let q=0;q<ST.length;q++){const a=ST[q][0]*3,b=ST[q][1]*3,wa=w[ST[q][0]],wb=w[ST[q][1]];let dx=X[b]-X[a],dy=X[b+1]-X[a+1],dz=X[b+2]-X[a+2];const l=sq(dx*dx+dy*dy+dz*dz)||1e-6,W=wa+wb;let c=(l-L[q])/(W+al[q])*W;const nl=l-c;if(nl>L[q]*C.hi)c=l-L[q]*C.hi;else if(nl<L[q]*C.lo)c=l-L[q]*C.lo;c/=l*W;X[a]+=dx*c*wa;X[a+1]+=dy*c*wa;X[a+2]+=dz*c*wa;X[b]-=dx*c*wb;X[b+1]-=dy*c*wb;X[b+2]-=dz*c*wb;const m=(l-c*l*W)/L[q];if(m>stretch[q])stretch[q]=m;if(m<squeeze[q])squeeze[q]=m}
  for(const[a0,b0,m]of APART){const a=a0*3,b=b0*3,dx=X[b]-X[a],dy=X[b+1]-X[a+1],dz=X[b+2]-X[a+2],l=sq(dx*dx+dy*dy+dz*dz)||1e-6,D=m*S*.7;if(l<D){const c=(l-D)/l*.3/(w[a0]+w[b0]);X[a]+=dx*c*w[a0];X[a+1]+=dy*c*w[a0];X[a+2]+=dz*c*w[a0];X[b]-=dx*c*w[b0];X[b+1]-=dy*c*w[b0];X[b+2]-=dz*c*w[b0]}}
  for(let i=0;i<N;i++){const j=i*3;
   const gd=(X[j+1]-bank*X[j])*gl;if(gd<r[i]){n[0]=gn[0];n[1]=gn[1];n[2]=0;dep=r[i]-gd;press(i,GROUND,t)}
   for(const b of Bd)if(box(B[b],t,X[j],X[j+1],X[j+2],Q[j],Q[j+1],Q[j+2],r[i]))press(i,b+1,t);
   if(!sc.driver&&t>.1){const dx=X[j]-kx[0],dy=X[j+1]-kx[1],dz=X[j+2]-kx[2],R_=1.6+r[i];if(dx*dx+dy*dy+dz*dz<R_*R_){const a=R[0]*dx+R[3]*dy+R[6]*dz,b=R[1]*dx+R[4]*dy+R[7]*dz,c=R[2]*dx+R[5]*dy+R[8]*dz,ca=mx(-HX,mn(HX,a)),cb=mx(-HY,mn(HY,b)),cc=mx(-HZ,mn(HZ,c));let ea=a-ca,eb=b-cb,ec=c-cc,d=sq(ea*ea+eb*eb+ec*ec);if(free&&d<r[i]){if(d<1e-6){ea=0;eb=b<0?-1:1;ec=0;d=1;dep=r[i]+HY-ab(b)}else dep=r[i]-d;ea/=d;eb/=d;ec/=d;n[0]=R[0]*ea+R[1]*eb+R[2]*ec;n[1]=R[3]*ea+R[4]*eb+R[5]*ec;n[2]=R[6]*ea+R[7]*eb+R[8]*ec;dep=mn(dep,.12);const dl=press(i,KART,t),J=dl/h*MASS[i];kimp(dx-n[0]*r[i],dy-n[1]*r[i],dz-n[2]*r[i],-n[0]*J,-n[1]*J,-n[2]*J)}}
    for(let q=0;q<wh.length;q++){const W=wh[q];if(W.on)continue;const ex=X[j]-W.x[0],ey=X[j+1]-W.x[1],ez=X[j+2]-W.x[2],D=W.r+r[i],d2=ex*ex+ey*ey+ez*ez;if(!clear[N+q*N+i]){if(d2>D*D*1.05)clear[N+q*N+i]=1}else if(d2<D*D){const d=sq(d2)||1e-6;n[0]=ex/d;n[1]=ey/d;n[2]=ez/d;dep=mn(D-d,.12);const dl=press(i,WHEEL+q,t),J=dl/h*MASS[i]/WM;for(let k=0;k<3;k++)W.v[k]-=n[k]*J}}}}
  // own kart only counts once hips and chest have got clear of it
  if(!free&&t>.1){let d=1e9;for(const i of[0,1,2]){const a=X[i*3]-kx[0],b=X[i*3+1]-kx[1],c=X[i*3+2]-kx[2];d=mn(d,a*a+b*b+c*c)}if(d>1.45)free=1}
  const da=1-mn(1,C.damp*h);
  for(let j=0;j<N*3;j++)V[j]=(X[j]-Q[j])/h;
  if(!sc.driver&&!out&&t>=C.seat){out=1;for(let k=0;k<3;k++)kv[k]+=kb[k];for(let i=0;i<N;i++)for(let k=0;k<3;k++)V[i*3+k]+=(bv[k]-V[i*3+k])*(k===1||i===2?.92:.45)}
  // stretch damping along each stick, contact damping and friction
  for(let q=0;q<ST.length;q++){const a=ST[q][0]*3,b=ST[q][1]*3,wa=w[ST[q][0]],wb=w[ST[q][1]],dx=X[b]-X[a],dy=X[b+1]-X[a+1],dz=X[b+2]-X[a+2],l=dx*dx+dy*dy+dz*dz||1e-6,c=((V[b]-V[a])*dx+(V[b+1]-V[a+1])*dy+(V[b+2]-V[a+2])*dz)/l*(1-da)/(wa+wb);V[a]+=dx*c*wa;V[a+1]+=dy*c*wa;V[a+2]+=dz*c*wa;V[b]-=dx*c*wb;V[b+1]-=dy*c*wb;V[b+2]-=dz*c*wb}
  for(let c=0;c<cont.length;c+=5){const i=cont[c]*3,a=cont[c+1],b=cont[c+2],e=cont[c+3],o=cont[c+4];let ux=0,uy=0,uz=0;if(o>0&&o<KART){ux=B[o-1].vx||0;uz=B[o-1].vz||0}else if(o===KART){ux=kv[0];uy=kv[1];uz=kv[2]}else if(o>=WHEEL){[ux,uy,uz]=wh[o-WHEEL].v}
   let x=V[i]-ux,y=V[i+1]-uy,z=V[i+2]-uz;const vn=x*a+y*b+z*e;x-=vn*a;y-=vn*b;z-=vn*e;const vt=sq(x*x+y*y+z*z);{const e=act.get(cont[c]*200+o);if(e&&vt>e.vt)e.vt=vt}const k=1-mn(1,C.mu*mx(4,C.g)*2.2*h/(vt+1e-6)+(o===GROUND?.6*h:1.2*h)),v2=vn*(1-mn(1,C.cd*h*(vn>0?1.6:.6)));V[i]=ux+x*k+a*v2;V[i+1]=uy+y*k+b*v2;V[i+2]=uz+z*k+e*v2}
  // Hold the squash for 30 ms, then spring away in the struck surface's
  // frame. Only the first hard contact gets the full rubber-ball impulse.
  if(t>sprung)for(const e of act.values()){
    if(!e.incoming || e.v0<=7 || t-e.t<.03 || e.t<sprung-.03)continue;
    const b=B[e.o-1],surface=[b?.vx||0,0,b?.vz||0],normal=e.n;
    const approach=-e.incoming.reduce((sum,v,q)=>sum+v*normal[q],0);
    const speed=mx(approach,e.v0),floor=normal[1]>.6;
    const up=!firstBounce && floor && fuel>0 && !sc.driver?C.hop[0]+C.hop[1]*mn(C.hop[2],fuel):0;
    const rebound=firstBounce?mx(11,mn(23,speed*.97)):mx(mn(18,speed)*.48,up);
    const vn=normal.reduce((sum,v,q)=>sum+v*((V[q]+V[q+3]+V[q+6])/3-surface[q]),0);
    for(let q=0;q<3;q++){
      const now=(V[q]+V[q+3]+V[q+6])/3-surface[q];
      // On asphalt kick back against the run-up. On a wall reflect off
      // its face while keeping some motion along the wall.
      const tangent=e.incoming[q]+normal[q]*approach;
      const d=firstBounce?normal[q]*rebound+tangent*(floor?-.38:.65)-now:
        normal[q]*mx(0,rebound-vn);
      for(let i=0;i<N;i++)V[i*3+q]+=d*(i<3?1:.86);
    }
    e.superball=firstBounce;firstBounce=false;e.v0=0;sprung=t+.14;
    if(up)leap(t,e.o);
    break;
  }
  for(let i=0;i<N*3;i+=3){const s=sq(V[i]*V[i]+V[i+1]*V[i+1]+V[i+2]*V[i+2]);if(s>maxv)maxv=s;if(s>C.vmax){const k=C.vmax/s;V[i]*=k;V[i+1]*=k;V[i+2]*=k}}
  // --- kart
  if(!sc.driver){
  kv[1]-=C.g*h;kv[0]+=gx;for(let k=0;k<3;k++)kx[k]+=kv[k]*h;{const[x,y,z,s]=kq,a=kw[0]*h/2,b=kw[1]*h/2,c=kw[2]*h/2;kq[0]+=a*s+b*z-c*y;kq[1]+=b*s+c*x-a*z;kq[2]+=c*s+a*y-b*x;kq[3]-=a*x+b*y+c*z;const l=1/sq(kq[0]*kq[0]+kq[1]*kq[1]+kq[2]*kq[2]+kq[3]*kq[3]);for(let k=0;k<4;k++)kq[k]*=l;rot()}
  const wl=sq(kw[0]*kw[0]+kw[1]*kw[1]+kw[2]*kw[2]);if(wl>22)for(let k=0;k<3;k++)kw[k]*=22/wl;
  for(let q=0;q<12;q++){let o,rr;if(q<8){o=[q&1?HX:-HX,q&2?HY:-HY,q&4?HZ:-HZ];rr=.06}else{const W=wh[q-8];if(!W.on)continue;o=W.o;rr=W.r}const px=R[0]*o[0]+R[1]*o[1]+R[2]*o[2],py=R[3]*o[0]+R[4]*o[1]+R[5]*o[2],pz=R[6]*o[0]+R[7]*o[1]+R[8]*o[2],x=kx[0]+px,y=kx[1]+py,z=kx[2]+pz;
   for(let m0=-1;m0<Bk.length;m0++){const b=m0<0?-1:Bk[m0];let ux=0,uz=0;if(b<0){const gd=(y-bank*x)*gl;if(gd>=rr)continue;n[0]=gn[0];n[1]=gn[1];n[2]=0;dep=rr-gd}else{if(t<C.seat&&B[b].first)continue;const vx=kv[0]+kw[1]*pz-kw[2]*py,vy=kv[1]+kw[2]*px-kw[0]*pz,vz=kv[2]+kw[0]*py-kw[1]*px;if(!box(B[b],t,x,y,z,x-vx*h,y-vy*h,z-vz*h,rr))continue;ux=B[b].vx||0;uz=B[b].vz||0}
    const cx=px-n[0]*rr,cy=py-n[1]*rr,cz=pz-n[2]*rr,vx=kv[0]+kw[1]*cz-kw[2]*cy-ux,vy=kv[1]+kw[2]*cx-kw[0]*cz,vz=kv[2]+kw[0]*cy-kw[1]*cx-uz,vn=vx*n[0]+vy*n[1]+vz*n[2],m=kinv(cx,cy,cz,n);
    {const d=mx(0,dep-.01)*.3;for(let k=0;k<3;k++)kx[k]+=n[k]*d}
    if(vn<0){const J=-vn*(1+(vn<-1.5?.42:0))/m;let tx=vx-vn*n[0],ty=vy-vn*n[1],tz=vz-vn*n[2];const tl=sq(tx*tx+ty*ty+tz*tz)+1e-6,F=q<8?mn(.35*J,tl/m*.5)/tl:mn(.05*J,tl/m*.5)/tl;kimp(cx,cy,cz,n[0]*J-tx*F,n[1]*J-ty*F,n[2]*J-tz*F);if(-vn>9)drop(q<8?(q&4?0:2)+(q&1?1:0):q-8,t,mn(9,-vn*.4))}}}
  for(let q=0;q<wh.length;q++){const W=wh[q];if(W.on){wat(q);continue}const x=W.x,v=W.v,p=[x[0],x[1],x[2]];v[1]-=C.g*h;for(let k=0;k<3;k++)x[k]+=v[k]*h;
   for(let b=-1;b<B.length;b++){let ux=0,uz=0;if(b<0){const gd=(x[1]-bank*x[0])*gl;if(gd>=W.r)continue;n[0]=gn[0];n[1]=gn[1];n[2]=0;dep=W.r-gd}else{if(!box(B[b],t,x[0],x[1],x[2],p[0],p[1],p[2],W.r))continue;ux=B[b].vx||0;uz=B[b].vz||0}for(let k=0;k<3;k++)x[k]+=n[k]*dep;const vn=(v[0]-ux)*n[0]+v[1]*n[1]+(v[2]-uz)*n[2];if(vn<0){
     if(b>=0 && (q>=4 || B[b].racer!==undefined) && !B[b].first && -vn>6 && !struck.has(q*B.length+b) && (B[b].racer!==undefined||B[b].car!==undefined)){
       struck.add(q*B.length+b);
       ricochets.push({t,box:b,part:q-4,peak:-vn,side:Math.sign(-n[0])||Math.sign(v[0])||1});
     }
     for(let k=0;k<3;k++)v[k]-=n[k]*vn*(q<4?1.72:1.52);
   }}}
  }
  for(const[k,e]of act){e.a*=1-h/.035;if(t-e.last>.08)act.delete(k)}
  spun+=ab((V[0]-V[6])*(X[1]-X[7])-(V[1]-V[7])*(X[0]-X[6])+(V[1]-V[7])*(X[2]-X[8])-(V[2]-V[8])*(X[1]-X[7]))/(((X[0]-X[6])**2+(X[1]-X[7])**2+(X[2]-X[8])**2)+.05)*h/6.283;
  if(rec&&(st+1)%(hz/120)===0){const F=new Float32Array(N*3+7+12+N);F.set(X);F.set(kx,42);F.set(kq,45);for(let i=0;i<4;i++)F.set(wh[i].x,49+i*3);for(let i=0;i<parts.length;i++)parts[i].push(wh[4+i].x.slice());F.set(pinch,61);pinch.fill(0);rec.push(F)}
  hist.push(X[6],X[7],X[8]);st++;return st<steps};
 const end=()=>{ // sanity
 for(let i=0;i<N;i++){const j=i*3;if(!(ab(X[j])<500&&ab(X[j+1])<60&&ab(X[j+2])<500))bad|=1;if((X[j+1]-bank*X[j])*gl<r[i]*(1-C.sq)-.05)bad|=2;for(const b of B)if(ab(X[j+1]-b.y)<b.hy-.05){const dx=X[j]-b.x-(b.vx||0)*st*h,dz=X[j+2]-b.z-(b.vz||0)*st*h,a=dx*b.c+dz*b.s,e=-dx*b.s+dz*b.c;if(ab(a)<b.hx-.05&&ab(e)<b.hz-.05)bad|=4}}
 if(!(ab(kx[0])<500&&ab(kx[2])<500&&kx[1]<60))bad|=8;
 return{eps,stretch:mx(...stretch),stretches:stretch,squeeze:mn(...squeeze),spun,maxv,bad,X,kx,kq,looseAt,rec,hist,dist:sq(X[6]**2+X[8]**2),apex:hist.reduce((m,y,i)=>i%3===1&&y>m?y:m,0)}};
 // Give the whole skeleton the kart's impulse without resetting its spin.
 function rebound(part,side,speed,forward){
   const velocity=[side*5,Math.min(18,10+speed*.5),forward*.29];
   for(let q=0;q<3;q++){
     const delta=velocity[q]-(V[q]+V[q+3]+V[q+6])/3;
     for(let i=0;i<N;i++)V[i*3+q]+=delta*(i<3?1:.85);
   }
   pinch[part]=1;firstBounce=false;sprung=st*h+.14;
 }
 return{tick,end,rec,eps,parts,ricochets,rebound,set fuel(v){fuel=v},get t(){return st*h},get done(){return st>=steps}}
}
function simulate(sc,la,opt){const b=begin(sc,la,opt);while(b.tick(sc.steer||0));return b.end()}

/* ---------- Scoring ---------- */
// One episode: x = peak leaky impulse per unit mass, m/s, clamped at 30 so one freak contact cannot decide the race
// raw = part weight * (x-3)^1.5 * (1 + squash) ; per part 1, .5, .25 ... ; stretch and spin add a little; seconds = 4.8*(R/1150)^1.375, capped at 15
const SC={blow:3,min:3,clamp:30,rash:.1,per:1150,typ:4.8,scrape:.3,stretch:18,spin:10,cap:15};
// Boards, gongs and drums give way, so the funniest things to hit are not the dearest
const SOFT={sign:.4,gong:.4,drum:.4,wagon:.4,duck:.3};
function score(sim,sc,S_=SC){
 const by={};let R=0;const list=[];for(const e of sim.eps){if(e.peak<S_.min+1)continue;const x=mn(S_.clamp,e.peak+S_.rash*mn(50,e.vt))-S_.min;const raw=WORTH[e.i]*x*sq(x)*(1+e.sq*.8)*(e.crash?S_.blow:1)*(e.o>0&&e.o<KART&&SOFT[sc.boxes[e.o-1].name]||1);list.push({...e,raw})}
 // many parts landing on one thing together share it: 1, .75, .56 ...
 const gr=[];for(const e of list.sort((a,b)=>a.t-b.t||a.i-b.i)){let g=gr.find(g=>g.o===e.o&&e.t-g.t<.07);if(!g)gr.push(g={o:e.o,t:e.t,l:[]});g.t=e.t;g.l.push(e)}for(const g of gr){g.l.sort((a,b)=>b.raw-a.raw);let k=1;for(const e of g.l){e.raw*=k;k*=.75}}
 const parts={};for(const e of list)(parts[e.i]=parts[e.i]||[]).push(e);
 for(const i in parts){parts[i].sort((a,b)=>b.raw-a.raw);let k=1;for(const e of parts[i]){e.pts=e.raw*k;R+=e.pts;k*=.5}}
 let st=0;for(const s of sim.stretches)st+=mx(0,mn(1.8,s)-1.3);const extra=st*S_.stretch+mn(3,sim.spun)*S_.spin;R+=extra;
 const q=R/S_.per,q2=sq(sq(q)),sec=mn(S_.cap,Math.round(S_.typ*q*q2*sq(q2)*10)/10);return{R,sec,extra,list:list.sort((a,b)=>a.t-b.t)}
}
// Beats: what a viewer would count. Episodes on one object within 70 ms are one beat; it counts if the peak passes 5 m/s
function beats(sim){const l=sim.eps.filter(e=>e.peak>5&&!e.crash).sort((a,b)=>a.t-b.t),out=[];for(const e of l){const b=out.find(b=>b.o===e.o&&e.t-b.end<.07);if(b){b.end=e.t;b.parts.push(e.i);if(e.peak>b.peak){b.peak=e.peak;b.i=e.i;b.sq=e.sq}}else out.push({o:e.o,t:e.t,end:e.t,peak:e.peak,i:e.i,sq:e.sq,parts:[e.i]})}return out}
const oname=(o,sc)=>o<0?'the crash itself':o===0?'road':o===KART?'own kart':o===WHEEL+5?'loose bumper':o>=WHEEL+4?'loose lamp':o>=WHEEL?'own wheel':sc.boxes[o-1].name;

/* ---------- Scenarios ---------- */
const bx=(name,x,y,z,hx,hy,hz,o={})=>{const a=o.yaw||0,m=1-a*a/2;const l=sq(m*m+a*a);return{name,x,y,z,hx,hy,hz,c:m/l,s:a/l,vx:0,vz:o.vz||0,first:o.first}};
const KINDS=['barrier clip','truck rear','side swipe','head-on','sign','bridge'];
function scenario(kind,seed,v){const q=rng(seed*7919+kind*104729+1),u=(a,b)=>a+(b-a)*q(),sd=q()<.5?-1:1,B=[],hw=u(6.5,8.5);v=v||u(35,82);const o={kind:KINDS[kind],v,vx:0,boxes:B,bank:u(-.12,.12),side:sd};
 // edge barriers, both sides, in the stage frame: `near` metres to the barrier on side sd
 const rails=near=>{B.push(bx('barrier',sd*(near+.35),.55,40,.35,.75,60),bx('barrier',-sd*(2*hw-near+.35),.55,40,.35,.75,60))};
 if(kind===0){const a=u(.12,.42);o.vx=sd*v*a;o.closing=v*a;o.n=[-sd,0];rails(1.05);B[0].first=1}
 if(kind===1){const vt=u(18,30);o.closing=mx(8,v-vt);o.vf=vt;o.n=[0,-1];rails(u(3,9));B.push(bx('truck',u(-.7,.7),1.7,1.55+4,1.25,1.55,4,{vz:vt,first:1}))}
 if(kind===2){const a=u(.1,.3);o.vx=-sd*v*a*.5;o.closing=v*a;o.n=[sd,0];rails(u(1.8,4.5));B.push(bx('truck',-sd*2.4,1.7,u(-1,3),1.25,1.55,4,{vz:u(18,30),first:1}))}
 if(kind===3){const vt=u(14,24);o.closing=v+vt;o.vf=-vt*.25;o.n=[0,-1];rails(u(3,9));B.push(bx('oncoming van',u(-.6,.6),1.25,1.55+2.4,1.05,1.1,2.4,{vz:-vt*.25,first:1}))}
 if(kind===4){const a=u(.12,.36);o.vx=sd*v*a;o.closing=v*a;o.n=[-sd,0];rails(1.05);B[0].first=1;const z=u(6,16);B.push(bx('sign',-sd*u(.2,2.4),u(1.9,2.5),z,1.7,1.0,.18,{yaw:u(-.3,.3)}))}
 if(kind===5){const a=u(.12,.4);o.vx=sd*v*a;o.closing=v*a;o.n=[-sd,0];rails(1.05);B[0].first=1;const z=u(8,15);B.push(bx('bridge pillar',sd*1.45,3,z,.7,3,.7),bx('bridge pillar',-sd*(2*hw-1.6),3,z,.7,3,.7),bx('bridge beam',-sd*(hw-1),3.0,z+.4,hw,.45,.5))}
 return o}
const spread=(q,k)=>({pop:q()*2-1,side:q()*2-1,yaw:q()*2-1,pitch:q()*2-1,roll:q()*2-1,kyaw:q()*2-1,wheel:q()*2-1});
const launches=(seed,n)=>{const q=rng(seed*31+77);return Array.from({length:n},()=>spread(q))};

/* ---------- Gag director ---------- */
// Entertainment, 0..~10: variety of things hit, rhythm, a face plant, big squash, stretch, own wheel. Damage is not in it
let S_wheel=0;
function fun(sim){const b=beats(sim),objs=new Set(b.map(x=>x.o>=WHEEL?WHEEL:x.o));let f=mn(6,b.length)*.6+objs.size*1.1;const own=b.find(x=>x.o>=WHEEL&&x.peak>5);if(own)f+=S_wheel;if(b.some(x=>x.o===KART))f+=.8;if(b.some(x=>x.i===0&&x.peak>10))f+=.9;f+=mn(1,mx(0,sim.stretch-1.2)/.6)*1.2+mn(1,mx(...sim.eps.map(e=>e.sq),0)/.55)*.8;const t0=b[0]?b[0].t:1;if(t0>.1&&t0<.27)f+=.8;let gap=0,l=0;for(const x of b){gap=mx(gap,x.t-l);l=x.t}gap=mx(gap,1-l);f-=mx(0,gap-.35)*4;return f}
// Run k launches, keep those whose cost is close to the median of all k, and take the funniest of them
function direct(sc,seed,k=6,opt){const all=launches(seed,k).map(la=>{const sim=simulate(sc,la,opt);return{la,sim,s:score(sim,sc),f:fun(sim)}}).filter(x=>!x.sim.bad);const m=all.map(x=>x.s.sec).sort((a,b)=>a-b),med=(m[(m.length-1)>>1]+m[m.length>>1])/2;const ok=all.slice().sort((a,b)=>ab(a.s.sec-med)-ab(b.s.sec-med)).slice(0,mx(1,Math.ceil(k/2)));ok.sort((a,b)=>b.f-a.f);return{...ok[0],med,all}}
function hash(n){let x=2166136261;const f=new Float64Array(1),b=new Uint8Array(f.buffer);for(let i=0;i<n;i++){const s=simulate(scenario(i%6,i),launches(i,1)[0]);for(const v of[...s.X,...s.kx,score(s).sec]){f[0]=v;for(const c of b)x=Math.imul(x^c,16777619)}}return(x>>>0).toString(16)}
const API={begin,hash,CFG,SC,simulate,score,beats,scenario,launches,direct,fun,oname,KINDS,NAME,N,KART,WHEEL,ST};
if(typeof module!=='undefined')module.exports=API;else root.CrashSim=API;
})(typeof window!=='undefined'?window:globalThis);
