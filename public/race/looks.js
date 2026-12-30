// Art styles. Each one changes the light and sky, then redraws the finished picture through its own filter.
// If this file or the graphics features it needs are missing, the game draws itself the plain way.
window.makeLooks = ({ R3, scene, cam, sun, hemi, U, ground, summer = false }) => {
  const T = THREE, col = h => new T.Color(h), lerp = (a, b, t) => a + (b - a) * t;
  const LIST = [
    { id: 'neon', name: 'Neon Outrun' },
    { id: 'kart', name: 'Wacky Karts' },
    { id: 'vector', name: 'Red Vector' },
    { id: 'plain', name: 'Original' }
  ];
  const able = R3.capabilities.isWebGL2 && !!R3.getContext().getExtension('EXT_color_buffer_float');
  const PLAIN = LIST[3];
  let now = PLAIN, w = 0, h = 0;

  /* ---------- Shadows: one sharp map that follows the car ---------- */
  const REACH = 62, MAP = 2048;
  R3.shadowMap.enabled = able; R3.shadowMap.type = T.PCFSoftShadowMap;
  sun.shadow.mapSize.set(MAP, MAP); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06;
  Object.assign(sun.shadow.camera, { left: -REACH, right: REACH, top: REACH, bottom: -REACH, near: 1, far: 420 });
  const flat = m => m.isMeshLambertMaterial || m.isMeshPhongMaterial;
  // `near` holds the stretches of road close enough to be worth drawing into the shadow map
  function shadows(near) {
    for (const top of scene.children) top.traverse(o => {
      if (!o.isMesh || !flat(o.material)) return;
      o.receiveShadow = true;
      o.castShadow = !o.material.transparent && o.material !== ground && (top.userData.road ? !!o.isInstancedMesh && near.has(top) : true);
    });
  }
  const X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), C = new T.Vector3();
  function aim() {
    // The light comes in from the side, so shadows rake across the road instead of hiding behind things
    if (summer) Z.copy(U.sunD.value).normalize(); else Z.set(.72, .95, .45).normalize();
    cam.getWorldDirection(C); C.y = 0; C.normalize().multiplyScalar(REACH * .72).add(cam.position);
    // Step in whole shadow-map pixels, or the edges crawl while driving
    X.set(0, 1, 0).cross(Z).normalize(); Y.crossVectors(Z, X);
    const px = 2 * REACH / MAP, a = C.dot(X), b = C.dot(Y);
    C.addScaledVector(X, Math.round(a / px) * px - a).addScaledVector(Y, Math.round(b / px) * px - b);
    sun.target.position.copy(C); sun.position.copy(C).addScaledVector(Z, 200); sun.target.updateMatrixWorld();
  }

  /* ---------- Light and sky for each style ---------- */
  function env(e, t) {
    const mix = (n, c, k) => e[n].lerp(col(c), k);
    if (now.id === 'kart') {
      const night = t.stars > .3, hsl = {};
      for (const n of ['top', 'hor', 'ridge', 'wa', 'wb', 'gb']) { e[n].getHSL(hsl); e[n].setHSL(hsl.h, Math.min(1, hsl.s * 1.35), Math.min(.93, hsl.l * (night ? 1.35 : 1.06))); }
      e.light = Math.max(1.1, e.light * 1.1); e.amb = .66; e.cloud = Math.max(e.cloud, .9);
    } else if (now.id === 'neon') {
      // Each place keeps a hint of its own colour in the glow on the horizon
      const cool = e.hor.b > e.hor.r; mix('top', '#060322', .94); mix('hor', '#c0238c', .72); mix('sun', '#ff6ab0', .85); mix('ridge', '#1c0f4a', .85);
      mix('hor', cool ? '#3a3cff' : '#ff5a3c', cool ? .3 : .22); mix('wa', '#07062a', .9); mix('wb', '#7a1fa0', .75);
      Object.assign(e, { sunEl: .2, sunAz: .12, stars: 1, light: .5, amb: .62, gb: col('#2a1a6a') }); e.cloud *= .15;
    } else if (now.id === 'vector') {
      for (const [n, c] of [['top', '#000000'], ['hor', '#1c1c1c'], ['ridge', '#000000'], ['sun', '#ffffff'], ['wa', '#000000'], ['wb', '#2a2a2a'], ['gb', '#808080']]) mix(n, c, 1);
      Object.assign(e, { sunEl: .2, sunAz: .12, stars: 1, cloud: 0, aurora: 0, light: .7, amb: .8 });
    }
    return e;
  }
  function light() {
    const s = now.id, retro = s === 'neon' || s === 'vector';
    U.sunB.value = s === 'neon' ? 1.5 : 1.1; U.sunS.value = retro ? .0125 : .0022; U.retro.value = retro ? 1 : 0; U.grid.value = retro ? 1 : 0;
    if (s === 'plain') return;
    aim();
    if (summer) { U.sunB.value=3.8; U.sunS.value=.0011; }
    else if (s === 'kart') hemi.groundColor.lerp(col('#fff'), .45);
    if (s === 'neon') { hemi.color.set('#8a7cff'); sun.color.set('#ff8ad0'); }
    if (s === 'vector') { hemi.color.set('#fff'); hemi.groundColor.set('#777'); }
  }

  /* ---------- Filters ---------- */
  const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const HEAD = `varying vec2 u;uniform sampler2D tC,tD,tB;uniform vec2 px;uniform float ui;
  const float N=${cam.near.toFixed(3)},F=${cam.far.toFixed(1)};
  float ld(vec2 p){float z=texture2D(tD,p).x;return N*F/(F-z*(F-N));}
  float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
  // One over depth is a straight line across any flat surface, so a kink in it is an outline or a crease
  float edge(vec2 p,vec2 o,float lo,float hi){float i=1./ld(p),a=1./ld(p-vec2(o.x,0.)),b=1./ld(p+vec2(o.x,0.)),c=1./ld(p-vec2(0.,o.y)),d=1./ld(p+vec2(0.,o.y));
   float m=max(max(a,b),max(c,d));return smoothstep(lo,hi,max(abs(a+b-2.*i),abs(c+d-2.*i))/max(m,i));}
  vec3 wire(vec2 p,float d){return mix(vec3(.15,.95,1.),vec3(1.,.18,.75),smoothstep(12.,90.,d));}
  `;
  const shared = { tC: { value: null }, tD: { value: null }, tB: { value: null }, px: { value: new T.Vector2() }, ui: { value: 1 } };
  const pass = body => new T.ShaderMaterial({ uniforms: { ...shared, src: { value: null }, sp: { value: new T.Vector2() } }, vertexShader: VS, fragmentShader: HEAD + 'uniform sampler2D src;uniform vec2 sp;' + body, depthTest: false, depthWrite: false });
  const FINAL = {
    summer: pass(`void main(){
      vec3 c=max(texture2D(tC,u).rgb,vec3(0.));
      vec3 bloom=texture2D(tB,u).rgb;
      float l=lum(c);
      c=mix(vec3(l),c,1.13);
      c*=mix(vec3(.81,.94,1.09),vec3(1.07,1.02,.91),smoothstep(.14,.88,l));
      c+=bloom*vec3(.062,.045,.028);
      c=max(vec3(0.),(c-.16)*1.13+.135);
      // Compress highlights from the floating point buffer, leaving midtones clear.
      vec3 high=max(c-.69,0.);
      c=min(c,vec3(.69))+.31*(1.-exp(-high*3.22));
      vec2 q=u-.5;
      c*=1.03-.39*dot(q,q);
      c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.022;
      gl_FragColor=vec4(c,1.);
    }`),
    kart: pass(`void main(){float d=ld(u);bool sky=d>F*.7;vec3 c=min(texture2D(tC,u).rgb,vec3(1.2));
     float l=lum(c);c=max(mix(vec3(l),c,1.5),0.);l=max(lum(c),.001);
     // Flat steps of light, like painted cartoon cels
     float k=sky?8.:5.,b=l*k+.25,s=(floor(b)+smoothstep(.4,.6,fract(b)))/k;c*=mix(1.,clamp(s/l,.6,1.4),sky?.45:.7);
     c=mix(c,c*vec3(.86,.8,1.18)+vec3(.03,.01,.07),smoothstep(.45,.1,l)*.8);
     vec2 o=px*ui*mix(1.7,.7,smoothstep(6.,130.,d));float e=edge(u,o,.05,.13)*smoothstep(560.,110.,d);
     float a=lum(texture2D(tC,u+vec2(o.x,0.)).rgb)-lum(texture2D(tC,u-vec2(o.x,0.)).rgb),f=lum(texture2D(tC,u+vec2(0.,o.y)).rgb)-lum(texture2D(tC,u-vec2(0.,o.y)).rgb);
     e=max(e,smoothstep(.34,.66,length(vec2(a,f)))*.7*smoothstep(26.,10.,d));
     c=mix(c*1.06,vec3(.13,.07,.2),e);gl_FragColor=vec4(c,1.);}`),
    vector: pass(`void main(){float d=ld(u);bool sky=d>F*.7;vec3 m=min(texture2D(tC,u).rgb,vec3(1.));float l=mix(lum(m),max(m.r,max(m.g,m.b)),.8);
     vec2 o=px*ui*mix(1.25,.7,smoothstep(8.,120.,d));float e=edge(u,o,.05,.14)*mix(1.,.45,smoothstep(20.,240.,d))*smoothstep(700.,300.,d);
     float a=lum(texture2D(tC,u+vec2(o.x,0.)).rgb)-lum(texture2D(tC,u-vec2(o.x,0.)).rgb),f=lum(texture2D(tC,u+vec2(0.,o.y)).rgb)-lum(texture2D(tC,u-vec2(0.,o.y)).rgb);
     e=max(e,smoothstep(.22,.5,length(vec2(a,f)))*.8*smoothstep(150.,40.,d));
     float fill=sky?l*.9:floor(l*4.)/4.*.13+smoothstep(.74,.86,l)*.5*smoothstep(220.,60.,d);
     float v=clamp(max(e,fill)+lum(texture2D(tB,u).rgb)*.16,0.,1.);
     // One colour, but the brightest lines run hot toward pink so they stand out from the black
     gl_FragColor=vec4(mix(vec3(.02,0.,.004),vec3(1.,.13,.1),v)+vec3(0.,.42,.36)*smoothstep(.7,1.,v),1.);}`),
    neon: pass(`void main(){float d=ld(u);vec2 q=u-.5;float ca=dot(q,q)*.006;vec3 c=vec3(texture2D(tC,u+q*ca).r,texture2D(tC,u).g,texture2D(tC,u-q*ca).b);
     bool sky=d>F*.7;if(!sky){float l=lum(c),hi=max(c.r,max(c.g,c.b));c=mix(vec3(l),c,1.35);c*=mix(.42,1.35,smoothstep(.22,.62,hi));c=mix(c,c*vec3(.75,.62,1.3)+vec3(.012,.004,.045),.6);}
     vec2 o=px*ui*mix(1.3,.7,smoothstep(8.,120.,d));float e=edge(u,o,.05,.16)*smoothstep(420.,60.,d);c+=wire(u,d)*e*.8;
     c+=texture2D(tB,u).rgb*.4;c=1.-exp(-max(c,0.)*1.35);c=pow(c,vec3(1.08));
     c*=1.-dot(q,q)*.55;gl_FragColor=vec4(c,1.);}`)
  };
  const bright = pass(`uniform float wires,cut;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++)c+=min(texture2D(tC,u+px*(vec2(float(i-(i/2)*2),float(i/2))*2.-1.)).rgb,vec3(4.));c*=.25;if(!(c.r+c.g+c.b<99.))c=vec3(0.);
   float m=max(c.r,max(c.g,c.b));c*=smoothstep(cut,cut+.5,m);if(wires>.5){float d=ld(u);c+=wire(u,d)*edge(u,px*2.,.06,.2)*smoothstep(260.,40.,d)*.7;}gl_FragColor=vec4(c,1.);}`);
  bright.uniforms.wires = { value: 0 }; bright.uniforms.cut = { value: .9 };
  const down = pass(`void main(){vec4 c=texture2D(src,u)*4.;for(int i=0;i<4;i++)c+=texture2D(src,u+sp*(vec2(float(i-(i/2)*2),float(i/2))*2.-1.));gl_FragColor=c/8.;}`);
  const up = pass(`void main(){vec4 c=vec4(0.);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)c+=texture2D(src,u+sp*vec2(float(i),float(j)))*float((2-abs(i))*(2-abs(j)));gl_FragColor=vec4(c.rgb/16.,1.);}`);
  up.blending = T.AdditiveBlending; up.transparent = true;

  /* ---------- Drawing ---------- */
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), stage = new T.Scene(), eye = new T.Camera(); quad.frustumCulled = false; stage.add(quad);
  const target = (a, b) => new T.WebGLRenderTarget(a, b, { type: T.HalfFloatType, depthBuffer: false, generateMipmaps: false });
  let main = null, glow = [];
  const size = new T.Vector2();
  function fit(box) {
    R3.getDrawingBufferSize(size); if (box) { const k = R3.getPixelRatio(); size.set(Math.floor(box.w * k), Math.floor(box.h * k)); } if (main && size.x === w && size.y === h) return;
    w = size.x; h = size.y; release();
    main = new T.WebGLMultisampleRenderTarget(w, h, { type: T.HalfFloatType, generateMipmaps: false }); main.samples = 4;
    main.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType);
    for (let i = 1; i < 7; i++) glow.push(target(Math.max(2, w >> i), Math.max(2, h >> i)));
    shared.px.value.set(1 / w, 1 / h); shared.ui.value = Math.max(.8, h / 720);
  }
  function release() { if (main) { main.depthTexture.dispose(); main.dispose(); glow.forEach(g => g.dispose()); } main = null; glow = []; }
  function run(m, to, src) { if (src) { m.uniforms.src.value = src.texture; m.uniforms.sp.value.set(1 / src.width, 1 / src.height); } quad.material = m; R3.setRenderTarget(to); R3.render(stage, eye); }
  // box: the part of the window to draw in, in page pixels from the top left. Without one, all of it
  function draw(near = new Set(), box) {
    if (now.id === 'plain') { R3.render(scene, cam); return; }
    fit(box); shadows(near); if (box) R3.setViewport(box.x, box.H - box.y - box.h, box.w, box.h);
    cam.layers.set(0); R3.setRenderTarget(main); R3.render(scene, cam);
    const auto = R3.autoClear, sh = R3.shadowMap.autoUpdate; R3.shadowMap.autoUpdate = false; R3.autoClear = false;
    shared.tC.value = main.texture; shared.tD.value = main.depthTexture;
    if (summer || now.id !== 'kart') {
      bright.uniforms.wires.value = now.id === 'neon' ? 1 : 0; bright.uniforms.cut.value = now.id === 'neon' ? .62 : .8;
      run(bright, glow[0]); for (let i = 1; i < glow.length; i++) run(down, glow[i], glow[i - 1]);
      for (let i = glow.length - 1; i; i--) run(up, glow[i - 1], glow[i]);
      shared.tB.value = glow[0].texture;
    }
    run(FINAL[summer ? 'summer' : now.id], null);
    // Layer 1 holds the markers. They go on top untouched, so no style can dim them or draw outlines over them
    cam.layers.set(1); R3.render(scene, cam); cam.layers.enable(0); R3.autoClear = auto; R3.shadowMap.autoUpdate = sh;
  }
  function set(id) {
    now = able && LIST.find(l => l.id === id) || PLAIN; sun.castShadow = now.id === 'neon' || now.id === 'kart'; if (now.id === 'plain') release();
    for (const l of LIST) document.body.classList.toggle('look-' + l.id, l === now);
    return now;
  }
  return { LIST, able, env, light, draw, set, get now() { return now; }, next: () => LIST[(LIST.indexOf(now) + 1) % LIST.length].id };
};
