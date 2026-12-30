// Create a private, finer skin on the struck end of the vehicle. Shared
// traffic geometry never changes. Each frame is sampled from rest for scrubbing.
(function(root){
  function panel(T,source,car,offset,ds,contact,front=car.kind==='rig') {
    const dir=car.kind==='rig'?-1:1, lateral=ds!==undefined;
    const face=lateral?dir*(Math.sign(offset)||1):front?-1:1, end=(lateral?car.w:car.l)*.5;
    const axis=lateral?0:2, along=2-axis;
    const center=lateral?dir*Math.max(-car.l*.45,Math.min(car.l*.45,ds)):dir*offset;
    const g=new T.BufferGeometry(),xyz=[],rgb=[],p=source.attributes.position,c=source.attributes.color;
    const pt=i=>[p.getX(i),p.getY(i),p.getZ(i),c.getX(i),c.getY(i),c.getZ(i)];
    function split(a,b,d,n) {
      if(n && (contact ? [0,1,2].every(k=>Math.min(a[k],b[k],d[k])<contact.p[k]+1.5 &&
          Math.max(a[k],b[k],d[k])>contact.p[k]-1.5) : Math.max(a[axis]*face,b[axis]*face,d[axis]*face)>end-2.1)) {
        const ab=a.map((v,i)=>(v+b[i])*.5),ad=a.map((v,i)=>(v+d[i])*.5),bd=b.map((v,i)=>(v+d[i])*.5);
        split(a,ab,ad,n-1);split(ab,b,bd,n-1);split(ad,bd,d,n-1);split(ab,bd,ad,n-1);return;
      }
      for(const v of [a,b,d]){xyz.push(v[0],v[1],v[2]);rgb.push(v[3],v[4],v[5])}
    }
    for(let i=0;i<p.count;i+=3){
      const a=pt(i),b=pt(i+1),d=pt(i+2);
      const size=Math.max(...[0,1,2].map(k=>Math.max(a[k],b[k],d[k])-Math.min(a[k],b[k],d[k])));
      split(a,b,d,Math.min(5,Math.max(0,Math.ceil(Math.log2(size/.17)))));
    }
    const pos=new T.Float32BufferAttribute(xyz,3),col=new T.Float32BufferAttribute(rgb,3);
    g.setAttribute('position',pos);g.setAttribute('color',col);
    const delta=new Float32Array(xyz.length),scuff=new Float32Array(xyz.length);
    for(let i=0;i<xyz.length;i+=3){
      if(contact){
        const {p,n}=contact,dx=xyz[i]-p[0],dy=xyz[i+1]-p[1],dz=xyz[i+2]-p[2];
        const r=Math.hypot(dx,dy,dz),load=Math.max(0,1-r*r/1.82)**2;
        const crease=Math.sin(r*17+.8*Math.sin(dx*11+dy*7+dz*9));
        for(let k=0;k<3;k++){
          delta[i+k]=-n[k]*load*(.66+.105*crease);
          scuff[i+k]=load*(crease>.72?.69-rgb[i+k]:-.48*rgb[i+k]);
        }
        continue;
      }
      const x=xyz[i+along],y=xyz[i+1],z=xyz[i+axis],dx=x-center,depth=Math.max(0,end-face*z);
      const load=Math.max(0,1-depth/2.1)**2*Math.exp(-.54*dx*dx-.65*(y-.85)**2);
      const fold=Math.asin(.995*Math.sin(x*8+y*6+depth*11+.7*Math.sin(x*5-y*3)));
      delta[i+along]=load*(.27*dx+.09*fold);
      delta[i+1]=load*(.37+.18*fold+.16*x);
      delta[i+axis]=-face*load*(1.13+.16*fold);
      for(let k=0;k<3;k++)scuff[i+k]=load*(Math.abs(fold)>.96?.72-rgb[i+k]:-.48*rgb[i+k]);
    }
    // Classify whole triangles before damage, so lights, wheels and the
    // crushed nose move together around the fifth wheel.
    const tractor=[];
    if(car.kind==='truck'||car.kind==='rig'){
      for(let i=0;i<xyz.length;i+=9)if(xyz[i+2]+xyz[i+5]+xyz[i+8]<-1.95*3)tractor.push(i);
    }
    let last=-1,angle=0;
    function pose(f,hinge=0) {
      if(f===last && angle===hinge)return;
      last=f;angle=hinge;
      for(let i=0;i<xyz.length;i++){pos.array[i]=xyz[i]+f*delta[i];col.array[i]=rgb[i]+f*scuff[i]}
      if(hinge){
        const si=Math.sin(hinge),co=Math.cos(hinge),a=pos.array;
        for(const i of tractor)for(let j=i;j<i+9;j+=3){
          const x=a[j],z=a[j+2]+1.95;
          a[j]=co*x+si*z;a[j+2]=co*z-si*x-1.95;
        }
      }
      pos.needsUpdate=col.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
    }
    pose(0);return {g,pose};
  }
  function pieces(T,parent) {
    const metal=new T.MeshStandardMaterial({color:0xb9c4cd,metalness:.46,roughness:.39});
    const lens=new T.MeshStandardMaterial({color:0xeb2811,emissive:0x6a0d01});
    const list=[-1,0,1].map(side=>{
      const g=new T.Group();g.visible=false;parent.add(g);
      function add(geo,mat){const m=new T.Mesh(geo,mat);m.castShadow=true;g.add(m);return m}
      if(side){
        const lamp=add(new T.CylinderGeometry(.17,.143,.16,18),metal);lamp.rotation.x=Math.PI/2;
        add(new T.SphereGeometry(.142,14,8),lens).position.z=.055;
      }else for(const i of [-1,1]){
        const bar=add(new T.BoxGeometry(.48,.14,.12),metal);
        bar.position.set(i*.21,.035,0);bar.rotation.z=i*.23;
      }
      return g;
    });
    function sample(c,t,place) {
      list.forEach((g,i)=>{
        const path=c?.b?.parts?.[i];
        g.visible=!!path?.length && t>=0;
        if(!g.visible)return;
        const u=Math.min(path.length-1,Math.max(0,t*120-1)),a=path[Math.floor(u)],b=path[Math.ceil(u)];
        const v=k=>a[k]+(b[k]-a[k])*(u%1);
        place(g,v(0),v(1),v(2));
        g.rotation.set(t*(i===1?9:16),t*(i-1)*12,t*6+i);
      });
    }
    return {sample,dispose(){for(const g of list){parent.remove(g);g.children.forEach(m=>m.geometry.dispose())}metal.dispose();lens.dispose()}};
  }
  // Convert the struck body point and outward face normal from the road
  // frame to the car mesh. A rig faces against the flow of traffic.
  function contact(c,e,b,car){
    const f=c.rec[Math.max(0,Math.min(c.rec.length-1,Math.round(e.tp*120)-1))];
    const j=e.i*3,d=car.kind==='rig'?-1:1,limit=(x,h)=>Math.max(-h,Math.min(h,x));
    const p=[d*limit(f[j]-b.x,b.hx),Math.max(.1,Math.min(car.h,f[j+1])),
      -d*limit(f[j+2]-b.z-b.vz*e.tp,b.hz)];
    return {p,n:[d*e.n[0],e.n[1],-d*e.n[2]]};
  }
  root.RunWreck={panel,pieces,contact};
})(typeof window==='undefined'?globalThis:window);
