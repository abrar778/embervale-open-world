/* Embervale day-night cycle and weather: dawn, noon, golden dusk and lantern
   night over the 9 landmarks, rain showers, and the umbral fog wall around
   the Crystal Shrine that the hero's lantern and ember shards push back. */
window.EV = window.EV || {};

/* The hook: a ring of violet umbral fog sealing the Crystal Shrine, with a
   gap where the golden road enters. Lighting braziers and gathering ember
   shards thins it; the hero's lantern glow carves a clear bubble through it. */
EV.buildUmbralFogWall = function (scene) {
  const group = new THREE.Group(); scene.add(group);
  const shrineY = EV.groundH(28, -292);
  const panels = [];
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2;
    // Leave a road gap on the north-east approach where chevrons lead in.
    let da = Math.atan2(Math.sin(a - 0.85), Math.cos(a - 0.85));
    if (Math.abs(da) < 0.34) continue;
    const x = 28 + Math.cos(a) * 52, z = -292 + Math.sin(a) * 52;
    const h = 34 + (i % 4) * 5;
    const mat = new THREE.MeshBasicMaterial({
      color: i % 2 ? 0x8b2fc9 : 0x3c096c, transparent: true, opacity: 0.52,
      depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending
    });
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(15.5, h), mat);
    panel.position.set(x, EV.groundH(x, z) + h / 2 - 2, z);
    panel.rotation.y = -a + Math.PI / 2;
    group.add(panel);
    panels.push({ mesh: panel, x: x, z: z, baseOpacity: 0.58 + (i % 3) * 0.08 });
  }
  // Ground mist discs inside the ring.
  const mistMat = new THREE.MeshBasicMaterial({ color: 0x9d4edd, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2, r = 18 + (i % 3) * 11;
    const mist = new THREE.Mesh(new THREE.CircleGeometry(13 + (i % 4) * 3, 22), mistMat);
    mist.rotation.x = -Math.PI / 2;
    mist.position.set(28 + Math.cos(a) * r, shrineY + 5.6 + (i % 3) * 0.7, -292 + Math.sin(a) * r);
    group.add(mist);
  }
  // Violet motes drifting in the fog.
  const verts = [], rng = EV.rand(24680);
  for (let i = 0; i < 420; i++) {
    const a = rng() * Math.PI * 2, r = 30 + rng() * 30;
    verts.push(28 + Math.cos(a) * r, shrineY + 4 + rng() * 26, -292 + Math.sin(a) * r);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  const motes = new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xe0aaff, size: 1.35, transparent: true, opacity: 0.98, depthWrite: false
  }));
  group.add(motes);
  group.userData = { panels: panels, motes: motes };
  return group;
};

/* Fog thins as ember shards are gathered and parts around the lit lantern. */
EV.updateUmbralFog = function (refs, state, time) {
  const fog = refs.umbralFog;
  if (!fog) return;
  const shardThin = 1 - Math.min(0.55, state.shards / 30 * 0.55);
  const questThin = state.questIndex >= 5 ? 0.82 : 1;
  fog.userData.panels.forEach(function (p, i) {
    const d = Math.hypot(state.x - p.x, state.z - p.z);
    const lanternBubble = EV.clamp((d - 16) / 34, 0.12, 1);
    p.mesh.material.opacity = p.baseOpacity * shardThin * questThin * lanternBubble *
      (0.88 + Math.sin(time * 0.7 + i * 1.3) * 0.14);
  });
  fog.userData.motes.rotation.y = time * 0.016;
  if (refs.shrineRuneRing) refs.shrineRuneRing.rotation.z = time * 0.12;
  if (refs.floatingCrystals) refs.floatingCrystals.forEach(function (c) {
    c.mesh.position.y = c.baseY + Math.sin(time * 1.1 + c.phase) * 1.1;
    c.mesh.rotation.y += 0.008;
  });
};

/* Sun, sky dome tint, fog colour, window-glow hours, fireflies, waterline
   and rain showers, all driven by one day clock. */
EV.updateDayNightWeather = function (ctx, dt, time) {
  const state = ctx.state, scene = ctx.scene, refs = ctx.refs;
  if (!ctx.shotMode) state.dayTime = (state.dayTime + dt / state.dayLength) % 1;
  const sunAngle = (state.dayTime - 0.25) * Math.PI * 2;
  const daylight = EV.clamp(Math.sin(sunAngle) * 1.7 + 0.32, 0.08, 1);
  const dusk = Math.pow(1 - Math.abs(Math.sin(sunAngle)), 3);
  const sky = new THREE.Color(0x101d33).lerp(new THREE.Color(0x18b7dd), daylight);
  sky.lerp(new THREE.Color(0xff7b54), dusk * 0.62);
  if (state.raining) sky.lerp(new THREE.Color(0x5d7482), 0.55);
  scene.background.copy(sky);
  if (refs.sky) {
    refs.sky.domeMat.color.copy(new THREE.Color(0x2a3a5c).lerp(new THREE.Color(0xffffff), daylight));
    refs.sky.domeMat.color.lerp(new THREE.Color(0xffc9a3), dusk * 0.45);
    refs.sky.sunSprite.material.opacity = 0.25 + dusk * 0.7;
    refs.sky.sunSprite.position.set(
      state.x + Math.sin(state.dayTime * Math.PI * 2 - Math.PI / 2) * 880,
      90 + Math.sin(sunAngle) * 420, state.z - 620);
  }
  scene.fog.color.copy(sky).lerp(new THREE.Color(0x7fe7dc), 0.18);
  const nearShrine = Math.hypot(state.x - 28, state.z + 292) < 120;
  scene.fog.near = state.raining ? 120 : (nearShrine ? 150 : 255);
  scene.fog.far = state.raining ? 520 : (nearShrine ? 680 : 990);
  ctx.sun.intensity = 0.2 + daylight * 1.52;
  ctx.sun.color.setHex(0xfff0d0).lerp(new THREE.Color(0xff8c42), dusk * 0.8);
  ctx.hemi.intensity = 0.34 + daylight * 0.5;
  ctx.moonFill.intensity = 0.32 - daylight * 0.18;
  ctx.hero.userData.light.intensity = 0.85 + (1 - daylight) * 1.7;
  refs.fireflies.material.opacity = 0.22 + (1 - daylight) * 0.78;
  refs.water.position.y = 0.22 + Math.sin(performance.now() / 1400) * 0.055;
  refs.water.material.color.setHex(0x00a8bd).lerp(new THREE.Color(0xff7b54), dusk * 0.3);
  EV.updateUmbralFog(refs, state, time);
  // Rain showers roll over the vale on a timer.
  if (state.rainAllowed && !ctx.shotMode) {
    state.rainTimer -= dt;
    if (state.rainTimer <= 0) {
      state.raining = !state.raining;
      state.rainTimer = state.raining ? 38 : 85;
      ctx.rain.visible = state.raining;
      if (state.raining && state.mode === 'play') EV.HUD.toast('A rain shower rolls over the vale.');
    }
  }
  if (ctx.rain.visible) {
    ctx.rain.position.set(ctx.camera.position.x, ctx.camera.position.y - 18, ctx.camera.position.z);
    const pos = ctx.rain.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) - dt * 46;
      if (y < 0) y = 70;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
  }
};
