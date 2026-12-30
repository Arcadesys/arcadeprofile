// A self-contained macro shot. All coordinates are local to the kart, in metres.
// The race owns time and collisions. Sampling the same tick repeats the same pose.
window.makeImpactView = function (T, renderer) {
  'use strict';
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(39, 1, .04, 5200);
  const V = T.Vector3, clamp = x => Math.min(1, Math.max(0, x));
  const group = parent => { const g = new T.Group(); parent.add(g); return g; };
  const kart = group(scene), world = group(scene), driver = group(kart);
  const mesh = (p, g, m, x=0, y=0, z=0) => {
    const obj = new T.Mesh(g, m); obj.position.set(x,y,z); p.add(obj); return obj;
  };
  const box = (p,m,x,y,z,w,h,d) => mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
  let seed = 841;
  const rand = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
  function texture(draw) {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    draw(c.getContext('2d')); return new T.CanvasTexture(c);
  }
  const grit = texture(ctx => {
    const im = ctx.createImageData(512,512);
    for (let i=0;i<im.data.length;i+=4) {
      const v = 55 + 160*rand() + (rand()>.98?40:0);
      im.data.set([v,v,v,255],i);
    }
    ctx.putImageData(im,0,0);
    for (let i=0;i<1600;i++) {
      ctx.fillStyle = rand()<.5?'#0006':'#fff6';
      ctx.fillRect(rand()*512,rand()*512,rand()*45,rand()*1.4);
    }
  });
  grit.wrapS = grit.wrapT = T.RepeatWrapping;
  const falloff = texture(ctx => {
    const g = ctx.createRadialGradient(256,256,0,256,256,256);
    g.addColorStop(0,'#fff'); g.addColorStop(.32,'#ffffff80'); g.addColorStop(1,'#ffffff00');
    ctx.fillStyle = g; ctx.fillRect(0,0,512,512);
  });
  // Broad sky and strip reflections in polished edges.
  const faces = Array.from({length:6},(_,i)=>{
    const c = document.createElement('canvas'); c.width=c.height=128;
    const ctx=c.getContext('2d'); ctx.fillStyle=i===2?'#dfedff':'#202833'; ctx.fillRect(0,0,128,128);
    if (i!==2 && i!==3) {
      ctx.fillStyle='#8098b9'; ctx.fillRect(0,0,128,55);
      ctx.fillStyle=i===0?'#ffe6b0':'#ffffff'; ctx.fillRect(0,42,128,9);
      ctx.fillRect(25,12,6,72); ctx.fillRect(40,12,3,72);
    }
    return c;
  });
  const env = new T.CubeTexture(faces); env.needsUpdate=true;
  const finish = (color,metalness=.6,roughness=.32,extra={}) =>
    new T.MeshStandardMaterial({color,metalness,roughness,envMap:env,...extra});
  const chrome=finish(0xc7d5e0,.92,.22), iron=finish(0x49515b,.8,.44,{bumpMap:grit,bumpScale:.007});
  const black=finish(0x171920,.18,.72), paint=finish(0xd92211,.52,.25,{bumpMap:grit,bumpScale:.002});

  const fabric=finish(0xffffff,0,.81,{vertexColors:true,side:T.DoubleSide});
  const shadow = mesh(scene,new T.PlaneGeometry(4,5.8),
    new T.MeshBasicMaterial({map:falloff,color:0,transparent:true,opacity:.97,depthWrite:false}),0,.009,0);
  shadow.rotation.x=-Math.PI/2;
  const skyLight=new T.HemisphereLight(0xc6dfff,0x786c62,.61);
  const sun=new T.DirectionalLight(0xffe2ad,1.53);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.1,far:30});
  sun.shadow.normalBias=.012;sun.shadow.bias=-.0004;
  const flash=new T.PointLight(0xff7c22,0,3);
  scene.add(skyLight,sun,flash);
  const loose=RunWreck.pieces(T,scene);
  let captured;
  function setWorld(snapshot) {
    if(captured===snapshot) return;
    if(captured) scene.remove(captured.stageSky);
    world.clear();world.add(snapshot.localScenery,snapshot.nearby);
    scene.add(snapshot.stageSky);scene.fog=snapshot.fog;
    sun.position.copy(snapshot.light).multiplyScalar(12);
    sun.color.copy(snapshot.sunColor);
    captured=snapshot;
  }
  // Structural members and sheet metal share a deformation field until the
  // fasteners fail. A released part keeps its final folds in its own frame.
  const elastic=makeElasticDriver(T,driver,fabric);
  const steel=finish(0x83909e,.87,.34,{bumpMap:grit,bumpScale:.006});
  const red=finish(0xbd260c,.36,.28), rubber=finish(0x101218,.06,.78,{bumpMap:grit,bumpScale:.008});
  const scratches=texture(ctx=>{
    ctx.fillStyle='#e0e1e4';ctx.fillRect(0,0,512,512);
    for(let i=0;i<2100;i++) {
      const x=rand()*512,y=rand()*512;
      ctx.strokeStyle=i%3?'#ffffff45':'#2628323a';ctx.lineWidth=.2+rand()*1.6;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rand()*78,y+rand()*13);ctx.stroke();
    }
  });
  const skin=new T.MeshPhysicalMaterial({metalness:.52,roughness:.31,clearcoat:.75,clearcoatRoughness:.21,
    envMap:env,vertexColors:true,side:T.DoubleSide,bumpMap:grit,bumpScale:.004,map:scratches});
  const members=[], parts=[];
  const S=x=>{x=clamp(x);return x*x*(3-2*x);};
  function section(x,y,z,release,dir,velocity,spin) {
    const node=group(kart);
    const part={node,pivot:new V(x,y,z),release,dir,velocity,spin};
    parts.push(part);return part;
  }
  function member(g,m,part=null,thin=false) {
    const obj=mesh(part?part.node:kart,g,m);
    const pos=g.attributes.position;
    pos.setUsage(T.DynamicDrawUsage);obj.frustumCulled=false;
    if(m===skin) g.setAttribute('color',new T.BufferAttribute(new Float32Array(pos.count*3),3));
    members.push({g,m,part,thin,base:pos.array.slice()}); return obj;
  }
  function pipe(coords,r,m,part=null) {
    const path=new T.CatmullRomCurve3(coords.map(q=>new V(...q)));
    return member(new T.TubeGeometry(path,Math.max(12,coords.length*4),r,8,false),m,part);
  }
  function plate(part,m,x,y,z,w,h,d,axis) {
    const g=new T.BoxGeometry(w,h,d,w>.1?22:1,h>.12?9:1,d>.1?24:1);
    const a=g.attributes.position;
    for(let i=0;i<a.count;i++) {
      let X=a.getX(i),Y=a.getY(i),Z=a.getZ(i);
      // Matched edges before separation, ragged lips after tearing.
      if(axis==='nose') {
        X+=.046*Math.sin(39*Z)+.017*Math.sin(104*Z);
        Y+=.105*(1-((x+X)/.675)**2)+.064*Z;
      }
      if(axis==='sill') {
        Z+=.04*Math.sin(57*Y)+.015*Math.sin(119*Y);
        X+=Math.sign(x)*.047*Math.cos(Y*9);
      }
      a.setXYZ(i,X+x,Y+y,Z+z);
    }
    return member(g,m,part,true);
  }
  const seat=section(0,.8,.68,1.04,0,[.32,1.75,1.74],[2.8,1.1,-.9]);
  plate(seat,rubber,0,.92,.75,.9,.89,.145);
  for(const s of [-1,1]) {
    pipe([[s*.41,.3,.52],[s*.49,.62,.71],[s*.41,1.29,.79],[s*.18,1.39,.79]],.045,iron,seat);
    // Lower and upper longitudinal rails, diagonal braces and wishbones.
    for(const y of [.26,.54]) pipe([[s*.38,y,-2.07],[s*.46,y,-1.38],[s*.63,y,-.52],[s*.62,y,.54],[s*.44,y,1.48]],.056,steel);
    for(let j=0;j<5;j++) {
      const z=-1.66+j*.61;
      pipe([[s*.5,.27,z],[s*.56,.55,z+.29],[s*.52,.27,z+.59]],.027,iron);
    }
    for(const z of [-1.2,1.05]) {
      pipe([[s*.44,.26,z-.28],[s*.96,.37,z],[s*.43,.26,z+.28]],.033,chrome);
      pipe([[s*.49,.68,z],[s*.9,.37,z]],.046,black);
      const coil=Array.from({length:64},(_,i)=>{
        const t=i/63,a=t*Math.PI*14;
        return [s*(.49+.41*t+.045*Math.cos(a)),.68-.31*t+.06*Math.cos(a),z+.078*Math.sin(a)];
      });
      member(new T.TubeGeometry(new T.CatmullRomCurve3(coil.map(q=>new V(...q))),74,.014,5),red);
    }
    const hood=section(s*.32,.6,-1.42,s<0?.52:.39,s,[s*1.55,2.8,1.3],[3.6,s*3.2,s*2.3]);
    plate(hood,skin,s*.318,.585,-1.41,.63,.036,1.33,'nose');
    pipe([[s*.57,.6,-2],[s*.58,.63,-1.47],[s*.58,.66,-.8]],.019,chrome,hood);
    const bumper=section(s*.51,.38,-2.13,.61,s,[s*2.12,1.8,1.51],[2.3,s*4,-s*3.5]);
    plate(bumper,steel,s*.524,.39,-2.115,1.04,.195,.085);
    for(const y of [.29,.49]) pipe([[s*.018,y,-2.18],[s*.85,y,-2.18],[s*1.08,y,-2.02]],.031,chrome,bumper);
    for(const j of [-1,1]) {
      const piece=section(.91*s,.52,j*.356,j<0?.49:.82,s,[s*(j<0?2.4:1.85),j<0?2.4:1.8,1.3*j],[j*3.4,3.6*s,-s*2.8]);
      plate(piece,skin,s*.89,.5,j*.356,.045,.5,.704,'sill');
      for(const y of [.27,.735]) pipe([[s*.916,y,.35*j-.31],[s*.932,y,.35*j],[s*.916,y,.35*j+.31]],.019,chrome,piece);
      for(const a of [-1,1]) for(const y of [.32,.68]) {
        const g=new T.CylinderGeometry(.026,.026,.036,6);g.rotateZ(Math.PI/2);
        member(g.translate(s*.935,y,.35*j+.25*a),chrome,piece);
      }
    }
    const exhaust=section(s*.54,.8,1.39,.96,s,[s*1.4,2.25,1.25],[3.4,-s*3.15,2.4]);
    pipe([[s*.24,.46,.9],[s*.56,.59,1.17],[s*.56,.91,1.62]],.102,steel,exhaust);
    pipe([[s*.56,.905,1.62],[s*.56,.93,1.655]],.079,black,exhaust);
  }
  for(const z of [-1.92,-1.23,-.59,.46,1.05,1.5]) pipe([[-.51,.3,z],[0,.28,z],[.51,.3,z]],.048,iron);
  plate(null,black,0,.26,.19,1.08,.08,1.53);
  plate(null,skin,0,.49,1.57,1.27,.33,.15);
  plate(null,iron,0,.57,1.13,.69,.47,.65);
  for(let i=0;i<7;i++) plate(null,steel,0,.45+i*.052,1.19,.81,.017,.54);
  pipe([[0,.32,-1.1],[0,.7,-.77],[0,1.14,-.39]],.045,steel);
  const rim=section(0,1.14,-.39,.51,0,[.65,2.7,-.08],[4.6,4,2]);
  member(new T.TorusGeometry(.245,.034,9,40).rotateX(-.56).translate(0,1.14,-.39),rubber,rim);
  pipe([[-.22,1.14,-.39],[0,1.14,-.39],[.22,1.14,-.39]],.029,chrome,rim);
  const point=new V(), axis=new V(), rot=new T.Quaternion(), euler=new T.Euler();
  function bend(out,x,y,z,side,force,thin) {
    const along=side?z:x, u=side?side*x:-z;
    const depth=clamp((u-(side?.02:.41))/(side?1.04:1.76));
    const load=force*depth*(.89+.11*Math.sin(along*4+1));
    // Plastic hinges travel from the bumper toward the seat. Twist changes
    // sign along the wheelbase, leaving the two axles on different planes.
    const twist=force*(side||1)*(.59*S((1.22-z)/2.66)-.22);
    const wave=Math.sin(11*u+3*along+1.9*y+Math.sin(6*along));
    const crease=thin?Math.asin(.99*wave)*.73+.21*Math.sin(28*u-8*along):wave*.4;
    const compression=load*(side?.67:1.05);
    const X=x-side*compression+(side?0:.128*load*crease);
    const Y=y-.34+load*(.33+.31*crease)+.12*force*Math.sin(2.3*z);
    const cs=Math.cos(twist),sn=Math.sin(twist);
    out.set(cs*X-sn*Y,.34+sn*X+cs*Y,z+(side?.17*load*crease:compression));
    return load*Math.abs(crease);
  }
  const crush=t=>1-Math.pow(1-clamp((t-.07)/.81),2.1);
  function buckle(side,severity,t) {
    for(const part of parts) {
      const {node,pivot,release,dir,velocity,spin}=part;
      const start=release+(side && dir===-side?.21:0);
      const age=Math.max(0,t-start), f=severity*crush(Math.min(t,start));
      part.force=f;
      bend(point,pivot.x,pivot.y,pivot.z,side,f,true);
      const s=age*.76, sign=side===dir?-1:1;
      rot.setFromEuler(euler.set(spin[0]*s,spin[1]*s,spin[2]*s));
      node.quaternion.copy(rot);
      axis.copy(point).applyQuaternion(rot);
      node.position.copy(point).sub(axis);
      node.position.x+=velocity[0]*s*sign;
      node.position.y+=Math.max(.16-point.y,velocity[1]*s-3.85*s*s);
      node.position.z+=velocity[2]*s;
    }
    for(const {g,part,thin,base} of members) {
      const force=part?part.force:severity*crush(t);
      const pos=g.attributes.position, color=g.attributes.color;
      for(let i=0;i<pos.count;i++) {
        const x=base[i*3],y=base[i*3+1],z=base[i*3+2];
        const strain=bend(point,x,y,z,side,force,thin);
        pos.setXYZ(i,point.x,point.y,point.z);
        if(color) {
          const wear=S((strain-.24)*3.8+.17*Math.sin(142*x+72*z+49*y));
          const tint=paint.color;
          color.setXYZ(i,tint.r*(1-wear)+.6*wear,tint.g*(1-wear)+.63*wear,tint.b*(1-wear)+.66*wear);
        }
      }
      pos.needsUpdate=true; if(color) color.needsUpdate=true;
      g.computeVertexNormals();
    }
  }
  const tires=[];
  for(const x of [-1,1]) for(const front of [true,false]) {
    const r=front?.4:.5, hub=group(kart), spin=group(hub);
    const axle=(geo,m,off=0)=>{ const o=mesh(spin,geo,m,x*off); o.rotation.z=Math.PI/2; return o; };
    axle(new T.CylinderGeometry(r,r,.42,48),rubber);
    for(const off of [-.14,-.07,.07,.14]) {
      const groove=mesh(spin,new T.TorusGeometry(r-.005,.012,5,48),black,off);
      groove.rotation.y=Math.PI/2;
    }
    for(let j=0;j<6;j++) {
      const a=j*Math.PI/3;
      const lug=mesh(spin,new T.CylinderGeometry(.017,.017,.043,6),steel,x*.26,.082*Math.sin(a),.082*Math.cos(a));
      lug.rotation.z=Math.PI/2;
    }
    axle(new T.CylinderGeometry(.255,.255,.45,48),iron);
    for(const rad of [.23,r-.055,r-.095]) {
      const ring=mesh(spin,new T.TorusGeometry(rad,.015,8,48),rad===.23?chrome:black,x*.221);
      ring.rotation.y=Math.PI/2;
    }
    for(let j=0;j<8;j++) {
      const a=j*Math.PI/4;
      box(spin,chrome,x*.235,.145*Math.cos(a),.145*Math.sin(a),.025,.164,.041).rotation.x=a;
    }
    axle(new T.CylinderGeometry(.073,.073,.51,8),chrome);
    tires.push({hub,spin,x,r,front});
  }
  let source;
  function bind(A) {
    const u=A.u, body=u.body.children[0].geometry;
    if(source===body) return;
    source=body;
    elastic.bind(u,A.shapes);
    kart.traverse(o=>{ if(o.isMesh) o.castShadow=o.receiveShadow=true; });

    paint.color.fromBufferAttribute(body.attributes.color,0);
  }
  // Keep nearby fragments readable against the road with a hot additive core.
  const flare=new T.Sprite(new T.SpriteMaterial({map:falloff,color:0xff8b23,blending:T.AdditiveBlending,depthWrite:false}));
  scene.add(flare);
  const contact=tires.map(()=>{
    const patch=mesh(scene,new T.PlaneGeometry(1.15,1.25),shadow.material);
    patch.rotation.x=-Math.PI/2; return patch;
  });
  const debris=[], shard=new T.TetrahedronGeometry(1), streak=new T.BoxGeometry(1,1,1);
  const hot=[0xff8624,0xffdd72,0xfff9df].map(color=>new T.MeshBasicMaterial({color}));
  for(let i=0;i<225;i++) {
    const fire=i<150, o=mesh(scene,fire?streak:shard,fire?hot[i%3]:[paint,iron,chrome][i%3]);
    const r=.025+.13*rand();
    if(!fire) o.scale.set(r,.012,r*.58);
    debris.push({o,fire,start:i<20?0:rand()*.12,v:rand()*9+1,h:rand()*7+1,a:rand()*6.28,r});
  }
  const smoke=Array.from({length:16},()=>{
    const s=new T.Sprite(new T.SpriteMaterial({map:falloff,transparent:true,depthWrite:false,color:0xb4ac9d}));
    scene.add(s); return s;
  });
  const viewport=new T.Vector4(), scissor=new T.Vector4();
  // A short optical blend covers the swap from the race mesh to the layered
  // damage mesh. The regular race keeps running underneath during handoff.
  const stage=new T.Scene(),screen=new T.Camera();
  const mix=new T.MeshBasicMaterial({transparent:true,depthWrite:false,depthTest:false});
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),mix);
  quad.frustumCulled=false; stage.add(quad);
  let dissolve;
  function paintFrame(box,opacity) {
    if(opacity>=.999) {renderer.render(scene,camera);return;}
    const ratio=Math.min(1.5,renderer.getPixelRatio());
    const w=Math.ceil(box.w*ratio),h=Math.ceil(box.h*ratio);
    if(!dissolve) {
      dissolve=new T.WebGLRenderTarget(w,h);
      mix.map=dissolve.texture; mix.needsUpdate=true;
    }
    dissolve.setSize(w,h);
    const old=renderer.getRenderTarget(), clear=renderer.autoClear;
    try {
      renderer.setRenderTarget(dissolve);
      renderer.render(scene,camera);
      renderer.setRenderTarget(old);
      renderer.autoClear=false;mix.opacity=opacity;
      renderer.render(stage,screen);
    } finally {
      renderer.autoClear=clear;renderer.setRenderTarget(old);
    }
  }
  const defaultEye=new V(0,5.14,10.6), defaultAim=new V(0,4.25,0);
  const level=new V(0,1,0), focus=new V();
  function swing(side,amount,start) {
    // Travel on the inside of the bend. A straight lerp would cut through
    // the cockpit on the way from the rear chase view to the front wheel.
    const eye=start?.eye||defaultEye, target=start?.target||defaultAim;
    const q=S(amount), from=Math.atan2(-side*eye.x,eye.z);
    const to=Math.atan2(-side*camera.position.x,camera.position.z);
    const heading=from+(to-from)*q;
    const radius=(1-q)*Math.hypot(eye.x,eye.z)+q*Math.hypot(camera.position.x,camera.position.z);
    camera.position.set(-side*Math.sin(heading)*radius,
      eye.y+(camera.position.y-eye.y)*q+.55*Math.sin(q*Math.PI),Math.cos(heading)*radius);
    camera.up.copy(start?.up||level).lerp(level,q).normalize();
    focus.lerp(target,1-S(Math.min(1,amount*1.75)));
    camera.fov+=((start?.fov||68)-camera.fov)*(1-q);
  }
  // Move the focus from the wreck to the launched driver, then meet the
  // race camera at its current position, bearing, roll and field of view.
  const landing=new V(), offsetEye=new V(), desired=new V();
  function followFlight(exit,side,phase) {
    const amount=S((phase-.56)/.4);
    if(!amount) return;
    landing.copy(exit.target).add(world.position);
    desired.copy(exit.eye).sub(exit.target);
    offsetEye.copy(camera.position).sub(focus);
    const a=Math.atan2(offsetEye.x,offsetEye.z), b=Math.atan2(desired.x,desired.z);
    let turn=Math.atan2(Math.sin(b-a),Math.cos(b-a));
    // Round the track-facing side, away from the wall.
    if(side && turn*side<0 && Math.abs(turn)>2.7) turn+=side*Math.PI*2;
    const angle=a+turn*amount;
    const length=Math.hypot(offsetEye.x,offsetEye.z)*(1-amount)+Math.hypot(desired.x,desired.z)*amount;
    focus.lerp(landing,amount);
    camera.position.set(Math.sin(angle)*length,
      offsetEye.y*(1-amount)+desired.y*amount+1.2*Math.sin(Math.PI*amount),
      Math.cos(angle)*length).add(focus);
    camera.up.lerp(exit.up,amount).normalize();
    camera.fov+=(exit.fov-camera.fov)*amount;
  }
  return function draw(A,c,b,shake,calm,snapshot,opacity,start,exit) {
    setWorld(snapshot);
    bind(A);
    const wall=c.w.kind==='wall', liveWall=wall&&!c.example;
    const clock=c.k/120;
    const contactTime=wall?.99:.37;
    const age=liveWall?(c.previewOnly?-.01:clock*.83):clock-contactTime;
    const t=Math.max(0,age+.07), side=c.w.kind==='back'?0:-(Math.sign(c.w.n?.[0])||1);
    const severity=.62+.38*clamp((c.w.closing||c.v)/43);
    const f=crush(t), d=f*severity;
    const elapsed=Math.max(0,t-.07)*.27;
    buckle(side,severity,t);
    elastic.pose(c,side,severity,Math.max(0,Math.round(t*120)));
    // Live wall hits pass directly through contact. Only the standalone
    // viewer and the recorded vehicle collisions need an approach here.
    const before=liveWall?0:clamp(1-clock/contactTime)**(wall?2.2:1.35), trace=c.approach;
    let across=side*before*4.4, travel=-before*(wall?17:3.7), yaw=c.previewOnly?c.yaw:side*.22;
    if(trace?.length>1) {
      const length=Math.min(trace.length,8), cursor=(1-before)*length;
      const i=trace.length-length+Math.floor(cursor), a=trace[i], b=trace[i+1];
      if(a) {
        const k=cursor%1;
        across=(c.x-(a.x+((b?.x??c.x)-a.x)*k))/snapshot.scale;
        travel=((a.s-c.s)+((b?.s??c.s)-a.s)*k)/snapshot.scale;
        yaw=a.yaw+((b?.yaw??a.yaw)-a.yaw)*k;
      } else yaw=trace[trace.length-1].yaw;
    }
    const post=Math.max(0,t-.07);
    // The enlarged close-up bumper has a wider envelope than the race collider.
    // Keep its outermost corner flush at contact even for a steep approach.
    const envelope=Math.max(1.15*Math.cos(yaw)+1.2*Math.abs(Math.sin(yaw)),
      1.08*Math.cos(yaw)+2.02*Math.abs(Math.sin(yaw)));
    const offset=wall?Math.max(0,envelope-.7/snapshot.scale)*(1-d):0;
    if(wall && !c.previewOnly) across+=side*offset;
    world.matrixAutoUpdate=!c.previewOnly;
    if(c.previewOnly) {
      world.matrix.copy(c.origin);
      world.matrix.elements[12]+=side*offset*(1-S(c.gap/2.5));
      world.matrixWorldNeedsUpdate=true;
    }
    world.position.set(across,0,travel+(wall?Math.min(c.v*.038,3.1)*(1-Math.exp(-post*2.2)):0));
    snapshot.dent?.pose(f*Math.min(1,.5+c.w.closing/85));
    const partTime=c.example?Math.max(0,(clock*120-44)*(c.pile?.15/128:.42/190)):c.T||0;
    loose.sample(c,post>.035?partTime:-1,(o,x,y,z)=>{
      o.position.set(x,y,-z).multiplyScalar(1/snapshot.scale);
      o.scale.setScalar(1/snapshot.scale);
    });
    for(const {node,base,speed,isTarget} of snapshot.moving) {
      node.matrix.copy(base);
      node.matrix.elements[14]+=speed*(c.previewOnly?-c.elapsed:before*.0667-post*.065)/snapshot.scale;
      if(isTarget && !side) node.matrix.elements[14]=base.elements[14]+before*speed*.0667+.16*d;
      node.matrixWorldNeedsUpdate=true;
    }
    kart.rotation.set(-.095*d,-yaw*(1-d)+side*.12*d,side*.13*d);
    kart.position.set(side*.34*d,.09*d,side?.26*d:.17*d);
    const launch=Math.max(0,t-.47);
    driver.position.set((c.aim||0)*launch*.92-side*.65*launch,
      (side?2.5:3.5)*launch-.82*launch*launch,-.055*f-launch*(side?1.6:.23+1.28*S((launch-.4)*3)));
    driver.rotation.set(-.095*f-launch*.87,.2*side*f,-side*.22*launch);
    for(const {hub,spin,x,r,front} of tires) {
      const hit=front && x===(side||1), other=front && !hit;
      const free=hit || other || x===-(side||1);
      const start=hit?.44:other?.78:1.05;
      const fly=free?Math.max(0,t-start):0;
      bend(hub.position,x*.94,r,front?-1.2:1.05,side,severity*crush(Math.min(t,free?start:t)),false);
      const speed=hit?1.84:1.19;
      hub.position.x+=(x===side?-x:x)*speed*fly;
      hub.position.z+=fly*(hit&&wall?-1.88:hit?1.67:front?.42:1.1);
      const rise=hub.position.y+fly*((hit?3.34:1.9)-3.7*fly);
      hub.position.y=Math.max(r-.08,rise)+Math.max(0,r-rise)*.24;
      hub.rotation.set(0,x*(front?.65*d:0)+x*1.8*fly,x*(.42*d+fly*2.6));
      spin.rotation.x=-8*t+(c.previewOnly?Math.max(0,c.gap)*2:before*8);
    }
    kart.updateMatrixWorld(true);
    tires.forEach(({hub,r},i)=>{
      const patch=contact[i]; hub.getWorldPosition(patch.position);
      patch.scale.setScalar(clamp(1.07-(patch.position.y-r))); patch.position.y=.012;
    });
    const X=side?side*(.98+Math.max(0,envelope-.7/snapshot.scale)*(1-d)):.6;
    const Z=side?-1.82+1.22*d:-2.08+.88*d;
    flash.position.set(X-side*.34,.7,Z+.32);
    flash.intensity=t<.07?0:5.5*Math.exp(-3.2*(t-.07));
    flare.position.copy(flash.position); flare.scale.setScalar(1.4+f);
    flare.material.opacity=Math.min(.76,flash.intensity*.33);
    for(const {o,fire,start,v,h,a,r} of debris) {
      const s=elapsed-start, angle=a+c.seed%7, vx=Math.cos(angle)*v, vz=Math.sin(angle)*v+(wall?3:0);
      const y=.47+s*(h-10*s);
      o.visible=s>0 && (!fire || (s<.21+r*1.6 && y>.02));
      if(!o.visible) continue;
      o.position.set(X+(side?-side*Math.abs(vx):vx)*s,Math.max(.035,y),Z+(side?vz:Math.abs(vz))*s);
      if(fire) {
        o.scale.set(.014,.014,.055+.027*v);
        o.lookAt(o.position.x+(side?-side*Math.abs(vx):vx),y+h-20*s,o.position.z+(side?vz:Math.abs(vz)));
      } else o.rotation.set(s*17+a,s*21,s*8);
    }
    smoke.forEach((o,i)=>{
      const s=Math.max(0,elapsed-i*.014);
      o.position.set(X+Math.cos(i*8)*s*3,.38+s*(1+i%5),Z+Math.sin(i)*s*3);
      o.scale.setScalar(.34+5*s); o.material.opacity=.24*clamp(s*12);
    });
    camera.aspect=b.w/b.h;
    // Stay at hub height through the first crease. Dolly out as the
    // loaded wheel breaks loose, then tilt up with the airborne driver.
    const release=S((t-.25)/.65), flight=S((t-.52)/1.02);
    const widen=Math.max(1,1.52/camera.aspect)*(calm?1.17:1);
    const kick=shake&&!calm?.035*Math.sin(post*43)*Math.exp(-5*post):0;
    const arc=calm?.08:S((t-.22)/1.24);
    const bearing=side?(calm?1.08:.32+.88*arc+.72*S((t-.56)/.71)):1.97+.21*arc;
    const lift=S((t-.39)/.32)*(1-S((t-.75)/.56));
    const radius=((side?3.05:3.8)+1.95*release+1.22*flight+1.08*lift)*widen;
    focus.set(side*(.53-.48*release),.67+.85*release+.58*flight+.36*lift+kick,
      -1.54+1.04*release-.42*flight);
    camera.position.set(focus.x+(side?-side:snapshot.cameraSide)*Math.sin(bearing)*radius,
      .49+.38*release+.69*flight+kick,focus.z-Math.cos(bearing)*radius);
    camera.up.copy(level);camera.fov=44+4*release;
    if(wall) {
      const entry=c.entry||0;
      const amount=c.example?Math.min(1,clock/.99):
        c.previewOnly?entry:Math.min(1,entry+clock*1.28);
      swing(side,c.example?amount:clamp((amount-.11)/.89),start);
    }
    if(exit) {
      followFlight(exit,side,exit.phase);
      elastic.match(exit.parts,snapshot.inverse,world.position,S((exit.phase-.56)/.4));
    }
    camera.lookAt(focus);camera.updateProjectionMatrix();
    snapshot.stageSky.position.copy(camera.position);
    renderer.getViewport(viewport); renderer.getScissor(scissor);
    const prior=renderer.getScissorTest(), auto=renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate=true;
    try {
      renderer.setViewport(b.x,b.H-b.y-b.h,b.w,b.h);
      renderer.setScissor(b.x,b.H-b.y-b.h,b.w,b.h); renderer.setScissorTest(true);
      paintFrame(b,opacity);
    } finally {
      renderer.shadowMap.autoUpdate=auto; renderer.setViewport(viewport); renderer.setScissor(scissor); renderer.setScissorTest(prior);
    }
  };
};
