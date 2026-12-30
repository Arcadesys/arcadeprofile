// Fixed roadside clusters use the course's existing spatial batches. Only
// broken objects move, in one bounded pool shared by all camera panes.
window.makeStreets = ({T,kit,propMat,GLOW,scenery}, p, scene, scatter, ground, basis) => {
  const {put,at} = RunRoad, list = new Map(), dummy = new T.Object3D();
  const shapes = {};
  for (const [i, paint] of ['#d84139','#258d99','#e7a837'].entries()) {
    const k = kit().box('#673f35',6,5,10,0,1,0).box(paint,6,3,10,0,4,0);
    for (const side of [-1,1]) {
      k.box('#234353',.2,1.65,8,side*3,4,0);
      for(let j=-4;j<=4;j+=2) k.box('#ffffde',.25,2,.13,side*3,4,j);
      k.box('#fff2d1',4,.22,11,side*1.8,6,0,[0,0,-side*.25]);
      for(let j=-5;j<=5;j++) k.box(j%2 ? paint : '#fff7d4',1.8,.18,.99,side*3.75,5,j,[0,0,-side*.25]);
    }
    shapes['hut'+i]=k.done();
  }
  const barn=kit().box('#ad4031',12,10,19,0,3,0);
  for(const q of [-1,1]) {
    barn.box('#453c43',8,.45,20,q*3.2,10,0,[0,0,-q*.56]);
    barn.box('#4e2a27',.4,6,6,q*6,3,0);
    for(const t of [-1,1]) barn.box('#ffe8be',.45,.3,8.3,q*6,3,0,[t*.78,0,0]);
    barn.cyl('#c4c6c2',3,3,16,0,6,q*13,12).cone('#753e32',3.2,3,0,15.5,q*13,12);
  }
  shapes.barn=barn.done();
  const rail=kit();
  for(const z of [-4,0,4]) rail.box('#7f522e',.3,2.5,.3,0,.3,z);
  for(const y of [.45,1.25]) rail.box('#ffc781',.2,.22,12,0,y,0);
  shapes.rail=rail.done();
  const peak=kit().cone('#687991',18,47,0,13,0,7).cone('#ecfaff',9,23,0,25.6,0,7);
  shapes.peak=peak.done();
  for(let i=0;i<3;i++){
    const tower=kit().box(['#282646','#35375b','#27284c'][i],14,64,18,0,25,0);
    const neon=[GLOW(.12,.84,1),GLOW(1,.14,.49),GLOW(1,.6,.14)][i];
    for(const q of [-1,1]){
      for(let j=0;j<12;j++){
        const color=(j+i)%4===0?neon:'#757293';
        tower.box(color,.18,1.2,14,q*7,4+4*j,0);
        tower.box(color,11,1.2,.18,0,4+4*j,q*9);
      }
      tower.box(neon,.4,57,.4,q*7,28.5,q*9);
    }
    shapes['tower'+i]=tower.box('#26203a',10,6,10,0,60,0).box(neon,15,.6,19,0,57,0).done();
  }
  shapes.beacon=kit().cyl('#342653',.6,1,18,0,8,0)
    .add(new T.TorusGeometry(5,.46,6,24),GLOW(.14,.91,1),[0,18,0])
    .add(new T.TorusGeometry(3.8,.26,6,24),GLOW(1,.24,.47),[0,18,0])
    .ball('#ffca49',1.4,0,18,0).done();
  // The elevated approaches tie the lamp and beacon masts back into the deck.
  for(const side of [-1,1]) {
    shapes['anchor'+side]=kit().box('#39314e',8,.85,1.1,-side*3.9,-.75,0)
      .box('#575275',7,.48,.68,-side*3.1,-2.05,0,[0,0,side*.38]).done();
  }
  const lamp=kit().cyl('#273451',.1,.22,10,0,4,0);
  for(const q of [-1,1]) lamp.box('#363b54',3,.16,.22,q*1.4,9,0)
    .box(GLOW(1,.82,.44),2.2,.22,.58,q*1.8,8.82,0);
  shapes.light=lamp.done();
  // Keep every footprint off other stretches of the winding road.
  function place(key,s,side,distance,scale,radius,raised=false) {
    const o=put(p,s,side*distance,0,{});
    if(radius>0) for(let j=0;j<p.N;j+=3){
      if((p.x[j]-o.x)**2+(p.z[j]-o.z)**2 < (p.hw[j]+radius+4)**2) return;
    }
    const y=raised ? o.y : ground(o.x,o.z);
    if(!raised && !key.startsWith('tower') && (y<.4 || Math.abs(y-o.y)>11)) return;
    dummy.position.set(o.x,y,o.z);
    dummy.rotation.set(0,Math.atan2(-o.tx,-o.tz),0);
    dummy.scale.setScalar(scale);
    if (key.startsWith('tower')) dummy.scale.y += Math.max(0,o.y-y)/57;
    dummy.updateMatrix();
    if(!list.has(key))list.set(key,[]);
    list.get(key).push(dummy.matrix.clone());
  }
  for(let i=0;i<p.stages.length;i++){
    const start=p.stages[i].s, end=p.stages[i+1]?.s ?? p.finish;
    const district=['coast','country','mountain','city','sky'].indexOf(p.stages[i].look);
    if(district<0)continue;
    for(let j=0,s=start+48;s<end-20;s+=24,j++){
      at(p,s,dummy.userData);
      const w=dummy.userData.hw, side=j%2?1:-1;
      if(district===0){
        for(const q of [-1,1]) place('palm',s,q,w+6,1.36+(j%3)*.17,0);
        if(j%9<6)place('hut'+j%3,s,side,w+13,1.4,9);
        if(j%4===0)place('umbrella',s,-side,w+10,1.8,0);
      }else if(district===1){
        for(const q of [-1,1]){
          for(const offset of [0,12])place('rail',s+offset,q,w+5,1,0);
          place('cypress',s,q,w+9,1.45,0);
        }
        if(j%6===0)place('barn',s,j%12?1:-1,w+27,1,18);
      }else if(district===2){
        for(const q of [-1,1])place('snowpine',s,q,w+7,1.6+(j%4)*.32,0);
        if(j%3===0)place('peak',s,side,w+43,1.3+(j%5)*.22,36);
      }else if(district===3){
        for(const q of [-1,1]){
          if(j%7!==0)place('tower'+(j+q+3)%3,s,q,w+24,.72+((j*7+q+2)%5)*.13,15);
          place('light',s,q,w+3,1,0,true);
        }
      }else{
        place('beacon',s,side,w+9,1,0,true);
        place('anchor'+side,s,side,w+9,1,0,true);
        if(j%4===0)place('crystal',s,-side,w+19,2.6,10);
      }
    }
  }
  for(const [key,matrices] of list)scatter(shapes[key]||scenery[key],propMat,matrices,'Street '+key);

  // Split crates, road drums and sawhorses into the actual parts of each prop.
  const palettes=[['#be7137','#f5c178'],['#ff5512','#fff4d2'],['#e4b034','#292637']];
  const pieces=palettes.map(([base,trim],i)=>{
    const rows=[];
    for(let j=0;j<4;j++){
      const k=kit();
      if(i===0)k.box(j%2?trim:base,.94,.29,.94).box('#6c4326',.98,.04,.98,0,.12,0);
      if(i===1)k.cyl(j%2?trim:base,.47,.47,.31,0,0,0,12);
      if(i===2)k.box(j%2?trim:base,.92,.25,.72,0,0,0,[0,j*.18,0]);
      rows.push(k.done());
    }
    return rows;
  });
  const batches=[], pool=[], empty=new T.Matrix4().makeScale(0,0,0);
  const puddles=[];
  // Conform the water to the road, including banked corners and crests.
  function wetPatch(o) {
    const geo=new T.PlaneGeometry(1,1,8,18), pos=geo.attributes.position;
    const uv=geo.attributes.uv, point={};
    for(let i=0;i<pos.count;i++){
      const u=uv.getX(i)*2-1, v=uv.getY(i)*2-1;
      const edge=Math.sqrt(Math.max(0,1-v*v))*(1+.055*Math.sin(v*26));
      put(p,o.s+6*v,o.x+2.25*u*edge,.035,point);
      pos.setXYZ(i,point.x,point.y,point.z);
    }
    geo.computeVertexNormals();
    const mat=new T.MeshPhongMaterial({color:'#243f53',specular:'#e0ffff',shininess:80,
      transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
    mat.onBeforeCompile = shader => {
      shader.vertexShader='varying vec2 flow;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nflow=uv;');
      shader.fragmentShader='varying vec2 flow;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        float edge=abs(flow.x-.5)*2.;
        float glint=sin(flow.y*86.+sin(flow.x*15.)*1.4);
        diffuseColor.rgb+=vec3(.28,.34,.39)*(.45*smoothstep(.9,.995,glint)+smoothstep(.87,.97,edge));
        diffuseColor.a*=1.-smoothstep(.91,1.,edge);`).replace('#include <tonemapping_fragment>',`
        float fresnel=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
        gl_FragColor.rgb+=vec3(.22,.31,.40)*fresnel;
        #include <tonemapping_fragment>`);
    };
    const m=new T.Mesh(geo,mat);m.name='Water spill';scene.add(m);
    puddles.push({o,m});
  }
  function clearPatch(i){
    const {m}=puddles[i]; scene.remove(m);m.geometry.dispose();m.material.dispose();puddles.splice(i,1);
  }
  function reset(race){
    while(puddles.length) clearPatch(0);
    for(const part of pool)part.m.visible=false;
    if(!batches.length){
      for(const type of pieces.keys()){
        const k=kit();
        // Instanced intact stacks, with the same bands as the broken pieces.
        const [base,trim]=palettes[type];
        for(let i=0;i<4;i++){
          const color=i%2?trim:base, y=.16+i*.31;
          if(type===1)k.cyl(color,.47,.47,.31,0,y,0,12);
          else k.box(color,.94,.3,type === 0 ? .94 : .72,0,y,0,[0,type===2?i*.18:0,0]);
        }
        const items=race.stacks.filter(o=>o.type===type);
        const m=new T.InstancedMesh(k.done(),propMat,items.length);
        m.name='Breakable '+type;m.frustumCulled=false;m.userData.road=1;scene.add(m);
        batches.push({m,items});
      }
      for(let i=0;i<36;i++){
        const m=new T.Mesh(pieces[0][0],propMat);m.visible=false;m.name='Fragments';scene.add(m);
        pool.push({m});
      }
    }
    for(const {m,items} of batches){
      items.forEach((o,i)=>{
        const f=put(p,o.s,o.x,0,{});
        m.setMatrixAt(i,basis(f).setPosition(f.x,f.y,f.z));
      });
      m.instanceMatrix.needsUpdate=true;
    }
  }
  function smash(item){
    const {m}=batches[item.type];
    m.setMatrixAt(Math.floor(item.id/3),empty);m.instanceMatrix.needsUpdate=true;
  }
  const f={};
  function step(race){
    for(let i=puddles.length-1;i>=0;i--) {
      const {m,o}=puddles[i];
      if(o.life<=0)clearPatch(i);
      else m.material.opacity=.68*Math.min(1,o.life);
    }
    for(const o of race.spills) if(!puddles.some(q=>q.o===o)) wetPatch(o);
    for(let i=0;i<pool.length;i++){
      const m=pool[i].m, q=race.fragments[i];
      m.visible=!!q;
      if(!q) continue;
      m.geometry=pieces[q.type][q.index];
      put(p,q.s,q.x,q.y,f);
      m.position.set(f.x,f.y,f.z);m.rotation.set(q.angle,0,q.angle*.6);
      m.scale.setScalar(Math.min(1,q.life*3));
    }
  }
  return {reset,smash,step};
};
