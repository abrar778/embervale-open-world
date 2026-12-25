/* Embervale main loop: input, camera, quests, driving, combat, weather and the day cycle. */
window.EV = window.EV || {};
(function () {
  'use strict';
  const params = new URLSearchParams(location.search);
  const shotMode = params.get('shot') || '';
  const canvas = document.getElementById('game');
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(shotMode ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.LinearEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87c5d6);
  scene.fog = new THREE.Fog(0xa8c8c0, 190, 760);
  const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 1800);

  const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x44543a, 0.52); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe3b3, 1.22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shotMode ? 1024 : 2048, shotMode ? 1024 : 2048);
  sun.shadow.camera.left = -150; sun.shadow.camera.right = 150;
  sun.shadow.camera.top = 150; sun.shadow.camera.bottom = -150;
  sun.shadow.camera.near = 10; sun.shadow.camera.far = 620;
  sun.shadow.bias = -0.0006;
  scene.add(sun); scene.add(sun.target);
  const moonFill = new THREE.DirectionalLight(0x8fb8ff, 0.22); moonFill.position.set(-180, 240, -120); scene.add(moonFill);

  const refs = EV.buildWorld(scene);
  const actors = EV.buildActors(scene);
  const hero = actors.hero, cart = refs.cart;

  const state = {
    mode: 'title', // title | play | pause | map | dialog | end
    x: EV.DATA.spawn.x, z: EV.DATA.spawn.z, y: 0, vy: 0, heading: EV.DATA.spawn.heading,
    hp: 100, stamina: 100, shards: 0, coins: 25,
    questIndex: 0, questCount: 0, cratePicked: false,
    driving: false, cartSpeed: 0, cartHeading: EV.DATA.cartSpawn.heading,
    camYaw: 2.25, camPitch: 0.42, camDist: 30,
    dayTime: 0.695, dayLength: 560, raining: false, rainTimer: 55,
    attackTimer: 0, attackCooldown: 0, hurtCooldown: 0, walkPhase: 0,
    discovered: {}, routePts: [], target: null, startedAt: performance.now(),
    sensitivity: 1, quality: 'high', freeRoam: false, bossAnnounced: false
  };
  state.y = EV.groundH(state.x, state.z);
  state.cartPos = { x: cart.position.x, z: cart.position.z };

  const questRoutes = [
    [[-178, 138], [-165, 126], [-158, 126]],
    [[-165, 122], [-196, 64], [-226, 8], [-252, -38]],
    [[-42, 38], [18, 72], [74, 104], [150, 92], [218, 128], [282, 150], [318, 96]],
    [[286, 140], [302, 112], [318, 96], [334, 112]],
    [[-42, 38], [8, 12], [72, -18], [112, -58], [158, -104]],
    [[72, -18], [112, -58], [118, -176], [72, -238], [28, -252], [28, -292]]
  ];
  function refreshRoute() {
    const q = EV.DATA.quests[state.questIndex];
    if (!q) { state.routePts = []; state.target = null; refs.marker.visible = false; refs.chevrons.forEach(function (c) { c.visible = false; }); return; }
    let route = questRoutes[state.questIndex].slice();
    if (state.questIndex === 2 && !state.cratePicked) route = [[state.x, state.z], [-42, 38]];
    if (state.questIndex === 3) {
      const next = refs.braziers.find(function (b) { return !b.lit; });
      if (next) route = [[state.x, state.z], [next.x, next.z]];
    }
    // Start the drawn route at the point nearest the player so it never doubles back.
    let nearestI = 0, nearestD = 1e18;
    route.forEach(function (p, i) {
      const d = Math.hypot(p[0] - state.x, p[1] - state.z);
      if (d < nearestD) { nearestD = d; nearestI = i; }
    });
    state.routePts = [[state.x, state.z]].concat(route.slice(nearestI));
    state.target = route[route.length - 1];
    refs.marker.visible = true;
    refs.marker.position.set(state.target[0], EV.groundH(state.target[0], state.target[1]), state.target[1]);
  }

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

  const keys = {};
  let dragging = false, lastMouseX = 0, lastMouseY = 0, mouseMoved = 0;
  addEventListener('keydown', function (e) {
    keys[e.code] = true;
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'KeyM') toggleMap();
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
    const q = EV.DATA.quests[state.questIndex];
    EV.HUD.el('pauseQuest').textContent = q ? ('Current quest · ' + q.title) : 'The vale is saved. Free roam.';
  }
  function toggleMap() {
    if (state.mode === 'play') {
      state.mode = 'map';
      EV.HUD.el('bigMap').classList.remove('hidden');
      EV.HUD.drawBigMap(state);
    } else if (state.mode === 'map') {
      state.mode = 'play';
      EV.HUD.el('bigMap').classList.add('hidden');
    }
  }
  document.getElementById('playBtn').addEventListener('click', startGame);
  document.getElementById('howBtn').addEventListener('click', function () {
    EV.HUD.el('titleCard').classList.add('hidden'); EV.HUD.el('howCard').classList.remove('hidden');
  });
  document.getElementById('settingsBtn').addEventListener('click', function () {
    EV.HUD.el('titleCard').classList.add('hidden'); EV.HUD.el('settingsCard').classList.remove('hidden');
  });
  document.querySelectorAll('.backBtn').forEach(function (b) {
    b.addEventListener('click', function () {
      EV.HUD.el('howCard').classList.add('hidden'); EV.HUD.el('settingsCard').classList.add('hidden');
      EV.HUD.el('titleCard').classList.remove('hidden');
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
  let dialogLines = [], dialogIndex = 0, dialogDone = null, dialogName = '';
  function openDialog(name, lines, done) {
    dialogName = name; dialogLines = lines.slice(); dialogIndex = 0; dialogDone = done || null;
    state.mode = 'dialog';
    EV.HUD.el('dialogName').textContent = name;
    EV.HUD.el('dialogText').textContent = dialogLines[0];
    EV.HUD.el('dialog').classList.remove('hidden');
    EV.HUD.el('interactPrompt').classList.add('hidden');
  }
  function advanceDialog() {
    dialogIndex++;
    EV.Audio.tone(660, 0.12, 'triangle', 0.05);
    if (dialogIndex >= dialogLines.length) {
      EV.HUD.el('dialog').classList.add('hidden');
      state.mode = 'play';
      const done = dialogDone; dialogDone = null;
      if (done) done();
    } else {
      EV.HUD.el('dialogText').textContent = dialogLines[dialogIndex];
    }
  }
  function completeQuest() {
    const q = EV.DATA.quests[state.questIndex];
    if (!q) return;
    state.coins += q.reward;
    state.hp = Math.min(100, state.hp + 22);
    EV.Audio.quest();
    EV.HUD.toast('Quest complete · ' + q.title + '  +' + q.reward + ' coins');
    state.questIndex++; state.questCount = 0;
    const next = EV.DATA.quests[state.questIndex];
    if (next) EV.HUD.banner('CHAPTER ' + (state.questIndex + 1), next.title, next.text);
    EV.HUD.setQuest(state); refreshRoute();
  }
  function nearestInteractable() {
    if (state.driving) return { kind: 'exitCart', label: 'Step out of the brass cart', dist: 0 };
    let best = null;
    function consider(kind, label, x, z, range, ref) {
      const d = Math.hypot(state.x - x, state.z - z);
      if (d < range && (!best || d < best.dist)) best = { kind: kind, label: label, dist: d, ref: ref };
    }
    actors.villagers.forEach(function (v) { consider('talk', 'Talk to ' + v.data.name, v.group.position.x, v.group.position.z, 8.5, v); });
    consider('enterCart', 'Drive the brass cart', cart.position.x, cart.position.z, 9, cart);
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

  // ---------- Combat ----------
  function damagePlayer(amount, fromX, fromZ) {
    if (state.hurtCooldown > 0 || state.mode !== 'play') return;
    state.hurtCooldown = 0.65;
    state.hp -= amount;
    EV.Audio.hurt();
    EV.HUD.el('hurtFlash').style.opacity = 1;
    setTimeout(function () { EV.HUD.el('hurtFlash').style.opacity = 0; }, 150);
    if (fromX !== undefined) {
      const dx = state.x - fromX, dz = state.z - fromZ, len = Math.hypot(dx, dz) || 1;
      state.x += dx / len * 3.2; state.z += dz / len * 3.2;
    }
    if (state.hp <= 0) {
      state.hp = 100; state.coins = Math.max(0, state.coins - 20);
      state.driving = false; state.cartSpeed = 0;
      state.x = EV.DATA.spawn.x; state.z = EV.DATA.spawn.z; state.y = EV.groundH(state.x, state.z);
      EV.HUD.banner('THE LANTERN RELIGHTS YOU', 'Lantern Village', 'Elder Mara drags you home. Minus 20 coins, plus one stern look.');
      refreshRoute();
    }
  }
  function attack() {
    if (state.mode !== 'play' || state.driving || state.attackCooldown > 0) return;
    state.attackCooldown = 0.42; state.attackTimer = 0.28;
    EV.Audio.swing();
    const fx = Math.sin(state.heading), fz = Math.cos(state.heading);
    strikeArc.position.set(state.x + fx * 2.6, state.y + 2.7, state.z + fz * 2.6);
    strikeArc.rotation.z = -state.heading;
    strikeArc.material.opacity = 0.95;
    const reach = 8.5 + Math.min(3, state.shards * 0.08);
    const power = 1 + Math.floor(state.shards / 8);
    actors.wisps.forEach(function (w) {
      if (w.dead || w.hitCooldown > 0) return;
      const dx = w.group.position.x - state.x, dz = w.group.position.z - state.z;
      const d = Math.hypot(dx, dz);
      const facing = d < 2.5 || (dx * fx + dz * fz) / (d || 1) > 0.25;
      if (d < reach && facing) {
        w.hp -= power; w.hitCooldown = 0.45;
        w.vx += dx / (d || 1) * 13; w.vz += dz / (d || 1) * 13;
        EV.Audio.hit();
        if (w.hp <= 0) killWisp(w);
        else EV.HUD.toast('Wisp struck · ' + Math.max(0, w.hp) + ' HP left');
      }
    });
    const boss = actors.boss;
    if (boss.active && !boss.dead && boss.hitCooldown <= 0) {
      const dx = boss.group.position.x - state.x, dz = boss.group.position.z - state.z;
      const d = Math.hypot(dx, dz);
      if (d < 17.5 && (dx * fx + dz * fz) / (d || 1) > 0.05) {
        boss.hp -= power; boss.hitCooldown = 0.5;
        EV.Audio.hit();
        EV.HUD.el('bossFill').style.width = Math.max(0, boss.hp / boss.maxHp * 100) + '%';
        EV.HUD.toast('The violet core cracks · Warden ' + Math.max(0, boss.hp) + ' / ' + boss.maxHp);
        if (boss.hp <= 0) killBoss();
      }
    }
  }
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
    if (state.driving) {
      const throttle = fwdIn;
      const maxSpeed = throttle >= 0 ? 34 : -13;
      state.cartSpeed += (throttle * 17 - state.cartSpeed * 0.55) * dt;
      state.cartSpeed = EV.clamp(state.cartSpeed, -14, 36);
      if (Math.abs(state.cartSpeed) > 0.4) {
        state.cartHeading -= sideIn * dt * 1.15 * Math.sign(state.cartSpeed) * Math.min(1, Math.abs(state.cartSpeed) / 13);
      }
      if (keys.Space) state.cartSpeed *= Math.pow(0.12, dt);
      let nx = cart.position.x + Math.sin(state.cartHeading) * state.cartSpeed * dt;
      let nz = cart.position.z + Math.cos(state.cartHeading) * state.cartSpeed * dt;
      const ground = EV.groundH(nx, nz);
      if (ground < 0.55) { state.cartSpeed *= -0.25; nx = cart.position.x; nz = cart.position.z; EV.HUD.toast('The cart refuses to become a boat.'); }
      const resolved = resolveColliders(nx, nz, 2.6);
      cart.position.x = resolved[0]; cart.position.z = resolved[1];
      const targetY = EV.groundH(cart.position.x, cart.position.z);
      cart.position.y = EV.lerp(cart.position.y, targetY, Math.min(1, dt * 9));
      const aheadY = EV.groundH(cart.position.x + Math.sin(state.cartHeading) * 5, cart.position.z + Math.cos(state.cartHeading) * 5);
      cart.rotation.set(EV.clamp((cart.position.y - aheadY) * 0.055, -0.32, 0.32), state.cartHeading, EV.clamp(-sideIn * Math.abs(state.cartSpeed) * 0.0035, -0.12, 0.12));
      cart.userData.wheels.forEach(function (w) { w.rotation.x += state.cartSpeed * dt / 1.15; });
      state.x = cart.position.x; state.z = cart.position.z; state.y = cart.position.y;
      state.heading = state.cartHeading;
      hero.position.set(cart.position.x - Math.sin(state.cartHeading) * 1.45, cart.position.y + 2.55, cart.position.z - Math.cos(state.cartHeading) * 1.45);
      hero.rotation.y = state.cartHeading;
      hero.userData.legL.rotation.x = -1.25; hero.userData.legR.rotation.x = -1.25;
      hero.userData.armL.rotation.x = -0.85; hero.userData.armR.rotation.x = -0.85;
      state.stamina = Math.min(100, state.stamina + dt * 9);
      EV.Audio.setEngine(state.cartSpeed / 36, true);
      state.walkPhase += Math.abs(state.cartSpeed) * dt * 0.4;
      return;
    }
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
    let focusX = state.x, focusY = state.y + 4.6, focusZ = state.z;
    if (state.mode === 'title') {
      const a = time * 0.045 + 2.5;
      focusX = -158; focusY = EV.groundH(-158, 122) + 7; focusZ = 118;
      camera.position.set(focusX + Math.sin(a) * 74, focusY + 25 + Math.sin(time * 0.16) * 4, focusZ + Math.cos(a) * 74);
      camera.lookAt(focusX + 18, focusY - 2, focusZ - 24);
      return;
    }
    if (state.driving) focusY = state.y + 5.4;
    const dist = state.driving ? state.camDist + 9 : state.camDist;
    const cx = focusX + Math.sin(state.camYaw) * Math.cos(state.camPitch) * dist;
    const cz = focusZ + Math.cos(state.camYaw) * Math.cos(state.camPitch) * dist;
    let cy = focusY + Math.sin(state.camPitch) * dist;
    cy = Math.max(cy, EV.groundH(cx, cz) + 3.2);
    const ease = state.mode === 'play' ? Math.min(1, dt * 7.5) : 1;
    camera.position.x = EV.lerp(camera.position.x, cx, ease);
    camera.position.y = EV.lerp(camera.position.y, cy, ease);
    camera.position.z = EV.lerp(camera.position.z, cz, ease);
    camera.lookAt(focusX, focusY, focusZ);
    sun.position.set(state.x + Math.sin(state.dayTime * Math.PI * 2 - Math.PI / 2) * 330, 250, state.z + 150);
    sun.target.position.set(state.x, state.y, state.z);
  }
  function updateSky(dt) {
    if (!shotMode) state.dayTime = (state.dayTime + dt / state.dayLength) % 1;
    const sunAngle = (state.dayTime - 0.25) * Math.PI * 2;
    const daylight = EV.clamp(Math.sin(sunAngle) * 1.7 + 0.32, 0.08, 1);
    const dusk = Math.pow(1 - Math.abs(Math.sin(sunAngle)), 3);
    const sky = new THREE.Color(0x101d33).lerp(new THREE.Color(0x87c5d6), daylight);
    sky.lerp(new THREE.Color(0xff9e64), dusk * 0.48);
    if (state.raining) sky.lerp(new THREE.Color(0x5d7482), 0.55);
    scene.background.copy(sky);
    scene.fog.color.copy(sky).lerp(new THREE.Color(0xd8e8dd), 0.28);
    scene.fog.near = state.raining ? 110 : 195;
    scene.fog.far = state.raining ? 470 : 780;
    sun.intensity = 0.14 + daylight * 1.12;
    sun.color.setHex(0xffe3b3).lerp(new THREE.Color(0xff8c42), dusk * 0.75);
    hemi.intensity = 0.26 + daylight * 0.34;
    moonFill.intensity = 0.3 - daylight * 0.16;
    hero.userData.light.intensity = 0.75 + (1 - daylight) * 1.5;
    refs.fireflies.material.opacity = 0.25 + (1 - daylight) * 0.75;
    refs.water.position.y = 0.22 + Math.sin(performance.now() / 1400) * 0.055;
    refs.water.material.color.setHex(0x1b7f8e).lerp(new THREE.Color(0xff9e64), dusk * 0.22);
  }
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
    // Villagers wander their home patch and face the hero when close.
    actors.villagers.forEach(function (v) {
      v.marker.rotation.y += dt * 2.6;
      const dx = state.x - v.group.position.x, dz = state.z - v.group.position.z;
      const distHero = Math.hypot(dx, dz);
      if (state.mode === 'play' && distHero < 13) {
        v.group.rotation.y = Math.atan2(dx, dz);
        v.armR.rotation.x = Math.sin(time * 3 + v.phase) * 0.25 - 0.4;
        return;
      }
      v.wait -= dt;
      const tx = v.tx - v.group.position.x, tz = v.tz - v.group.position.z, td = Math.hypot(tx, tz);
      if (td < 1.6 || v.wait < -14) {
        v.tx = v.homeX + (Math.random() - 0.5) * 34;
        v.tz = v.homeZ + (Math.random() - 0.5) * 34;
        v.wait = 2.5 + Math.random() * 5;
      } else if (v.wait <= 0) {
        const sp = 2.5 * dt;
        v.group.position.x += tx / td * sp; v.group.position.z += tz / td * sp;
        v.group.rotation.y = Math.atan2(tx, tz);
        v.armL.rotation.x = Math.sin(time * 6 + v.phase) * 0.55;
        v.armR.rotation.x = -Math.sin(time * 6 + v.phase) * 0.55;
      }
      v.group.position.y = EV.groundH(v.group.position.x, v.group.position.z) + Math.abs(Math.sin(time * 6 + v.phase)) * 0.08;
    });
    actors.goats.forEach(function (goat) {
      goat.wait -= dt;
      const tx = goat.tx - goat.group.position.x, tz = goat.tz - goat.group.position.z, td = Math.hypot(tx, tz);
      if (td < 1.4 || goat.wait < -12) {
        goat.tx = goat.homeX + (Math.random() - 0.5) * 48;
        goat.tz = goat.homeZ + (Math.random() - 0.5) * 48;
        goat.wait = 2 + Math.random() * 6;
      } else if (goat.wait <= 0) {
        goat.group.position.x += tx / td * 3.1 * dt;
        goat.group.position.z += tz / td * 3.1 * dt;
        goat.group.rotation.y = Math.atan2(tx, tz) - Math.PI / 2;
      }
      goat.group.position.y = EV.groundH(goat.group.position.x, goat.group.position.z) + Math.abs(Math.sin(time * 7 + goat.phase)) * 0.1;
      goat.group.rotation.z = Math.sin(time * 2 + goat.phase) * 0.03;
    });
    // Weather.
    if (state.rainAllowed && !shotMode) {
      state.rainTimer -= dt;
      if (state.rainTimer <= 0) {
        state.raining = !state.raining;
        state.rainTimer = state.raining ? 38 : 85;
        rain.visible = state.raining;
        if (state.raining && state.mode === 'play') EV.HUD.toast('A rain shower rolls over the vale.');
      }
    }
    if (rain.visible) {
      rain.position.set(camera.position.x, camera.position.y - 18, camera.position.z);
      const pos = rain.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - dt * 46;
        if (y < 0) y = 70;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }
  }
  function updateChevrons(time) {
    const pts = state.routePts;
    if (!pts || pts.length < 2 || state.mode === 'title') {
      refs.chevrons.forEach(function (c) { c.visible = false; });
      return;
    }
    // Walk the route polyline and drop a chevron every 13 metres.
    const placed = [];
    let carry = 7;
    for (let i = 0; i < pts.length - 1 && placed.length < refs.chevrons.length; i++) {
      const a = pts[i], b = pts[i + 1];
      const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let d = carry;
      while (d < segLen && placed.length < refs.chevrons.length) {
        const t = d / segLen;
        placed.push({ x: EV.lerp(a[0], b[0], t), z: EV.lerp(a[1], b[1], t), heading: Math.atan2(b[0] - a[0], b[1] - a[1]) });
        d += 13;
      }
      carry = d - segLen;
    }
    refs.chevrons.forEach(function (c, i) {
      if (i >= placed.length) { c.visible = false; return; }
      const p = placed[i];
      c.visible = true;
      c.position.set(p.x, EV.groundH(p.x, p.z) + 1.35 + Math.sin(time * 3.4 - i * 0.65) * 0.32, p.z);
      c.rotation.set(Math.PI / 2, 0, -p.heading);
      const s = 0.85 + Math.sin(time * 3.4 - i * 0.65) * 0.18;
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
    const boss = actors.boss;
    if (boss.dead) {
      boss.group.rotation.x = Math.min(1.25, boss.group.rotation.x + dt * 0.55);
      boss.group.position.y -= dt * 1.1;
      return;
    }
    boss.hitCooldown = Math.max(0, boss.hitCooldown - dt);
    boss.phase += dt;
    boss.group.userData.core.rotation.y += dt * 2.2;
    boss.group.userData.core.scale.y = 1.65 + Math.sin(time * 3.4) * 0.14;
    const dx = state.x - boss.group.position.x, dz = state.z - boss.group.position.z;
    const dist = Math.hypot(dx, dz);
    if (boss.active && state.mode === 'play') {
      boss.group.rotation.y += (Math.atan2(dx, dz) - boss.group.rotation.y) * Math.min(1, dt * 1.7);
      if (dist > 19) {
        boss.group.position.x += dx / dist * 5.4 * dt;
        boss.group.position.z += dz / dist * 5.4 * dt;
      }
      boss.group.position.y = EV.groundH(boss.group.position.x, boss.group.position.z) + 5.2 + Math.abs(Math.sin(boss.phase * 1.7)) * 0.5;
      const swing = Math.sin(boss.phase * 1.7) * 0.34;
      boss.group.userData.armL.rotation.x = swing;
      boss.group.userData.armR.rotation.x = -swing;
      boss.slamTimer -= dt;
      if (boss.slamTimer <= 0 && boss.slamState === 'idle') {
        boss.slamState = 'telegraph'; boss.slamT = 0;
        const ring = slamRings.find(function (r) { return r.t < 0; }) || slamRings[0];
        ring.x = state.x; ring.z = state.z; ring.t = 0;
        ring.mesh.position.set(ring.x, EV.groundH(ring.x, ring.z) + 0.45, ring.z);
        ring.mesh.visible = true;
        EV.Audio.tone(82, 0.7, 'sawtooth', 0.12, 0, 55);
        EV.HUD.toast('The Warden raises both fists — move out of the red ring!');
      }
      if (dist < 13.5 && boss.hitCooldown <= 0) {
        boss.hitCooldown = 1.1;
        damagePlayer(13, boss.group.position.x, boss.group.position.z);
      }
    } else {
      boss.group.userData.armL.rotation.x = Math.sin(time * 0.8) * 0.08;
      boss.group.userData.armR.rotation.x = -Math.sin(time * 0.8) * 0.08;
    }
    slamRings.forEach(function (ring) {
      if (ring.t < 0) return;
      ring.t += dt;
      if (ring.t < 1.15) {
        ring.mesh.material.opacity = 0.28 + Math.sin(time * 16) * 0.18;
        const s = 0.55 + ring.t / 1.15 * 0.45;
        ring.mesh.scale.set(s, s, s);
      } else if (ring.t < 1.45) {
        ring.mesh.material.opacity = 0.95;
        ring.mesh.scale.set(1.35, 1.35, 1.35);
        if (!ring.struck) {
          ring.struck = true;
          EV.Audio.tone(58, 0.9, 'sawtooth', 0.2, 0, 34);
          boss.group.userData.armL.rotation.x = -1.9; boss.group.userData.armR.rotation.x = -1.9;
          if (Math.hypot(state.x - ring.x, state.z - ring.z) < 11.5 && !state.driving) damagePlayer(24, ring.x, ring.z);
          else if (Math.hypot(state.x - ring.x, state.z - ring.z) < 11.5 && state.driving) {
            state.cartSpeed = 0; EV.HUD.toast('The slam stops the cart dead. Step out and fight!');
          } else EV.HUD.toast('The slam shatters empty stone. Strike now!');
        }
      } else {
        ring.t = -1; ring.struck = false; ring.mesh.visible = false; ring.mesh.material.opacity = 0;
        boss.slamState = 'idle'; boss.slamTimer = boss.hp <= 8 ? 3.1 : 4.4;
      }
    });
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
      state.questIndex = 1; state.questCount = 2; state.shards = 7; state.coins = 145; state.hp = 92;
      state.x = -226; state.z = 152; state.heading = 1.99; state.camYaw = 1.99 + Math.PI; state.camPitch = 0.3; state.camDist = 31;
      state.dayTime = 0.66;
      cart.position.set(-213, EV.groundH(-213, 163), 163); cart.rotation.y = 2.2; state.cartHeading = 2.2;
    } else if (shotMode === 'map') {
      state.questIndex = 2; state.cratePicked = true; state.shards = 11; state.coins = 260;
      state.x = -42; state.z = 38; state.heading = 1.2; state.camYaw = 1.2 + Math.PI; state.camPitch = 0.4; state.camDist = 30;
      state.dayTime = 0.62;
      cart.position.set(-34, EV.groundH(-34, 44), 44); cart.rotation.y = 1.1; state.cartHeading = 1.1;
    } else if (shotMode === 'coast') {
      state.questIndex = 3; state.questCount = 1; state.shards = 16; state.coins = 420; state.hp = 88;
      refs.braziers[0].lit = true; refs.braziers[0].flame.visible = true; refs.braziers[0].glow.visible = true;
      state.driving = true; state.cartSpeed = 12;
      cart.position.set(278, EV.groundH(278, 142), 142); state.cartHeading = 2.55; cart.rotation.y = 2.55;
      state.x = 278; state.z = 142; state.heading = 2.55; state.camYaw = 2.55 + Math.PI - 0.55; state.camPitch = 0.3; state.camDist = 30;
      state.dayTime = 0.70;
    } else if (shotMode === 'boss') {
      state.questIndex = 5; state.shards = 24; state.coins = 780; state.hp = 76;
      state.x = 66; state.z = -286; state.heading = -1.42; state.camYaw = -1.42 + Math.PI; state.camPitch = 0.22; state.camDist = 37;
      state.dayTime = 0.755;
      actors.boss.active = true; actors.boss.hp = 9; state.bossAnnounced = true;
      actors.boss.group.position.set(30, EV.groundH(30, -292) + 5.2, -292);
      actors.boss.group.rotation.y = 1.42;
      EV.HUD.el('bossBar').classList.remove('hidden');
      EV.HUD.el('bossFill').style.width = '56%';
      cart.position.set(44, EV.groundH(44, -244), -244); cart.rotation.y = 3.4; state.cartHeading = 3.4;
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
    EV.HUD.updateStatus(state);
    EV.HUD.drawMinimap(state);
    if (state.target) EV.HUD.el('questDist').textContent = '◆ ' + Math.round(Math.hypot(state.x - state.target[0], state.z - state.target[1])) + ' m · follow the gold route';
    // Snap the camera so the first rendered frame is already composed.
    updateCamera(1, 12);
    camera.position.set(
      state.x + Math.sin(state.camYaw) * Math.cos(state.camPitch) * (state.driving ? state.camDist + 9 : state.camDist),
      state.y + 4.6 + Math.sin(state.camPitch) * state.camDist,
      state.z + Math.cos(state.camYaw) * Math.cos(state.camPitch) * (state.driving ? state.camDist + 9 : state.camDist));
    if (shotMode !== 'title') camera.lookAt(state.x, state.y + 4.6, state.z);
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
    if (state.mode === 'play') {
      updatePlayer(dt);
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
