/* Embervale world building: terrain, water, roads, landmarks, props and vegetation. */
window.EV = window.EV || {};
EV.clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
EV.lerp = function (a, b, t) { return a + (b - a) * t; };
EV.smooth = function (a, b, v) { const t = EV.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
EV.rand = function (seed) { let s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

EV.rawHeight = function (x, z) {
  let h = 2.4 + Math.sin(x * 0.011) * Math.cos(z * 0.013) * 2.1 + Math.sin(x * 0.031 + z * 0.019) * 1.15;
  h += Math.pow(EV.smooth(150, 390, -z), 2) * 52;                 // southern mountain wall
  h += Math.pow(EV.smooth(230, 430, x), 2) * 13;                  // eastern headland
  h += Math.pow(EV.smooth(260, 430, -x), 2) * 9;                  // western hills
  const lakeD = Math.hypot(x - 118, z - 152);
  h -= EV.smooth(105, 25, lakeD) * 8.5;                           // Mirror Lake basin
  const r = Math.hypot(x, z);
  h -= EV.smooth(355, 470, r) * 17;                               // island falls to the sea
  return h;
};
EV.roadSamples = [];
EV.roadSegments = [];
EV.prepareRoads = function () {
  if (EV.roadSegments.length) return;
  for (const road of EV.DATA.roads) {
    for (let i = 0; i < road.length - 1; i++) {
      const a = road[i], b = road[i + 1];
      EV.roadSegments.push({ ax: a[0], az: a[1], bx: b[0], bz: b[1],
        ah: Math.max(1.15, EV.rawHeight(a[0], a[1])), bh: Math.max(1.15, EV.rawHeight(b[0], b[1])) });
      const steps = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 18));
      for (let k = 0; k < steps; k++) {
        const x = EV.lerp(a[0], b[0], k / steps), z = EV.lerp(a[1], b[1], k / steps);
        EV.roadSamples.push({ x: x, z: z, h: Math.max(1.15, EV.rawHeight(x, z)) });
      }
    }
  }
  for (const l of EV.DATA.landmarks) l.flatH = Math.max(1.3, EV.rawHeight(l.x, l.z));
  EV.landmarkById('shrine').flatH = 25.5;
  EV.landmarkById('lighthouse').flatH = Math.max(4.5, EV.rawHeight(318, 96));
  EV.landmarkById('harbor').flatH = 1.5;
  EV.landmarkById('lake').flatH = -2.5;
};
EV.nearestRoad = function (x, z) {
  EV.prepareRoads();
  let bestD = 1e18, bestH = 2;
  for (const seg of EV.roadSegments) {
    const dx = seg.bx - seg.ax, dz = seg.bz - seg.az;
    const len2 = dx * dx + dz * dz || 1;
    let t = ((x - seg.ax) * dx + (z - seg.az) * dz) / len2;
    t = EV.clamp(t, 0, 1);
    const px = seg.ax + dx * t, pz = seg.az + dz * t;
    const d = (x - px) * (x - px) + (z - pz) * (z - pz);
    if (d < bestD) { bestD = d; bestH = EV.lerp(seg.ah, seg.bh, t); }
  }
  return { distance: Math.sqrt(bestD), height: bestH };
};
EV.groundH = function (x, z) {
  EV.prepareRoads();
  let h = EV.rawHeight(x, z);
  for (const l of EV.DATA.landmarks) {
    if (l.id === 'lake') continue;
    const d = Math.hypot(x - l.x, z - l.z);
    const t = EV.smooth(l.radius, l.radius * 0.32, d);
    if (t > 0) h = EV.lerp(h, l.flatH, t * 0.92);
  }
  const road = EV.nearestRoad(x, z);
  if (road.distance < 17) h = EV.lerp(h, road.height, EV.smooth(17, 5, road.distance) * 0.88);
  return h;
};
EV.nearestRoadDistance = function (x, z) { return EV.nearestRoad(x, z).distance; };

EV.mat = function (color, opts) {
  return new THREE.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.88, metalness: 0.02, flatShading: true }, opts || {}));
};
EV.glowTexture = function () {
  if (EV._glowTex) return EV._glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,240,200,1)'); grad.addColorStop(0.35, 'rgba(255,190,90,0.55)'); grad.addColorStop(1, 'rgba(255,160,60,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  EV._glowTex = new THREE.CanvasTexture(c);
  return EV._glowTex;
};
EV.addGlow = function (parent, x, y, z, scale, color) {
  const m = new THREE.SpriteMaterial({ map: EV.glowTexture(), color: color || 0xffc46b, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
  const s = new THREE.Sprite(m); s.position.set(x, y, z); s.scale.set(scale, scale, 1); parent.add(s); return s;
};
EV.box = function (parent, w, h, d, color, x, y, z, ry) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), EV.mat(color));
  m.position.set(x, y, z); if (ry) m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
};
EV.cyl = function (parent, r1, r2, h, color, x, y, z, seg) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg || 10), EV.mat(color));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
};
EV.cone = function (parent, r, h, color, x, y, z, seg) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg || 9), EV.mat(color));
  m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
};
EV.ball = function (parent, r, color, x, y, z, opts) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 11), EV.mat(color, opts));
  m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
};

EV.buildTerrain = function (scene) {
  const size = 980, seg = 168;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cSand = new THREE.Color(0xe6cf9a), cGrass = new THREE.Color(0x43934a), cMeadow = new THREE.Color(0x79b34c),
    cForest = new THREE.Color(0x2a653c), cRock = new THREE.Color(0x7d7a72), cSnow = new THREE.Color(0xf4f7f5),
    cBed = new THREE.Color(0x9a8a63), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = EV.groundH(x, z);
    pos.setY(i, h);
    const n = Math.sin(x * 0.055) * Math.cos(z * 0.047) + Math.sin(x * 0.013 + z * 0.021);
    if (h < 0.7) tmp.copy(cBed);
    else if (h < 1.9) tmp.copy(cSand);
    else if (h > 34) tmp.copy(cSnow);
    else if (h > 19) tmp.copy(cRock).lerp(cSnow, EV.smooth(24, 36, h) * 0.55);
    else if (h > 11) tmp.copy(cForest).lerp(cRock, EV.smooth(11, 20, h));
    else tmp.copy(cGrass).lerp(n > 0.45 ? cMeadow : cForest, Math.min(0.75, Math.abs(n) * 0.45));
    if (EV.nearestRoadDistance(x, z) < 6.5 && h > 0.8) tmp.lerp(new THREE.Color(0xc9a86a), 0.72);
    const shade = 0.94 + ((Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1) * 0.05;
    colors[i * 3] = tmp.r * shade; colors[i * 3 + 1] = tmp.g * shade; colors[i * 3 + 2] = tmp.b * shade;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
  ground.receiveShadow = true; scene.add(ground);

  const water = new THREE.Mesh(new THREE.CircleGeometry(760, 48),
    new THREE.MeshStandardMaterial({ color: 0x1b7f8e, transparent: true, opacity: 0.82, roughness: 0.18, metalness: 0.35 }));
  water.rotation.x = -Math.PI / 2; water.position.y = 0.22; scene.add(water);

  // Pale foam rings where the island meets the sea and lake.
  const foamMat = new THREE.MeshBasicMaterial({ color: 0xeafff8, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
  const foam = new THREE.Mesh(new THREE.RingGeometry(372, 392, 72), foamMat);
  foam.rotation.x = -Math.PI / 2; foam.position.y = 0.3; scene.add(foam);
  return water;
};

EV.buildRoads = function (scene) {
  const roadMat = EV.mat(0xb9905c, { roughness: 1 });
  const edgeMat = EV.mat(0x8a6a42, { roughness: 1 });
  for (const road of EV.DATA.roads) {
    for (const pass of [{ w: 8.6, mat: edgeMat, lift: 0.1 }, { w: 7.2, mat: roadMat, lift: 0.18 }]) {
      const pts = [];
      for (let i = 0; i < road.length - 1; i++) {
        const a = road[i], b = road[i + 1], steps = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 7));
        for (let s = 0; s < steps; s++) pts.push([EV.lerp(a[0], b[0], s / steps), EV.lerp(a[1], b[1], s / steps)]);
      }
      pts.push(road[road.length - 1]);
      const verts = [], idx = [];
      pts.forEach(function (p, i) {
        const q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)];
        let dx = q[0] - o[0], dz = q[1] - o[1]; const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
        const px = -dz * pass.w / 2, pz = dx * pass.w / 2;
        verts.push(p[0] + px, EV.groundH(p[0] + px, p[1] + pz) + pass.lift, p[1] + pz,
                   p[0] - px, EV.groundH(p[0] - px, p[1] - pz) + pass.lift, p[1] - pz);
        if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setIndex(idx); g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, pass.mat); mesh.receiveShadow = true; scene.add(mesh);
    }
  }
};

EV.buildHouse = function (scene, colliders, x, z, ry, wall, roof, scale) {
  const s = scale || 1, y = EV.groundH(x, z), g = new THREE.Group();
  g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
  EV.box(g, 9 * s, 6 * s, 8 * s, wall, 0, 3 * s, 0);
  const roofMesh = EV.cone(g, 7.4 * s, 4.6 * s, roof, 0, 8.2 * s, 0, 4);
  roofMesh.rotation.y = Math.PI / 4; roofMesh.scale.z = 0.88;
  EV.box(g, 1.7 * s, 3.4 * s, 0.25, 0x5b3a22, 0, 1.7 * s, 4.08 * s);
  const winMat = EV.mat(0xffd98e, { emissive: 0xffa63d, emissiveIntensity: 1.5 });
  [[-2.6, 3.4], [2.6, 3.4], [-2.6, 1.6], [2.6, 1.6]].forEach(function (p) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.25 * s, 1.35 * s, 0.18), winMat);
    w.position.set(p[0] * s, p[1] * s, 4.06 * s); g.add(w);
  });
  EV.box(g, 1.1 * s, 3.2 * s, 1.1 * s, 0x8d8578, 2.8 * s, 8.6 * s, -1.4 * s);
  EV.addGlow(g, 0, 3.2 * s, 4.6 * s, 7 * s);
  colliders.push({ x: x, z: z, r: 6.4 * s });
  return g;
};
EV.buildLamp = function (scene, x, z) {
  const y = EV.groundH(x, z), g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  EV.cyl(g, 0.16, 0.22, 4.6, 0x3d2c1e, 0, 2.3, 0, 7);
  EV.ball(g, 0.55, 0xffd98e, 0, 4.85, 0, { emissive: 0xffa63d, emissiveIntensity: 2.2 });
  EV.cone(g, 0.95, 0.8, 0x274b57, 0, 5.65, 0, 8);
  EV.addGlow(g, 0, 4.85, 0, 6.5);
  return g;
};
EV.buildStall = function (scene, colliders, x, z, ry, awning) {
  const y = EV.groundH(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
  EV.box(g, 7, 1.1, 3.4, 0x7a5230, 0, 1.15, 0);
  [[-3.2, -1.5], [3.2, -1.5], [-3.2, 1.5], [3.2, 1.5]].forEach(function (p) { EV.cyl(g, 0.14, 0.14, 4.4, 0x5b3a22, p[0], 2.2, p[1], 6); });
  const top = EV.box(g, 8.2, 0.28, 4.6, awning, 0, 4.55, 0); top.rotation.z = 0.08;
  const goods = [0xe4572e, 0xf2c14e, 0x7fb069, 0x9b5de5, 0x00bbf9];
  for (let i = 0; i < 9; i++) EV.ball(g, 0.42, goods[i % goods.length], -2.8 + (i % 3) * 2.7, 2.05 + Math.floor(i / 3) * 0.35, -0.8 + (i % 2) * 1.5);
  EV.box(g, 1.5, 1.5, 1.5, 0xa9743f, 4.4, 0.75, 1.4, 0.4);
  EV.cyl(g, 0.75, 0.85, 1.7, 0x8a5a33, -4.4, 0.85, 1.2, 10);
  colliders.push({ x: x, z: z, r: 4.6 });
  return g;
};
EV.buildTower = function (scene, colliders, x, z, h, wall, roof) {
  const y = EV.groundH(x, z), g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  EV.cyl(g, 4.6, 5.6, h, wall, 0, h / 2, 0, 12);
  EV.cyl(g, 5.4, 5.4, 1.4, 0x6b5a44, 0, h + 0.5, 0, 12);
  EV.cone(g, 6.2, 6.5, roof, 0, h + 4.4, 0, 12);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + 0.4;
    const w = EV.box(g, 1.1, 1.7, 0.2, 0xffd98e, Math.sin(a) * 4.85, h * (0.45 + i * 0.11), Math.cos(a) * 4.85, a);
    w.material = EV.mat(0xffd98e, { emissive: 0xffa63d, emissiveIntensity: 1.6 });
  }
  EV.addGlow(g, 0, h + 1.2, 0, 11);
  colliders.push({ x: x, z: z, r: 6.2 });
  return g;
};

EV.buildLandmarks = function (scene, refs) {
  const colliders = refs.colliders, rng = EV.rand(20261224);
  // Lantern Village: ring of houses, clocktower, well, lamps, fences, crates.
  const villageHouses = [
    [-188, 104, 0.7, 0xf3e5c3, 0xb84a39], [-146, 102, -0.5, 0xe8d8b0, 0x38618c], [-190, 142, 1.4, 0xf7ead1, 0x2a9d8f],
    [-142, 146, -1.2, 0xe9cfa5, 0x9b2226], [-168, 84, 0.1, 0xf3e5c3, 0xe76f51], [-126, 124, -1.7, 0xdfe8d8, 0x6d597a],
    [-204, 122, 1.6, 0xf7ead1, 0xbc6c25]
  ];
  villageHouses.forEach(function (h) { EV.buildHouse(scene, colliders, h[0], h[1], h[2], h[3], h[4], 0.95 + rng() * 0.35); });
  EV.buildTower(scene, colliders, -176, 92, 25, 0xe8dcc0, 0x274b57);
  const wellY = EV.groundH(-165, 122);
  EV.cyl(scene, 2.6, 3, 1.6, 0x8d8578, -165, wellY + 0.8, 122, 12);
  EV.cyl(scene, 2.25, 2.25, 0.25, 0x1b7f8e, -165, wellY + 1.65, 122, 12);
  EV.box(scene, 0.35, 4.4, 0.35, 0x5b3a22, -167.4, wellY + 2.2, 122); EV.box(scene, 0.35, 4.4, 0.35, 0x5b3a22, -162.6, wellY + 2.2, 122);
  const wellRoof = EV.cone(scene, 3.8, 2.2, 0xb84a39, -165, wellY + 5.3, 122, 4); wellRoof.rotation.y = Math.PI / 4;
  EV.addGlow(scene, -165, wellY + 4.2, 122, 10);
  colliders.push({ x: -165, z: 122, r: 3.6 });

  // Crossroads Market: stalls, banners, crates, a map board.
  EV.buildStall(scene, colliders, -58, 26, 0.5, 0xe4572e); EV.buildStall(scene, colliders, -28, 24, -0.4, 0x2a9d8f);
  EV.buildStall(scene, colliders, -56, 54, 2.7, 0xf2c14e); EV.buildStall(scene, colliders, -24, 56, 3.4, 0x9b5de5);
  EV.buildHouse(scene, colliders, -42, 8, 0.2, 0xf3e5c3, 0x38618c, 1.1);
  for (let i = 0; i < 7; i++) {
    const x = -64 + i * 7.5, z = 40 + Math.sin(i * 1.7) * 13, y = EV.groundH(x, z);
    EV.cyl(scene, 0.12, 0.12, 7, 0x5b3a22, x, y + 3.5, z, 6);
    const flag = EV.box(scene, 2.6, 1.5, 0.08, [0xe4572e, 0xf2c14e, 0x2ec4b6, 0xef476f][i % 4], x + 1.3, y + 6.1, z, i * 0.4);
    refs.flags.push(flag);
  }

  // Amberwind Farm: barn, windmill, wheat field, fences, hay bales.
  EV.buildHouse(scene, colliders, -268, -58, 0.8, 0xb84a39, 0x6b3a2a, 1.45);
  EV.buildHouse(scene, colliders, -232, -16, -0.6, 0xf7ead1, 0xbc6c25, 0.9);
  const mill = new THREE.Group(); mill.position.set(-276, EV.groundH(-276, -18), -18); scene.add(mill);
  EV.cyl(mill, 3.4, 5, 19, 0xe8dcc0, 0, 9.5, 0, 12); EV.cone(mill, 4.6, 5, 0x9b2226, 0, 21.5, 0, 12);
  const blades = new THREE.Group(); blades.position.set(0, 17.5, 4.2); mill.add(blades);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 2; blades.add(arm);
    EV.box(arm, 0.35, 11, 0.18, 0x8a6a42, 0, 5.5, 0);
    EV.box(arm, 2.6, 7.5, 0.1, 0xf7ead1, 1.45, 6.8, 0);
  }
  refs.windmill = blades; colliders.push({ x: -276, z: -18, r: 5.6 });
  const wheat = new THREE.InstancedMesh(new THREE.ConeGeometry(0.32, 2.6, 5), EV.mat(0xe9c46a), 420);
  const dummy = new THREE.Object3D(); let wi = 0;
  for (let i = 0; i < 420; i++) {
    const x = -292 + rng() * 92, z = -92 + rng() * 78;
    if (EV.nearestRoadDistance(x, z) < 7) continue;
    dummy.position.set(x, EV.groundH(x, z) + 1.2, z); dummy.rotation.set((rng() - 0.5) * 0.25, rng() * 3, (rng() - 0.5) * 0.25);
    dummy.scale.setScalar(0.8 + rng() * 0.7); dummy.updateMatrix(); wheat.setMatrixAt(wi++, dummy.matrix);
  }
  wheat.count = wi; scene.add(wheat);
  for (let i = 0; i < 8; i++) {
    const x = -286 + rng() * 80, z = -84 + rng() * 70;
    const bale = EV.cyl(scene, 1.5, 1.5, 2.2, 0xe9c46a, x, EV.groundH(x, z) + 1.5, z, 12); bale.rotation.z = Math.PI / 2;
  }

  // Bellkeeper Bridge: deck, rails, posts, bell arch over the river cut.
  const bridge = new THREE.Group(); bridge.position.set(72, EV.groundH(72, -18) + 1.2, -18); bridge.rotation.y = -0.62; scene.add(bridge);
  EV.box(bridge, 42, 1.1, 9, 0x8a6a42, 0, 0, 0);
  for (let i = -5; i <= 5; i++) { EV.box(bridge, 0.45, 2.6, 0.45, 0x5b3a22, i * 4, 1.6, 4.2); EV.box(bridge, 0.45, 2.6, 0.45, 0x5b3a22, i * 4, 1.6, -4.2); }
  EV.box(bridge, 42, 0.4, 0.4, 0xa9743f, 0, 2.9, 4.2); EV.box(bridge, 42, 0.4, 0.4, 0xa9743f, 0, 2.9, -4.2);
  EV.box(bridge, 0.7, 11, 0.7, 0x5b3a22, 0, 5.5, 4.4); EV.box(bridge, 0.7, 11, 0.7, 0x5b3a22, 0, 5.5, -4.4);
  EV.box(bridge, 1, 0.8, 10, 0x5b3a22, 0, 11, 0);
  const bell = EV.cone(bridge, 1.7, 2.6, 0xf2c14e, 0, 9.2, 0, 14); bell.material = EV.mat(0xf2c14e, { metalness: 0.65, roughness: 0.3, emissive: 0x8a5a00, emissiveIntensity: 0.35 });
  EV.addGlow(bridge, 0, 9.2, 0, 9);

  // Gullrest Harbor: pier, boats, crates, nets of glowing floats.
  const pierY = 1.7;
  EV.box(scene, 46, 0.8, 7, 0x7a5230, 292, pierY, 252, 0.5);
  for (let i = 0; i < 6; i++) EV.cyl(scene, 0.4, 0.4, 4, 0x5b3a22, 276 + i * 7, 0.4, 244 + i * 3.4, 7);
  refs.boats = [];
  [[306, 272, 0.7, 0xe4572e], [282, 286, -0.4, 0x2a9d8f], [326, 238, 1.4, 0xf2c14e]].forEach(function (b) {
    const boat = new THREE.Group(); boat.position.set(b[0], 0.55, b[1]); boat.rotation.y = b[2]; scene.add(boat);
    EV.box(boat, 11, 1.8, 4.2, b[3], 0, 0.8, 0); EV.box(boat, 3, 1.6, 3.4, 0xf7ead1, -2.6, 2.2, 0);
    EV.cyl(boat, 0.16, 0.16, 9, 0x5b3a22, 1.6, 5.4, 0, 6);
    const sail = EV.cone(boat, 3.4, 7.5, 0xfff6e0, 1.7, 5.6, 0, 3); sail.scale.z = 0.16;
    EV.addGlow(boat, -2.6, 3.4, 0, 5);
    refs.boats.push(boat);
  });
  EV.buildHouse(scene, colliders, 252, 214, 0.9, 0xdfe8d8, 0x1d7874, 0.95);
  EV.buildStall(scene, colliders, 262, 246, 2.4, 0x00bbf9);

  // Dawnspire Lighthouse: striped tower, rotating beam, braziers, keeper cottage.
  const lh = new THREE.Group(); const lhY = EV.groundH(318, 96); lh.position.set(318, lhY, 96); scene.add(lh);
  for (let i = 0; i < 5; i++) EV.cyl(lh, 5.4 - i * 0.42, 5.8 - i * 0.42, 6.4, i % 2 ? 0xf7ead1 : 0xc0392b, 0, 3.2 + i * 6.4, 0, 16);
  EV.cyl(lh, 4.4, 4.4, 1.2, 0x274b57, 0, 32.6, 0, 16);
  EV.ball(lh, 2.5, 0xffe29a, 0, 35.4, 0, { emissive: 0xffb347, emissiveIntensity: 2.6 });
  EV.cone(lh, 4.4, 4.6, 0x274b57, 0, 39.4, 0, 12);
  EV.addGlow(lh, 0, 35.4, 0, 30);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(13, 95, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffdf9e, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  beam.rotation.z = Math.PI / 2.25; beam.position.set(38, 31, 0);
  const beamPivot = new THREE.Group(); beamPivot.position.set(0, 35.4, 0); beam.position.set(46, -3.5, 0); beam.rotation.z = Math.PI / 2;
  beamPivot.add(beam); lh.add(beamPivot); refs.lighthouseBeam = beamPivot;
  colliders.push({ x: 318, z: 96, r: 7 });
  EV.buildHouse(scene, colliders, 298, 78, 2.4, 0xf7ead1, 0xc0392b, 0.85);
  refs.braziers = [];
  [[302, 112], [334, 112], [318, 72]].forEach(function (p, i) {
    const y = EV.groundH(p[0], p[1]), g = new THREE.Group(); g.position.set(p[0], y, p[1]); scene.add(g);
    EV.cyl(g, 0.5, 0.9, 2.6, 0x4a4a4a, 0, 1.3, 0, 8);
    EV.cyl(g, 1.7, 1.1, 1, 0x6b4a2f, 0, 3, 0, 10);
    const flame = EV.cone(g, 1.05, 3.2, 0xff9f43, 0, 5, 0, 8);
    flame.material = EV.mat(0xff9f43, { emissive: 0xff6b1a, emissiveIntensity: 2.4, transparent: true, opacity: 0.92 });
    flame.visible = false;
    const glow = EV.addGlow(g, 0, 5, 0, 11); glow.visible = false;
    refs.braziers.push({ group: g, flame: flame, glow: glow, x: p[0], z: p[1], lit: false, index: i });
    colliders.push({ x: p[0], z: p[1], r: 2 });
  });

  // Sunken Ruins of Aurel: broken colonnade, fallen statues, glowing runes, flooded court.
  const ruinMat = 0xb8b2a4;
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2, x = 158 + Math.cos(a) * 30, z = -104 + Math.sin(a) * 30;
    const h = 7 + rng() * 13, y = EV.groundH(x, z);
    EV.cyl(scene, 1.7, 2.1, h, ruinMat, x, y + h / 2, z, 10);
    EV.box(scene, 4.6, 1.2, 4.6, ruinMat, x, y + h + 0.6, z, a);
    if (i % 3 === 0) EV.ball(scene, 0.7, 0x7bf1d3, x, y + h + 2.2, z, { emissive: 0x1abc9c, emissiveIntensity: 1.8 });
    colliders.push({ x: x, z: z, r: 2.6 });
  }
  EV.cyl(scene, 17, 19, 1.1, 0x9d968a, 158, EV.groundH(158, -104) + 0.55, -104, 24);
  const courtWater = new THREE.Mesh(new THREE.CircleGeometry(14, 28),
    new THREE.MeshStandardMaterial({ color: 0x2a9db8, transparent: true, opacity: 0.72, roughness: 0.15, metalness: 0.3 }));
  courtWater.rotation.x = -Math.PI / 2; courtWater.position.set(158, EV.groundH(158, -104) + 1.18, -104); scene.add(courtWater);
  [[132, -82, 0.7], [184, -126, 2.4]].forEach(function (s) {
    const y = EV.groundH(s[0], s[1]), g = new THREE.Group(); g.position.set(s[0], y, s[1]); g.rotation.y = s[2]; g.rotation.z = 0.16; scene.add(g);
    EV.box(g, 4, 9, 3, ruinMat, 0, 4.5, 0); EV.ball(g, 2, ruinMat, 0, 10.6, 0);
    EV.box(g, 7.5, 1.4, 1.4, ruinMat, 0, 7.4, 0);
    EV.ball(g, 0.55, 0x7bf1d3, -0.8, 10.8, 1.75, { emissive: 0x1abc9c, emissiveIntensity: 2 });
    EV.ball(g, 0.55, 0x7bf1d3, 0.8, 10.8, 1.75, { emissive: 0x1abc9c, emissiveIntensity: 2 });
    colliders.push({ x: s[0], z: s[1], r: 3.4 });
  });

  // Crystal Shrine: stepped platform, black obelisks, giant lantern crystal, braziers of violet fire.
  const shrineY = EV.groundH(28, -292);
  for (let i = 0; i < 4; i++) EV.cyl(scene, 34 - i * 6, 36 - i * 6, 1.5, i % 2 ? 0x5d6670 : 0x77808a, 28, shrineY + 0.7 + i * 1.45, -292, 28);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, x = 28 + Math.cos(a) * 27, z = -292 + Math.sin(a) * 27, y = EV.groundH(x, z);
    const ob = EV.box(scene, 3.2, 19 + (i % 3) * 4, 3.2, 0x23272e, x, y + 9, z, a);
    ob.rotation.z = Math.cos(a) * 0.07; ob.rotation.x = Math.sin(a) * 0.07;
    EV.ball(scene, 0.8, 0xc77dff, x, y + 19.5 + (i % 3) * 4, z, { emissive: 0x9d4edd, emissiveIntensity: 2.2 });
    colliders.push({ x: x, z: z, r: 2.8 });
  }
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(6.5),
    EV.mat(0xffc46b, { emissive: 0xff8c1a, emissiveIntensity: 1.7, roughness: 0.2, metalness: 0.25 }));
  crystal.position.set(28, shrineY + 17, -292); crystal.scale.y = 1.75; crystal.castShadow = true; scene.add(crystal);
  refs.shrineCrystal = crystal;
  EV.addGlow(scene, 28, shrineY + 17, -292, 42);
  EV.cyl(scene, 5.5, 7.5, 7, 0x343a42, 28, shrineY + 6.5, -292, 10);
  colliders.push({ x: 28, z: -292, r: 8 });
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + 0.3, x = 28 + Math.cos(a) * 17, z = -292 + Math.sin(a) * 17;
    const mini = new THREE.Mesh(new THREE.OctahedronGeometry(1.5 + rng()),
      EV.mat(0xc77dff, { emissive: 0x7b2cbf, emissiveIntensity: 1.5, roughness: 0.25 }));
    mini.position.set(x, EV.groundH(x, z) + 2.6, z); mini.scale.y = 1.9; scene.add(mini);
  }
  // Mountain gate on the shrine road.
  [[8, -252], [48, -252]].forEach(function (p) {
    const y = EV.groundH(p[0], p[1]);
    EV.box(scene, 4.5, 17, 4.5, 0x6d6a63, p[0], y + 8.5, p[1]);
    EV.cone(scene, 4.4, 4.5, 0x274b57, p[0], y + 19, p[1], 4);
    EV.addGlow(scene, p[0], y + 13, p[1], 9);
    colliders.push({ x: p[0], z: p[1], r: 3.4 });
  });
  EV.box(scene, 45, 2.2, 3, 0x5b4632, 28, EV.groundH(28, -252) + 15.5, -252);

  // Lamps along every road and around each landmark.
  for (const road of EV.DATA.roads) {
    for (let i = 0; i < road.length; i += 1) {
      const p = road[i];
      if (rng() > 0.25) EV.buildLamp(scene, p[0] + (rng() - 0.5) * 13, p[1] + (rng() - 0.5) * 13);
    }
  }
  EV.DATA.landmarks.forEach(function (l) {
    for (let i = 0; i < 4; i++) {
      const a = rng() * Math.PI * 2;
      EV.buildLamp(scene, l.x + Math.cos(a) * l.radius * 0.55, l.z + Math.sin(a) * l.radius * 0.55);
    }
  });
};

EV.buildVegetation = function (scene, refs) {
  const rng = EV.rand(987654);
  const spots = [];
  let guard = 0;
  while (spots.length < 850 && guard++ < 9000) {
    const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 405;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, h = EV.groundH(x, z);
    if (h < 1.4 || h > 30) continue;
    if (EV.nearestRoadDistance(x, z) < 10) continue;
    let nearPlace = false;
    for (const l of EV.DATA.landmarks) if (Math.hypot(x - l.x, z - l.z) < l.radius * 0.62) nearPlace = true;
    if (nearPlace) continue;
    if (Math.hypot(x + 226, z - 152) < 20 || Math.hypot(x + 178, z - 138) < 15) continue;
    spots.push({ x: x, z: z, h: h, s: 0.75 + rng() * 1.15, pine: rng() > 0.42, tint: rng() });
  }
  const dummy = new THREE.Object3D();
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.55, 4.6, 7), EV.mat(0x6b4630), spots.length);
  const pines = spots.filter(function (s) { return s.pine; }), rounds = spots.filter(function (s) { return !s.pine; });
  const pineMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(3.1, 9.5, 8), EV.mat(0x1e5c38), pines.length);
  const roundMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(3.6, 1), EV.mat(0x2c7a47), rounds.length);
  const blossomMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.7, 1),
    EV.mat(0xffafcc, { emissive: 0x9d4edd, emissiveIntensity: 0.18 }), Math.floor(rounds.length / 3));
  spots.forEach(function (s, i) {
    dummy.position.set(s.x, s.h + 2.2 * s.s, s.z); dummy.rotation.set(0, s.tint * 6.28, 0);
    dummy.scale.setScalar(s.s); dummy.updateMatrix(); trunks.setMatrixAt(i, dummy.matrix);
    if (s.s > 1.35) refs.colliders.push({ x: s.x, z: s.z, r: 1.1 });
  });
  pines.forEach(function (s, i) {
    dummy.position.set(s.x, s.h + (4.4 + 4.4) * s.s, s.z); dummy.rotation.set(0, s.tint * 6.28, 0);
    dummy.scale.set(s.s, s.s * (0.9 + s.tint * 0.45), s.s); dummy.updateMatrix(); pineMesh.setMatrixAt(i, dummy.matrix);
  });
  let blossomI = 0;
  rounds.forEach(function (s, i) {
    dummy.position.set(s.x, s.h + 7.4 * s.s, s.z); dummy.rotation.set(s.tint, s.tint * 6.28, 0);
    dummy.scale.set(s.s, s.s * 0.88, s.s); dummy.updateMatrix(); roundMesh.setMatrixAt(i, dummy.matrix);
    if (i % 3 === 0 && blossomI < blossomMesh.count) {
      dummy.position.set(s.x + 2.1 * s.s, s.h + 8.6 * s.s, s.z + 1.2 * s.s); dummy.scale.setScalar(s.s);
      dummy.updateMatrix(); blossomMesh.setMatrixAt(blossomI++, dummy.matrix);
    }
  });
  [trunks, pineMesh, roundMesh, blossomMesh].forEach(function (m) { m.castShadow = true; m.receiveShadow = true; scene.add(m); });

  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.6, 0), EV.mat(0x7d7a72), 260);
  let rockI = 0; guard = 0;
  while (rockI < 260 && guard++ < 3000) {
    const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 420, x = Math.cos(a) * r, z = Math.sin(a) * r, h = EV.groundH(x, z);
    if (h < 0.4 || EV.nearestRoadDistance(x, z) < 7) continue;
    dummy.position.set(x, h + 0.5, z); dummy.rotation.set(rng() * 3, rng() * 3, rng() * 3);
    dummy.scale.set(0.5 + rng() * 2.2, 0.45 + rng() * 1.5, 0.5 + rng() * 2.2); dummy.updateMatrix();
    rocks.setMatrixAt(rockI++, dummy.matrix);
  }
  rocks.count = rockI; rocks.castShadow = true; rocks.receiveShadow = true; scene.add(rocks);

  // Flower meadows and firefly motes as coloured points.
  function scatterPoints(count, yLift, size, palette, minH, maxH) {
    const verts = [], cols = [], c = new THREE.Color(); let placed = 0; guard = 0;
    while (placed < count && guard++ < count * 14) {
      const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 400, x = Math.cos(a) * r, z = Math.sin(a) * r, h = EV.groundH(x, z);
      if (h < minH || h > maxH) continue;
      verts.push(x, h + yLift + rng() * 0.7, z);
      c.setHex(palette[Math.floor(rng() * palette.length)]); cols.push(c.r, c.g, c.b); placed++;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ size: size, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false }));
    scene.add(p); return p;
  }
  refs.flowers = scatterPoints(2600, 0.55, 0.5, [0xffd166, 0xef476f, 0xffffff, 0xc77dff, 0xff9f43], 1.6, 17);
  refs.grass = scatterPoints(5200, 0.35, 0.42, [0x74c69d, 0x95d5b2, 0x40916c, 0xb7e4c7], 1.5, 20);
  refs.fireflies = scatterPoints(420, 2.4, 0.8, [0xffe29a, 0xffc46b, 0xb8f26d], 1.6, 26);

  // Drifting low-poly clouds and circling birds.
  refs.clouds = new THREE.Group(); scene.add(refs.clouds);
  const cloudMat = EV.mat(0xffffff, { transparent: true, opacity: 0.88, roughness: 1 });
  for (let i = 0; i < 34; i++) {
    const cloud = new THREE.Group();
    const cx = (rng() - 0.5) * 980, cz = (rng() - 0.5) * 980;
    cloud.position.set(cx, 92 + rng() * 55, cz);
    const puffs = 4 + Math.floor(rng() * 4);
    for (let j = 0; j < puffs; j++) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(7 + rng() * 10, 1), cloudMat);
      puff.position.set(j * 9 - puffs * 4, rng() * 4, (rng() - 0.5) * 10); puff.scale.y = 0.48; cloud.add(puff);
    }
    cloud.userData.speed = 1.1 + rng() * 1.8;
    refs.clouds.add(cloud);
  }
  refs.birds = new THREE.Group(); scene.add(refs.birds);
  for (let i = 0; i < 18; i++) {
    const bird = new THREE.Group();
    const wingMat = EV.mat(i % 3 ? 0x274b57 : 0xf7ead1);
    const wl = EV.box(bird, 2.6, 0.12, 0.8, 0x274b57, -1.35, 0, 0); wl.material = wingMat;
    const wr = EV.box(bird, 2.6, 0.12, 0.8, 0x274b57, 1.35, 0, 0); wr.material = wingMat;
    EV.ball(bird, 0.42, 0xf7ead1, 0, 0, 0);
    bird.userData = { wl: wl, wr: wr, phase: rng() * 6.28, radius: 90 + rng() * 260, height: 48 + rng() * 42, speed: 0.025 + rng() * 0.035, cx: (rng() - 0.5) * 260, cz: (rng() - 0.5) * 260 };
    refs.birds.add(bird);
  }
  // Fences, crates and barrels sprinkled near settlements.
  const fenceMat = 0x8a6a42;
  EV.DATA.landmarks.forEach(function (l) {
    for (let i = 0; i < 10; i++) {
      const a = rng() * Math.PI * 2, x = l.x + Math.cos(a) * l.radius * (0.45 + rng() * 0.4), z = l.z + Math.sin(a) * l.radius * (0.45 + rng() * 0.4);
      if (EV.nearestRoadDistance(x, z) < 6 || EV.groundH(x, z) < 1.2) continue;
      if (i % 3 === 0) EV.box(scene, 1.6, 1.6, 1.6, 0xa9743f, x, EV.groundH(x, z) + 0.8, z, rng() * 3);
      else if (i % 3 === 1) EV.cyl(scene, 0.8, 0.9, 1.8, 0x8a5a33, x, EV.groundH(x, z) + 0.9, z, 10);
      else {
        const y = EV.groundH(x, z);
        EV.box(scene, 5.5, 0.32, 0.32, fenceMat, x, y + 1.25, z, a);
        EV.box(scene, 0.35, 1.7, 0.35, fenceMat, x - Math.cos(a) * 2.5, y + 0.85, z + Math.sin(a) * 2.5);
        EV.box(scene, 0.35, 1.7, 0.35, fenceMat, x + Math.cos(a) * 2.5, y + 0.85, z - Math.sin(a) * 2.5);
      }
    }
  });
};

EV.buildCart = function (scene) {
  const cart = new THREE.Group();
  const brass = EV.mat(0xc9973f, { metalness: 0.55, roughness: 0.35 });
  const body = EV.box(cart, 3.4, 1.15, 5.6, 0x9b2226, 0, 1.35, 0); body.material = EV.mat(0x9b2226, { roughness: 0.5, metalness: 0.15 });
  EV.box(cart, 3.7, 0.35, 5.9, 0x5b3a22, 0, 2.05, 0);
  EV.box(cart, 3, 0.9, 1.5, 0x38618c, 0, 2.35, -1.55);                 // bench seat
  EV.box(cart, 3, 1.5, 0.35, 0x38618c, 0, 3, -2.35);
  const canopy = EV.cyl(cart, 2.25, 2.25, 3.5, 0xf2c14e, 0, 4.15, -1.35, 14);
  canopy.rotation.z = Math.PI / 2; canopy.scale.set(1, 1, 0.62);
  [[-1.65, -1.9], [1.65, -1.9], [-1.65, 0.9], [1.65, 0.9]].forEach(function (p) { EV.cyl(cart, 0.11, 0.11, 2.6, 0x5b3a22, p[0], 3.1, p[1], 6); });
  EV.box(cart, 2.7, 1.15, 1.9, 0xa9743f, 0, 2.55, 1.75);               // cargo crate
  EV.box(cart, 2.85, 0.28, 2.05, 0x7a5230, 0, 3.2, 1.75);
  const boiler = EV.cyl(cart, 0.85, 0.85, 2.4, 0xc9973f, 0, 2.2, 3.15, 14); boiler.material = brass; boiler.rotation.x = Math.PI / 2;
  EV.cyl(cart, 0.28, 0.38, 1.7, 0x343a42, 0.8, 3.6, 3.3, 9);
  const lampL = EV.ball(cart, 0.42, 0xffe29a, -1.45, 2.25, 3.55, { emissive: 0xffb347, emissiveIntensity: 2.6 });
  const lampR = EV.ball(cart, 0.42, 0xffe29a, 1.45, 2.25, 3.55, { emissive: 0xffb347, emissiveIntensity: 2.6 });
  EV.addGlow(cart, -1.45, 2.25, 3.8, 6); EV.addGlow(cart, 1.45, 2.25, 3.8, 6);
  const wheels = [];
  [[-1.95, 2.25, 1.05], [1.95, 2.25, 1.05], [-1.95, -2.05, 1.3], [1.95, -2.05, 1.3]].forEach(function (p) {
    const wheel = new THREE.Group(); wheel.position.set(p[0], p[2], p[1]); cart.add(wheel);
    const tyre = new THREE.Mesh(new THREE.TorusGeometry(p[2], 0.24, 9, 20), EV.mat(0x2b2118, { roughness: 0.95 }));
    tyre.rotation.y = Math.PI / 2; tyre.castShadow = true; wheel.add(tyre);
    for (let i = 0; i < 3; i++) {
      const spoke = EV.box(wheel, 0.16, p[2] * 1.85, 0.16, 0xc9973f, 0, 0, 0);
      spoke.rotation.x = i * Math.PI / 3;
    }
    wheels.push(wheel);
  });
  const flag = EV.box(cart, 1.7, 1, 0.07, 0x2ec4b6, -0.85, 5.6, -2.5);
  EV.cyl(cart, 0.07, 0.07, 2.6, 0x5b3a22, -1.65, 4.9, -2.5, 6);
  cart.userData = { wheels: wheels, flag: flag, lampL: lampL, lampR: lampR };
  cart.position.set(EV.DATA.cartSpawn.x, EV.groundH(EV.DATA.cartSpawn.x, EV.DATA.cartSpawn.z), EV.DATA.cartSpawn.z);
  cart.rotation.y = EV.DATA.cartSpawn.heading;
  scene.add(cart);
  return cart;
};

EV.buildCollectibles = function (scene, refs) {
  refs.shards = EV.DATA.shardSpots.map(function (p, i) {
    const g = new THREE.Group(); const y = EV.groundH(p[0], p[1]);
    g.position.set(p[0], Math.max(y, 0.4) + 2.1, p[1]); scene.add(g);
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.95),
      EV.mat(0xff9f43, { emissive: 0xff6b1a, emissiveIntensity: 1.9, roughness: 0.2 }));
    crystal.scale.y = 1.8; crystal.castShadow = true; g.add(crystal);
    EV.addGlow(g, 0, 0, 0, 7);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.09, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.8 }));
    ring.rotation.x = Math.PI / 2.4; g.add(ring);
    return { group: g, crystal: crystal, ring: ring, x: p[0], z: p[1], taken: false, phase: i * 0.7 };
  });
  refs.coins = EV.DATA.coinSpots.map(function (p, i) {
    const g = new THREE.Group(); const y = EV.groundH(p[0], p[1]);
    g.position.set(p[0], Math.max(y, 0.4) + 1.7, p[1]); scene.add(g);
    const coin = EV.cyl(g, 0.85, 0.85, 0.18, 0xf2c14e, 0, 0, 0, 20);
    coin.material = EV.mat(0xf2c14e, { metalness: 0.75, roughness: 0.25, emissive: 0x8a5a00, emissiveIntensity: 0.5 });
    coin.rotation.x = Math.PI / 2;
    EV.addGlow(g, 0, 0, 0, 4.5);
    return { group: g, coin: coin, x: p[0], z: p[1], taken: false, phase: i * 0.9 };
  });
};

EV.buildQuestMarker = function (scene) {
  const g = new THREE.Group(); scene.add(g);
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.4, 74, 18, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  pillar.position.y = 37; g.add(pillar);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.32, 10, 36),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.95 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.6; g.add(ring);
  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(1.7),
    EV.mat(0xffd166, { emissive: 0xff9f43, emissiveIntensity: 2.2 }));
  diamond.position.y = 8.5; diamond.scale.y = 1.7; g.add(diamond);
  EV.addGlow(g, 0, 8.5, 0, 17);
  g.userData = { pillar: pillar, ring: ring, diamond: diamond };
  return g;
};
EV.buildRouteChevrons = function (scene) {
  const chevrons = [];
  for (let i = 0; i < 46; i++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.9, 4),
      new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.92 }));
    c.rotation.x = Math.PI / 2; scene.add(c); chevrons.push(c);
  }
  return chevrons;
};

EV.buildWorld = function (scene) {
  EV.prepareRoads();
  const refs = { colliders: [], flags: [] };
  refs.water = EV.buildTerrain(scene);
  EV.buildRoads(scene);
  EV.buildLandmarks(scene, refs);
  EV.buildVegetation(scene, refs);
  EV.buildCollectibles(scene, refs);
  refs.cart = EV.buildCart(scene);
  refs.marker = EV.buildQuestMarker(scene);
  refs.chevrons = EV.buildRouteChevrons(scene);
  return refs;
};
