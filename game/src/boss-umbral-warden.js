/* Embervale final boss: the Umbral Warden of the Crystal Shrine, violet core weak point, raised-fist slam telegraph rings and phase speed-up. */
window.EV = window.EV || {};

EV.buildUmbralWardenBoss = function (scene) {
  const boss = new THREE.Group(); scene.add(boss);
  const stone = 0x2e2a3d, dark = 0x171126;
  const legL = EV.box(boss, 2.6, 7.5, 3, dark, -2.6, 3.75, 0); legL.rotation.z = 0.08;
  const legR = EV.box(boss, 2.6, 7.5, 3, dark, 2.6, 3.75, 0); legR.rotation.z = -0.08;
  EV.box(boss, 3.4, 1.6, 4.6, stone, -2.9, 0.8, 0.6); EV.box(boss, 3.4, 1.6, 4.6, stone, 2.9, 0.8, 0.6);
  const torso = EV.box(boss, 8.6, 8.5, 5.6, stone, 0, 11.6, 0); torso.rotation.x = 0.06;
  EV.box(boss, 9.6, 2, 6.2, dark, 0, 15.6, 0);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(2.15),
    EV.mat(0xe0aaff, { emissive: 0x9d4edd, emissiveIntensity: 3.6, roughness: 0.16 }));
  core.position.set(0, 12.1, 3.05); core.scale.y = 1.65; boss.add(core);
  EV.addGlow(boss, 0, 12.1, 3.6, 21, 0xc77dff);
  EV.ball(boss, 2.65, stone, 0, 18.6, 0.2);
  EV.box(boss, 4.6, 1.5, 3.4, dark, 0, 17.15, 0.75);
  [-1.05, 1.05].forEach(function (ex) {
    EV.ball(boss, 0.42, 0xffea00, ex, 18.95, 2.45, { emissive: 0xffd60a, emissiveIntensity: 4.6 });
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
  const light = new THREE.PointLight(0x9d4edd, 1.55, 62, 1.6); light.position.set(0, 13, 5); boss.add(light);
  const shrine = EV.landmarkById('shrine');
  boss.position.set(shrine.x, EV.groundH(shrine.x, shrine.z) + 5.2, shrine.z - 7);
  boss.rotation.y = 0.25;
  // Glowing violet cracks, gold crown spikes, shoulder crystals and eye glare.
  const crackOpts = { emissive: 0x9d4edd, emissiveIntensity: 2.3 };
  [[-2.4, 13.8, 0.5], [2.2, 10.4, -0.6], [-1.2, 8.9, 0.9], [3.1, 14.6, 0.3]].forEach(function (p) {
    const crack = EV.detailBox(boss, 0.34, 3.4, 0.24, 0xc77dff, p[0], p[1], 2.86, 0, crackOpts);
    crack.rotation.z = p[2];
  });
  for (let i = 0; i < 5; i++) {
    const spike = EV.cone(boss, 0.52, 3.4 - Math.abs(i - 2) * 0.55, 0xf2c14e, (i - 2) * 1.25, 21.9, -0.3, 7);
    spike.material = EV.sharedMat(0xf2c14e, { metalness: 0.65, roughness: 0.3, emissive: 0x8a5a00, emissiveIntensity: 0.5 });
    spike.rotation.z = (i - 2) * -0.22;
  }
  [-5.6, 5.6].forEach(function (sx) {
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(1.5),
      EV.sharedMat(0xc77dff, { emissive: 0x9d4edd, emissiveIntensity: 1.9, roughness: 0.25 }));
    shard.position.set(sx, 18.1, 0); shard.scale.y = 2; boss.add(shard);
  });
  EV.addGlow(boss, -1.05, 18.95, 2.9, 5, 0xffea00);
  EV.addGlow(boss, 1.05, 18.95, 2.9, 5, 0xffea00);
  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.22, 8, 36),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.9 }));
  coreRing.position.set(0, 12.1, 3.2); boss.add(coreRing);
  const backLight = new THREE.PointLight(0x00c2ff, 1.7, 85, 1.5);
  backLight.position.set(0, 16, -9); boss.add(backLight);
  const faceLight = new THREE.PointLight(0xffb347, 1.05, 50, 1.7);
  faceLight.position.set(0, 7, 13); boss.add(faceLight);
  boss.scale.setScalar(1.16);
  boss.userData = { armL: armL, armR: armR, core: core, torso: torso, coreRing: coreRing };
  return { group: boss, hp: 16, maxHp: 16, active: false, dead: false, phase: 0,
    slamTimer: 4.5, slamState: 'idle', slamT: 0, hitCooldown: 0, homeX: shrine.x, homeZ: shrine.z - 7 };
};


/* Warden behaviour: stalk the hero, swing stone arms, raise both fists for a
   red slam-ring telegraph, then shatter the ring for heavy damage. Below
   half health the slam timer shortens. */
EV.updateUmbralWardenBoss = function (ctx, dt, time) {
  const state = ctx.state, boss = ctx.actors.boss;
  if (boss.dead) {
    boss.group.rotation.x = Math.min(1.25, boss.group.rotation.x + dt * 0.55);
    boss.group.position.y -= dt * 1.1;
    return;
  }
  boss.hitCooldown = Math.max(0, boss.hitCooldown - dt);
  boss.phase += dt;
  boss.group.userData.core.rotation.y += dt * 2.2;
  boss.group.userData.core.scale.y = 1.65 + Math.sin(time * 3.4) * 0.14;
  if (boss.group.userData.coreRing) {
    boss.group.userData.coreRing.rotation.z += dt * 1.4;
    const pulse = 1 + Math.sin(time * 3.4) * 0.07;
    boss.group.userData.coreRing.scale.set(pulse, pulse, 1);
  }
  const dx = state.x - boss.group.position.x, dz = state.z - boss.group.position.z;
  const dist = Math.hypot(dx, dz);
  if (boss.active && state.mode === 'play' && !ctx.shotMode) {
    boss.group.rotation.y += (Math.atan2(dx, dz) - boss.group.rotation.y) * Math.min(1, dt * 1.7);
    if (dist > 19) {
      boss.group.position.x += dx / dist * 5.4 * dt;
      boss.group.position.z += dz / dist * 5.4 * dt;
    }
    boss.group.position.y = EV.groundH(boss.group.position.x, boss.group.position.z) + 5.2 + Math.abs(Math.sin(boss.phase * 1.7)) * 0.5;
    const swing = Math.sin(boss.phase * 1.7) * 0.34;
    if (boss.slamState === 'telegraph') {
      const raise = Math.min(1, boss.slamT / 0.8);
      boss.group.userData.armL.rotation.x = -2.35 * raise;
      boss.group.userData.armR.rotation.x = -2.35 * raise;
    } else {
      boss.group.userData.armL.rotation.x = swing;
      boss.group.userData.armR.rotation.x = -swing;
    }
    boss.slamTimer -= dt;
    if (boss.slamTimer <= 0 && boss.slamState === 'idle') {
      boss.slamState = 'telegraph'; boss.slamT = 0;
      const ring = ctx.slamRings.find(function (r) { return r.t < 0; }) || ctx.slamRings[0];
      ring.x = state.x; ring.z = state.z; ring.t = 0;
      ring.mesh.position.set(ring.x, EV.groundH(ring.x, ring.z) + 0.45, ring.z);
      ring.mesh.visible = true;
      EV.Audio.tone(82, 0.7, 'sawtooth', 0.12, 0, 55);
      EV.HUD.toast('The Warden raises both fists — move out of the red ring!');
    }
    if (boss.slamState === 'telegraph') boss.slamT += dt;
    if (dist < 14.5 && boss.hitCooldown <= 0) {
      boss.hitCooldown = 1.1;
      ctx.damagePlayer(13, boss.group.position.x, boss.group.position.z);
    }
  } else if (ctx.shotMode) {
    boss.group.userData.armL.rotation.x = -2.2;
    boss.group.userData.armR.rotation.x = -2.2;
  } else {
    boss.group.userData.armL.rotation.x = Math.sin(time * 0.8) * 0.08;
    boss.group.userData.armR.rotation.x = -Math.sin(time * 0.8) * 0.08;
  }
  ctx.slamRings.forEach(function (ring) {
    if (ring.t < 0) return;
    if (ctx.shotMode) { // deterministic dossier pose: ring stays readable
      ring.mesh.visible = true; ring.mesh.material.opacity = 1;
      ring.mesh.scale.set(1.05, 1.05, 1.05); return;
    }
    ring.t += dt;
    if (ring.t < 1.15) {
      ring.mesh.material.opacity = 0.3 + Math.sin(time * 16) * 0.2;
      const s = 0.55 + ring.t / 1.15 * 0.45;
      ring.mesh.scale.set(s, s, s);
    } else if (ring.t < 1.45) {
      ring.mesh.material.opacity = 0.95;
      ring.mesh.scale.set(1.35, 1.35, 1.35);
      if (!ring.struck) {
        ring.struck = true;
        state.shake = Math.min(1, (state.shake || 0) + 0.7);
        EV.Audio.tone(58, 0.9, 'sawtooth', 0.2, 0, 34);
        boss.group.userData.armL.rotation.x = 0.55; boss.group.userData.armR.rotation.x = 0.55;
        if (Math.hypot(state.x - ring.x, state.z - ring.z) < 11.5 && !state.driving) ctx.damagePlayer(24, ring.x, ring.z);
        else if (Math.hypot(state.x - ring.x, state.z - ring.z) < 11.5 && state.driving) {
          state.cartSpeed = 0; EV.HUD.toast('The slam stops the cart dead. Step out and fight!');
        } else EV.HUD.toast('The slam shatters empty stone. Strike now!');
      }
    } else {
      ring.t = -1; ring.struck = false; ring.mesh.visible = false; ring.mesh.material.opacity = 0;
      boss.slamState = 'idle'; boss.slamTimer = boss.hp <= 8 ? 3.1 : 4.4;
    }
  });
};
