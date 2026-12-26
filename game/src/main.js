/* Embervale core loop: input, foot/cart/boat traversal, camera, interaction and screenshot staging. Systems live in named modules: 9 landmarks, 6 quests, 6 NPCs, 30 shards, cart and boat, Umbral Warden boss, day-night weather and codex. */
window.EV = window.EV || {};
(function () {
  'use strict';
  const params = new URLSearchParams(location.search);
  const shotMode = params.get('shot') || '';
  const reducedMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.getElementById('game');
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(shotMode ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.LinearEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.17;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x25b7dd);
  scene.fog = new THREE.Fog(0x8fd8cf, 255, 990);
  const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 1800);

  const hemi = new THREE.HemisphereLight(0xbfeaff, 0x2e7d32, 0.8); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffc46b, 1.48);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -175; sun.shadow.camera.right = 175;
  sun.shadow.camera.top = 175; sun.shadow.camera.bottom = -175;
  sun.shadow.camera.near = 10; sun.shadow.camera.far = 620;
  sun.shadow.bias = -0.0006;
  scene.add(sun); scene.add(sun.target);
  const moonFill = new THREE.DirectionalLight(0x6ecbff, 0.3); moonFill.position.set(-180, 240, -120); scene.add(moonFill);

  const refs = EV.buildWorld(scene);
  const actors = EV.buildActors(scene);
  const hero = actors.hero, cart = refs.cart;

  const state = {
    mode: 'title', // title | play | pause | map | dialog | end
    x: EV.DATA.spawn.x, z: EV.DATA.spawn.z, y: 0, vy: 0, heading: EV.DATA.spawn.heading,
    hp: 100, stamina: 100, shards: 0, coins: 25,
    questIndex: 0, questCount: 0, cratePicked: false,
    driving: false, cartSpeed: 0, cartHeading: EV.DATA.cartSpawn.heading,
    sailing: false, boatSpeed: 0, boatHeading: 0.7, shake: 0,
    camYaw: 2.25, camPitch: 0.42, camDist: 30,
    dayTime: 0.695, dayLength: 560, raining: false, rainTimer: 55,
    attackTimer: 0, attackCooldown: 0, hurtCooldown: 0, walkPhase: 0,
    discovered: {}, routePts: [], target: null, startedAt: performance.now(),
    sensitivity: 1, quality: 'high', freeRoam: false, bossAnnounced: false
  };
  state.y = EV.groundH(state.x, state.z);
  state.cartPos = { x: cart.position.x, z: cart.position.z };

  function refreshRoute() { EV.refreshSixQuestRoute(state, refs); }

  // Rain: a cylinder of streaks that follows the camera.
  const rainGeo = new THREE.BufferGeometry();
  const rainVerts = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) {
    rainVerts[i * 3] = (Math.random() - 0.5) * 150;
    rainVerts[i * 3 + 1] = Math.random() * 70;
    rainVerts[i * 3 + 2] = (Math.random() - 0.5) * 150;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainVerts, 3));
  const rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0xbfe3ff, size: 0.55, transparent: true, opacity: 0.65, depthWrite: false }));
  rain.visible = false; scene.add(rain);

  // Boss slam telegraph rings.
  const slamRings = [];
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(7.5, 9.5, 40),
      new THREE.MeshBasicMaterial({ color: 0xff3344, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);
    slamRings.push({ mesh: ring, x: 0, z: 0, t: -1 });
  }
  // Lantern strike arc flash.
  const strikeArc = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.32, 8, 28, Math.PI * 1.15),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  strikeArc.rotation.x = Math.PI / 2.25; scene.add(strikeArc);

  // Shared context handed to the named system modules.
  const ctx = {
    state: state, refs: refs, actors: actors, hero: hero, cart: cart, boat: null,
    scene: scene, camera: camera, sun: sun, hemi: hemi, moonFill: moonFill,
    rain: rain, slamRings: slamRings, strikeArc: strikeArc, shotMode: shotMode, keys: null,
    resolveColliders: resolveColliders, refreshRoute: refreshRoute,
    damagePlayer: damagePlayer, killWisp: killWisp, killBoss: killBoss
  };

  const keys = {}; ctx.keys = keys;
  let dragging = false, lastMouseX = 0, lastMouseY = 0, mouseMoved = 0;
  addEventListener('keydown', function (e) {
    keys[e.code] = true;
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'KeyM') toggleMap();
    if (e.code === 'KeyC' && (state.mode === 'play' || state.mode === 'dialog')) EV.CodexCollection.toggleCodex(state);
    if (e.code === 'Escape') {
      if (state.mode === 'map') toggleMap();
      else if (state.mode === 'play') pauseGame(true);
      else if (state.mode === 'pause') pauseGame(false);
    }
    if (state.mode === 'play' && e.code === 'KeyE') interact();
    else if (state.mode === 'dialog' && (e.code === 'KeyE' || e.code === 'Space')) advanceDialog();
    if (state.mode === 'play' && e.code === 'KeyF') attack();
    if (state.mode === 'title' && e.code === 'Enter') startGame();
  });
  addEventListener('keyup', function (e) { keys[e.code] = false; });
  canvas.addEventListener('pointerdown', function (e) {
    dragging = true; mouseMoved = 0; lastMouseX = e.clientX; lastMouseY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    const dx = e.clientX - lastMouseX, dy = e.clientY - lastMouseY;
    mouseMoved += Math.abs(dx) + Math.abs(dy);
    lastMouseX = e.clientX; lastMouseY = e.clientY;
    if (state.mode === 'play' || state.mode === 'title') {
      state.camYaw -= dx * 0.0052 * state.sensitivity;
      state.camPitch = EV.clamp(state.camPitch + dy * 0.0038 * state.sensitivity, 0.08, 1.18);
    }
  });
  canvas.addEventListener('pointerup', function () {
    dragging = false;
    if (state.mode === 'play' && mouseMoved < 6) attack();
    else if (state.mode === 'dialog' && mouseMoved < 6) advanceDialog();
  });
  addEventListener('wheel', function (e) {
    if (state.mode === 'play') state.camDist = EV.clamp(state.camDist + Math.sign(e.deltaY) * 3.2, 15, 58);
  }, { passive: true });
  addEventListener('resize', function () {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  function focusFirst(id) {
    const root = EV.HUD.el(id);
    const target = root && root.querySelector('button:not([disabled]), input, select');
    if (target) target.focus({ preventScroll: true });
  }
  function showHud(on) {
    ['statusPanel', 'questPanel', 'minimapWrap', 'crosshair', 'compass'].forEach(function (id) {
      EV.HUD.el(id).classList.toggle('hidden', !on);
    });
  }
  function startGame() {
    EV.Audio.init();
    state.mode = 'play';
    EV.HUD.el('menu').classList.add('hidden');
    EV.HUD.el('pauseMenu').classList.add('hidden');
    EV.HUD.el('endMenu').classList.add('hidden');
    showHud(true);
    refreshRoute(); EV.HUD.setQuest(state);
    EV.HUD.banner('CHAPTER ONE', 'Lantern Village', 'Speak with Elder Mara beside the well.');
    EV.HUD.el('status').textContent = 'Embervale started. Quest: speak with Elder Mara.';
  }
  function pauseGame(on) {
    state.mode = on ? 'pause' : 'play';
    EV.HUD.el('pauseMenu').classList.toggle('hidden', !on);
    if (on) focusFirst('pauseMenu');
    const q = EV.DATA.quests[state.questIndex];
    EV.HUD.el('pauseQuest').textContent = q ? ('Current quest · ' + q.title) : 'The vale is saved. Free roam.';
  }
  function toggleMap() {
    if (state.mode === 'play') {
      state.mode = 'map';
      EV.HUD.el('bigMap').classList.remove('hidden');
      EV.HUD.drawBigMap(state);
      focusFirst('bigMap');
    } else if (state.mode === 'map') {
      state.mode = 'play';
      EV.HUD.el('bigMap').classList.add('hidden');
    }
  }
  document.getElementById('playBtn').addEventListener('click', startGame);
  document.getElementById('howBtn').addEventListener('click', function () {
    EV.HUD.el('titleCard').classList.add('hidden'); EV.HUD.el('howCard').classList.remove('hidden'); focusFirst('howCard');
  });
  document.getElementById('settingsBtn').addEventListener('click', function () {
    EV.HUD.el('titleCard').classList.add('hidden'); EV.HUD.el('settingsCard').classList.remove('hidden'); focusFirst('settingsCard');
  });
  document.querySelectorAll('.backBtn').forEach(function (b) {
    b.addEventListener('click', function () {
      EV.HUD.el('howCard').classList.add('hidden'); EV.HUD.el('settingsCard').classList.add('hidden');
      EV.HUD.el('titleCard').classList.remove('hidden'); focusFirst('titleCard');
    });
  });
  document.getElementById('resumeBtn').addEventListener('click', function () { pauseGame(false); });
  document.getElementById('pauseMapBtn').addEventListener('click', function () { pauseGame(false); toggleMap(); });
  document.getElementById('closeMapBtn').addEventListener('click', toggleMap);
  document.getElementById('restartBtn').addEventListener('click', function () { location.search = ''; });
  document.getElementById('againBtn').addEventListener('click', function () { location.search = ''; });
  document.getElementById('freeRoamBtn').addEventListener('click', function () {
    state.freeRoam = true; state.mode = 'play';
    EV.HUD.el('endMenu').classList.add('hidden'); showHud(true); refreshRoute();
  });
  document.getElementById('musicToggle').addEventListener('change', function (e) { EV.Audio.init(); EV.Audio.setEnabled(e.target.checked); });
  document.getElementById('rainToggle').addEventListener('change', function (e) { if (!e.target.checked) { state.raining = false; rain.visible = false; } state.rainAllowed = e.target.checked; });
  document.getElementById('sensRange').addEventListener('input', function (e) { state.sensitivity = e.target.value / 100; });
  document.getElementById('qualitySelect').addEventListener('change', function (e) {
    state.quality = e.target.value;
    renderer.shadowMap.enabled = state.quality === 'high';
    renderer.setPixelRatio(state.quality === 'high' ? Math.min(devicePixelRatio || 1, 2) : 1);
    scene.traverse(function (o) { if (o.material) o.material.needsUpdate = true; });
  });
  state.rainAllowed = true;

  // ---------- Dialog, interaction and quests ----------
  const dialogue = EV.createSixNpcDialogue(state);
  function openDialog(name, lines, done) { dialogue.open(name, lines, done); }
  function advanceDialog() { dialogue.advance(); }
  function completeQuest() { EV.completeSixQuestStep(state, refs); }
  function nearestInteractable() {
    if (state.driving) return { kind: 'exitCart', label: 'Step out of the brass cart', dist: 0 };
    if (state.sailing) return { kind: 'exitBoat', label: 'Step ashore from the sail boat', dist: 0 };
    let best = null;
    function consider(kind, label, x, z, range, ref) {
      const d = Math.hypot(state.x - x, state.z - z);
      if (d < range && (!best || d < best.dist)) best = { kind: kind, label: label, dist: d, ref: ref };
    }
    actors.villagers.forEach(function (v) { consider('talk', 'Talk to ' + v.data.name, v.group.position.x, v.group.position.z, 8.5, v); });
    consider('enterCart', 'Drive the brass cart', cart.position.x, cart.position.z, 9, cart);
    if (refs.boats) refs.boats.forEach(function (boat) {
      consider('sailBoat', 'Sail the Gullrest boat · cross the vale by water', boat.position.x, boat.position.z, 15, boat);
    });
    refs.braziers.forEach(function (b) { if (!b.lit) consider('brazier', 'Light the Dawnspire brazier', b.x, b.z, 8, b); });
    if (state.questIndex === 2 && !state.cratePicked) consider('crate', "Pick up Sella's beacon-oil crate", -30, 48, 11, null);
    return best;
  }
  function interact() {
    const it = nearestInteractable();
    if (!it) return;
    if (it.kind === 'exitCart') {
      state.driving = false; state.cartSpeed = 0;
      state.x = cart.position.x + Math.cos(state.cartHeading) * 4.5;
      state.z = cart.position.z - Math.sin(state.cartHeading) * 4.5;
      state.y = EV.groundH(state.x, state.z);
      EV.Audio.setEngine(0, false);
      EV.HUD.toast('You step out of the brass cart.');
      return;
    }
    if (it.kind === 'exitBoat') {
      state.sailing = false; state.boatSpeed = 0;
      state.x = 268; state.z = 232; state.y = EV.groundH(state.x, state.z);
      EV.HUD.toast('You step ashore at Gullrest Harbor.');
      return;
    }
    if (it.kind === 'sailBoat') {
      state.sailing = true; ctx.boat = it.ref;
      state.boatHeading = it.ref.rotation.y; state.boatSpeed = 0;
      EV.Audio.init();
      EV.HUD.toast('Sailing from Gullrest · W/S sail, A/D steer, E to step ashore');
      EV.Audio.chime();
      return;
    }
    if (it.kind === 'enterCart') {
      state.driving = true;
      EV.Audio.init();
      EV.HUD.toast('Driving the brass cart · W/S throttle, A/D steer, E to step out');
      EV.Audio.chime();
      return;
    }
    if (it.kind === 'crate') {
      state.cratePicked = true;
      EV.Audio.chime();
      openDialog('Sella Brasshand', [
        'Beacon oil, three barrels, do not shake them like maracas.',
        'Take the coast road past Mirror Lake to Dawnspire Lighthouse. The cart knows the way, mostly.'
      ], function () { refreshRoute(); EV.HUD.setQuest(state); });
      return;
    }
    if (it.kind === 'brazier') {
      it.ref.lit = true; it.ref.flame.visible = true; it.ref.glow.visible = true;
      EV.Audio.chime();
      if (state.questIndex === 3) {
        state.questCount++;
        EV.HUD.toast('Brazier lit · ' + state.questCount + ' / 3');
        EV.HUD.setQuest(state); refreshRoute();
        if (state.questCount >= 3) {
          refs.lighthouseBeam.visible = true;
          openDialog('Dawnspire Lighthouse', [
            'The third flame catches. Dawnspire turns its great eye across Mirror Lake.',
            'Somewhere below, harbor lanterns answer one by one. The ruins road is next, Wren.'
          ], completeQuest);
        }
      } else EV.HUD.toast('The brazier catches with a warm whoomph.');
      return;
    }
    if (it.kind === 'talk') {
      const v = it.ref;
      const lines = v.data.lines.slice();
      openDialog(v.data.name + ' · ' + v.data.role, lines, function () {
        if (state.questIndex === 0 && v.data.id === 'mara') completeQuest();
        else if (state.questIndex === 2 && !state.cratePicked && v.data.id === 'sella') {
          state.cratePicked = true; refreshRoute(); EV.HUD.toast("Beacon-oil crate loaded. Drive to Dawnspire Lighthouse.");
        }
      });
    }
  }
  function checkQuestProgress() {
    const q = EV.DATA.quests[state.questIndex];
    if (!q) return;
    if (q.kind === 'deliver' && state.cratePicked) {
      const d = Math.hypot(state.x - 318, state.z - 96);
      if (d < 26) {
        openDialog('Dawnspire Lighthouse', [
          'The beacon oil arrives smelling of pine and brass. The keeper\'s cottage door creaks open by itself.',
          'Now light the three braziers around the tower. Dawnspire remembers how to shine.'
        ], completeQuest);
      }
    }
    if (q.kind === 'boss' && !state.bossAnnounced) {
      const d = Math.hypot(state.x - 28, state.z + 292);
      if (d < 58) {
        state.bossAnnounced = true;
        actors.boss.active = true;
        EV.Audio.boss();
        EV.HUD.el('bossBar').classList.remove('hidden');
        EV.HUD.banner('THE NINTH LANTERN', 'Umbral Warden', 'Dodge the red rings. Strike the violet core with F.');
      }
    }
  }

  // ---------- Combat (lantern strike module) ----------
  function damagePlayer(amount, fromX, fromZ) { EV.damageLanternkeeper(ctx, amount, fromX, fromZ); }
  function attack() { EV.lanternStrikeAttack(ctx); }
  function killWisp(w) {
    w.dead = true; w.group.visible = false;
    state.coins += w.elite ? 45 : 18;
    state.hp = Math.min(100, state.hp + 7);
    EV.Audio.shard();
    EV.HUD.toast((w.elite ? 'Elite wisp banished' : 'Shadow wisp banished') + ' · +' + (w.elite ? 45 : 18) + ' coins');
    const ruins = EV.landmarkById('ruins');
    if (state.questIndex === 4 && Math.hypot(w.homeX - ruins.x, w.homeZ - ruins.z) < 85) {
      state.questCount++;
      EV.HUD.setQuest(state);
      if (state.questCount >= 4) {
        openDialog('Sunken Ruins of Aurel', [
          'The last wisp pops like a soap bubble full of thunder. The drowned court falls quiet.',
          'North-west the mountain road climbs to the Crystal Shrine. The Warden is already awake.'
        ], completeQuest);
      }
    }
    setTimeout(function () {
      if (state.questIndex > 4 || Math.hypot(w.homeX - ruins.x, w.homeZ - ruins.z) >= 85) {
        w.dead = false; w.hp = w.maxHp; w.group.visible = true;
        w.group.position.set(w.homeX, EV.groundH(w.homeX, w.homeZ) + 0.6, w.homeZ);
      }
    }, 45000);
  }
  function killBoss() {
    const boss = actors.boss;
    boss.dead = true; boss.active = false;
    EV.HUD.el('bossBar').classList.add('hidden');
    EV.Audio.quest();
    const minutes = Math.max(1, Math.round((performance.now() - state.startedAt) / 60000));
    EV.HUD.el('endStats').innerHTML =
      '<span><b>' + state.shards + ' / 30</b>ember shards found</span>' +
      '<span><b>' + (state.coins + 300) + '</b>vale coins</span>' +
      '<span><b>6 / 6</b>story quests</span>' +
      '<span><b>' + minutes + ' min</b>crossing the vale</span>';
    if (state.questIndex === 5) { state.coins += 300; state.questIndex = 6; state.questCount = 0; }
    EV.HUD.setQuest(state); refreshRoute();
    setTimeout(function () {
      state.mode = 'end';
      EV.HUD.el('endMenu').classList.remove('hidden');
      showHud(false);
    }, 1600);
    EV.HUD.banner('DAWN OVER EMBERVALE', 'The Warden Falls', 'Ash, fireflies, and nine lit lanterns.');
  }

  // ---------- Movement, camera and world simulation ----------
  function resolveColliders(x, z, radius) {
    for (const c of refs.colliders) {
      const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), min = c.r + radius;
      if (d > 0.001 && d < min) { x = c.x + dx / d * min; z = c.z + dz / d * min; }
    }
    const r = Math.hypot(x, z);
    if (r > 425) { x *= 425 / r; z *= 425 / r; }
    return [x, z];
  }
  function updatePlayer(dt) {
    const fwdIn = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    const sideIn = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    if (state.driving) { EV.updateBrassCartDriving(ctx, dt); return; }
    if (state.sailing && ctx.boat) { EV.updateSailBoat(ctx, dt, performance.now() / 1000); return; }
    EV.Audio.setEngine(0, false);
    const sin = Math.sin(state.camYaw), cos = Math.cos(state.camYaw);
    let mx = (-sin * fwdIn) + (cos * sideIn);
    let mz = (-cos * fwdIn) + (-sin * sideIn);
    const len = Math.hypot(mx, mz);
    const running = (keys.ShiftLeft || keys.ShiftRight) && state.stamina > 1 && len > 0;
    const inWater = EV.groundH(state.x, state.z) < 0.65;
    const speed = (running ? 17.5 : 9.6) * (inWater ? 0.52 : 1);
    if (len > 0) {
      mx /= len; mz /= len;
      const targetHeading = Math.atan2(mx, mz);
      let diff = targetHeading - state.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      state.heading += diff * Math.min(1, dt * 13);
      let nx = state.x + mx * speed * dt, nz = state.z + mz * speed * dt;
      if (EV.groundH(nx, nz) < -1.6) { nx = state.x; nz = state.z; }
      const resolved = resolveColliders(nx, nz, 1.05);
      state.x = resolved[0]; state.z = resolved[1];
      state.walkPhase += dt * (running ? 12.5 : 8.6);
      if (running) state.stamina = Math.max(0, state.stamina - dt * 17);
    } else {
      state.walkPhase += dt * 1.6;
    }
    if (!running) state.stamina = Math.min(100, state.stamina + dt * 11);
    const groundY = Math.max(EV.groundH(state.x, state.z), 0.25);
    if (keys.Space && state.y <= groundY + 0.05 && state.vy === 0) state.vy = 10.5;
    state.vy -= 27 * dt;
    state.y += state.vy * dt;
    if (state.y <= groundY) { state.y = groundY; state.vy = 0; }
    hero.position.set(state.x, state.y + Math.abs(Math.sin(state.walkPhase)) * (len > 0 ? 0.22 : 0.05), state.z);
    hero.rotation.y = state.heading;
    const swing = len > 0 ? Math.sin(state.walkPhase) * (running ? 0.95 : 0.68) : Math.sin(state.walkPhase) * 0.06;
    hero.userData.legL.rotation.x = swing; hero.userData.legR.rotation.x = -swing;
    hero.userData.armL.rotation.x = -swing * 0.8;
    if (state.attackTimer > 0) {
      const t = 1 - state.attackTimer / 0.28;
      hero.userData.armR.rotation.x = -2.5 + t * 3.4;
      hero.userData.armR.rotation.z = -0.9 + t * 1.5;
    } else {
      hero.userData.armR.rotation.x = swing * 0.8;
      hero.userData.armR.rotation.z = -0.12;
    }
    hero.userData.scarfTail.rotation.x = 0.35 + Math.sin(state.walkPhase * 0.7) * 0.16 + (running ? 0.4 : 0);
    hero.userData.cloak.rotation.x = len > 0 ? (running ? 0.16 : 0.08) : 0;
  }
  function updateCamera(dt, time) {
    let focusX = state.x, focusY = state.y + 4.6 + (state.camLift || 0), focusZ = state.z;
    if (state.mode === 'title') {
      const a = time * 0.045 + 2.5;
      focusX = -158; focusY = EV.groundH(-158, 122) + 7; focusZ = 118;
      camera.position.set(focusX + Math.sin(a) * 74, focusY + 25 + Math.sin(time * 0.16) * 4, focusZ + Math.cos(a) * 74);
      camera.lookAt(focusX + 18, focusY - 2, focusZ - 24);
      return;
    }
    if (state.driving || state.sailing) focusY = state.y + 5.4;
    const dist = (state.driving || state.sailing) ? state.camDist + 9 : state.camDist;
    const cx = focusX + Math.sin(state.camYaw) * Math.cos(state.camPitch) * dist;
    const cz = focusZ + Math.cos(state.camYaw) * Math.cos(state.camPitch) * dist;
    let cy = focusY + Math.sin(state.camPitch) * dist;
    cy = Math.max(cy, EV.groundH(cx, cz) + 3.2);
    const ease = state.mode === 'play' ? Math.min(1, dt * 7.5) : 1;
    camera.position.x = EV.lerp(camera.position.x, cx, ease);
    camera.position.y = EV.lerp(camera.position.y, cy, ease);
    camera.position.z = EV.lerp(camera.position.z, cz, ease);
    if (state.shake > 0.01 && !shotMode && !reducedMotion) {
      camera.position.x += (Math.random() - 0.5) * state.shake * 1.6;
      camera.position.y += (Math.random() - 0.5) * state.shake * 1.2;
      state.shake *= Math.pow(0.02, dt);
    }
    camera.lookAt(focusX, focusY, focusZ);
    sun.position.set(state.x + Math.sin(state.dayTime * Math.PI * 2 - Math.PI / 2) * 340, 185, state.z + 195);
    sun.target.position.set(state.x, state.y, state.z);
  }
  function updateSky(dt) { EV.updateDayNightWeather(ctx, dt, performance.now() / 1000); }
  function updateAmbient(dt, time) {
    refs.windmill.rotation.z += dt * 0.75;
    refs.lighthouseBeam.rotation.y += dt * 0.42;
    refs.shrineCrystal.rotation.y += dt * 0.55;
    refs.shrineCrystal.position.y = EV.groundH(28, -292) + 17 + Math.sin(time * 1.25) * 0.85;
    refs.flags.forEach(function (f, i) { f.rotation.y = Math.sin(time * 2.4 + i) * 0.38; f.scale.x = 1 + Math.sin(time * 5 + i * 2) * 0.07; });
    cart.userData.flag.rotation.y = Math.sin(time * 6) * 0.3;
    refs.boats.forEach(function (b, i) { b.position.y = 0.55 + Math.sin(time * 1.15 + i * 2) * 0.22; b.rotation.z = Math.sin(time * 0.9 + i) * 0.045; });
    refs.clouds.children.forEach(function (cloud) {
      cloud.position.x += cloud.userData.speed * dt;
      if (cloud.position.x > 560) cloud.position.x = -560;
    });
    refs.birds.children.forEach(function (bird) {
      const u = bird.userData, a = time * u.speed + u.phase;
      bird.position.set(u.cx + Math.cos(a) * u.radius, u.height + Math.sin(time * 0.8 + u.phase) * 3.5, u.cz + Math.sin(a) * u.radius);
      bird.rotation.y = -a;
      const flap = Math.sin(time * 9 + u.phase) * 0.65;
      u.wl.rotation.z = flap; u.wr.rotation.z = -flap;
    });
    refs.shards.forEach(function (s) {
      if (s.taken) return;
      s.group.position.y = Math.max(EV.groundH(s.x, s.z), 0.4) + 2.1 + Math.sin(time * 2.2 + s.phase) * 0.42;
      s.crystal.rotation.y += dt * 2.1; s.ring.rotation.z += dt * 1.4;
      if (state.mode === 'play' && Math.hypot(state.x - s.x, state.z - s.z) < 4.4) {
        s.taken = true; s.group.visible = false;
        state.shards++; state.hp = Math.min(100, state.hp + 10);
        EV.Audio.shard();
        EV.HUD.toast('Ember shard found · ' + state.shards + ' / 30 · lantern strike grows stronger');
        if (state.questIndex === 1) {
          state.questCount++;
          EV.HUD.setQuest(state);
          if (state.questCount >= 5) {
            openDialog('The Golden Route', [
              'Five embers warm your satchel. East, the Crossroads Market is already arguing about prices.',
              'Sella Brasshand needs beacon oil delivered to Dawnspire. The cart will love the coast road.'
            ], completeQuest);
          }
        }
      }
    });
    refs.coins.forEach(function (c) {
      if (c.taken) return;
      c.group.position.y = Math.max(EV.groundH(c.x, c.z), 0.4) + 1.7 + Math.sin(time * 2.7 + c.phase) * 0.3;
      c.coin.rotation.z += dt * 3;
      if (state.mode === 'play' && Math.hypot(state.x - c.x, state.z - c.z) < 4) {
        c.taken = true; c.group.visible = false; state.coins += 12;
        EV.Audio.coin(); EV.HUD.toast('+12 vale coins');
      }
    });
    refs.braziers.forEach(function (b, i) {
      if (!b.lit) return;
      b.flame.scale.set(1 + Math.sin(time * 11 + i * 2) * 0.16, 1 + Math.sin(time * 13 + i) * 0.24, 1);
      b.flame.rotation.y += dt * 3;
    });
    // Quest marker and route chevrons.
    if (refs.marker.visible) {
      refs.marker.userData.diamond.rotation.y += dt * 2.4;
      refs.marker.userData.diamond.position.y = 8.5 + Math.sin(time * 2.3) * 0.8;
      refs.marker.userData.ring.scale.setScalar(1 + Math.sin(time * 3.2) * 0.1);
      refs.marker.userData.pillar.material.opacity = 0.15 + Math.sin(time * 2) * 0.05;
    }
    updateChevrons(time);
    EV.updateSixVillagers(actors, state, dt, time);
  }
  function updateChevrons(time) {
    const pts = state.routePts;
    if (!pts || pts.length < 2 || state.mode === 'title') {
      refs.chevrons.forEach(function (c) { c.visible = false; });
      return;
    }
    // Walk the route polyline and drop a chevron every 13 metres.
    const placed = [];
    let carry = 5;
    for (let i = 0; i < pts.length - 1 && placed.length < refs.chevrons.length; i++) {
      const a = pts[i], b = pts[i + 1];
      const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let d = carry;
      while (d < segLen && placed.length < refs.chevrons.length) {
        const t = d / segLen;
        placed.push({ x: EV.lerp(a[0], b[0], t), z: EV.lerp(a[1], b[1], t), heading: Math.atan2(b[0] - a[0], b[1] - a[1]) });
        d += 11;
      }
      carry = d - segLen;
    }
    refs.chevrons.forEach(function (c, i) {
      if (i >= placed.length) { c.visible = false; return; }
      const p = placed[i];
      c.visible = true;
      c.position.set(p.x, EV.groundH(p.x, p.z) + (shotMode ? 2.1 : 1.3) + Math.sin(time * 3.4 - i * 0.65) * 0.28, p.z);
      c.rotation.order = 'YXZ'; c.rotation.set(-0.12, p.heading, 0);
      const s = (shotMode === 'vista' ? 1.45 : shotMode ? 1.12 : 0.94) + Math.sin(time * 3.4 - i * 0.65) * 0.13;
      c.scale.set(s, s, s);
    });
  }
  function updateEnemies(dt, time) {
    actors.wisps.forEach(function (w) {
      if (w.dead) return;
      w.hitCooldown = Math.max(0, w.hitCooldown - dt);
      w.attackCooldown = Math.max(0, w.attackCooldown - dt);
      const dx = state.x - w.group.position.x, dz = state.z - w.group.position.z;
      const dist = Math.hypot(dx, dz);
      const aggro = state.mode === 'play' && dist < (w.elite ? 62 : 46);
      let mx = w.vx, mz = w.vz;
      w.vx *= Math.pow(0.02, dt); w.vz *= Math.pow(0.02, dt);
      if (aggro && dist > 4.6) {
        const sp = w.elite ? 8.6 : 7.2;
        mx += dx / dist * sp; mz += dz / dist * sp;
      } else if (!aggro) {
        const hx = w.homeX + Math.sin(time * 0.35 + w.phase) * 9 - w.group.position.x;
        const hz = w.homeZ + Math.cos(time * 0.29 + w.phase) * 9 - w.group.position.z;
        const hd = Math.hypot(hx, hz) || 1;
        mx += hx / hd * 2.2; mz += hz / hd * 2.2;
      }
      w.group.position.x += mx * dt; w.group.position.z += mz * dt;
      w.group.position.y = EV.groundH(w.group.position.x, w.group.position.z) + 0.7 + Math.sin(time * 2.6 + w.phase) * 0.55;
      if (dist > 0.1) w.group.rotation.y = Math.atan2(dx, dz);
      w.body.rotation.y += dt * 1.8;
      w.body.scale.setScalar(1 + Math.sin(time * 4.4 + w.phase) * 0.07);
      if (aggro && dist < 5.4 && w.attackCooldown <= 0 && !state.driving) {
        w.attackCooldown = 1.25;
        damagePlayer(w.elite ? 15 : 10, w.group.position.x, w.group.position.z);
      } else if (aggro && dist < 6.4 && w.attackCooldown <= 0 && state.driving) {
        w.attackCooldown = 1.4;
        state.cartSpeed *= 0.45;
        EV.HUD.toast('A wisp slams the cart! Drive through or step out and fight.');
        EV.Audio.hurt();
      }
    });
    EV.updateUmbralWardenBoss(ctx, dt, time);
  }
  function updateDiscovery() {
    if (state.mode !== 'play') return;
    for (const l of EV.DATA.landmarks) {
      if (state.discovered[l.id]) continue;
      if (Math.hypot(state.x - l.x, state.z - l.z) < l.radius) {
        state.discovered[l.id] = true;
        if (l.id !== 'village') {
          EV.HUD.banner('DISCOVERED', l.name, l.blurb);
          EV.Audio.chime();
          state.coins += 10;
        }
      }
    }
  }
  function updateInteractPrompt() {
    const prompt = EV.HUD.el('interactPrompt');
    if (state.mode !== 'play') { prompt.classList.add('hidden'); return; }
    const it = nearestInteractable();
    if (it) {
      EV.HUD.el('interactText').textContent = it.label;
      prompt.classList.remove('hidden');
    } else prompt.classList.add('hidden');
  }

  // ---------- Screenshot staging (deterministic renders for the dossier) ----------
  function stageShot() {
    if (!shotMode) return;
    state.mode = 'play';
    EV.HUD.el('menu').classList.add('hidden');
    showHud(true);
    state.discovered = { village: true, market: true, lake: true, lighthouse: true, ruins: true, shrine: true };
    if (shotMode === 'vista') {
      // Cover: hero and brass cart large in the foreground, golden chevrons
      // leading through Lantern Village toward the market and lighthouse.
      state.questIndex = 2; state.cratePicked = true; state.shards = 11; state.coins = 260; state.hp = 94;
      state.x = -156; state.z = 148; state.heading = -2.98; state.camYaw = -2.98 + Math.PI - 0.22; state.camPitch = 0.2; state.camDist = 16;
      state.dayTime = 0.705;
      cart.position.set(-163, EV.groundH(-163, 141), 141); cart.rotation.y = -2.0; state.cartHeading = -2.0;
      const mara = actors.villagers.find(function (v) { return v.data.id === 'mara'; });
      mara.group.position.set(-166, EV.groundH(-166, 124), 124); mara.group.rotation.y = 2.9;
    } else if (shotMode === 'map') {
      state.questIndex = 2; state.cratePicked = true; state.shards = 11; state.coins = 260;
      state.x = -42; state.z = 38; state.heading = 1.2; state.camYaw = 1.2 + Math.PI; state.camPitch = 0.4; state.camDist = 30;
      state.dayTime = 0.64;
      cart.position.set(-34, EV.groundH(-34, 44), 44); cart.rotation.y = 1.1; state.cartHeading = 1.1;
    } else if (shotMode === 'harbor' || shotMode === 'coast') {
      // Gullrest Harbor: Nia dialogue, codex collection, sail boats, cart and
      // the Dawnspire silhouette, proving NPC, task and boat traversal.
      state.questIndex = 3; state.questCount = 1; state.shards = 16; state.coins = 420; state.hp = 90;
      refs.braziers[0].lit = true; refs.braziers[0].flame.visible = true; refs.braziers[0].glow.visible = true;
      state.x = 280; state.z = 238; state.heading = 2.0; state.camYaw = 2.0 + Math.PI - 0.3; state.camPitch = 0.2; state.camDist = 18;
      state.dayTime = 0.665;
      cart.position.set(270, EV.groundH(270, 252), 252); cart.rotation.y = 1.45; state.cartHeading = 1.45;
      const nia = actors.villagers.find(function (v) { return v.data.id === 'nia'; });
      nia.group.position.set(287, EV.groundH(287, 245), 245); nia.group.rotation.y = -2.2;
      if (refs.boats && refs.boats[1]) { refs.boats[1].position.set(301, 0.55, 264); refs.boats[1].rotation.y = 0.7; }
      if (refs.boats && refs.boats[0]) { refs.boats[0].position.set(312, 0.55, 246); refs.boats[0].rotation.y = 1.35; }
      EV.HUD.el('minimapWrap').classList.add('hidden');
    } else if (shotMode === 'boss') {
      // Umbral Warden inside its fog wall: raised fists, red slam ring at the
      // hero's feet, cart parked at the shrine steps, dusk violet light.
      state.questIndex = 5; state.shards = 24; state.coins = 780; state.hp = 76;
      state.x = 72; state.z = -238; state.heading = -1.91; state.camYaw = -1.91 + Math.PI + 0.45; state.camPitch = 0.12; state.camDist = 27; state.camLift = 3.2;
      state.dayTime = 0.748;
      actors.boss.active = true; actors.boss.hp = 9; state.bossAnnounced = true;
      actors.boss.slamState = 'telegraph'; actors.boss.slamT = 0.72; actors.boss.slamTimer = 99;
      actors.boss.group.position.set(44, EV.groundH(72, -238) - 2.0, -248);
      actors.boss.group.scale.setScalar(1.35);
      actors.boss.group.rotation.y = 1.3;
      actors.boss.group.userData.armL.rotation.x = -2.2;
      actors.boss.group.userData.armR.rotation.x = -2.2;
      const ring = slamRings[0];
      ring.x = state.x; ring.z = state.z; ring.t = 0.5; ring.struck = false;
      ring.mesh.position.set(ring.x, EV.groundH(ring.x, ring.z) + 1.15, ring.z);
      ring.mesh.visible = true; ring.mesh.material.opacity = 1; ring.mesh.scale.set(1.05, 1.05, 1.05);
      EV.HUD.el('bossBar').classList.remove('hidden');
      EV.HUD.el('bossFill').style.width = '56%';
      cart.position.set(79, EV.groundH(79, -231), -231); cart.rotation.y = -2.6; state.cartHeading = -2.6;
    } else if (shotMode === 'title') {
      state.mode = 'title'; showHud(false);
      EV.HUD.el('menu').classList.remove('hidden');
      state.dayTime = 0.705;
    }
    state.y = EV.groundH(state.x, state.z);
    hero.position.set(state.x, state.y, state.z);
    hero.rotation.y = state.heading;
    state.cartPos = { x: cart.position.x, z: cart.position.z };
    refreshRoute(); EV.HUD.setQuest(state);
    if (shotMode === 'map') {
      state.mode = 'map';
      EV.HUD.el('bigMap').classList.remove('hidden');
      EV.HUD.drawBigMap(state);
    }
    if (shotMode === 'harbor' || shotMode === 'coast') {
      state.discovered = { village: true, farm: true, market: true, lake: true, bridge: true, harbor: true, lighthouse: true };
      openDialog('Nia Gullrest · Harbor fisher', [
        'Dawnspire is lit again, Wren. Take my sail boat around the coast, or the brass cart if the road calls louder.',
        'Mirror Lake gave me three fish and one wedding ring today. A good day, by lake standards.'
      ], null);
      EV.CodexCollection.toggleCodex(state, true);
    }
    EV.HUD.updateStatus(state);
    EV.HUD.drawMinimap(state);
    if (state.target) EV.HUD.el('questDist').textContent = '◆ ' + Math.round(Math.hypot(state.x - state.target[0], state.z - state.target[1])) + ' m · follow the gold route';
    // Snap the camera so the first rendered frame is already composed.
    updateCamera(1, 12);
    const snapDist = state.driving || state.sailing ? state.camDist + 9 : state.camDist;
    const snapX = state.x + Math.sin(state.camYaw) * Math.cos(state.camPitch) * snapDist;
    const snapZ = state.z + Math.cos(state.camYaw) * Math.cos(state.camPitch) * snapDist;
    const snapFocusY = state.y + 4.6 + (state.camLift || 0);
    camera.position.set(snapX,
      Math.max(snapFocusY + Math.sin(state.camPitch) * snapDist, EV.groundH(snapX, snapZ) + 4.5),
      snapZ);
    if (shotMode !== 'title') camera.lookAt(state.x, snapFocusY, state.z);
  }
  stageShot();
  refreshRoute();
  EV.HUD.setQuest(state);

  let last = performance.now(), hudTimer = 0, routeTimer = 0, shotFrames = 0;
  function frame(now) {
    // Screenshot staging renders a few composed frames, then idles so headless
    // captures finish fast even on software WebGL.
    if (shotMode && shotFrames >= 5) return;
    shotFrames++;
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const time = now / 1000;
    state.attackCooldown = Math.max(0, state.attackCooldown - dt);
    state.attackTimer = Math.max(0, state.attackTimer - dt);
    state.hurtCooldown = Math.max(0, state.hurtCooldown - dt);
    if (state.attackTimer <= 0) strikeArc.material.opacity = Math.max(0, strikeArc.material.opacity - dt * 5);
    if (shotMode && state.mode !== 'title' && !state.driving && !state.sailing) {
      // Deterministic cover pose: mid-stride, lantern raised toward the route.
      hero.userData.legL.rotation.x = 0.62; hero.userData.legR.rotation.x = -0.48;
      hero.userData.armL.rotation.x = -0.55;
      hero.userData.armR.rotation.x = shotMode === 'boss' ? -2.15 : -1.25;
      hero.userData.armR.rotation.z = -0.35;
      hero.userData.scarfTail.rotation.x = 0.72;
      if (shotMode === 'boss') {
        strikeArc.position.set(state.x + Math.sin(state.heading) * 3.2, state.y + 3.4, state.z + Math.cos(state.heading) * 3.2);
        strikeArc.rotation.z = -state.heading;
        strikeArc.material.opacity = 1; strikeArc.scale.setScalar(1.45);
      }
    }
    if (state.mode === 'play') {
      updatePlayer(dt);
      if (shotMode && !state.driving && !state.sailing) {
        hero.userData.legL.rotation.x = 0.62; hero.userData.legR.rotation.x = -0.48;
        hero.userData.armL.rotation.x = -0.55;
        hero.userData.armR.rotation.x = shotMode === 'boss' ? -2.15 : -1.25;
        hero.userData.armR.rotation.z = -0.35;
      }
      checkQuestProgress();
      updateDiscovery();
      state.cartPos = { x: cart.position.x, z: cart.position.z };
      routeTimer -= dt;
      if (routeTimer <= 0) { routeTimer = 0.8; refreshRoute(); }
    } else if (state.mode === 'title') {
      hero.position.y = EV.groundH(state.x, state.z) + Math.sin(time * 1.8) * 0.08;
      hero.userData.armR.rotation.x = Math.sin(time * 1.8) * 0.18 - 0.35;
    }
    updateAmbient(dt, time);
    updateEnemies(dt, time);
    updateSky(dt);
    updateCamera(dt, time);
    updateInteractPrompt();
    hudTimer -= dt;
    if (hudTimer <= 0) {
      hudTimer = 0.12;
      EV.HUD.updateStatus(state);
      if (state.mode !== 'title') EV.HUD.drawMinimap(state);
      if (state.mode === 'map') EV.HUD.drawBigMap(state);
      const q = EV.DATA.quests[state.questIndex];
      if (q && state.target) {
        const d = Math.round(Math.hypot(state.x - state.target[0], state.z - state.target[1]));
        EV.HUD.el('questDist').textContent = '◆ ' + d + ' m · follow the gold route';
      } else EV.HUD.el('questDist').textContent = '✦ free roam';
    }
    const intensity = actors.boss.active && !actors.boss.dead ? 1 : (state.mode === 'play' ? 0.25 : 0.1);
    EV.Audio.updateMusic(dt, intensity);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  window.__embervale = { state: state, refs: refs, actors: actors, scene: scene, camera: camera };
})();
