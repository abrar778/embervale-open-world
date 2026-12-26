/* Embervale terrain, Mirror Lake water, sea, golden roads and shared low-poly builders for the 9-landmark open world. */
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
  const m = new THREE.SpriteMaterial({ map: EV.glowTexture(), color: color || 0xffc46b, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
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
  const cSand = new THREE.Color(0xf2cf7e), cGrass = new THREE.Color(0x159947), cMeadow = new THREE.Color(0x4fbf45),
    cForest = new THREE.Color(0x087a43), cRock = new THREE.Color(0x6d5a8f), cSnow = new THREE.Color(0xffffff),
    cBed = new THREE.Color(0xd9a441), cGold = new THREE.Color(0xffb703), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = EV.groundH(x, z);
    pos.setY(i, h);
    const n = Math.sin(x * 0.055) * Math.cos(z * 0.047) + Math.sin(x * 0.013 + z * 0.021);
    if (h < 0.7) tmp.copy(cBed);
    else if (h < 1.9) tmp.copy(cSand);
    else if (h > 34) tmp.copy(cSnow);
    else if (h > 19) tmp.copy(cRock).lerp(cSnow, EV.smooth(24, 36, h) * 0.55);
    else if (h > 11) tmp.copy(cForest).lerp(cRock, EV.smooth(11, 20, h));
    else { tmp.copy(cGrass).lerp(n > 0.45 ? cMeadow : cForest, Math.min(0.8, Math.abs(n) * 0.5)); if (n > 1.15) tmp.lerp(cGold, 0.38); }
    if (EV.nearestRoadDistance(x, z) < 6.5 && h > 0.8) tmp.lerp(new THREE.Color(0xe09f3e), 0.78);
    const shade = 0.94 + ((Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1) * 0.05;
    colors[i * 3] = tmp.r * shade; colors[i * 3 + 1] = tmp.g * shade; colors[i * 3 + 2] = tmp.b * shade;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
  ground.receiveShadow = true; scene.add(ground);

  const water = new THREE.Mesh(new THREE.CircleGeometry(760, 48),
    new THREE.MeshStandardMaterial({ color: 0x00a8bd, transparent: true, opacity: 0.93, roughness: 0.08, metalness: 0.48 }));
  water.rotation.x = -Math.PI / 2; water.position.y = 0.22; scene.add(water);

  // Sun sparkles dancing on sea and lake.
  const sparkVerts = [], sparkRng = EV.rand(60606);
  for (let i = 0; i < 900; i++) {
    const a = sparkRng() * Math.PI * 2, r = 365 + sparkRng() * 330;
    sparkVerts.push(Math.cos(a) * r, 0.42, Math.sin(a) * r);
  }
  for (let i = 0; i < 260; i++) {
    const a = sparkRng() * Math.PI * 2, r = Math.sqrt(sparkRng()) * 72;
    sparkVerts.push(118 + Math.cos(a) * r, 0.42, 152 + Math.sin(a) * r * 0.8);
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.Float32BufferAttribute(sparkVerts, 3));
  const sparkles = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ color: 0xe0ffff, size: 1.55, transparent: true, opacity: 0.92, depthWrite: false }));
  scene.add(sparkles);
  // Pale foam rings where the island meets the sea and lake.
  const foamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  const foam = new THREE.Mesh(new THREE.RingGeometry(372, 392, 72), foamMat);
  foam.rotation.x = -Math.PI / 2; foam.position.y = 0.3; scene.add(foam);
  return water;
};

EV.buildRoads = function (scene) {
  const roadMat = EV.mat(0xd99a45, { roughness: 1 });
  const edgeMat = EV.mat(0x7c4a21, { roughness: 1 });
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


/* Shared unit-box detail builder so house and prop dressing stays cheap. */
EV._unitBoxGeo = null;
EV._matCache = {};
EV.sharedMat = function (color, opts) {
  const key = color + JSON.stringify(opts || {});
  if (!EV._matCache[key]) EV._matCache[key] = EV.mat(color, opts);
  return EV._matCache[key];
};
EV.detailBox = function (parent, w, h, d, color, x, y, z, ry, opts) {
  if (!EV._unitBoxGeo) EV._unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const m = new THREE.Mesh(EV._unitBoxGeo, EV.sharedMat(color, opts));
  m.scale.set(w, h, d); m.position.set(x, y, z); if (ry) m.rotation.y = ry;
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
};

/* Gradient sky dome, low sun glow and a snow-capped mountain ring so every
   horizon reads as a place, not a flat colour. Tint follows the day cycle. */
EV.buildGradientSkyAndMountains = function (scene) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#075e9e'); grad.addColorStop(0.34, '#079fc4'); grad.addColorStop(0.58, '#35d0ba');
  grad.addColorStop(0.76, '#ffe3a3'); grad.addColorStop(0.92, '#ffb37a'); grad.addColorStop(1, '#ff9e7a');
  g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
  const domeMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.BackSide, fog: false, depthWrite: false });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1250, 24, 14), domeMat);
  dome.renderOrder = -10; scene.add(dome);
  const sunSprite = EV.addGlow(scene, -620, 300, -780, 340, 0xffd9a0);
  sunSprite.material.fog = false; sunSprite.material.opacity = 0.95;
  const rng = EV.rand(777001);
  const rockMat = new THREE.MeshBasicMaterial({ color: 0x4a6fa5, fog: false });
  const snowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  const pineMat = new THREE.MeshBasicMaterial({ color: 0x087f5b, fog: false });
  for (let i = 0; i < 22; i++) {
    const a = i / 22 * Math.PI * 2 + rng() * 0.16;
    const r = 800 + rng() * 200, h = 95 + rng() * 115, w = 130 + rng() * 140;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(w, h, 6), i % 3 ? rockMat : pineMat);
    peak.position.set(x, h / 2 - 14, z); peak.rotation.y = rng() * 3; scene.add(peak);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(w * 0.34, h * 0.36, 6), snowMat);
    cap.position.set(x, h - 14 - h * 0.17, z); cap.rotation.y = peak.rotation.y; scene.add(cap);
  }
  return { dome: dome, domeMat: domeMat, sunSprite: sunSprite };
};

/* Cobblestone discs scattered along every road so routes read at ground level. */
EV.buildRoadCobblestones = function (scene) {
  EV.prepareRoads();
  const rng = EV.rand(31337);
  const spots = [];
  for (const s of EV.roadSamples) {
    for (let k = 0; k < 3; k++) {
      const x = s.x + (rng() - 0.5) * 5.6, z = s.z + (rng() - 0.5) * 5.6;
      spots.push({ x: x, z: z, s: 0.7 + rng() * 1.15, r: rng() * 3.14 });
    }
  }
  const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.05, 1.2, 0.32, 8), EV.mat(0x9a8a76, { roughness: 1 }), spots.length);
  const dummy = new THREE.Object3D(); const col = new THREE.Color();
  spots.forEach(function (p, i) {
    dummy.position.set(p.x, EV.groundH(p.x, p.z) + 0.3, p.z);
    dummy.rotation.set(0, p.r, 0); dummy.scale.set(p.s, 1, p.s * (0.75 + (i % 5) * 0.09));
    dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
    col.setHSL(0.08, 0.48 + (i % 7) * 0.035, 0.42 + (i % 9) * 0.028); mesh.setColorAt(i, col);
  });
  mesh.receiveShadow = true; scene.add(mesh);
  return mesh;
};
