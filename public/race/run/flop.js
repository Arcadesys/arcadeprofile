// Two damped angular springs per appendage. Integrate on the ragdoll clock,
// including skipped samples, so slow motion and seeking give the same pose.
window.makeFlop = function(T,head,tail,tailOrigin=new T.Vector3()) {
  const chains=[], point=new T.Vector3(), euler=new T.Euler();
  const rotations=Array.from({length:33},()=>new T.Quaternion());
  function bind(g,isTail) {
    const {position,normal,part}=g.attributes, groups=new Map();
    for(let i=0;i<position.count;i++) {
      const id=part?.getX(i)||0;
      if(!isTail && id!==3 && id!==4)continue;
      if(!groups.has(id))groups.set(id,[]);
      groups.get(id).push(i);
    }
    for(const [id,indices] of groups) {
      const root=tailOrigin.clone();
      if(!isTail) {
        // First ring of the procedural outer ear, including head scale.
        root.set(0,0,0);
        const count=Math.min(14,Math.floor(indices.length/6));
        if(!count)continue;
        for(let i=0;i<count;i++)root.add(point.fromBufferAttribute(position,indices[i*6]));
        root.divideScalar(count);
      }
      let length=0;
      const offsets=new Float32Array(indices.length*3), normals=new Float32Array(offsets.length);
      indices.forEach((i,j)=>{
        point.fromBufferAttribute(position,i).sub(root).toArray(offsets,3*j);
        length=Math.max(length,point.length());
        point.fromBufferAttribute(normal,i).toArray(normals,3*j);
      });
      if(length<.08 || (isTail && length<.13))continue;
      const bands=indices.map((_,j)=>Math.max(0,Math.min(32,
        (point.fromArray(offsets,j*3).length()/length-.13)*37)));
      const side=isTail?(id?Math.sin(id*2.4)*.55:0):id===3?-1:1;
      const rate=(isTail?12:16)*(1+.075*side)/Math.sqrt(Math.max(.54,length));
      chains.push({isTail,indices,position,normal,root,offsets,normals,bands,side,rate,
        angle:new Float64Array(6),velocity:new Float64Array(6)});
    }
  }
  bind(head,false);bind(tail,true);
  let key,tick=0;
  function step(i,frames,wall,strength) {
    // Recorded coordinates are right, up and forward. Project the change
    // in velocity onto the tumbling body's right and forward directions.
    const j=i-49,f=frames?.[j],b=frames?.[j-1],a=frames?.[j-2];
    let rx=1,ry=0,rz=0,fx=0,fy=0,fz=1;
    if(f) {
      rx=f[12]-f[9];ry=f[13]-f[10];rz=f[14]-f[11];
      const l=Math.hypot(rx,ry,rz)||1;rx/=l;ry/=l;rz/=l;
      const x=f[3]-f[6],y=f[4]-f[7],z=f[5]-f[8];
      fx=ry*z-rz*y;fy=rz*x-rx*z;fz=rx*y-ry*x;
      const m=Math.hypot(fx,fy,fz)||1;fx/=m;fy/=m;fz/=m;
    }
    for(const {angle:q,velocity:v,isTail,rate,side:s} of chains) {
      const h=isTail?6:0;
      if(i===1||i===49) {
        const impulse=(i===1?1:-1.18)*strength;
        v[0]+=(isTail?10:-14)*(1+s*.16)*impulse;
        v[1]+=(wall*9+s*5)*impulse;
        v[2]+=(isTail?9:3)*(wall||.6)*impulse;
      }
      if(a&&b&&f) {
        const dv=k=>120*(f[k]-2*b[k]+a[k]);
        const x=dv(h),y=dv(h+1),z=dv(h+2);
        const limit=n=>Math.max(-8,Math.min(8,n));
        v[0]+=limit(.62*(fx*x+fy*y+fz*z)+(isTail?.42:-.17*s)*y);
        v[1]+=limit(.58*(rx*x+ry*y+rz*z)-s*.16*y);
        v[2]-=limit((isTail?.56:.15)*(rx*x+ry*y+rz*z));
      }
      // Slipstream bends a raised tail back as the hips leave the seat.
      // The short replay recording ends in midair, so fade its drag out.
      const air=frames?.length && j>0 ? Math.min(j,frames.length-1):0;
      const speed=air?120*Math.abs(frames[air][8]-frames[air-1][8]):0;
      const drag=isTail?Math.min(.94,speed/36)*Math.exp(-Math.max(0,j-air)/65):0;
      for(let k=0;k<6;k++) {
        const w=k<3?rate:rate*1.46;
        const target=k<3?(k===0?drag:0):q[k-3];
        v[k]+=((target-q[k])*w*w-w*(k<3?.43:.96)*v[k])/120;
        q[k]+=v[k]/120;
        if(Math.abs(q[k])>1.12){q[k]=Math.sign(q[k])*1.12;v[k]*=-.24}
      }
    }
  }
  const next=new T.Vector3(),nextOffset=new T.Vector3();
  function rotate(data,k,lo,frac) {
    point.fromArray(data,k).applyQuaternion(rotations[lo]);
    if(frac)point.lerp(next.fromArray(data,k).applyQuaternion(rotations[lo+1]),frac);
  }
  function pose(crash,seconds,frames,wall,strength,additive=false) {
    const target=Math.max(0,Math.round(seconds*120));
    if(crash!==key||target<tick) {
      key=crash;tick=0;
      for(const c of chains){c.angle.fill(0);c.velocity.fill(0)}
    }
    while(tick<target)step(++tick,frames,wall,strength);
    for(const {angle:q,position,normal,indices,offsets,normals,bands,root} of chains) {
      for(let i=0;i<=32;i++) {
        const u=i/32,base=u*(1-.74*u),tip=.74*u*u;
        rotations[i].setFromEuler(euler.set(base*q[0]+tip*q[3],base*q[2]+tip*q[5],base*q[1]+tip*q[4]));
      }
      for(let j=0;j<indices.length;j++) {
        const i=indices[j],k=3*j,r=bands[j],lo=Math.floor(r),frac=r-lo;
        rotate(offsets,k,lo,frac);
        if(additive)point.add(next.fromBufferAttribute(position,i).sub(nextOffset.fromArray(offsets,k)));
        else point.add(root);
        position.setXYZ(i,point.x,point.y,point.z);
        rotate(normals,k,lo,frac);normal.setXYZ(i,point.x,point.y,point.z);
      }
      position.needsUpdate=normal.needsUpdate=true;
    }
  }
  return {pose};
};
