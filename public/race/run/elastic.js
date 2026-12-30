// A single cage across head, trunk and tail keeps the face attached during a hit.
// Each vertex follows its enclosing eight nodes. Only the private skin is written.
window.makeElasticDriver = function (T, driver, material) {
  const nx=5, ny=8, nz=6, n=nx*ny*nz, dy=nx, dz=nx*ny;
  const nodes=()=>new Float32Array(n*3);
  const rest=nodes(), p=nodes(), v=nodes(), force=nodes(), links=[], skins=[];
  const low=[-1.55,-.22,-1.65], span=[3.1,3.85,4.5], count=[nx,ny,nz];
  const index=(x,y,z)=>3*(x+y*dy+z*dz);
  for(let z=0;z<nz;z++) for(let y=0;y<ny;y++) for(let x=0;x<nx;x++) {
    const i=index(x,y,z);
    rest.set([x,y,z].map((q,k)=>low[k]+q*span[k]/(count[k]-1)),i);
    for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++) for(let c=-1;c<=1;c++) {
      const j=index(x+a,y+b,z+c);
      if(j>=i || x+a<0 || x+a>=nx || y+b<0 || y+b>=ny || z+c<0 || z+c>=nz) continue;
      const length=Math.hypot(rest[i]-rest[j],rest[i+1]-rest[j+1],rest[i+2]-rest[j+2]);
      links.push([i,j,length, a*a+b*b+c*c===1?105:29]);
    }
  }
  // Keep the shoulder and hip sockets on the same elastic cage as the
  // clothing. Once released, each link follows the recorded XPBD direction.
  let rig,limbs,exampleFrames,flop,parts;
  const vec=()=>new T.Vector3(), joints=Array.from({length:14},vec);
  const delta=vec(),start=vec(),end=vec();
  function socket(out,x,y,z) {
    out.set(x,y,z);
    const a=(x-low[0])*4/span[0],b=(y-low[1])*7/span[1],c=(z-low[2])*5/span[2];
    for(let i=0;i<8;i++) {
      const j=index(Math.floor(a)+(i&1),Math.floor(b)+((i>>1)&1),Math.floor(c)+(i>>2));
      const w=(i&1?a%1:1-a%1)*(i&2?b%1:1-b%1)*(i&4?c%1:1-c%1);
      out.x+=w*force[j];out.y+=w*force[j+1];out.z+=w*force[j+2];
    }
    return out;
  }
  function articulate(crash,side,target) {
    const t=target/120;
    let frames=crash.rec;
    if(crash.example && !frames && t>.39) {
      if(!exampleFrames) {
        const sim=window.CrashSim,seed=crash.seed;
        exampleFrames=sim.simulate(sim.scenario(side?0:1,seed,crash.v),
          sim.launches(seed,1)[0],{record:1,T:.65}).rec;
      }
      frames=exampleFrames;
    }
    const cursor=Math.max(0,Math.min((frames?.length||1)-1,(t-.39)*55));
    const f=frames?.[Math.floor(cursor)], next=frames?.[Math.ceil(cursor)];
    const q=Math.min(1,Math.max(0,(t-.39)/.38)),mix=f?q*q*(3-2*q):0;
    const P=joints;
    socket(P[2],0,.74,.36);socket(P[1],0,1.27,.36);socket(P[0],0,1.91,.3);
    function link(i,a,b,len,x,y,z) {
      socket(end,x,y,z);
      if(mix) {
        const sample=k=>f[k]+(next[k]-f[k])*(cursor%1);
        const diff=k=>sample(3*b+k)-sample(3*a+k);
        delta.set(diff(0),diff(1),-diff(2)).divideScalar(window.CrashSim.CFG.S);
        delta.clampLength(.7*len,1.4*len);
        end.lerp(delta.add(start),mix);
      }
      rig.segment(i,start,end,len,1);
      P[b].copy(end);start.copy(end);
    }
    for(let i=0;i<2;i++) {
      const s=i?1:-1;
      socket(start,.27*s,1.24,.34);
      link(i,3+i,5+i,.29,.44*s,1.1,.12);
      link(i+2,5+i,7+i,.3,.22*s,1.16,-.1);
      socket(start,.15*s,.76,.36);
      link(i+4,2,9+i,.46,.25*s,.84,-.08);
      link(i+6,9+i,11+i,.43,.25*s,.74,-.48);
    }
    rig.solve(P[2],P[1],P[0]);
  }
  function bind(u,shapes) {
    if(parts)for(const {m} of parts.slice(3))m.geometry.dispose();
    if(limbs)for(const g of Object.values(limbs))g.dispose();
    rig=limbs=null;
    if(shapes) {
      rig=window.makeToonRig(T);limbs=shapes.limbs(shapes);
      const body=shapes.body(shapes);
      u={...u,torso:{geometry:body,position:new T.Vector3(0,.74,.36)}};
    }
    for(const skin of skins) skin.g.dispose();
    parts=[];skins.length=0; driver.clear();
    for(const o of [u.head,u.torso,u.tail]) {
      const g=o.geometry.clone(), pos=g.attributes.position, m=new T.Mesh(g,material);
      g.translate(o.position.x,o.position.y,o.position.z-(o===u.tail?.32:0));
      m.frustumCulled=false; driver.add(m);parts.push({m,offset:o.position.clone().add(new T.Vector3(0,0,o===u.tail?-.32:0))});
      pos.setUsage(T.DynamicDrawUsage);
      const ids=new Uint16Array(pos.count*8), weights=new Float32Array(ids.length);
      const cell=[0,0,0], f=[0,0,0];
      for(let i=0;i<pos.count;i++) {
        for(let k=0;k<3;k++) {
          const u=(pos.array[i*3+k]-low[k])*(count[k]-1)/span[k];
          cell[k]=Math.min(count[k]-2,Math.max(0,Math.floor(u)));
          f[k]=Math.min(1,Math.max(0,u-cell[k]));
        }
        for(let j=0;j<8;j++) {
          ids[i*8+j]=index(cell[0]+(j&1),cell[1]+((j>>1)&1),cell[2]+(j>>2));
          weights[i*8+j]=(j&1?f[0]:1-f[0])*(j&2?f[1]:1-f[1])*(j&4?f[2]:1-f[2]);
        }
      }
      skins.push({g,pos,ids,weights,base:pos.array.slice()});
    }
    flop=window.makeFlop?.(T,skins[0].g,skins[2].g,u.tail.position.clone().add(new T.Vector3(0,0,-.32)));
    if(rig) {
      u.torso.geometry.dispose();
      const meshes=['arm','arm','hand','hand','thigh','thigh','shin','shin'].map(k=>{
        const m=new T.Mesh(limbs[k],material);m.frustumCulled=false;return m;
      });
      rig.attach(driver,meshes);
      rig.bindFlex(parts[1].m,meshes,parts[1].offset);
      meshes.forEach(m=>parts.push({m,offset:new T.Vector3()}));
    }
  }
  let key=null,tick=0;
  function step(side,strength) {
    const t=tick/120, dt=1/120;
    for(let i=0;i<p.length;i+=3) {
      const x=rest[i],y=rest[i+1],z=rest[i+2];
      // Load starts at seat height. The soft extremities lag behind the torso.
      const h=Math.max(0,y-.55), delay=.075+h*.054+Math.abs(z)*.025;
      const load=Math.exp(-(((t-delay)/.088)**2))*strength;
      const release=Math.exp(-(((t-delay-.25)/.086)**2))*strength;
      const k=103-13*Math.min(h,2);
      for(let j=i;j<i+3;j++) force[j]=(rest[j]-p[j])*k-v[j]*4.6;
      force[i]+=load*(side?36*side*h-37*x:34*x)+release*(side?-25*side*h:-14*x);
      force[i+1]+=(-49*load+33*release)*(y-.65);
      force[i+2]+=load*(side?27*z:-29*h-36*z)+release*(side?-12*z:19*h+12*z);
    }
    for(let k=0;k<links.length;k++) {
      const link=links[k],i=link[0],j=link[1];
      const x=p[j]-p[i],y=p[j+1]-p[i+1],z=p[j+2]-p[i+2];
      const s=link[3]*(1-link[2]/Math.max(.01,Math.sqrt(x*x+y*y+z*z)));
      force[i]+=s*x;force[i+1]+=s*y;force[i+2]+=s*z;
      force[j]-=s*x;force[j+1]-=s*y;force[j+2]-=s*z;
    }
    for(let i=0;i<p.length;i++){v[i]+=force[i]*dt;p[i]+=v[i]*dt;}
    tick++;
  }
  function pose(crash,side,strength,target) {
    for(const {m} of parts){m.matrixAutoUpdate=false;m.matrix.identity();m.matrixWorldNeedsUpdate=true}
    if(key!==crash)exampleFrames=null;
    if(key!==crash || tick>target) {key=crash;tick=0;p.set(rest);v.fill(0);}
    while(tick<target) step(side,strength);
    for(let i=0;i<p.length;i++) force[i]=p[i]-rest[i];
    if(rig)articulate(crash,side,target);
    for(const {g,pos,base,ids,weights} of skins) {
      for(let i=0;i<pos.count;i++) {
        let x=0,y=0,z=0;
        for(let j=i*8;j<i*8+8;j++) {
          const q=ids[j],w=weights[j];
          x+=force[q]*w;y+=force[q+1]*w;z+=force[q+2]*w;
        }
        pos.setXYZ(i,base[i*3]+x,base[i*3+1]+y,base[i*3+2]+z);
      }
      pos.needsUpdate=true;
    }
    const age=Math.max(0,target/120-.07);
    const clock=crash.example||!crash.rec?age:.4+crash.T;
    rig?.flex(crash,clock,crash.rec||exampleFrames,true);
    flop?.pose(crash,clock,crash.rec||exampleFrames,side,strength,true);
  }
  // Bring both cameras onto the same animated pose before the dissolve.
  // Each close-up mesh has its own local origin, baked into its vertices.
  const from=new T.Matrix4(),to=new T.Matrix4(),parent=new T.Matrix4();
  const a=new T.Vector3(),b=new T.Vector3(),s=new T.Vector3(),t=new T.Vector3();
  const q=new T.Quaternion(),r=new T.Quaternion();
  function match(targets,frame,travel,mix) {
    driver.updateWorldMatrix(true,true);
    parts.forEach(({m,offset},i)=>{
      parent.copy(m.parent.matrixWorld).invert();
      from.copy(m.matrixWorld);
      from.setPosition(a.copy(offset).applyMatrix4(from));
      to.multiplyMatrices(frame,targets[i].matrixWorld);
      from.decompose(a,q,s);to.decompose(b,r,t);b.add(travel);
      from.compose(a.lerp(b,mix),q.slerp(r,mix),s.lerp(t,mix));
      from.setPosition(a.copy(offset).negate().applyMatrix4(from));
      m.matrix.multiplyMatrices(parent,from);m.matrixWorldNeedsUpdate=true;
    });
  }
  return {bind,pose,match};
};
