/* Embervale combat: lantern strike arc against 8 shadow wisps and the
   Umbral Warden's violet core, hit flash, floating damage numbers, knockback,
   screen shake and hurt feedback. Ember shards raise strike power. */
window.EV = window.EV || {};

EV.spawnDamageNumber = function (text, color) {
  const el = document.createElement('div');
  el.className = 'damageNumber';
  el.textContent = text;
  el.style.color = color || '#ffd166';
  el.style.left = (46 + Math.random() * 9) + '%';
  el.style.top = (38 + Math.random() * 8) + '%';
  document.body.appendChild(el);
  setTimeout(function () { el.classList.add('rise'); }, 16);
  setTimeout(function () { el.remove(); }, 950);
};

EV.damageLanternkeeper = function (ctx, amount, fromX, fromZ) {
  const state = ctx.state;
  if (state.hurtCooldown > 0 || state.mode !== 'play') return;
  state.hurtCooldown = 0.65;
  state.hp -= amount;
  state.shake = Math.min(1, (state.shake || 0) + 0.55);
  EV.Audio.hurt();
  EV.HUD.el('hurtFlash').style.opacity = 1;
  setTimeout(function () { EV.HUD.el('hurtFlash').style.opacity = 0; }, 150);
  EV.spawnDamageNumber('-' + amount, '#ff7b7b');
  if (fromX !== undefined) {
    const dx = state.x - fromX, dz = state.z - fromZ, len = Math.hypot(dx, dz) || 1;
    state.x += dx / len * 3.2; state.z += dz / len * 3.2;
  }
  if (state.hp <= 0) {
    state.hp = 100; state.coins = Math.max(0, state.coins - 20);
    state.driving = false; state.sailing = false; state.cartSpeed = 0;
    state.x = EV.DATA.spawn.x; state.z = EV.DATA.spawn.z; state.y = EV.groundH(state.x, state.z);
    EV.HUD.banner('THE LANTERN RELIGHTS YOU', 'Lantern Village', 'Elder Mara drags you home. Minus 20 coins, plus one stern look.');
    ctx.refreshRoute();
  }
};

EV.lanternStrikeAttack = function (ctx) {
  const state = ctx.state, actors = ctx.actors;
  if (state.mode !== 'play' || state.driving || state.sailing || state.attackCooldown > 0) return;
  state.attackCooldown = 0.42; state.attackTimer = 0.28;
  EV.Audio.swing();
  const fx = Math.sin(state.heading), fz = Math.cos(state.heading);
  ctx.strikeArc.position.set(state.x + fx * 2.6, state.y + 2.7, state.z + fz * 2.6);
  ctx.strikeArc.rotation.z = -state.heading;
  ctx.strikeArc.material.opacity = 0.95;
  const reach = 8.5 + Math.min(3, state.shards * 0.08);
  const power = 1 + Math.floor(state.shards / 8);
  let landed = false;
  actors.wisps.forEach(function (w) {
    if (w.dead || w.hitCooldown > 0) return;
    const dx = w.group.position.x - state.x, dz = w.group.position.z - state.z;
    const d = Math.hypot(dx, dz);
    const facing = d < 2.5 || (dx * fx + dz * fz) / (d || 1) > 0.25;
    if (d < reach && facing) {
      landed = true;
      w.hp -= power; w.hitCooldown = 0.45;
      w.vx += dx / (d || 1) * 13; w.vz += dz / (d || 1) * 13;
      w.body.material.emissiveIntensity = 3.2;
      setTimeout(function () { w.body.material.emissiveIntensity = w.elite ? 1.15 : 1.15; }, 130);
      EV.Audio.hit();
      EV.spawnDamageNumber('-' + power, '#ffe29a');
      if (w.hp <= 0) ctx.killWisp(w);
      else EV.HUD.toast('Wisp struck · ' + Math.max(0, w.hp) + ' HP left');
    }
  });
  const boss = actors.boss;
  if (boss.active && !boss.dead && boss.hitCooldown <= 0) {
    const dx = boss.group.position.x - state.x, dz = boss.group.position.z - state.z;
    const d = Math.hypot(dx, dz);
    if (d < 19.5 && (dx * fx + dz * fz) / (d || 1) > 0.05) {
      landed = true;
      boss.hp -= power; boss.hitCooldown = 0.5;
      state.shake = Math.min(1, (state.shake || 0) + 0.3);
      EV.Audio.hit();
      EV.spawnDamageNumber('CORE -' + power, '#e0aaff');
      EV.HUD.el('bossFill').style.width = Math.max(0, boss.hp / boss.maxHp * 100) + '%';
      EV.HUD.toast('The violet core cracks · Warden ' + Math.max(0, boss.hp) + ' / ' + boss.maxHp);
      if (boss.hp <= 0) ctx.killBoss();
    }
  }
  if (landed) state.shake = Math.min(1, (state.shake || 0) + 0.16);
};
