/* Embervale collectibles and guidance: 30 ember shards, 20 vale coins, golden quest pillar and route chevrons, plus buildWorld assembling sky, terrain, 9 landmarks, vegetation, cart and umbral fog. */
window.EV = window.EV || {};

EV.buildThirtyEmberShardsAndCoins = function (scene, refs) {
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

EV.buildGoldenQuestPillar = function (scene) {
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
EV.buildGoldenRouteChevrons = function (scene) {
  const chevrons = [];
  const gold = new THREE.MeshBasicMaterial({ color: 0xffc400, transparent: true, opacity: 1 });
  const edge = new THREE.MeshBasicMaterial({ color: 0x7c2d12, transparent: true, opacity: 0.96 });
  const barGeo = new THREE.BoxGeometry(0.42, 0.28, 1.95);
  const edgeGeo = new THREE.BoxGeometry(0.62, 0.2, 2.18);
  for (let i = 0; i < 46; i++) {
    const c = new THREE.Group();
    [-1, 1].forEach(function (side) {
      const outline = new THREE.Mesh(edgeGeo, edge);
      outline.position.set(side * 0.54, -0.08, -0.12); outline.rotation.y = side * 0.62; c.add(outline);
      const bar = new THREE.Mesh(barGeo, gold);
      bar.position.set(side * 0.54, 0.08, -0.12); bar.rotation.y = side * 0.62; c.add(bar);
    });
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.15, 4), gold);
    tip.rotation.x = Math.PI / 2; tip.rotation.y = Math.PI / 4; tip.position.set(0, 0.1, 0.98); c.add(tip);
    EV.addGlow(c, 0, 0.25, 0.25, 4.2, 0xffc400);
    scene.add(c); chevrons.push(c);
  }
  return chevrons;
};

EV.buildWorld = function (scene) {
  EV.prepareRoads();
  const refs = { colliders: [], flags: [] };
  refs.sky = EV.buildGradientSkyAndMountains(scene);
  refs.water = EV.buildTerrain(scene);
  EV.buildRoads(scene);
  EV.buildRoadCobblestones(scene);
  EV.buildNineLandmarks(scene, refs);
  EV.buildVillageMarketHarborDressing(scene, refs);
  refs.umbralFog = EV.buildUmbralFogWall(scene);
  EV.buildVegetation850Trees(scene, refs);
  EV.buildBushesGrassTuftsAndSignposts(scene, refs);
  EV.buildFestivalDensityProps(scene, refs);
  EV.buildThirtyEmberShardsAndCoins(scene, refs);
  refs.cart = EV.buildBrassCart(scene);
  refs.marker = EV.buildGoldenQuestPillar(scene);
  refs.chevrons = EV.buildGoldenRouteChevrons(scene);
  return refs;
};
