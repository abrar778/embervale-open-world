/* Embervale HUD: quest tracker, compass, minimap, full vale map, dialogs and banners. */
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
  EV.HUD.el('shardCount').textContent = '◆ ' + state.shards + ' ember shards';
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
  sea.addColorStop(0, '#2a9db8'); sea.addColorStop(0.62, '#177e96'); sea.addColorStop(1, '#0d4a63');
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
  land.addColorStop(0, '#8fce6e'); land.addColorStop(0.55, '#5da85c'); land.addColorStop(0.82, '#7a8a5f'); land.addColorStop(1, '#e8eef2');
  ctx.fillStyle = land; ctx.fill();
  ctx.lineWidth = detailed ? 5 : 3; ctx.strokeStyle = '#e6cf9a'; ctx.stroke();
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
  ctx.fillStyle = '#39b6cc'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#e6cf9a'; ctx.stroke();
  // Forest stipple.
  ctx.fillStyle = 'rgba(27,80,50,0.5)';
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
    ctx.lineWidth = detailed ? 7 : 3.5; ctx.strokeStyle = 'rgba(122,84,45,0.85)'; ctx.stroke();
    ctx.lineWidth = detailed ? 4.5 : 2.2; ctx.strokeStyle = '#d9b878'; ctx.stroke();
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
    ctx.lineWidth = detailed ? 6 : 3.6; ctx.strokeStyle = '#ffd166';
    ctx.shadowColor = '#ffb347'; ctx.shadowBlur = detailed ? 13 : 7;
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
    ctx.beginPath(); ctx.arc(p[0], p[1], detailed ? 15 : 8.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(9,31,40,0.88)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#ffd98e'; ctx.stroke();
    ctx.font = (detailed ? 17 : 11) + 'px Arial'; ctx.fillStyle = '#ffe9bd';
    ctx.fillText(l.icon, p[0], p[1] + 0.5);
    if (detailed) {
      ctx.font = '800 14px Arial';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(6,24,32,0.85)';
      const ly = p[1] + (l.id === 'shrine' ? -27 : 27);
      ctx.strokeText(l.name, p[0], ly); ctx.fillStyle = '#fff8e7'; ctx.fillText(l.name, p[0], ly);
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
  // North mark.
  ctx.font = '800 ' + (detailed ? 19 : 13) + 'px Arial'; ctx.fillStyle = '#fff3d6';
  ctx.fillText('N ▲', w - (detailed ? 42 : 25), detailed ? 28 : 18);
};
EV.HUD.drawMinimap = function (state) {
  const canvas = EV.HUD.el('minimap'), ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.beginPath(); ctx.arc(104, 104, 102, 0, Math.PI * 2); ctx.clip();
  EV.HUD.drawMapBase(ctx, canvas.width, canvas.height, false);
  EV.HUD.drawRouteAndActors(ctx, canvas.width, canvas.height, state, false);
  ctx.restore();
};
EV.HUD.drawBigMap = function (state) {
  const canvas = EV.HUD.el('bigMapCanvas'), ctx = canvas.getContext('2d');
  EV.HUD.drawMapBase(ctx, canvas.width, canvas.height, true);
  EV.HUD.drawRouteAndActors(ctx, canvas.width, canvas.height, state, true);
  ctx.font = 'italic 700 22px Georgia'; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,248,231,0.92)';
  ctx.fillText('Embervale', 28, 42);
  ctx.font = '13px Arial'; ctx.fillStyle = 'rgba(255,248,231,0.8)';
  ctx.fillText('the Ninth Vale · surveyed by Pip, mostly accurately', 28, 64);
};
