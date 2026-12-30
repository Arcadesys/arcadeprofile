// Shared offline assets. Gameplay starts immediately with the original meshes.
// Geometry is centered and fitted once, cloned only on impact.
window.makeFleet = ({ T, fetchModel, partGeo }) => {
  const assets = {}, shells = ['rally', 'buggy', 'wedge', 'pickup'];
  const traffic = { bus:'bus', weaver:'weaver', taxi:'taxi', cone:'ice', wagon:'wagon', rig:'rig' };
  const dimensions = {
    rally:[2.14,.84,3.1], buggy:[2,1.25,3], wedge:[2.1,.83,3.1], pickup:[2.05,1,3],
    bait:[15,11,16], produce:[10,7,5], shelter:[18,10,17], switch:[11,21,10], pod:[18,10,12],
    hay:[1.05,.95,1.42], crate:[.94,.62,.94], cooler:[.82,.61,.78], rim:[.62,.62,.24], shock:[.78,.26,.2]
  };
  for (const [kind, name] of Object.entries(traffic)) {
    const { w, h, l } = RunRace.RIDES[kind];
    dimensions[name] = [w, kind === 'wagon' ? 2.24 : h, l];
  }
  // Fresnel highlights, road grime, and exposed primer follow the panel
  // rather than the camera. The reflection palette follows the stage sky.
  const sky = {value:new T.Color('#c5dfff')};
  function finish(map,geo) {
    geo.setAttribute('wear',new T.BufferAttribute(new Float32Array(geo.attributes.position.count),1));
    const mat=new T.MeshPhongMaterial({map,side:T.DoubleSide,specular:'#716b68',shininess:54});
    mat.onBeforeCompile = shader => {
      shader.uniforms.skyPaint = sky;
      shader.vertexShader = 'attribute float wear; varying float scar; varying vec3 panel;\n' +
        shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          scar=wear; panel=position;`);
      shader.fragmentShader = 'uniform vec3 skyPaint; varying float scar; varying vec3 panel;\n' +
        shader.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          float grain=fract(sin(dot(floor(panel*vec3(80.,210.,72.)),vec3(1.73,8.41,3.21)))*417.31);
          float dust=(1.-smoothstep(.12,.63,panel.y))*(.05+.12*grain);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.16,.12),dust);
          float scratch=sin(62.*panel.y+panel.z*9.+panel.x*4.+.32*grain);
          float chip=smoothstep(.42,.73,scar*(.67+.27*scratch+.08*grain));
          diffuseColor.rgb=mix(diffuseColor.rgb*(1.-scar*.52),mix(vec3(.18,.15,.14),vec3(.64,.67,.72),.5+.40*scratch+.09*grain),chip);
        `);
      shader.fragmentShader=shader.fragmentShader.replace('#include <tonemapping_fragment>',`
          float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
          gl_FragColor.rgb+=skyPaint*rim*(.23-.15*scar);
          #include <tonemapping_fragment>`);
    };
    return mat;
  }
  async function prepare(name) {
    const { parts, map } = await fetchModel('fleet/' + name);
    const geo = partGeo(parts.body), hardware = name === 'rim' || name === 'shock';
    const car = Object.values(traffic).includes(name);
    // Three's matrix transforms write normalized vectors back to the attribute.
    // Expand signed bytes before rotating or scaling to avoid zero normals.
    const normal = Float32Array.from(geo.attributes.normal.array, n => n / 127);
    geo.setAttribute('normal', new T.BufferAttribute(normal, 3));
    if (hardware) geo.computeVertexNormals();
    if (car || shells.includes(name)) geo.rotateY(name === 'rally' ? Math.PI : -Math.PI / 2);
    geo.computeBoundingBox();
    const size = geo.boundingBox.getSize(new T.Vector3());
    const [w,h,l] = dimensions[name];
    geo.center();
    geo.scale(w / size.x, h / size.y, l / size.z);
    if (car || shells.includes(name)) geo.translate(0, h/2 + (shells.includes(name) ? .18 : 0), 0);
    geo.computeBoundingSphere();
    const mat = hardware ? new T.MeshPhongMaterial({color:name === 'rim' ? '#bbc8d9' : '#e9a32b',shininess:55})
      : car || shells.includes(name) ? finish(map,geo) : new T.MeshLambertMaterial({map, side:T.DoubleSide});
    assets[name] = { geo, mat, h };
  }
  const ready = Promise.all(Object.keys(dimensions).map(name => prepare(name).catch(() => {
    console.warn('Using fallback for ' + name);
  })));
  function mesh(name) {
    const a = assets[name];
    if (!a) return null;
    const m = new T.Mesh(a.geo,a.mat);
    m.name = 'Fleet ' + name;
    return m;
  }
  return { sky, assets, shells, traffic, mesh, ready };
};
