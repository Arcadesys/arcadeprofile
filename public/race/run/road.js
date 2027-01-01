// The road for the new race: where it goes, how it leans, and which deck a point is on.
// Pure maths, no page and no Three.js, so it runs the same in Node and in the browser.
// Heading 0 runs towards -z. Positive bends turn right, positive x is right of the middle, positive bank leans into a right-hand bend.
(function (root) {
'use strict';
const DS=4,RAD=Math.PI/180, DIVIDER=1.35;
const rngOf=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
/* ---------- The courses. Each piece has a length, a bend, a height to reach, a lean and a half width ----------
   Each course also has its stages, and the clock it is run against: a fixed starting balance and a fixed grant at each gate */
function author(course,seed){
  const rnd=rngOf(seed*7919+13),segs=[],marks=[],stages=[],forks=[];let y=8,L0=0,hw=10.5,kind='ground';
  const add=(L,k,o={})=>{L=Math.max(DS,Math.round(L/DS)*DS);const y1=o.y??y;if(o.hw)hw=o.hw;if(o.kind)kind=o.kind;
    segs.push({L,k,sp:(y1-y)/L,b:(o.b||0)*RAD,hw,kind});y=y1;L0+=L};
  const st=(L,o)=>add(L,0,o),turn=(deg,R,o)=>add(Math.abs(deg)*RAD*R,Math.sign(deg)/R,{...o,b:(o.b||0)*Math.sign(deg)}),mark=(name,len=0)=>marks.push({name,s:L0,len});
  const stage=(name,look,give)=>stages.push({name,look,s:L0,give});
  // Links between the set pieces: a seed changes their length and bend a little. Seed 0 is the drawing
  const vary=(a,p)=>seed?a*(1+(rnd()*2-1)*p):a,cs=(L,o)=>st(vary(L,.12),o),ct=(d,R,o)=>turn(d,R*vary(1,.08),o);
  // A fork wraps a right-hand bend. Both lanes use the same distance coordinate,
  // so their clocks, traffic, wreckage and checkpoint order stay in sync.
  function fork(width, bend) {
    const a=L0-120;
    bend();
    const split={a,b:L0+120,width};
    forks.push(split);
    stages[stages.length-1].fork=split;
  }
  // Linked arcs return to the original heading. Keep the length in whole
  // road samples to preserve the checkpoints and the slope across each set.
  function esses(length, degrees, bank, endY) {
    const n=Math.round(length/DS), side=Math.round(n/4), start=y;
    for(const [steps,angle] of [[side,degrees],[n-2*side,-2*degrees],[side,degrees]]) {
      add(steps*DS,angle*RAD/(steps*DS),{b:bank*Math.sign(angle),y:y+(endY-start)*steps/n});
    }
  }
  if(course==='short'){
    stage('Short race','coast',30);mark('start');st(360,{y:8});turn(-38,300,{b:7,y:9});
    mark('straight',440);st(440,{y:10});
    mark('bank',190);turn(100,112,{b:28,y:14});st(200,{y:14});turn(-84,116,{b:26,y:12});
    st(120,{y:12});stage('Short race','coast',35);mark('gate');st(330,{y:12});
    mark('spiral',836);turn(630,76,{b:30,y:70,hw:9.5,kind:'deck'});
    mark('bridge',560);st(560,{y:74,hw:9.5});
    mark('drop',220);fork(4.4,()=>turn(112,112,{b:28,y:58}));st(180,{y:46,kind:'ground'});
    mark('wave');turn(-74,120,{b:26,y:36});st(90,{y:32});turn(66,130,{b:24,y:26});
    mark('lastDash');esses(240,-24,13,23);st(180,{y:20,hw:10.5});mark('finish');st(260,{y:20});
    return{segs,marks,stages,forks,len:L0}}

  stage('Sunbreak Beach','coast',75);mark('start');hw=11;
  st(500,{y:8});ct(38,420,{b:5,y:9});cs(280,{y:8});ct(-62,340,{b:7,y:12});cs(240,{y:14});ct(48,300,{b:7,y:18});
  mark('headland');cs(200,{y:26});turn(-128,260,{b:11,y:40});cs(260,{y:30});
  fork(4,()=>ct(70,280,{b:8,y:16}));cs(300,{y:10});ct(-34,380,{b:5,y:8});cs(220,{y:8});ct(56,300,{b:7,y:8});cs(220,{y:10});

  stage('Rolling Plains','country',60);hw=10.5;
  cs(140,{y:14});ct(-44,200,{b:8,y:20});mark('rollers',850);
  for(const q of[29,20,32,22,32])st(170,{y:q});
  ct(66,150,{b:12,y:28});cs(130,{y:24});ct(-78,125,{b:13,y:19});cs(120,{y:16});ct(72,130,{b:13,y:16});cs(180,{y:16});
  mark('viaduct');st(170,{y:14});fork(4.8,()=>turn(250,108,{b:16,y:32}));st(330,{y:38,kind:'deck'});st(70,{y:38,kind:'ground'});
  ct(-70,130,{b:12,y:35});cs(150,{y:32});ct(58,140,{b:11,y:30});ct(-60,130,{b:12,y:32});cs(260,{y:36});ct(44,150,{b:10,y:36});cs(200,{y:37});

  stage('Redwood Range','forest',65);hw=9.8;
  ct(40,120,{b:10,y:44});cs(190,{y:58});ct(-62,95,{b:14,y:66});cs(120,{y:75});
  mark('ladder');
  for(const[d,R,h,l]of[[158,60,86,230],[-164,57,116,210],[164,57,144,200],[-160,58,171,180]]){turn(d,R,{b:18,y:h});st(l,{y:h+l*.08})}
  ct(74,80,{b:15,y:191});cs(90,{y:195});
  mark('tunnel',320);st(320,{y:198,kind:'tunnel'});st(80,{y:196,kind:'ground'});
  ct(-62,120,{b:14,y:186});cs(190,{y:172});fork(5.2,()=>ct(96,92,{b:18,y:160}));cs(170,{y:147});ct(-128,84,{b:19,y:132});cs(180,{y:117});ct(82,100,{b:16,y:106});esses(vary(190,.12),14,9,92);

  stage('Stone Horizons','ancient',60);hw=9.5;
  st(160,{y:80,kind:'deck'});ct(-46,130,{b:16,y:72});cs(230,{y:62});
  mark('bowl');fork(5.6,()=>turn(196,84,{b:36,y:46}));st(210,{y:42});turn(-88,90,{b:27,y:40});esses(vary(230,.12),-34,18,34);
  mark('knot');st(190,{y:26});turn(282,82,{b:32,y:54});esses(250,-38,20,60);turn(-94,88,{b:28,y:58});cs(180,{y:54});
  mark('walls');for(const[d,h]of[[80,48],[-96,42],[96,36],[-80,30]]){turn(d,86,{b:32,y:h});st(100,{y:h-1})}
  cs(300,{y:20});ct(60,120,{b:18,y:16});cs(200,{y:12});ct(-50,110,{b:18,y:10});cs(280,{y:9});

  stage('Midnight Circuit','city',70);hw=9.2;
  // Tighten the rhythm from the city entrance to the spiral.
  cs(120,{y:9,kind:'deck'});mark('switchback');
  turn(48,105,{b:17});st(56);turn(-96,105,{b:21});st(56);turn(48,105,{b:17});st(56);
  ct(-122,140,{b:20,y:10});mark('skyline');esses(380,49,22,12);
  mark('spiral',743);turn(560,76,{b:30,y:78,hw:9.5});
  mark('bridge',1300);st(170,{y:90,hw:9});
  // Only bend the clear span between the suspension cables.
  st(300,{y:96});mark('skyway');esses(360,-43,17,100);st(300,{y:96});st(170,{y:88});
  mark('drop');turn(-104,88,{b:28,y:76});st(190,{y:64});
  mark('wave');turn(96,86,{b:33,y:55});st(80,{y:53});turn(-96,86,{b:33,y:45});st(140,{y:42});
  mark('wall');turn(204,80,{b:38,y:30});
  mark('lastDash');esses(336,-44,21,26);st(304,{y:24,hw:10});
  mark('finish');st(300,{y:24});
  return{segs,marks,stages,forks,len:L0}}
/* ---------- Integrate. yaw/pitch/bank are explicit functions of s, so orientation cannot drift; position is a midpoint sum ---------- */
function box(a,w){const n=a.length,o=new Float64Array(n),h=w>>1;let s=0;for(let i=-h;i<=h;i++)s+=a[clamp(i,0,n-1)];for(let i=0;i<n;i++){o[i]=s/(2*h+1);s+=a[clamp(i+h+1,0,n-1)]-a[clamp(i-h,0,n-1)]}return o}
const b3=(a,w)=>box(box(box(a,w),w),w);
function build(course,seed,W={k:5,b:15,g:17,hw:15}){
  const A=author(course,seed),M=Math.round(A.len/DS),N=M+1,F=()=>new Float64Array(M);let k=F(),sp=F(),b=F(),w=F();const kind=new Uint8Array(N),K={ground:0,deck:1,tunnel:2};let i=0;
  for(const s of A.segs)for(let n=Math.round(s.L/DS);n--;i++){k[i]=s.k;sp[i]=s.sp;b[i]=s.b;w[i]=s.hw;kind[i]=K[s.kind]}kind[M]=kind[M-1];
  k=b3(k,W.k);b=b3(b,W.b);sp=b3(sp,W.g);w=b3(w,W.hw); // values live at segment midpoints
  const D=()=>new Float64Array(N),p={course,seed,N,len:M*DS,A,kind,x:D(),y:D(),z:D(),T:new Float64Array(N*3),R:new Float64Array(N*3),U:new Float64Array(N*3),psi:D(),pitch:D(),bank:D(),hw:D(),kl:D(),kn:D(),ky:D(),kp:D()};
  p.y[0]=8;const mid=(a,j)=>j<=0?a[0]:j>=M?a[M-1]:(a[j-1]+a[j])/2;
  for(let j=0;j<N;j++){p.pitch[j]=Math.asin(mid(sp,j));p.bank[j]=mid(b,j);p.hw[j]=mid(w,j);if(j<M){const c=Math.sqrt(1-sp[j]**2),m=p.psi[j]+k[j]*DS/2;p.psi[j+1]=p.psi[j]+k[j]*DS;p.x[j+1]=p.x[j]+Math.sin(m)*c*DS;p.z[j+1]=p.z[j]-Math.cos(m)*c*DS;p.y[j+1]=p.y[j]+sp[j]*DS}}
  for(let j=0;j<N;j++){const c=Math.cos(p.psi[j]),s=Math.sin(p.psi[j]),cp=Math.cos(p.pitch[j]),q=Math.sin(p.pitch[j]),cb=Math.cos(p.bank[j]),sb=Math.sin(p.bank[j]),o=j*3;
    const T=[s*cp,q,-c*cp],R0=[c,0,s],U0=[-s*q,cp,c*q];for(let a=0;a<3;a++){p.T[o+a]=T[a];p.R[o+a]=cb*R0[a]-sb*U0[a];p.U[o+a]=cb*U0[a]+sb*R0[a]}
    // curvature seen by the kart: sideways (kl) and into the road (kn), from yaw rate and pitch rate rotated by the bank
    const ky=mid(k,j)*cp,kp=j?(j<M?(Math.asin(sp[j])-Math.asin(sp[j-1]))/DS:0):0;p.ky[j]=ky;p.kp[j]=kp;p.kl[j]=ky*cb-kp*sb;p.kn[j]=kp*cb+ky*sb}
  // how far each deck sample is from solid ground: the last 60 m of a deck still shapes the land, sinking away under it
  const G=p.near=new Uint8Array(N).fill(99);for(let j=0,d=99;j<N;j++){d=kind[j]===1?Math.min(99,d+1):0;G[j]=d}for(let j=N-1,d=99;j>=0;j--){d=kind[j]===1?Math.min(99,d+1):0;G[j]=Math.min(G[j],d)}
  // Widen both shoulders with the median. The left is wider by 2*DIVIDER,
  // the tighter right lane travels a shorter arc through the same bend.
  p.island=D();
  p.forkAt=new Array(N);
  for(const fork of A.forks) p.forkAt.fill(fork,(fork.a-100)/DS,(fork.b+100)/DS);
  for(const {a,b,width} of A.forks) for(let j=a/DS;j<=b/DS;j++){
    const u=Math.min(1,(j*DS-a)/120,(b-j*DS)/120);
    const half=width*u*u*(3-2*u);
    p.hw[j]+=half;
    p.island[j]=half;
  }
  return p}
// Same interpolated kerb as at(), without calculating a full road frame.
function islandAt(p,s) {
  const f=s/DS, i=Math.floor(f);
  return p.forkAt[i] ? lerp(p.island[i],p.island[i+1],f-i) : 0;
}
/* ---------- at(s): Hermite position, normalised lerp frame ---------- */
function at(p,s,o){const f=clamp(s/DS,0,p.N-1.0001),i=f|0,t=f-i,j=i+1,a=i*3,b=j*3,t2=t*t,t3=t2*t,h0=2*t3-3*t2+1,h1=t3-2*t2+t,h2=1-h0,h3=t3-t2,T=p.T,R=p.R;
  o.x=h0*p.x[i]+h2*p.x[j]+DS*(h1*T[a]+h3*T[b]);o.y=h0*p.y[i]+h2*p.y[j]+DS*(h1*T[a+1]+h3*T[b+1]);o.z=h0*p.z[i]+h2*p.z[j]+DS*(h1*T[a+2]+h3*T[b+2]);
  let tx=lerp(T[a],T[b],t),ty=lerp(T[a+1],T[b+1],t),tz=lerp(T[a+2],T[b+2],t),l=1/Math.sqrt(tx*tx+ty*ty+tz*tz);tx*=l;ty*=l;tz*=l;
  let rx=lerp(R[a],R[b],t),ry=lerp(R[a+1],R[b+1],t),rz=lerp(R[a+2],R[b+2],t);const d=rx*tx+ry*ty+rz*tz;rx-=d*tx;ry-=d*ty;rz-=d*tz;l=1/Math.sqrt(rx*rx+ry*ry+rz*rz);rx*=l;ry*=l;rz*=l;
  o.tx=tx;o.ty=ty;o.tz=tz;o.rx=rx;o.ry=ry;o.rz=rz;o.ux=ry*tz-rz*ty;o.uy=rz*tx-rx*tz;o.uz=rx*ty-ry*tx;o.kl=lerp(p.kl[i],p.kl[j],t);o.kn=lerp(p.kn[i],p.kn[j],t);o.k=lerp(p.ky[i],p.ky[j],t);o.kv=lerp(p.kp[i],p.kp[j],t);o.g=ty/Math.sqrt(Math.max(1e-6,1-ty*ty));o.hw=lerp(p.hw[i],p.hw[j],t);o.island=lerp(p.island[i],p.island[j],t);o.bank=lerp(p.bank[i],p.bank[j],t);return o}
/* ---------- nearest(x,y,z,hint): which deck, and where on it ---------- */
const HC=48;
function index(p){let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(let i=0;i<p.N;i++){x0=Math.min(x0,p.x[i]);x1=Math.max(x1,p.x[i]);z0=Math.min(z0,p.z[i]);z1=Math.max(z1,p.z[i])}
  const h=p.h={x0,z0,nx:((x1-x0)/HC|0)+1,nz:((z1-z0)/HC|0)+1};const cell=i=>((p.z[i]-z0)/HC|0)*h.nx+((p.x[i]-x0)/HC|0);h.st=new Uint32Array(h.nx*h.nz+1);
  for(let i=0;i<p.N;i++)h.st[cell(i)+1]++;for(let i=0;i<h.st.length-1;i++)h.st[i+1]+=h.st[i];const f=h.st.slice();h.id=new Uint16Array(p.N);for(let i=0;i<p.N;i++)h.id[f[cell(i)]++]=i;return p}
// Local coordinates of a point about sample i: along, across, up from the road surface
const LC={a:0,x:0,h:0};
function loc(p,i,x,y,z){const o=i*3,dx=x-p.x[i],dy=y-p.y[i],dz=z-p.z[i];LC.a=dx*p.T[o]+dy*p.T[o+1]+dz*p.T[o+2];LC.x=dx*p.R[o]+dy*p.R[o+1]+dz*p.R[o+2];LC.h=dx*p.U[o]+dy*p.U[o+1]+dz*p.U[o+2]}
// Score a deck. Under you counts by how far you are over it; above you (more than BELOW) is heavily penalised: you cannot land on it from underneath
const BELOW=2.2,SIDE=6,NR={i:0,s:0,x:0,h:0,hw:0};
const score=(p,i)=>{const over=Math.max(0,Math.abs(LC.x)-p.hw[i]-SIDE);return over*over*4+LC.a*LC.a+(LC.h<-BELOW?4e4+LC.h*LC.h:LC.h*LC.h*.25)};
function walk(p,i,x,y,z){for(let n=0;n<40;n++){loc(p,i,x,y,z);const m=1-p.kl[i]*LC.x,d=Math.round(LC.a/(DS*Math.max(.35,m)));if(!d)break;const j=clamp(i+clamp(d,-6,6),0,p.N-1);if(j===i)break;i=j}loc(p,i,x,y,z);return i}
function nearest(p,x,y,z,hint=-1){
  if(hint>=0){const i=walk(p,clamp(hint/DS|0,0,p.N-1),x,y,z);if(Math.abs(LC.a)<DS*2&&Math.abs(LC.x)<p.hw[i]+SIDE&&LC.h>-BELOW&&LC.h<7){const m=Math.max(.35,1-p.kl[i]*LC.x);NR.i=i;NR.s=i*DS+LC.a/m;NR.x=LC.x;NR.h=LC.h;NR.hw=p.hw[i];return NR}}
  const h=p.h,cx=clamp((x-h.x0)/HC|0,0,h.nx-1),cz=clamp((z-h.z0)/HC|0,0,h.nz-1);let best=1e18,bi=-1,r=1;let keep=-1;
  // stay with the deck you were on while you are beside it and not yet below it, unless another is right under you
  if(hint>=0){const i=walk(p,clamp(hint/DS|0,0,p.N-1),x,y,z);if(Math.abs(LC.a)<DS*2&&Math.abs(LC.x)<p.hw[i]+40&&LC.h>-BELOW)keep=i}
  for(;;){for(let c=Math.max(0,cz-r);c<=Math.min(h.nz-1,cz+r);c++)for(let a=Math.max(0,cx-r);a<=Math.min(h.nx-1,cx+r);a++){if(r>1&&Math.abs(c-cz)<r&&Math.abs(a-cx)<r)continue;const q=c*h.nx+a;for(let e=h.st[q];e<h.st[q+1];e+=1){const i=h.id[e];if(i&1)continue;loc(p,i,x,y,z);const s=score(p,i);if(s<best){best=s;bi=i}}}
    if(best<4e4||r>8)break;if(bi>=0&&r>1)break;r++}
  if(keep>=0&&Math.abs(keep-bi)>12){loc(p,bi,x,y,z);if(Math.abs(LC.x)>p.hw[bi]+SIDE)bi=keep}
  const i=walk(p,bi,x,y,z),m=Math.max(.35,1-p.kl[i]*LC.x);NR.i=i;NR.s=i*DS+LC.a/m;NR.x=LC.x;NR.h=LC.h;NR.hw=p.hw[i];return NR}
/* ---------- Ground: a height field shaped only by the spans that touch it. Decks hang over it ---------- */
function groundOf(p,x,z,BASE=2){const h=p.h,cx=(x-h.x0)/HC|0,cz=(z-h.z0)/HC|0,r=3;const list=groundOf.l;list.length=0;
  for(let c=Math.max(0,cz-r);c<=Math.min(h.nz-1,cz+r);c++)for(let a=Math.max(0,cx-r);a<=Math.min(h.nx-1,cx+r);a++){const q=c*h.nx+a;for(let e=h.st[q];e<h.st[q+1];e++){const i=h.id[e];if(p.near[i]>15)continue;const dx=x-p.x[i],dz=z-p.z[i],d=dx*dx+dz*dz;let f=null;for(const o of list)if(Math.abs(o.i-i)<36){f=o;if(d<o.d){o.d=d;o.i=i}break}if(!f)list.push({i,d})}}
  let W=1e-7,Y=BASE*1e-7;for(const o of list){const i=o.i,q3=i*3,dx=x-p.x[i],dz=z-p.z[i],f=p.hw[i]+19,c=Math.cos(p.psi[i]),s=Math.sin(p.psi[i]),lat=clamp(dx*c+dz*s,-f,f),al=clamp(dx*s-dz*c,-6,6),q=Math.max(0,Math.sqrt(o.d)-f+1),w=(q+GW[0])**-GW[1];Y+=w*(p.y[i]+al*p.T[q3+1]-lat*Math.sin(p.bank[i])-1.1-p.near[i]*1.2);W+=w}
  return Y/W}
groundOf.l=[];const GW=groundOf.w=[1,2];
/* ---------- Expected speed: the game's own par driver (.56 rad/s of yaw), helped by bank ---------- */
const YAW=.56,YB=.55,TOP=80;
function speeds(p){const n=p.N,v=new Float64Array(n);for(let i=0;i<n;i++)v[i]=Math.min(TOP,YAW*(1+YB*Math.sin(Math.abs(p.bank[i])))/Math.max(1e-6,Math.abs(p.kl[i])));
  for(let i=n-2;i>=0;i--)v[i]=Math.min(v[i],Math.sqrt(v[i+1]**2+2*24*DS));v[0]=5;for(let i=1;i<n;i++)v[i]=Math.min(v[i],Math.sqrt(v[i-1]**2+2*DS*Math.max(.5,26*(1-(v[i-1]/86)**2.2)-13*p.T[i*3+1])));
  const t=new Float64Array(n);for(let i=1;i<n;i++)t[i]=t[i-1]+DS/((v[i]+v[i-1])/2);p.v=v;p.t=t;return p}
/* ---------- What the race asks for ---------- */
const make=(course='short',seed=0)=>{const p=speeds(index(build(course,seed)));p.stages=p.A.stages;p.timeLimit=p.stages.reduce((sum,stage)=>sum+stage.give,0);p.mark=Object.fromEntries(p.A.marks.map(m=>[m.name,m]));p.finish=p.mark.finish.s;return p};
// A point given along the road, across it and above it, in the world
const put=(p,s,x,h,o)=>{at(p,s,o);o.x+=o.rx*x+o.ux*h;o.y+=o.ry*x+o.uy*h;o.z+=o.rz*x+o.uz*h;return o};
// Online peers must agree on the layout and traffic schedule.
const API={VERSION:2,DS,RAD,DIVIDER,rngOf,make,at,islandAt,put,nearest,groundOf,clamp,lerp};
if(typeof module!=='undefined')module.exports=API;else root.RunRoad=API;
})(typeof window!=='undefined'?window:globalThis);
