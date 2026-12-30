// Fox Meshy skin, in joint order. Parent index and rest pivot in metres.
// Retarget onto the procedural body so fursona volumes and colors stay intact.
window.makeToonRig = function(T) {
  const bind = [
    ["Hips",-1,-0.00367,0.58447,0.08912],
    ["Spine02",0,-0.00367,0.67173,0.08271],
    ["Spine01",1,-0.00367,0.75898,0.0763],
    ["Spine",2,-0.00367,0.84888,0.0697],
    ["neck",3,-0.00367,0.8942,0.06637],
    ["Head",4,-0.00367,0.9622,0.06138],
    ["head_end",5,0.01455,1.4685,0.0931],
    ["headfront",5,-0.00367,0.9622,0.32221],
    ["LeftShoulder",3,0.02787,0.87567,0.06774],
    ["LeftArm",8,0.15404,0.87567,0.06932],
    ["LeftForeArm",9,0.28973,0.85,0.06956],
    ["LeftHand",10,0.4401,0.84267,0.06956],
    ["RightShoulder",3,-0.03301,0.87201,0.06799],
    ["RightArm",12,-0.15037,0.87201,0.06962],
    ["RightForeArm",13,-0.30074,0.84633,0.06956],
    ["RightHand",14,-0.4511,0.84267,0.06956],
    ["LeftUpLeg",0,0.08257,0.52755,0.08912],
    ["LeftLeg",16,0.12836,0.29987,0.11297],
    ["LeftFoot",17,0.13203,0.10183,0.1234],
    ["LeftToeBase",18,0.13551,0.06069,0.19641],
    ["RightUpLeg",0,-0.08386,0.52755,0.08912],
    ["RightLeg",20,-0.1247,0.29987,0.11297],
    ["RightFoot",21,-0.1357,0.10549,0.1234],
    ["RightToeBase",22,-0.13917,0.06049,0.19632]
  ];
  const V=()=>new T.Vector3(), bones=[], frames=[], rest=[], inv=new T.Matrix4();
  for(const [name,parent,x,y,z] of bind) {
    const bone=new T.Bone();bone.name=name;bone.matrixAutoUpdate=false;
    bones.push(bone);rest.push(new T.Vector3(x,y,z));frames.push(new T.Matrix4());
    if(parent>=0) bones[parent].add(bone);
  }
  // The fox faces +Z in the GLB, -Z in the kart. Paw geometry extends
  // from the forearm and shin, so it follows those bones without a gap.
  const slots=[9,13,10,14,16,20,17,21];
  function attach(group,limbs) {
    group.add(bones[0]);
    limbs.forEach((mesh,i)=>{mesh.matrixAutoUpdate=false;mesh.matrix.identity();bones[slots[i]].add(mesh)});
  }
  const temp=V(), axis=V(), right=V(), depth=V();
  function segment(i,a,b,len,size,thickness=1) {
    axis.subVectors(b,a);
    const l=Math.max(.001,axis.length()),k=l/(len*size);
    if(l<=.001)axis.set(0,1,0);else axis.divideScalar(l);
    right.set(1,0,0).addScaledVector(axis,-axis.x);
    if(right.lengthSq()<.02) right.set(0,0,1).addScaledVector(axis,-axis.z);
    right.normalize();depth.crossVectors(right,axis);
    const w=size*Math.max(.6,Math.min(1.5,1/Math.sqrt(k)))*thickness;
    frames[slots[i]].makeBasis(right.multiplyScalar(w),axis.multiplyScalar(l/len),depth.multiplyScalar(w)).setPosition(a);
  }
  function solve(hip,chest,head) {
    // Resolve model-space physics targets into the Meshy bone hierarchy.
    // Interpolate the rigid chest constraint over the three spine links.
    frames[0].makeTranslation(hip.x,hip.y,hip.z);
    for(let i=1;i<=3;i++) frames[i].identity().setPosition(temp.lerpVectors(hip,chest,
      (rest[i].y-rest[0].y)/(rest[3].y-rest[0].y)));
    frames[4].identity().setPosition(temp.lerpVectors(chest,head,.2));
    frames[5].identity().setPosition(head);
    for(const i of [6,7,8,11,12,15,18,19,22,23]) {
      const p=bind[i][1];
      frames[i].copy(frames[p]);
      if(i===11||i===15||i===18||i===22) {
        temp.set(0,i<16?.3:.43,0).applyMatrix4(frames[p]);
      } else {
        temp.subVectors(rest[i],rest[p]);temp.x*=-1;temp.z*=-1;
        temp.applyMatrix4(frames[p]);
      }
      frames[i].setPosition(temp);
    }
    bones.forEach((b,i)=>{
      const parent=bind[i][1];
      if(parent<0)b.matrix.copy(frames[i]);
      else b.matrix.multiplyMatrices(inv.copy(frames[parent]).invert(),frames[i]);
      b.matrixWorldNeedsUpdate=true;
    });
  }
  // Additional compliant links in the same skeleton. The fursona generator
  // combines feet and shins, so weight only the paw end of each private mesh.
  const links=[],turn=new T.Quaternion(),v=V();
  let key,tick=0;
  function flexBone(name,parent,mesh,pivot,point,sign,torso=false) {
    const bone=new T.Bone();bone.name=name;bone.position.copy(pivot);bones[parent].add(bone);
    const p=mesh.geometry.attributes.position,indices=[],weights=[];
    for(let i=0;i<p.count;i++) {
      const y=p.getY(i)-pivot.y;
      const w=torso?Math.max(0,1-(y/.34)**2):Math.min(1,Math.max(0,(y+.05)/.11));
      if(w>0){indices.push(i);weights.push(w)}
    }
    links.push({bone,p,pivot,point,sign,indices,weights,rest:p.array.slice(),torso,a:0,w:0,b:0,u:0});
  }
  function bindFlex(body,limbs,bodyOrigin=V()) {
    flexBone('Belly',2,body,bodyOrigin.clone().add(V().set(0,.27,0)),1,1,true);
    for(let i=0;i<2;i++){
      const sign=i?1:-1;
      for(const j of [2+i,6+i]){
        const m=limbs[j];
        m.geometry=m.geometry.clone();
        flexBone((i?'Right':'Left')+(j<4?'Paw':'Heel'),slots[j],m,V().set(0,j<4?.235:.36,0),j<4?7+i:11+i,sign);
      }
    }
  }
  function flex(c,time,frames,elastic=false) {
    const target=Math.round(120*time);
    if(c!==key||target<tick){
      key=c;tick=0;
      for(const l of links)l.a=l.b=l.w=l.u=0;
    }
    while(tick<target){
      const j=++tick-49,F=frames?.[j],B=frames?.[j-1],A=frames?.[j-2];
      for(const l of links){
        const i=l.point*3,rate=l.torso?16:l.point<10?21:18,limit=l.torso?.53:1.15;
        if(tick===1||tick===49){
          const kick=(tick===1?-1:1)*(l.torso?7:19);
          l.w+=kick*(l.point<10?1:-1);l.u+=kick*l.sign*.62;
        }
        if(A&&B&&F){
          const dv=k=>Math.max(-9,Math.min(9,(F[k]-2*B[k]+A[k])*120));
          l.w+=.74*dv(i+1)-.55*dv(i+2);l.u+=.75*dv(i)+l.sign*.25*dv(i+2);
        }
        l.w-=(l.a*rate*rate+l.w*rate*.37)/120;l.u-=(l.b*rate*rate+l.u*rate*.4)/120;
        l.a+=l.w/120;l.b+=l.u/120;
        if(Math.abs(l.a)>limit){l.a=Math.sign(l.a)*limit;l.w*=-.23}
        if(Math.abs(l.b)>limit){l.b=Math.sign(l.b)*limit;l.u*=-.23}
      }
    }
    for(const {bone,p,pivot,indices,weights,rest,torso,a,b} of links) {
      bone.rotation.set(a,0,b);
      for(let j=0;j<indices.length;j++){
        const i=indices[j],w=weights[j];
        v.fromArray(rest,i*3);
        if(torso){
          // Keep shoulders and pelvis pinned while the waist bows.
          if(elastic)v.fromBufferAttribute(p,i);
          v.x+=w*.23*b;v.z+=w*.24*a;
        }else v.sub(pivot).applyQuaternion(turn.identity().slerp(bone.quaternion,w)).add(pivot);
        p.setXYZ(i,v.x,v.y,v.z);
      }
      p.needsUpdate=true;
    }
  }
  return {attach,segment,solve,bones,bindFlex,flex};
};
