// Body-space impacts deform only the affected vehicle. Keep a rest pose for
// calculating falloff so repeated hits fold the same panel, not its neighbors.
window.makePanels = T => {
  const damaged = new Map();
  function release(mesh) {
    const part = damaged.get(mesh);
    if (!part) return;
    mesh.geometry = part.rest;
    part.geo.dispose();
    damaged.delete(mesh);
  }
  function sync(mesh, hits, traffic=false) {
    if (!hits?.length) return;
    let part = damaged.get(mesh);
    if (!part) {
      const rest = mesh.geometry, geo = rest.clone();
      if (!rest.boundingBox) rest.computeBoundingBox();
      part = {rest,geo,last:null};
      damaged.set(mesh,part);
    }
    mesh.geometry = part.geo;
    if (hits[hits.length-1] === part.last) return;
    const start = hits.indexOf(part.last)+1;
    const {rest,geo} = part, pos = geo.attributes.position, base = rest.attributes.position;
    const {min,max} = rest.boundingBox;
    const w = (max.x-min.x)*.5, l = (max.z-min.z)*.5, h = max.y-min.y;
    const wear = geo.attributes.wear, colors = geo.attributes.color;
    for (let j=start;j<hits.length;j++) {
      const hit=hits[j], side=Math.abs(hit.x)===1 && Math.abs(hit.z)<1;
      const cx=hit.x*w, cz=hit.z*l, cy=min.y+Math.min(.74,h*.44);
      const radius=(traffic ? .95 : .73)+.48*hit.force;
      const depth=(traffic ? .43 : .36)*hit.force;
      for(let i=0;i<pos.count;i++) {
        const x=base.getX(i), y=base.getY(i), z=base.getZ(i);
        const dx=x-cx, dy=y-cy, dz=z-cz;
        const d2=(dx*dx+dy*dy*1.35+dz*dz)/(radius*radius);
        if(d2>=1) continue;
        const weight=(1-d2)**2 * (traffic ? Math.min(1,(y-min.y)*3.5) : 1);
        const fold=Math.sin(19*dy+6*(side?dz:dx));
        const push=weight*depth*(1+.19*fold);
        // Bound crush travel, keep the floor and cockpit intact, and buckle
        // the lip upwards. Coincident UV-seam vertices use identical offsets.
        const move=(v,origin,delta,limit)=>origin+Math.max(-limit,Math.min(limit,v-origin+delta));
        pos.setXYZ(i,move(pos.getX(i),x,side?-hit.x*push:0,w*.37),
          move(pos.getY(i),y,push*(.28+.19*fold),h*.23),
          move(pos.getZ(i),z,side?0:-hit.z*push,Math.min(.6,l*.34)));
        if(wear) wear.setX(i,Math.min(1,wear.getX(i)+weight*hit.force*1.8));
        if(colors) {
          const shade=1-weight*hit.force*.55;
          colors.setXYZ(i,colors.getX(i)*shade,colors.getY(i)*shade,colors.getZ(i)*shade);
        }
      }
    }
    part.last=hits[hits.length-1];
    pos.needsUpdate=true;
    if(wear) wear.needsUpdate=true;
    if(colors) colors.needsUpdate=true;
    geo.computeVertexNormals(); geo.computeBoundingSphere();
  }
  return {sync,release,reset(){for(const m of damaged.keys())release(m);}};
};
