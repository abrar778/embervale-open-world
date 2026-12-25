/* Embervale actors: the lanternkeeper hero, villagers, shadow wisps and the Umbral Warden. */
window.EV = window.EV || {};

EV.buildHero = function (scene) {
  const hero = new THREE.Group(); scene.add(hero);
  const cloak = EV.cone(hero, 1.05, 2.9, 0x1d7874, 0, 1.75, 0, 12);
  cloak.scale.z = 0.82;
  EV.cyl(hero, 0.62, 0.78, 1.5, 0x274b57, 0, 2.55, 0, 12);                    // torso
  EV.box(hero, 1.35, 0.32, 0.95, 0xc9973f, 0, 2.05, 0);                        // brass belt
  EV.ball(hero, 0.72, 0xf2c29b, 0, 3.85, 0);                                   // head
  const hair = EV.ball(hero, 0.76, 0x5b3a22, 0, 4.08, -0.12); hair.scale.set(1, 0.78, 1);
  EV.cone(hero, 1.05, 0.85, 0xf2c14e, 0, 4.62, 0, 12);                         // lanternkeeper hat
  EV.cyl(hero, 1.28, 1.28, 0.14, 0xc9973f, 0, 4.28, 0, 16);
  EV.ball(hero, 0.34, 0xffe29a, 0, 5.12, 0, { emissive: 0xffb347, emissiveIntensity: 2.4 });
  EV.addGlow(hero, 0, 5.12, 0, 3.2);
  const scarf = EV.box(hero, 1.5, 0.42, 0.5, 0xe4572e, 0, 3.28, 0.28); scarf.rotation.x = 0.25;
  const scarfTail = EV.box(hero, 0.5, 1.7, 0.16, 0xe4572e, 0.55, 2.45, -0.55); scarfTail.rotation.x = 0.35;
  const armL = new THREE.Group(); armL.position.set(-0.82, 3.05, 0); hero.add(armL);
  EV.cyl(armL, 0.24, 0.2, 1.65, 0x1d7874, 0, -0.8, 0, 8); EV.ball(armL, 0.3, 0xf2c29b, 0, -1.7, 0);
  const armR = new THREE.Group(); armR.position.set(0.82, 3.05, 0); hero.add(armR);
  EV.cyl(armR, 0.24, 0.2, 1.65, 0x1d7874, 0, -0.8, 0, 8); EV.ball(armR, 0.3, 0xf2c29b, 0, -1.7, 0);
  // The lantern itself, swung in the right hand and used as a weapon.
  const lantern = new THREE.Group(); lantern.position.set(0, -2.15, 0.25); armR.add(lantern);
  EV.cyl(lantern, 0.42, 0.52, 0.95, 0xc9973f, 0, 0, 0, 8);
  EV.ball(lantern, 0.36, 0xffe29a, 0, 0, 0, { emissive: 0xffb347, emissiveIntensity: 3 });
  EV.cone(lantern, 0.62, 0.55, 0x274b57, 0, 0.72, 0, 8);
  EV.addGlow(lantern, 0, 0, 0, 4.6);
  const legL = new THREE.Group(); legL.position.set(-0.38, 1.45, 0); hero.add(legL);
  EV.cyl(legL, 0.27, 0.22, 1.45, 0x3d2c1e, 0, -0.72, 0, 8); EV.box(legL, 0.5, 0.32, 0.95, 0x2b2118, 0, -1.42, 0.18);
  const legR = new THREE.Group(); legR.position.set(0.38, 1.45, 0); hero.add(legR);
  EV.cyl(legR, 0.27, 0.22, 1.45, 0x3d2c1e, 0, -0.72, 0, 8); EV.box(legR, 0.5, 0.32, 0.95, 0x2b2118, 0, -1.42, 0.18);
  EV.box(hero, 1.15, 1.35, 0.55, 0x8a5a33, 0, 2.75, -0.72);                     // backpack
  EV.cyl(hero, 0.3, 0.3, 1.25, 0x2ec4b6, 0.42, 3.62, -0.72, 8).rotation.z = Math.PI / 2; // bedroll
  const light = new THREE.PointLight(0xffb347, 1.35, 34, 1.6);
  light.position.set(0, 4.4, 0); hero.add(light);
  hero.userData = { armL: armL, armR: armR, legL: legL, legR: legR, cloak: cloak, scarfTail: scarfTail, lantern: lantern, light: light };
  hero.position.set(EV.DATA.spawn.x, EV.groundH(EV.DATA.spawn.x, EV.DATA.spawn.z), EV.DATA.spawn.z);
  hero.rotation.y = EV.DATA.spawn.heading;
  return hero;
};

EV.buildVillager = function (scene, npc) {
  const g = new THREE.Group(); scene.add(g);
  const robe = EV.cone(g, 1.05, 3.1, npc.color, 0, 1.65, 0, 11); robe.scale.z = 0.85;
  EV.cyl(g, 0.6, 0.75, 1.4, npc.color, 0, 2.6, 0, 11);
  EV.ball(g, 0.68, 0xf2c29b, 0, 3.85, 0);
  const hair = EV.ball(g, 0.72, npc.id === 'mara' ? 0xe8e8e8 : 0x3d2c1e, 0, 4.08, -0.1); hair.scale.set(1, 0.75, 1);
  if (npc.id === 'mara') { EV.cone(g, 0.95, 1.5, 0x6d597a, 0, 4.85, 0, 11); EV.ball(g, 0.3, 0xc77dff, 0, 5.7, 0, { emissive: 0x9d4edd, emissiveIntensity: 2 }); }
  if (npc.id === 'pip') { EV.cyl(g, 1.05, 1.05, 0.16, 0xf2c14e, 0, 4.32, 0, 14); EV.box(g, 1.5, 1.9, 0.18, 0xf7ead1, 0.95, 2.2, 0.55, 0.5); }
  if (npc.id === 'sella') { EV.box(g, 1.3, 1.5, 0.25, 0x5b3a22, 0, 2.45, 0.62); EV.cyl(g, 0.16, 0.16, 2.4, 0xc9973f, 1, 2.2, 0.4, 7).rotation.z = 0.7; }
  if (npc.id === 'tomas') { EV.cone(g, 0.9, 1.1, 0x274b57, 0, 4.7, 0, 11); EV.ball(g, 0.42, 0xf2c14e, 0.95, 2.4, 0.4, { metalness: 0.6, roughness: 0.3 }); }
  if (npc.id === 'nia') { EV.cyl(g, 1.15, 1.15, 0.14, 0xe9c46a, 0, 4.3, 0, 14); EV.cyl(g, 0.07, 0.07, 4.6, 0x5b3a22, 1.05, 2.6, 0.3, 6).rotation.z = 0.45; }
  if (npc.id === 'orun') { EV.ball(g, 0.55, 0xf7ead1, 0, 4.45, 0); EV.box(g, 0.22, 2.6, 0.22, 0x5b3a22, -1, 2.2, 0.3); }
  const armL = new THREE.Group(); armL.position.set(-0.8, 3.05, 0); g.add(armL);
  EV.cyl(armL, 0.23, 0.19, 1.55, npc.color, 0, -0.75, 0, 8);
  const armR = new THREE.Group(); armR.position.set(0.8, 3.05, 0); g.add(armR);
  EV.cyl(armR, 0.23, 0.19, 1.55, npc.color, 0, -0.75, 0, 8);
  // Name marker: a small floating lantern diamond so people read at a distance.
  const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.42),
    EV.mat(0xffd166, { emissive: 0xff9f43, emissiveIntensity: 2 }));
  marker.position.y = 6.1; marker.scale.y = 1.6; g.add(marker);
  EV.addGlow(g, 0, 6.1, 0, 4.5);
  g.position.set(npc.x, EV.groundH(npc.x, npc.z), npc.z);
  return { group: g, data: npc, armL: armL, armR: armR, marker: marker,
    homeX: npc.x, homeZ: npc.z, tx: npc.x, tz: npc.z, wait: Math.random() * 4, phase: Math.random() * 6.28, lineIndex: 0 };
};

EV.buildWisp = function (scene, x, z, elite) {
  const g = new THREE.Group(); scene.add(g);
  const bodyMat = EV.mat(elite ? 0x5a189a : 0x3a0ca3, { emissive: elite ? 0x9d4edd : 0x7209b7, emissiveIntensity: 1.15, transparent: true, opacity: 0.94 });
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(elite ? 1.9 : 1.35, 1), bodyMat);
  body.position.y = 2.6; body.castShadow = true; g.add(body);
  const tail = EV.cone(g, elite ? 1.25 : 0.9, 2.8, 0x240046, 0, 0.9, 0, 9);
  tail.rotation.x = Math.PI; tail.material = bodyMat;
  [-0.45, 0.45].forEach(function (ex) {
    EV.ball(g, 0.24, 0xffea00, ex * (elite ? 1.35 : 1), 2.85, elite ? 1.55 : 1.12, { emissive: 0xffd60a, emissiveIntensity: 3 });
  });
  const hornL = EV.cone(g, 0.32, 1.5, 0x10002b, -0.95, 4.15, 0, 7); hornL.rotation.z = 0.55;
  const hornR = EV.cone(g, 0.32, 1.5, 0x10002b, 0.95, 4.15, 0, 7); hornR.rotation.z = -0.55;
  const armL = EV.cyl(g, 0.2, 0.12, 2.3, 0x240046, -1.75, 2.2, 0.3, 7); armL.rotation.z = 0.85; armL.material = bodyMat;
  const armR = EV.cyl(g, 0.2, 0.12, 2.3, 0x240046, 1.75, 2.2, 0.3, 7); armR.rotation.z = -0.85; armR.material = bodyMat;
  EV.addGlow(g, 0, 2.6, 0, elite ? 13 : 9, 0xb565ff);
  const light = new THREE.PointLight(0x9d4edd, 0.85, 22, 1.8); light.position.y = 3; g.add(light);
  g.position.set(x, EV.groundH(x, z) + 0.6, z);
  return { group: g, body: body, x: x, z: z, homeX: x, homeZ: z, hp: elite ? 6 : 3, maxHp: elite ? 6 : 3,
    elite: !!elite, phase: Math.random() * 6.28, hitCooldown: 0, attackCooldown: 0, dead: false, vx: 0, vz: 0 };
};

EV.buildBoss = function (scene) {
  const boss = new THREE.Group(); scene.add(boss);
  const stone = 0x343a42, dark = 0x23272e;
  const legL = EV.box(boss, 2.6, 7.5, 3, dark, -2.6, 3.75, 0); legL.rotation.z = 0.08;
  const legR = EV.box(boss, 2.6, 7.5, 3, dark, 2.6, 3.75, 0); legR.rotation.z = -0.08;
  EV.box(boss, 3.4, 1.6, 4.6, stone, -2.9, 0.8, 0.6); EV.box(boss, 3.4, 1.6, 4.6, stone, 2.9, 0.8, 0.6);
  const torso = EV.box(boss, 8.6, 8.5, 5.6, stone, 0, 11.6, 0); torso.rotation.x = 0.06;
  EV.box(boss, 9.6, 2, 6.2, dark, 0, 15.6, 0);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(2.15),
    EV.mat(0xc77dff, { emissive: 0x9d4edd, emissiveIntensity: 2.6, roughness: 0.2 }));
  core.position.set(0, 12.1, 3.05); core.scale.y = 1.65; boss.add(core);
  EV.addGlow(boss, 0, 12.1, 3.6, 22, 0xc77dff);
  EV.ball(boss, 2.65, stone, 0, 18.6, 0.2);
  EV.box(boss, 4.6, 1.5, 3.4, dark, 0, 17.15, 0.75);
  [-1.05, 1.05].forEach(function (ex) {
    EV.ball(boss, 0.42, 0xffea00, ex, 18.95, 2.45, { emissive: 0xffd60a, emissiveIntensity: 3.4 });
  });
  const hornL = EV.cone(boss, 0.85, 6.5, dark, -3.1, 21.6, 0, 8); hornL.rotation.z = 0.72;
  const hornR = EV.cone(boss, 0.85, 6.5, dark, 3.1, 21.6, 0, 8); hornR.rotation.z = -0.72;
  for (let i = 0; i < 5; i++) {
    const spike = EV.cone(boss, 0.75, 4.4 - Math.abs(i - 2) * 0.7, 0x5a189a, (i - 2) * 1.75, 17.4, -2.9, 7);
    spike.material = EV.mat(0x5a189a, { emissive: 0x7b2cbf, emissiveIntensity: 1.2 });
    spike.rotation.x = -0.4;
  }
  function makeArm(side) {
    const arm = new THREE.Group(); arm.position.set(side * 5.6, 15.2, 0); boss.add(arm);
    EV.ball(arm, 2.5, stone, 0, 0, 0);
    EV.cyl(arm, 1.55, 1.95, 8.5, dark, side * 0.8, -4.6, 0, 10);
    EV.box(arm, 3.6, 3.2, 3.8, stone, side * 1.25, -9.6, 0.3);
    for (let f = 0; f < 3; f++) EV.cone(arm, 0.5, 2.6, dark, side * 1.25 + (f - 1) * 1.15, -12.1, 0.9, 7).rotation.x = Math.PI;
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.05),
      EV.mat(0xc77dff, { emissive: 0x9d4edd, emissiveIntensity: 1.8 }));
    crystal.position.set(side * 1.25, -7.6, 2.15); crystal.scale.y = 1.8; arm.add(crystal);
    return arm;
  }
  const armL = makeArm(-1), armR = makeArm(1);
  const cape = EV.box(boss, 8.8, 13.5, 0.35, 0x3c096c, 0, 10.2, -3.25); cape.rotation.x = 0.13;
  cape.material = EV.mat(0x3c096c, { emissive: 0x240046, emissiveIntensity: 0.55, side: THREE.DoubleSide });
  const light = new THREE.PointLight(0x9d4edd, 1.5, 55, 1.6); light.position.set(0, 13, 5); boss.add(light);
  const shrine = EV.landmarkById('shrine');
  boss.position.set(shrine.x, EV.groundH(shrine.x, shrine.z) + 5.2, shrine.z - 7);
  boss.rotation.y = 0.25;
  boss.userData = { armL: armL, armR: armR, core: core, torso: torso };
  return { group: boss, hp: 16, maxHp: 16, active: false, dead: false, phase: 0,
    slamTimer: 4.5, slamState: 'idle', slamT: 0, hitCooldown: 0, homeX: shrine.x, homeZ: shrine.z - 7 };
};

EV.buildActors = function (scene) {
  const actors = {};
  actors.hero = EV.buildHero(scene);
  actors.villagers = EV.DATA.npcs.map(function (npc) { return EV.buildVillager(scene, npc); });
  actors.wisps = [
    EV.buildWisp(scene, 140, -88), EV.buildWisp(scene, 176, -92), EV.buildWisp(scene, 150, -126),
    EV.buildWisp(scene, 184, -122), EV.buildWisp(scene, 158, -104, true),
    EV.buildWisp(scene, 96, -44), EV.buildWisp(scene, -96, -142), EV.buildWisp(scene, 238, 42)
  ];
  actors.boss = EV.buildBoss(scene);
  // Goats at Amberwind Farm, because a vale without goats is only a map.
  actors.goats = [];
  const rng = EV.rand(4242);
  for (let i = 0; i < 7; i++) {
    const goat = new THREE.Group(); scene.add(goat);
    const wool = i % 3 ? 0xf7ead1 : 0xb8a88f;
    EV.ball(goat, 0.95, wool, 0, 1.15, 0).scale.set(1.25, 0.9, 0.9);
    EV.ball(goat, 0.48, wool, 1.25, 1.55, 0);
    EV.cone(goat, 0.16, 0.85, 0x8a6a42, 1.05, 2.15, -0.32, 6).rotation.z = -0.5;
    EV.cone(goat, 0.16, 0.85, 0x8a6a42, 1.05, 2.15, 0.32, 6).rotation.z = -0.5;
    [[-0.65, -0.4], [0.65, -0.4], [-0.65, 0.4], [0.65, 0.4]].forEach(function (p) { EV.cyl(goat, 0.13, 0.11, 1.05, 0x6b5138, p[0], 0.52, p[1], 6); });
    EV.ball(goat, 0.16, 0xffd166, 1.45, 1.05, 0, { emissive: 0xffa63d, emissiveIntensity: 1.4 });
    const gx = -252 + (rng() - 0.5) * 55, gz = -38 + (rng() - 0.5) * 55;
    goat.position.set(gx, EV.groundH(gx, gz), gz);
    actors.goats.push({ group: goat, homeX: gx, homeZ: gz, tx: gx, tz: gz, wait: rng() * 5, phase: rng() * 6.28 });
  }
  return actors;
};
