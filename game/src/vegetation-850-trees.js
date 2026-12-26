/* Embervale vegetation: 850 instanced pines and round trees, blossom trees, rocks, flower meadows, grass, fireflies, clouds and birds across all 9 landmarks. */
window.EV = window.EV || {};

EV.buildVegetation850Trees = function (scene, refs) {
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
    if (Math.hypot(x + 226, z - 152) < 20 || Math.hypot(x + 156, z - 156) < 24 || Math.hypot(x - 284, z - 246) < 22 || Math.hypot(x - 74, z + 248) < 26) continue;
    spots.push({ x: x, z: z, h: h, s: 0.75 + rng() * 1.15, pine: rng() > 0.42, tint: rng() });
  }
  const dummy = new THREE.Object3D();
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.55, 4.6, 7), EV.mat(0x6b4630), spots.length);
  const pines = spots.filter(function (s) { return s.pine; }), rounds = spots.filter(function (s) { return !s.pine; });
  const pineMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(3.1, 9.5, 8), EV.mat(0xffffff), pines.length);
  const pineTopMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(2.05, 6.4, 8), EV.mat(0xffffff), pines.length);
  const roundMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(3.6, 1), EV.mat(0xffffff), rounds.length);
  const blossomMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.7, 1),
    EV.mat(0xffafcc, { emissive: 0x9d4edd, emissiveIntensity: 0.18 }), Math.floor(rounds.length / 3));
  spots.forEach(function (s, i) {
    dummy.position.set(s.x, s.h + 2.2 * s.s, s.z); dummy.rotation.set(0, s.tint * 6.28, 0);
    dummy.scale.setScalar(s.s); dummy.updateMatrix(); trunks.setMatrixAt(i, dummy.matrix);
    if (s.s > 1.35) refs.colliders.push({ x: s.x, z: s.z, r: 1.1 });
  });
  const treeCol = new THREE.Color();
  pines.forEach(function (s, i) {
    dummy.position.set(s.x, s.h + (4.4 + 4.4) * s.s, s.z); dummy.rotation.set(0, s.tint * 6.28, 0);
    dummy.scale.set(s.s, s.s * (0.9 + s.tint * 0.45), s.s); dummy.updateMatrix(); pineMesh.setMatrixAt(i, dummy.matrix);
    treeCol.setHSL(0.36 + s.tint * 0.045, 0.82, 0.17 + s.tint * 0.13); pineMesh.setColorAt(i, treeCol);
    dummy.position.set(s.x, s.h + 13.6 * s.s, s.z);
    dummy.scale.set(s.s, s.s * (0.85 + s.tint * 0.4), s.s); dummy.updateMatrix(); pineTopMesh.setMatrixAt(i, dummy.matrix);
    treeCol.setHSL(0.35 + s.tint * 0.05, 0.85, 0.23 + s.tint * 0.15); pineTopMesh.setColorAt(i, treeCol);
  });
  let blossomI = 0;
  rounds.forEach(function (s, i) {
    dummy.position.set(s.x, s.h + 7.4 * s.s, s.z); dummy.rotation.set(s.tint, s.tint * 6.28, 0);
    dummy.scale.set(s.s, s.s * 0.88, s.s); dummy.updateMatrix(); roundMesh.setMatrixAt(i, dummy.matrix);
    treeCol.setHSL(0.27 + s.tint * 0.1, 0.84, 0.25 + s.tint * 0.17); roundMesh.setColorAt(i, treeCol);
    if (i % 3 === 0 && blossomI < blossomMesh.count) {
      dummy.position.set(s.x + 2.1 * s.s, s.h + 8.6 * s.s, s.z + 1.2 * s.s); dummy.scale.setScalar(s.s);
      dummy.updateMatrix(); blossomMesh.setMatrixAt(blossomI++, dummy.matrix);
    }
  });
  [trunks, pineMesh, pineTopMesh, roundMesh, blossomMesh].forEach(function (m) { m.castShadow = true; m.receiveShadow = true; scene.add(m); });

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
    const p = new THREE.Points(g, new THREE.PointsMaterial({ size: size, map: EV.glowTexture(), vertexColors: true, transparent: true, opacity: 0.92, depthWrite: false, alphaTest: 0.03 }));
    scene.add(p); return p;
  }
  refs.flowers = scatterPoints(4200, 0.6, 0.62, [0xffd166, 0xef476f, 0xffffff, 0xc77dff, 0xff9f43, 0x4cc9f0], 1.6, 17);
  refs.grass = scatterPoints(6200, 0.42, 0.55, [0x38b000, 0x70c94c, 0x008f5a, 0xa7c957], 1.5, 20);
  refs.fireflies = scatterPoints(560, 2.4, 0.78, [0xffe29a, 0xffb347, 0xb8f26d, 0xff8fab], 1.6, 26);

  // Drifting low-poly clouds and circling birds.
  refs.clouds = new THREE.Group(); scene.add(refs.clouds);
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, fog: false });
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


EV.buildVegetation = EV.buildVegetation850Trees;

/* Bushes, grass tufts and painted signposts at every landmark so foregrounds
   and road junctions read dense at screenshot distance. */
EV.buildBushesGrassTuftsAndSignposts = function (scene, refs) {
  const rng = EV.rand(1357911);
  const dummy = new THREE.Object3D(); const col = new THREE.Color();
  const bushSpots = [];
  for (const l of EV.DATA.landmarks) {
    for (let i = 0; i < 26; i++) {
      const a = rng() * Math.PI * 2, r = l.radius * (0.3 + rng() * 0.75);
      const x = l.x + Math.cos(a) * r, z = l.z + Math.sin(a) * r, h = EV.groundH(x, z);
      if (h < 1.1 || EV.nearestRoadDistance(x, z) < 5.5) continue;
      if (Math.hypot(x + 156, z - 148) < 15 || Math.hypot(x - 262, z - 248) < 14 || Math.hypot(x - 54, z + 274) < 11 || Math.hypot(x + 165, z - 122) < 18 || Math.hypot(x + 42, z - 40) < 16) continue;
      bushSpots.push({ x: x, z: z, h: h, s: 0.55 + rng() * 0.95, t: rng() });
    }
  }
  for (const s of EV.roadSamples) {
    if (rng() > 0.42) continue;
    const side = rng() > 0.5 ? 1 : -1, x = s.x + side * (7 + rng() * 6), z = s.z + (rng() - 0.5) * 10;
    const h = EV.groundH(x, z);
    if (h < 1.1) continue;
    if (Math.hypot(x + 156, z - 148) < 15 || Math.hypot(x - 262, z - 248) < 14) continue;
    bushSpots.push({ x: x, z: z, h: h, s: 0.5 + rng() * 0.85, t: rng() });
  }
  const bushes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.7, 1), EV.mat(0xffffff), bushSpots.length);
  bushSpots.forEach(function (p, i) {
    dummy.position.set(p.x, p.h + 1.05 * p.s, p.z);
    dummy.rotation.set(0, p.t * 6.28, 0);
    dummy.scale.set(p.s, p.s * 0.78, p.s); dummy.updateMatrix();
    bushes.setMatrixAt(i, dummy.matrix);
    col.setHSL(0.32 + p.t * 0.06, 0.84, 0.16 + p.t * 0.13); bushes.setColorAt(i, col);
  });
  bushes.castShadow = true; bushes.receiveShadow = true; scene.add(bushes);
  const berrySpots = bushSpots.filter(function (p, i) { return i % 3 === 0; });
  const berries = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.85, 1),
    EV.mat(0xff8fab, { emissive: 0x9d4edd, emissiveIntensity: 0.22 }), berrySpots.length);
  berrySpots.forEach(function (p, i) {
    dummy.position.set(p.x + 0.9 * p.s, p.h + 1.7 * p.s, p.z + 0.5 * p.s);
    dummy.rotation.set(0, p.t * 6.28, 0); dummy.scale.setScalar(p.s * 0.8); dummy.updateMatrix();
    berries.setMatrixAt(i, dummy.matrix);
  });
  berries.castShadow = true; scene.add(berries);

  const tuftSpots = [];
  let guard = 0;
  while (tuftSpots.length < 2400 && guard++ < 14000) {
    let x, z;
    if (rng() > 0.45) {
      const s = EV.roadSamples[Math.floor(rng() * EV.roadSamples.length)];
      x = s.x + (rng() - 0.5) * 46; z = s.z + (rng() - 0.5) * 46;
    } else {
      const l = EV.DATA.landmarks[Math.floor(rng() * EV.DATA.landmarks.length)];
      const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * l.radius * 1.15;
      x = l.x + Math.cos(a) * r; z = l.z + Math.sin(a) * r;
    }
    const h = EV.groundH(x, z);
    if (h < 1.35 || h > 24 || EV.nearestRoadDistance(x, z) < 4.6) continue;
    if (Math.hypot(x + 156, z - 148) < 9 || Math.hypot(x - 262, z - 248) < 9 || Math.hypot(x + 165, z - 122) < 18 || Math.hypot(x + 42, z - 40) < 16) continue;
    tuftSpots.push({ x: x, z: z, h: h, s: 0.5 + rng() * 0.8, t: rng() });
  }
  const tufts = new THREE.InstancedMesh(new THREE.ConeGeometry(0.85, 2.1, 6), EV.mat(0xffffff), tuftSpots.length);
  tuftSpots.forEach(function (p, i) {
    dummy.position.set(p.x, p.h + 0.95 * p.s, p.z);
    dummy.rotation.set((p.t - 0.5) * 0.3, p.t * 6.28, (p.t - 0.5) * 0.3);
    dummy.scale.set(p.s, p.s, p.s); dummy.updateMatrix();
    tufts.setMatrixAt(i, dummy.matrix);
    col.setHSL(0.29 + p.t * 0.08, 0.88, 0.2 + p.t * 0.15); tufts.setColorAt(i, col);
  });
  tufts.receiveShadow = true; scene.add(tufts);

  const boardCols = [0xb84a39, 0x2a9d8f, 0xf2c14e, 0x38618c, 0x9b5de5, 0xe76f51, 0xc0392b, 0x1abc9c, 0x6d597a];
  EV.DATA.landmarks.forEach(function (l, i) {
    if (l.id === 'lake') return;
    const x = l.x + l.radius * 0.42, z = l.z + l.radius * 0.3, y = EV.groundH(x, z);
    if (y < 1) return;
    EV.cyl(scene, 0.2, 0.26, 6.4, 0x5b3a22, x, y + 3.2, z, 7);
    EV.detailBox(scene, 5.2, 1.5, 0.28, boardCols[i % boardCols.length], x + 1.6, y + 5.6, z, -0.6 + i * 0.22);
    EV.detailBox(scene, 4.4, 1.2, 0.28, 0xf7ead1, x - 1.3, y + 4.1, z, 0.9 - i * 0.18);
    EV.ball(scene, 0.4, 0xffe29a, x, y + 6.9, z, { emissive: 0xffb347, emissiveIntensity: 2.4 });
    EV.addGlow(scene, x, y + 6.9, z, 5);
  });
};


/* Festival density layer: instanced flowers, grass, glowing mushrooms,
   lanterns, crates, bunting, chickens, extra harbor boats, gulls and shrine
   crystals concentrated where the four dossier cameras actually look. */
EV.buildFestivalDensityProps = function (scene, refs) {
  const rng = EV.rand(20261226);
  const dummy = new THREE.Object3D(); const col = new THREE.Color();
  const zones = [
    { x: -163, z: 130, r: 39, n: 400 }, { x: -42, z: 40, r: 34, n: 220 },
    { x: 282, z: 242, r: 42, n: 400 }, { x: 48, z: -263, r: 46, n: 400 },
    { x: 318, z: 96, r: 34, n: 180 }
  ];
  const avoid = [[-156,148],[-164,149],[-157,165],[284,246],[292,240],[268,236],[62,-262],[34,-270],[96,-254]];
  function zonePoint(zone, inner) {
    for (let tries = 0; tries < 12; tries++) {
      const a = rng() * Math.PI * 2, d = (inner || 0.18) + Math.sqrt(rng()) * (1 - (inner || 0.18));
      const x = zone.x + Math.cos(a) * zone.r * d, z = zone.z + Math.sin(a) * zone.r * d;
      let blocked = false;
      for (const p of avoid) if (Math.hypot(x - p[0], z - p[1]) < 10) blocked = true;
      if (!blocked && EV.groundH(x, z) > 0.55) return [x, z];
    }
    return [zone.x + zone.r * 0.72, zone.z + zone.r * 0.35];
  }
  const total = zones.reduce(function (sum, z) { return sum + z.n; }, 0);
  const flowerPalette = [0xef476f, 0xffd166, 0xff9f43, 0x9d4edd, 0x4cc9f0, 0xffffff, 0xff8fab];
  const flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.34, 0),
    EV.mat(0xffffff, { roughness: 0.75 }), total);
  const grass = new THREE.InstancedMesh(new THREE.ConeGeometry(0.52, 1.85, 6),
    EV.mat(0xffffff, { roughness: 0.9 }), total);
  let fi = 0;
  zones.forEach(function (zone) {
    for (let i = 0; i < zone.n; i++) {
      let p = zonePoint(zone, 0.12);
      dummy.position.set(p[0], EV.groundH(p[0], p[1]) + 0.58 + rng() * 0.35, p[1]);
      dummy.rotation.set(rng() * 0.5, rng() * 6.28, rng() * 0.5);
      dummy.scale.setScalar(0.55 + rng() * 0.75); dummy.updateMatrix();
      flowers.setMatrixAt(fi, dummy.matrix);
      col.setHex(flowerPalette[Math.floor(rng() * flowerPalette.length)]); flowers.setColorAt(fi, col);
      p = zonePoint(zone, 0.1);
      dummy.position.set(p[0], EV.groundH(p[0], p[1]) + 0.78, p[1]);
      dummy.rotation.set((rng() - 0.5) * 0.35, rng() * 6.28, (rng() - 0.5) * 0.35);
      dummy.scale.set(0.6 + rng() * 0.65, 0.7 + rng() * 0.8, 0.6 + rng() * 0.65); dummy.updateMatrix();
      grass.setMatrixAt(fi, dummy.matrix);
      col.setHSL(0.29 + rng() * 0.08, 0.78, 0.22 + rng() * 0.16); grass.setColorAt(fi, col);
      fi++;
    }
  });
  flowers.instanceMatrix.needsUpdate = true; grass.instanceMatrix.needsUpdate = true;
  if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
  if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
  scene.add(flowers); scene.add(grass);

  // Glowing mushroom caps and shrine crystal shards, all instanced.
  const mushrooms = new THREE.InstancedMesh(new THREE.ConeGeometry(0.72, 0.65, 9),
    EV.mat(0xffffff, { roughness: 0.7, emissive: 0x331133, emissiveIntensity: 0.35 }), 300);
  for (let i = 0; i < 300; i++) {
    const zone = zones[i % zones.length], p = zonePoint(zone, 0.3);
    dummy.position.set(p[0], EV.groundH(p[0], p[1]) + 0.72, p[1]);
    dummy.rotation.set(0, rng() * 6.28, 0); dummy.scale.setScalar(0.45 + rng() * 0.75);
    dummy.updateMatrix(); mushrooms.setMatrixAt(i, dummy.matrix);
    col.setHex([0xef476f, 0x4cc9f0, 0xffd166, 0x9d4edd, 0xff9f43][i % 5]); mushrooms.setColorAt(i, col);
  }
  scene.add(mushrooms);
  const crystals = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.95),
    EV.mat(0xffffff, { roughness: 0.28, emissive: 0x2a0a44, emissiveIntensity: 0.55 }), 150);
  for (let i = 0; i < 150; i++) {
    const a = rng() * Math.PI * 2, d = 18 + Math.sqrt(rng()) * 42;
    let x = 38 + Math.cos(a) * d, z = -268 + Math.sin(a) * d * 0.82;
    if (Math.hypot(x - 62, z + 262) < 24 || Math.hypot(x - 96, z + 254) < 28) { x -= 34; z -= 10; }
    dummy.position.set(x, EV.groundH(x, z) + 0.9 + rng() * 1.7, z);
    dummy.rotation.set((rng() - 0.5) * 0.55, rng() * 6.28, (rng() - 0.5) * 0.55);
    dummy.scale.set(0.38 + rng() * 0.55, 1.05 + rng() * 1.45, 0.38 + rng() * 0.55); dummy.updateMatrix();
    crystals.setMatrixAt(i, dummy.matrix);
    col.setHex([0x9d4edd, 0x4cc9f0, 0xffc46b, 0xff8fab][i % 4]); crystals.setColorAt(i, col);
  }
  scene.add(crystals);

  // Lantern posts, crates and barrels around every staged foreground.
  const postPts = [];
  zones.forEach(function (zone) {
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2 + rng() * 0.24;
      postPts.push([zone.x + Math.cos(a) * zone.r * (0.48 + rng() * 0.34),
                    zone.z + Math.sin(a) * zone.r * (0.48 + rng() * 0.34)]);
    }
  });
  const stagedCameras = [[-157,165],[268,236],[96,-254]];
  for (let i = postPts.length - 1; i >= 0; i--) {
    for (const cam of stagedCameras) {
      if (Math.hypot(postPts[i][0] - cam[0], postPts[i][1] - cam[1]) < 19) { postPts.splice(i, 1); break; }
    }
  }
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.21, 6.4, 7), EV.mat(0x4a2c17), postPts.length);
  const lanterns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 1),
    EV.mat(0xffffff, { roughness: 0.45, emissive: 0x442200, emissiveIntensity: 0.5 }), postPts.length);
  postPts.forEach(function (p, i) {
    const y = EV.groundH(p[0], p[1]);
    dummy.position.set(p[0], y + 3.2, p[1]); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1);
    dummy.updateMatrix(); poles.setMatrixAt(i, dummy.matrix);
    dummy.position.set(p[0], y + 6.65, p[1]); dummy.scale.setScalar(0.72 + (i % 4) * 0.1);
    dummy.updateMatrix(); lanterns.setMatrixAt(i, dummy.matrix);
    col.setHex(flowerPalette[i % flowerPalette.length]); lanterns.setColorAt(i, col);
    if (i % 3 === 0) EV.addGlow(scene, p[0], y + 6.65, p[1], 5, flowerPalette[i % flowerPalette.length]);
  });
  poles.castShadow = true; scene.add(poles); scene.add(lanterns);

  const crates = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 1.8, 1.8), EV.mat(0xffffff), 180);
  const barrels = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.92, 1.02, 2.05, 11), EV.mat(0xffffff), 150);
  for (let i = 0; i < 180; i++) {
    const zone = zones[i % 3], p = zonePoint(zone, 0.42);
    dummy.position.set(p[0], EV.groundH(p[0], p[1]) + 0.9 + (i % 11 === 0 ? 1.8 : 0), p[1]);
    dummy.rotation.set(0, rng() * 6.28, 0); dummy.scale.setScalar(0.55 + rng() * 0.55);
    dummy.updateMatrix(); crates.setMatrixAt(i, dummy.matrix);
    col.setHex([0xb5651d, 0x8a5a33, 0xd99a45, 0x7c4a21][i % 4]); crates.setColorAt(i, col);
  }
  for (let i = 0; i < 150; i++) {
    const zone = zones[i % 3], p = zonePoint(zone, 0.45);
    dummy.position.set(p[0], EV.groundH(p[0], p[1]) + 1.02, p[1]);
    dummy.rotation.set(0, rng() * 6.28, 0); dummy.scale.setScalar(0.62 + rng() * 0.42);
    dummy.updateMatrix(); barrels.setMatrixAt(i, dummy.matrix);
    col.setHex([0x7c4a21, 0xa9743f, 0x5b3a22, 0xc77b3f][i % 4]); barrels.setColorAt(i, col);
  }
  crates.castShadow = true; barrels.castShadow = true; scene.add(crates); scene.add(barrels);

  // Bunting triangles strung over village, market and harbor staging areas.
  const buntLines = [
    [-184,112,-146,112,12.5],[-184,140,-146,140,12.5],
    [-66,24,-18,24,11],[-66,58,-18,58,11],[258,226,306,238,10],[258,258,308,252,10]
  ];
  const flags = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1.2, 3),
    EV.mat(0xffffff, { roughness: 0.8, side: THREE.DoubleSide }), buntLines.length * 18);
  let flagI = 0;
  buntLines.forEach(function (line) {
    for (let i = 0; i < 18; i++) {
      const t = i / 17, x = EV.lerp(line[0], line[2], t), z = EV.lerp(line[1], line[3], t);
      const y = EV.groundH(x, z) + line[4] - Math.sin(t * Math.PI) * 2.2;
      dummy.position.set(x, y, z); dummy.rotation.set(Math.PI, Math.atan2(line[2]-line[0], line[3]-line[1]), 0);
      dummy.scale.set(1, 1, 0.24); dummy.updateMatrix(); flags.setMatrixAt(flagI, dummy.matrix);
      col.setHex(flowerPalette[flagI % flowerPalette.length]); flags.setColorAt(flagI, col); flagI++;
    }
  });
  scene.add(flags);

  // Village chickens in the cover foreground.
  [[-174,151],[-169,156],[-145,154],[-140,143],[-178,139],[-151,132]].forEach(function (p, i) {
    const g = new THREE.Group(); g.position.set(p[0], EV.groundH(p[0], p[1]), p[1]); g.rotation.y = i * 1.13; scene.add(g);
    EV.ball(g, 0.72, i % 2 ? 0xffffff : 0xffd166, 0, 0.78, 0).scale.set(1.25, 0.9, 0.9);
    EV.ball(g, 0.42, 0xffffff, 0.82, 1.28, 0);
    EV.cone(g, 0.28, 0.62, 0xff8500, 1.3, 1.22, 0, 7).rotation.z = -Math.PI / 2;
    EV.ball(g, 0.24, 0xff006e, 0.78, 1.72, 0);
    EV.cone(g, 0.48, 1.05, i % 2 ? 0x00a8bd : 0xef476f, -0.9, 1.08, 0, 7).rotation.z = 0.85;
  });

  // Extra colorful harbor boats and gulls behind the dialogue staging.
  [[318,222,0.9,0xef476f,0xfff3d6],[292,224,-0.5,0x00a8bd,0xfff6e0],[332,244,1.5,0xff8500,0xfff3d6],
   [266,284,2.5,0x7b2cbf,0xfff6e0],[304,294,2.9,0x06d6a0,0xfff3d6]].forEach(function (b) {
    const boat = new THREE.Group(); boat.position.set(b[0], 0.55, b[1]); boat.rotation.y = b[2]; boat.scale.setScalar(0.82); scene.add(boat);
    EV.box(boat, 12, 2, 4.6, b[3], 0, 0.9, 0);
    EV.box(boat, 3.2, 1.7, 3.5, 0xfff3d6, -3, 2.35, 0);
    EV.cyl(boat, 0.17, 0.17, 10.5, 0x4a2c17, 1.7, 6, 0, 7);
    const sail = EV.cone(boat, 3.9, 8.6, b[4], 1.8, 6.2, 0, 3); sail.scale.z = 0.15;
    EV.detailBox(boat, 2.5, 1.25, 0.1, b[3], 3.15, 10.6, 0);
    EV.ball(boat, 0.42, 0xffe45e, 5.4, 3.2, 0, { emissive: 0xff9f1c, emissiveIntensity: 2.8 });
    EV.addGlow(boat, 5.4, 3.2, 0, 6);
  });
  for (let i = 0; i < 16; i++) {
    const gull = new THREE.Group();
    gull.position.set(258 + rng() * 72, 18 + rng() * 18, 214 + rng() * 62);
    gull.rotation.y = rng() * 6.28; scene.add(gull);
    const wl = EV.detailBox(gull, 3.4, 0.14, 0.85, 0xffffff, -1.7, 0, 0); wl.rotation.z = 0.42;
    const wr = EV.detailBox(gull, 3.4, 0.14, 0.85, 0xffffff, 1.7, 0, 0); wr.rotation.z = -0.42;
    EV.ball(gull, 0.48, 0xffffff, 0, 0, 0);
    EV.cone(gull, 0.24, 0.8, 0xff8500, 0, 0, 0.72, 7).rotation.x = Math.PI / 2;
  }

  // Dense ember and petal particles in the boss and village frames.
  function particleCloud(cx, cz, radius, count, palette, size, lift) {
    const verts = [], cols = [], c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * radius;
      const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      verts.push(x, EV.groundH(x, z) + 1 + rng() * lift, z);
      c.setHex(palette[i % palette.length]); cols.push(c.r, c.g, c.b);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const points = new THREE.Points(geo, new THREE.PointsMaterial({
      size: size, map: EV.glowTexture(), vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, alphaTest: 0.03
    }));
    scene.add(points); return points;
  }
  // Patterned ground discs and low flower drifts fill the staged foregrounds.
  [[-160,146,9.5,0xa85f24],[284,248,10.5,0x7c4a21],[52,-252,9,0x2a1548]].forEach(function (d) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(d[2], d[2] * 1.03, 0.3, 30), EV.sharedMat(d[3], { roughness: 1 }));
    disc.position.set(d[0], EV.groundH(d[0], d[1]) + 0.42, d[1]); disc.receiveShadow = true; scene.add(disc);
  });
  particleCloud(-176, 158, 13, 320, flowerPalette, 0.58, 1.5);
  particleCloud(-142, 158, 13, 320, flowerPalette, 0.58, 1.5);
  particleCloud(-184, 138, 12, 240, flowerPalette, 0.55, 1.4);
  particleCloud(264, 260, 14, 300, flowerPalette, 0.55, 1.5);
  particleCloud(304, 262, 13, 260, flowerPalette, 0.55, 1.5);
  particleCloud(76, -246, 15, 340, [0xff9f43, 0xe0aaff, 0x4cc9f0, 0xff8fab], 0.6, 2.2);
  particleCloud(-163, 130, 42, 300, flowerPalette, 0.42, 10);
  particleCloud(284, 242, 44, 260, [0xffffff, 0xffd166, 0x4cc9f0, 0xff8fab], 0.4, 12);
  particleCloud(46, -264, 52, 430, [0xff9f43, 0xffd166, 0xe0aaff, 0x4cc9f0], 0.52, 18);
};
