/* Embervale 9 landmarks: Lantern Village, Amberwind Farm windmill, Crossroads Market, Mirror Lake shore, Bellkeeper Bridge, Gullrest Harbor boats, Dawnspire Lighthouse, Sunken Ruins, Crystal Shrine. */
window.EV = window.EV || {};

EV.buildHouse = function (scene, colliders, x, z, ry, wall, roof, scale) {
  const s = scale || 1, y = EV.groundH(x, z), g = new THREE.Group();
  g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
  const timber = 0x5b3a22;
  // Stone foundation, plaster walls, timber frame corners and beams.
  EV.detailBox(g, 9.6 * s, 1.1 * s, 8.6 * s, 0x8d8578, 0, 0.55 * s, 0);
  EV.box(g, 9 * s, 6 * s, 8 * s, wall, 0, 3.6 * s, 0);
  [[-4.45, -3.95], [4.45, -3.95], [-4.45, 3.95], [4.45, 3.95]].forEach(function (p) {
    EV.detailBox(g, 0.55 * s, 6.2 * s, 0.55 * s, timber, p[0] * s, 3.6 * s, p[1] * s);
  });
  EV.detailBox(g, 9.3 * s, 0.5 * s, 0.35, timber, 0, 6.45 * s, 4.05 * s);
  EV.detailBox(g, 9.3 * s, 0.42 * s, 0.35, timber, 0, 3.1 * s, 4.05 * s);
  EV.detailBox(g, 0.35, 0.5 * s, 8.3 * s, timber, -4.55 * s, 6.45 * s, 0);
  EV.detailBox(g, 0.35, 0.5 * s, 8.3 * s, timber, 4.55 * s, 6.45 * s, 0);
  // Steep roof with ridge beam, eaves and a smoking chimney.
  const roofMesh = EV.cone(g, 7.6 * s, 5 * s, roof, 0, 9.1 * s, 0, 4);
  roofMesh.rotation.y = Math.PI / 4; roofMesh.scale.z = 0.88;
  EV.detailBox(g, 6.4 * s, 0.42 * s, 0.6 * s, timber, 0, 11.45 * s, 0);
  EV.detailBox(g, 1.15 * s, 3.4 * s, 1.15 * s, 0x9a8a76, 2.8 * s, 9.6 * s, -1.4 * s);
  const smokeMat = EV.sharedMat(0xf2f4f6, { transparent: true, opacity: 0.5, roughness: 1 });
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry((0.75 + i * 0.42) * s, 1), smokeMat);
    puff.position.set((2.8 + i * 0.55) * s, (11.8 + i * 1.25) * s, -1.4 * s);
    puff.scale.y = 0.72; g.add(puff);
  }
  // Arched door with porch, step stones and a lit wall lantern.
  EV.detailBox(g, 2.1 * s, 3.9 * s, 0.3, timber, 0, 2.55 * s, 4.06 * s);
  EV.detailBox(g, 1.65 * s, 3.5 * s, 0.36, 0x7a4a26, 0, 2.35 * s, 4.1 * s);
  EV.ball(g, 0.17 * s, 0xf2c14e, 0.55 * s, 2.35 * s, 4.35 * s, { metalness: 0.7, roughness: 0.3 });
  const porch = EV.detailBox(g, 3.6 * s, 0.28 * s, 2.1 * s, roof, 0, 4.75 * s, 4.9 * s);
  porch.rotation.x = 0.32;
  EV.detailBox(g, 0.3 * s, 3.4 * s, 0.3 * s, timber, -1.6 * s, 2.6 * s, 5.7 * s);
  EV.detailBox(g, 0.3 * s, 3.4 * s, 0.3 * s, timber, 1.6 * s, 2.6 * s, 5.7 * s);
  EV.detailBox(g, 2.6 * s, 0.35 * s, 1.4 * s, 0x9a8a76, 0, 0.35 * s, 5.1 * s);
  EV.ball(g, 0.34 * s, 0xffe29a, 1.55 * s, 3.9 * s, 4.45 * s, { emissive: 0xffb347, emissiveIntensity: 2.6 });
  EV.addGlow(g, 1.55 * s, 3.9 * s, 4.7 * s, 4.6 * s);
  // Glowing cross-framed windows on front and both sides, flower boxes below.
  const winOpts = { emissive: 0xffa63d, emissiveIntensity: 1.7 };
  function windowUnit(px, py, pz, ry2) {
    const w = new THREE.Group(); w.position.set(px, py, pz); w.rotation.y = ry2; g.add(w);
    EV.detailBox(w, 1.5 * s, 1.7 * s, 0.2, timber, 0, 0, 0);
    EV.detailBox(w, 1.24 * s, 1.44 * s, 0.24, 0xffd98e, 0, 0, 0.02, 0, winOpts);
    EV.detailBox(w, 0.14 * s, 1.44 * s, 0.28, timber, 0, 0, 0.03);
    EV.detailBox(w, 1.24 * s, 0.14 * s, 0.28, timber, 0, 0, 0.03);
    EV.detailBox(w, 1.6 * s, 0.4 * s, 0.55 * s, 0x7a5230, 0, -1.05 * s, 0.22 * s);
    const blooms = [0xef476f, 0xffd166, 0xff8fab, 0xffffff];
    for (let i = 0; i < 4; i++) EV.ball(w, 0.21 * s, blooms[i], (-0.55 + i * 0.37) * s, -0.78 * s, 0.3 * s);
  }
  windowUnit(-2.8 * s, 4.6 * s, 4.08 * s, 0); windowUnit(2.8 * s, 4.6 * s, 4.08 * s, 0);
  windowUnit(-2.8 * s, 2.1 * s, 4.08 * s, 0); windowUnit(2.8 * s, 2.1 * s, 4.08 * s, 0);
  windowUnit(-4.58 * s, 4.4 * s, 0, -Math.PI / 2); windowUnit(4.58 * s, 4.4 * s, 0, Math.PI / 2);
  windowUnit(-4.58 * s, 2.2 * s, -1.8 * s, -Math.PI / 2); windowUnit(4.58 * s, 2.2 * s, 1.8 * s, Math.PI / 2);
  EV.addGlow(g, 0, 3.8 * s, 4.9 * s, 5.2 * s);
  colliders.push({ x: x, z: z, r: 6.4 * s });
  return g;
};
EV.buildLamp = function (scene, x, z) {
  const y = EV.groundH(x, z), g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  EV.cyl(g, 0.16, 0.22, 4.6, 0x3d2c1e, 0, 2.3, 0, 7);
  EV.ball(g, 0.55, 0xffd98e, 0, 4.85, 0, { emissive: 0xffa63d, emissiveIntensity: 2.2 });
  EV.cone(g, 0.95, 0.8, 0x274b57, 0, 5.65, 0, 8);
  EV.addGlow(g, 0, 4.85, 0, 4.4);
  return g;
};
EV.buildStall = function (scene, colliders, x, z, ry, awning) {
  const y = EV.groundH(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
  EV.box(g, 7, 1.1, 3.4, 0x7a5230, 0, 1.15, 0);
  [[-3.2, -1.5], [3.2, -1.5], [-3.2, 1.5], [3.2, 1.5]].forEach(function (p) { EV.cyl(g, 0.14, 0.14, 4.4, 0x5b3a22, p[0], 2.2, p[1], 6); });
  const top = EV.box(g, 8.2, 0.28, 4.6, awning, 0, 4.55, 0); top.rotation.z = 0.08;
  const goods = [0xe4572e, 0xf2c14e, 0x7fb069, 0x9b5de5, 0x00bbf9];
  for (let i = 0; i < 9; i++) EV.ball(g, 0.42, goods[i % goods.length], -2.8 + (i % 3) * 2.7, 2.05 + Math.floor(i / 3) * 0.35, -0.8 + (i % 2) * 1.5);
  for (let i = 0; i < 5; i++) {
    const slat = EV.detailBox(g, 1.55, 0.34, 4.7, i % 2 ? 0xfff6e0 : awning, -3.3 + i * 1.65, 4.72, 0);
    slat.rotation.z = 0.08;
  }
  EV.detailBox(g, 7.6, 0.14, 5.2, awning, 0, 0.32, 0.6);
  [[-3.2, 1.5], [3.2, 1.5]].forEach(function (p) {
    EV.ball(g, 0.34, 0xffe29a, p[0], 3.85, p[1], { emissive: 0xffb347, emissiveIntensity: 2.4 });
    EV.addGlow(g, p[0], 3.85, p[1], 4.2);
  });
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
  const clock = EV.cyl(g, 2.15, 2.15, 0.35, 0xfff6e0, 0, h * 0.78, 4.95, 20);
  clock.rotation.x = Math.PI / 2;
  EV.detailBox(g, 0.22, 1.55, 0.2, 0x274b57, 0, h * 0.78 + 0.55, 5.2);
  const hand = EV.detailBox(g, 0.18, 1.25, 0.2, 0xb84a39, 0.45, h * 0.78 - 0.2, 5.2);
  hand.rotation.z = -0.9;
  EV.detailBox(g, 1.7, 4.6, 0.14, 0xb84a39, 3.4, h * 0.55, 3.6, 0.75);
  EV.ball(g, 0.55, 0xffd166, 0, h + 8.2, 0, { emissive: 0xffa63d, emissiveIntensity: 2.4 });
  EV.addGlow(g, 0, h + 1.2, 0, 11);
  colliders.push({ x: x, z: z, r: 6.2 });
  return g;
};

EV.buildNineLandmarks = function (scene, refs) {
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


EV.buildLandmarks = EV.buildNineLandmarks;

/* Settlement dressing: village plaza with lantern strings and flower beds,
   market bunting, harbor crates and nets, bridge lanterns, lighthouse path
   stones and the shrine rune ring with violet braziers. */
EV.buildVillageMarketHarborDressing = function (scene, refs) {
  const rng = EV.rand(20261225);
  function groundDisc(x, z, r, color, lift) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, 0.34, 26), EV.sharedMat(color, { roughness: 1 }));
    m.position.set(x, EV.groundH(x, z) + (lift || 0.22), z); m.receiveShadow = true; scene.add(m); return m;
  }
  function lanternString(x1, z1, x2, z2, hgt) {
    const y1 = EV.groundH(x1, z1) + hgt, y2 = EV.groundH(x2, z2) + hgt;
    const cols = [0xffd166, 0xef476f, 0x2ec4b6, 0xff9f43, 0xc77dff];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10, sag = Math.sin(t * Math.PI) * 2.1;
      const x = EV.lerp(x1, x2, t), z = EV.lerp(z1, z2, t), y = EV.lerp(y1, y2, t) - sag;
      EV.ball(scene, 0.42, cols[i % cols.length], x, y, z, { emissive: cols[i % cols.length], emissiveIntensity: 1.5 });
    }
  }
  function pole(x, z, hgt) {
    EV.cyl(scene, 0.16, 0.22, hgt, 0x5b3a22, x, EV.groundH(x, z) + hgt / 2, z, 7);
  }
  function flowerBed(x, z, r) {
    groundDisc(x, z, r, 0x4a3520, 0.18);
    const cols = [0xef476f, 0xffd166, 0xff8fab, 0xffffff, 0xc77dff, 0xff9f43];
    for (let i = 0; i < 16; i++) {
      const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * r * 0.85;
      const fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d;
      EV.ball(scene, 0.34 + rng() * 0.22, cols[i % cols.length], fx, EV.groundH(fx, fz) + 0.85, fz);
      EV.cone(scene, 0.3, 0.9, 0x2c7a47, fx, EV.groundH(fx, fz) + 0.45, fz, 6);
    }
  }
  function crateStack(x, z, n) {
    for (let i = 0; i < n; i++) {
      const cx = x + (rng() - 0.5) * 4, cz = z + (rng() - 0.5) * 4;
      EV.detailBox(scene, 1.7, 1.7, 1.7, i % 2 ? 0xa9743f : 0x8a5a33, cx, EV.groundH(cx, cz) + 0.85 + (i > 2 ? 1.7 : 0), cz, rng() * 0.8);
    }
    EV.cyl(scene, 0.85, 0.95, 1.9, 0x7a4a26, x + 2.6, EV.groundH(x + 2.6, z) + 0.95, z + 1, 10);
  }
  // Lantern Village plaza around the well.
  groundDisc(-165, 122, 17, 0xd99a45, 0.2);
  groundDisc(-165, 122, 12.5, 0x2a9d8f, 0.3);
  const plazaPoles = [[-180, 108], [-150, 108], [-180, 136], [-150, 136]];
  plazaPoles.forEach(function (p) { pole(p[0], p[1], 9.5); EV.buildLamp(scene, p[0] + 3, p[1] + 3); });
  lanternString(-180, 108, -150, 108, 9.5); lanternString(-150, 108, -150, 136, 9.5);
  lanternString(-150, 136, -180, 136, 9.5); lanternString(-180, 136, -180, 108, 9.5);
  lanternString(-180, 108, -165, 122, 10.5); lanternString(-150, 136, -165, 122, 10.5);
  flowerBed(-176, 118, 3.6); flowerBed(-154, 128, 3.6); flowerBed(-158, 110, 3);
  crateStack(-146, 118, 4); crateStack(-186, 130, 3);
  EV.buildStall(scene, refs.colliders, -172, 140, 2.9, 0xef476f);
  // Crossroads Market bunting and goods.
  pole(-64, 22, 10); pole(-20, 22, 10); pole(-64, 60, 10); pole(-20, 60, 10);
  lanternString(-64, 22, -20, 22, 10); lanternString(-64, 60, -20, 60, 10);
  lanternString(-64, 22, -42, 40, 10.5); lanternString(-20, 60, -42, 40, 10.5);
  groundDisc(-42, 40, 15, 0xe09f3e, 0.18);
  crateStack(-52, 40, 5); crateStack(-32, 36, 4); flowerBed(-42, 56, 3.2);
  // Gullrest Harbor: crates, nets of floats, boat flags, a painted sign.
  crateStack(258, 232, 5); crateStack(276, 222, 4); crateStack(248, 252, 3);
  for (let i = 0; i < 12; i++) {
    const x = 252 + rng() * 34, z = 238 + rng() * 22;
    EV.ball(scene, 0.55, [0xe4572e, 0xf2c14e, 0x2ec4b6][i % 3], x, Math.max(EV.groundH(x, z), 0.3) + 0.8, z,
      { emissive: 0xff9f43, emissiveIntensity: 0.35 });
  }
  pole(262, 226, 7);
  EV.detailBox(scene, 6.4, 2, 0.3, 0x1d7874, 262, EV.groundH(262, 226) + 6, 226, 0.5);
  EV.detailBox(scene, 5.6, 0.5, 0.36, 0xffd166, 262, EV.groundH(262, 226) + 6, 226, 0.5);
  if (refs.boats) refs.boats.forEach(function (boat, i) {
    const flag = EV.detailBox(boat, 2.2, 1.2, 0.08, [0xe4572e, 0x2ec4b6, 0xf2c14e][i % 3], 2.7, 9.3, 0);
    flag.rotation.y = 0.3;
    EV.detailBox(boat, 2.4, 1.4, 2.2, 0xa9743f, -4.2, 2.2, 0);
    EV.ball(boat, 0.4, 0xffe29a, 4.9, 3.1, 0, { emissive: 0xffb347, emissiveIntensity: 2.6 });
    EV.addGlow(boat, 4.9, 3.1, 0, 5.5);
  });
  // Bellkeeper Bridge lanterns on both rails.
  [[52, -6], [66, -13], [80, -25], [92, -32]].forEach(function (p) { EV.buildLamp(scene, p[0], p[1]); });
  // Dawnspire path stones, fence and keeper garden.
  for (let i = 0; i < 9; i++) {
    const x = 292 + i * 3.4, z = 122 - i * 3.1;
    const stone = EV.cyl(scene, 1.5, 1.7, 0.4, 0x9a8a76, x, EV.groundH(x, z) + 0.35, z, 9);
    stone.scale.z = 0.8;
  }
  flowerBed(304, 88, 3.4); crateStack(306, 108, 3);
  // Crystal Shrine: glowing rune ring, violet braziers, floating crystals, banners.
  const shrineY = EV.groundH(28, -292);
  const runeRing = new THREE.Mesh(new THREE.TorusGeometry(21, 0.42, 8, 64),
    new THREE.MeshBasicMaterial({ color: 0xc77dff, transparent: true, opacity: 0.9 }));
  runeRing.rotation.x = Math.PI / 2; runeRing.position.set(28, shrineY + 6.4, -292); scene.add(runeRing);
  refs.shrineRuneRing = runeRing;
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    EV.ball(scene, 0.55, 0xffd166, 28 + Math.cos(a) * 21, shrineY + 6.4, -292 + Math.sin(a) * 21,
      { emissive: 0xffa63d, emissiveIntensity: 2.2 });
  }
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + 0.52, x = 28 + Math.cos(a) * 24, z = -292 + Math.sin(a) * 24;
    const y = EV.groundH(x, z);
    EV.cyl(scene, 0.55, 0.95, 3, 0x343a42, x, y + 1.5, z, 8);
    const flame = EV.cone(scene, 1.15, 3.6, 0xc77dff, x, y + 4.8, z, 8);
    flame.material = EV.sharedMat(0xc77dff, { emissive: 0x9d4edd, emissiveIntensity: 2.4, transparent: true, opacity: 0.92 });
    EV.addGlow(scene, x, y + 4.8, z, 10, 0xc77dff);
  }
  refs.floatingCrystals = [];
  for (let i = 0; i < 14; i++) {
    const a = rng() * Math.PI * 2, r = 14 + rng() * 30;
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.8 + rng() * 1.3),
      EV.sharedMat(i % 3 ? 0xc77dff : 0xffc46b, { emissive: i % 3 ? 0x7b2cbf : 0xff8c1a, emissiveIntensity: 1.6, roughness: 0.25 }));
    crystal.position.set(28 + Math.cos(a) * r, shrineY + 9 + rng() * 15, -292 + Math.sin(a) * r);
    crystal.scale.y = 1.9; scene.add(crystal);
    refs.floatingCrystals.push({ mesh: crystal, baseY: crystal.position.y, phase: rng() * 6.28 });
  }
  // Amberwind sunflowers and scarecrow.
  for (let i = 0; i < 26; i++) {
    const x = -286 + rng() * 78, z = -84 + rng() * 66;
    if (EV.nearestRoadDistance(x, z) < 6) continue;
    const y = EV.groundH(x, z);
    EV.cyl(scene, 0.09, 0.12, 3.2, 0x2c7a47, x, y + 1.6, z, 6);
    EV.ball(scene, 0.62, 0xf2c14e, x, y + 3.5, z, { emissive: 0x8a5a00, emissiveIntensity: 0.35 });
    EV.ball(scene, 0.34, 0x5b3a22, x, y + 3.55, z + 0.42);
  }
  const scY = EV.groundH(-250, -52);
  EV.cyl(scene, 0.18, 0.18, 5.6, 0x5b3a22, -250, scY + 2.8, -52, 7);
  EV.detailBox(scene, 4.6, 0.3, 0.3, 0x5b3a22, -250, scY + 4.3, -52);
  EV.cone(scene, 1.15, 3.4, 0x38618c, -250, scY + 3.1, -52, 9);
  EV.ball(scene, 0.72, 0xe9c46a, -250, scY + 5.5, -52);
  EV.cone(scene, 1.25, 0.9, 0xf2c14e, -250, scY + 6.35, -52, 10);
};
