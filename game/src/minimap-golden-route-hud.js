/* Embervale HUD: 6-quest tracker, compass, minimap with golden route, full 9-landmark vale map, discovery banners and toasts. */
window.EV = window.EV || {};
EV.HUD = {};
EV.HUD.el = function (id) { return document.getElementById(id); };
EV.HUD.toastTimer = 0;
EV.HUD.bannerTimer = 0;

EV.HUD.toast = function (text, ms) {
  const t = EV.HUD.el('toast');
  t.textContent = text; t.classList.remove('hidden');
  clearTimeout(EV.HUD.toastTimer);
  EV.HUD.toastTimer = setTimeout(function () { t.classList.add('hidden'); }, ms || 3200);
};
EV.HUD.banner = function (kicker, title, sub) {
  EV.HUD.el('bannerKicker').textContent = kicker;
  EV.HUD.el('bannerTitle').textContent = title;
  EV.HUD.el('bannerSub').textContent = sub || '';
  const b = EV.HUD.el('banner');
  b.classList.remove('hidden');
  clearTimeout(EV.HUD.bannerTimer);
  EV.HUD.bannerTimer = setTimeout(function () { b.classList.add('hidden'); }, 4200);
};
EV.HUD.setQuest = function (state) {
  const q = EV.DATA.quests[state.questIndex];
  if (!q) {
    EV.HUD.el('questChapter').textContent = 'COMPLETE';
    EV.HUD.el('questTitle').textContent = 'The Ninth Lantern Burns';
    EV.HUD.el('questText').textContent = 'Free roam: hunt the last ember shards and enjoy the dawn.';
    EV.HUD.el('questReward').textContent = 'Vale saved';
    EV.HUD.el('questProgress').style.width = '100%';
    return;
  }
  EV.HUD.el('questChapter').textContent = (state.questIndex + 1) + ' / 6';
  EV.HUD.el('questTitle').textContent = q.title;
  let text = q.text;
  if (q.need) text += '  (' + Math.min(state.questCount, q.need) + ' / ' + q.need + ')';
  EV.HUD.el('questText').textContent = text;
  EV.HUD.el('questReward').textContent = 'Reward · ' + q.reward + ' coins';
  const within = q.need ? state.questCount / q.need : 0.35;
  EV.HUD.el('questProgress').style.width = Math.round(((state.questIndex + within) / 6) * 100) + '%';
};
EV.HUD.updateStatus = function (state) {
  EV.HUD.el('hpFill').style.width = EV.clamp(state.hp, 0, 100) + '%';
  EV.HUD.el('hpText').textContent = Math.ceil(Math.max(0, state.hp));
  EV.HUD.el('stFill').style.width = EV.clamp(state.stamina, 0, 100) + '%';
  EV.HUD.el('shardCount').textContent = '◆ ' + state.shards + ' / 30 ember shards';
  EV.HUD.el('coinCount').textContent = '● ' + state.coins + ' vale coins';
  const near = EV.nearestLandmark(state.x, state.z);
  EV.HUD.el('placeText').textContent = near.distance < near.landmark.radius ? near.landmark.name : 'The Ninth Vale';
  const hour = Math.floor(state.dayTime * 24), minute = Math.floor((state.dayTime * 24 - hour) * 60);
  EV.HUD.el('clockText').textContent = String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0');
  // Compass tape: N E S W repeating, shifted by camera heading.
  const fx = -Math.sin(state.camYaw), fz = -Math.cos(state.camYaw);
  const bearing = ((Math.atan2(fx, -fz) * 180 / Math.PI) % 360 + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const dir = dirs[Math.round(bearing / 45) % 8];
  const tape = EV.HUD.el('compassTape');
  tape.textContent = dirs[(Math.round(bearing / 45) + 7) % 8] + '   ·   ' + dir + ' ' + Math.round(bearing) + '°   ·   ' + dirs[(Math.round(bearing / 45) + 1) % 8];
  tape.style.transform = 'translateX(-50%)';
};

EV.HUD.mapPoint = function (x, z, w, h) {
  return [ (x / 920 + 0.5) * w, (z / 920 + 0.5) * h ];
};
EV.HUD.drawMapBase = function (ctx, w, h, detailed) {
  const sea = ctx.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, Math.max(w, h) * 0.72);
  sea.addColorStop(0, '#00c2ff'); sea.addColorStop(0.55, '#0077b6'); sea.addColorStop(1, '#023e8a');
  ctx.fillStyle = sea; ctx.fillRect(0, 0, w, h);
  // Island landmass.
  ctx.beginPath();
  for (let i = 0; i <= 72; i++) {
    const a = i / 72 * Math.PI * 2;
    const r = 0.435 + Math.sin(a * 3 + 1.2) * 0.018 + Math.cos(a * 5) * 0.012;
    const px = w / 2 + Math.cos(a) * r * w, py = h / 2 + Math.sin(a) * r * h;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  const land = ctx.createLinearGradient(0, 0, 0, h);
  land.addColorStop(0, '#70e000'); land.addColorStop(0.45, '#16a34a'); land.addColorStop(0.78, '#087f5b'); land.addColorStop(1, '#e0fbfc');
  ctx.fillStyle = land; ctx.fill();
  ctx.lineWidth = detailed ? 6 : 3.5; ctx.strokeStyle = '#ffe29a'; ctx.stroke();
  // Saturated biome zones so the map reads as distinct places at a glance.
  function zone(x, z, rx, ry, color, alpha) {
    const p = EV.HUD.mapPoint(x, z, w, h);
    ctx.save(); ctx.globalAlpha = alpha; ctx.beginPath();
    ctx.ellipse(p[0], p[1], rx * w / 920, ry * h / 920, -0.25, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill(); ctx.restore();
  }
  zone(-252, -45, 150, 125, '#ffb703', 0.46);       // Amberwind golden farm
  zone(-165, 122, 105, 92, '#70e000', 0.42);        // Lantern Village meadow
  zone(28, -292, 150, 118, '#7b2cbf', 0.42);        // Crystal Shrine violet
  zone(158, -104, 112, 96, '#00c2ff', 0.34);        // Sunken Ruins teal
  zone(300, 205, 128, 112, '#ff9f43', 0.42);        // Gullrest coast
  zone(-55, -165, 190, 130, '#087f5b', 0.34);        // deep forest
  zone(105, 42, 150, 105, '#38b000', 0.36);         // central meadow
  // Painted forest triangles and flower flecks.
  const decoRng = EV.rand(424242);
  for (let i = 0; i < (detailed ? 105 : 48); i++) {
    const a = decoRng() * Math.PI * 2, r = Math.sqrt(decoRng()) * 0.39;
    const px = w / 2 + Math.cos(a) * r * w, py = h / 2 + Math.sin(a) * r * h;
    if (py > h * 0.8) continue;
    const ts = detailed ? 6.5 + decoRng() * 5 : 3.5 + decoRng() * 3;
    ctx.beginPath(); ctx.moveTo(px, py - ts); ctx.lineTo(px - ts * 0.62, py + ts * 0.72);
    ctx.lineTo(px + ts * 0.62, py + ts * 0.72); ctx.closePath();
    ctx.fillStyle = i % 7 === 0 ? '#ff8fab' : (i % 3 ? '#04703d' : '#0a9396'); ctx.fill();
  }
  ctx.fillStyle = '#ffd60a';
  for (let i = 0; i < (detailed ? 110 : 45); i++) {
    const a = decoRng() * Math.PI * 2, r = Math.sqrt(decoRng()) * 0.4;
    const px = w / 2 + Math.cos(a) * r * w, py = h / 2 + Math.sin(a) * r * h;
    if (py > h * 0.82) continue;
    ctx.beginPath(); ctx.arc(px, py, detailed ? 2.6 : 1.7, 0, Math.PI * 2); ctx.fill();
  }
  // Sea waves around the island.
  ctx.strokeStyle = 'rgba(224,255,255,0.72)'; ctx.lineWidth = detailed ? 3 : 1.8; ctx.lineCap = 'round';
  for (let i = 0; i < (detailed ? 42 : 18); i++) {
    const a = decoRng() * Math.PI * 2, r = 0.47 + decoRng() * 0.16;
    const px = w / 2 + Math.cos(a) * r * w, py = h / 2 + Math.sin(a) * r * h;
    ctx.beginPath(); ctx.arc(px, py, detailed ? 13 : 7, Math.PI * 1.08, Math.PI * 1.72); ctx.stroke();
  }
  // Southern mountains.
  ctx.fillStyle = 'rgba(245,248,250,0.92)';
  for (let i = 0; i < 15; i++) {
    const mx = w * (0.24 + i * 0.037), my = h * (0.84 + Math.sin(i * 2.1) * 0.025), s = (detailed ? 26 : 13) * (0.75 + (i % 4) * 0.16);
    ctx.beginPath(); ctx.moveTo(mx - s, my + s * 0.75); ctx.lineTo(mx, my - s); ctx.lineTo(mx + s, my + s * 0.75); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(90,95,100,0.55)';
  for (let i = 0; i < 15; i += 2) {
    const mx = w * (0.24 + i * 0.037), my = h * (0.84 + Math.sin(i * 2.1) * 0.025), s = (detailed ? 26 : 13);
    ctx.beginPath(); ctx.moveTo(mx, my - s); ctx.lineTo(mx + s * 0.55, my + s * 0.4); ctx.lineTo(mx, my + s * 0.15); ctx.closePath(); ctx.fill();
  }
  // Mirror Lake.
  const lake = EV.HUD.mapPoint(118, 152, w, h);
  ctx.beginPath(); ctx.ellipse(lake[0], lake[1], w * 0.085, h * 0.075, -0.35, 0, Math.PI * 2);
  ctx.fillStyle = '#00e5ff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#e6cf9a'; ctx.stroke();
  // Forest stipple.
  ctx.fillStyle = 'rgba(4,80,45,0.72)';
  const rng = EV.rand(1357);
  for (let i = 0; i < (detailed ? 260 : 120); i++) {
    const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 0.4;
    const px = w / 2 + Math.cos(a) * r * w, py = h / 2 + Math.sin(a) * r * h;
    if (py > h * 0.8) continue;
    ctx.beginPath(); ctx.arc(px, py, detailed ? 3.2 : 2, 0, Math.PI * 2); ctx.fill();
  }
  // Roads.
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const road of EV.DATA.roads) {
    ctx.beginPath();
    road.forEach(function (p, i) {
      const q = EV.HUD.mapPoint(p[0], p[1], w, h);
      if (i === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]);
    });
    ctx.lineWidth = detailed ? 9 : 4.5; ctx.strokeStyle = 'rgba(92,48,16,0.92)'; ctx.stroke();
    ctx.lineWidth = detailed ? 5.5 : 2.8; ctx.strokeStyle = '#ffb703'; ctx.stroke();
  }
};
EV.HUD.drawRouteAndActors = function (ctx, w, h, state, detailed) {
  // Golden quest route, dashed and glowing.
  if (state.routePts && state.routePts.length > 1) {
    ctx.save();
    ctx.beginPath();
    state.routePts.forEach(function (p, i) {
      const q = EV.HUD.mapPoint(p[0], p[1], w, h);
      if (i === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]);
    });
    ctx.setLineDash(detailed ? [13, 9] : [7, 5]);
    ctx.lineDashOffset = -performance.now() / 45;
    ctx.lineWidth = detailed ? 8.5 : 4.6; ctx.strokeStyle = '#ffd60a';
    ctx.shadowColor = '#ff8500'; ctx.shadowBlur = detailed ? 18 : 9;
    ctx.stroke(); ctx.restore();
    const target = state.routePts[state.routePts.length - 1];
    const tp = EV.HUD.mapPoint(target[0], target[1], w, h);
    const pulse = 1 + Math.sin(performance.now() / 240) * 0.22;
    ctx.beginPath(); ctx.arc(tp[0], tp[1], (detailed ? 17 : 10) * pulse, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,209,102,0.3)'; ctx.fill();
    ctx.font = '800 ' + (detailed ? 25 : 16) + 'px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff3d6'; ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 3;
    ctx.strokeText('◆', tp[0], tp[1]); ctx.fillText('◆', tp[0], tp[1]);
  }
  // Landmarks.
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const l of EV.DATA.landmarks) {
    const p = EV.HUD.mapPoint(l.x, l.z, w, h);
    ctx.beginPath(); ctx.arc(p[0], p[1], detailed ? 19 : 9.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(9,31,40,0.88)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#ffd98e'; ctx.stroke();
    ctx.font = '800 ' + (detailed ? 21 : 12) + 'px Arial'; ctx.fillStyle = '#ffe9bd';
    ctx.fillText(l.icon, p[0], p[1] + 0.5);
    if (detailed) {
      ctx.font = '900 19px Arial';
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(6,24,32,0.9)';
      const labelOffset = { shrine: [0, -33], bridge: [6, -34], market: [-6, 34], lake: [0, 34], lighthouse: [4, 34], harbor: [0, 34], village: [0, 34], farm: [0, 34], ruins: [16, -36] };
      const off = labelOffset[l.id] || [0, 33];
      ctx.strokeText(l.name, p[0] + off[0], p[1] + off[1]);
      ctx.fillStyle = '#fff8e7'; ctx.fillText(l.name, p[0] + off[0], p[1] + off[1]);
    }
  }
  // Cart and villagers.
  if (state.cartPos) {
    const cp = EV.HUD.mapPoint(state.cartPos.x, state.cartPos.z, w, h);
    ctx.font = (detailed ? 19 : 13) + 'px Arial'; ctx.fillStyle = '#ffb347';
    ctx.fillText('▣', cp[0], cp[1]);
  }
  ctx.fillStyle = '#b8f26d';
  for (const npc of EV.DATA.npcs) {
    const p = EV.HUD.mapPoint(npc.x, npc.z, w, h);
    ctx.beginPath(); ctx.arc(p[0] + (detailed ? 17 : 10), p[1] - (detailed ? 13 : 8), detailed ? 4 : 2.6, 0, Math.PI * 2); ctx.fill();
  }
  // Player arrow.
  const pp = EV.HUD.mapPoint(state.x, state.z, w, h);
  ctx.save(); ctx.translate(pp[0], pp[1]); ctx.rotate(-state.heading + Math.PI);
  const s = detailed ? 15 : 10;
  ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.68, s * 0.85); ctx.lineTo(0, s * 0.42); ctx.lineTo(-s * 0.68, s * 0.85); ctx.closePath();
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#b84a39'; ctx.lineWidth = 2.6; ctx.fill(); ctx.stroke();
  ctx.restore();
  // Compass rose.
  if (detailed) {
    const cx = w - 48, cy = 66;
    ctx.save(); ctx.translate(cx, cy);
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath(); ctx.moveTo(0, -25); ctx.lineTo(6, 0); ctx.lineTo(0, 7); ctx.lineTo(-6, 0); ctx.closePath();
      ctx.fillStyle = i % 2 ? '#00e5ff' : '#ffd60a'; ctx.fill();
    }
    ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fillStyle = '#fff3d6'; ctx.fill();
    ctx.restore();
  }
  // North mark.
  ctx.font = '900 ' + (detailed ? 20 : 13) + 'px Arial'; ctx.fillStyle = '#fff3d6';
  ctx.fillText('N ▲', w - (detailed ? 42 : 25), detailed ? 28 : 18);
};
EV.HUD.drawMinimapGoldenRoute = function (state) {
  const canvas = EV.HUD.el('minimap'), ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.beginPath(); ctx.arc(104, 104, 102, 0, Math.PI * 2); ctx.clip();
  EV.HUD.drawMapBase(ctx, canvas.width, canvas.height, false);
  EV.HUD.drawRouteAndActors(ctx, canvas.width, canvas.height, state, false);
  ctx.restore();
};
EV.HUD.drawBigMapNineLandmarks = function (state) {
  const canvas = EV.HUD.el('bigMapCanvas'), ctx = canvas.getContext('2d');
  EV.HUD.drawMapBase(ctx, canvas.width, canvas.height, true);
  EV.HUD.drawRouteAndActors(ctx, canvas.width, canvas.height, state, true);
  ctx.fillStyle = 'rgba(4,22,31,0.78)';
  ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(18, 16, 318, 58, 12); else ctx.rect(18, 16, 318, 58); ctx.fill();
  ctx.font = 'italic 700 22px Georgia'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff8e7';
  ctx.fillText('Embervale', 30, 43);
  ctx.font = '700 13px Arial'; ctx.fillStyle = '#bfefe2';
  ctx.fillText('the Ninth Vale · surveyed by Pip, mostly accurately', 30, 64);
};

EV.HUD.drawMinimap = EV.HUD.drawMinimapGoldenRoute;
EV.HUD.drawBigMap = EV.HUD.drawBigMapNineLandmarks;
