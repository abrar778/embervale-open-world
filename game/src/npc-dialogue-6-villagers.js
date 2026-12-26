/* Embervale 6 named NPCs: Elder Mara, Pip the Mapmaker, Sella Brasshand,
   Tomas Bellkeeper, Nia Gullrest and Orun the Goatherd. Dialogue box flow
   plus village wandering, hero-facing and wave animation. */
window.EV = window.EV || {};

EV.createSixNpcDialogue = function (state) {
  const dlg = { lines: [], index: 0, done: null, name: '' };
  dlg.open = function (name, lines, done) {
    dlg.name = name; dlg.lines = lines.slice(); dlg.index = 0; dlg.done = done || null;
    state.mode = 'dialog';
    EV.HUD.el('dialogName').textContent = name;
    EV.HUD.el('dialogText').textContent = dlg.lines[0];
    EV.HUD.el('dialog').classList.remove('hidden');
    EV.HUD.el('interactPrompt').classList.add('hidden');
  };
  dlg.advance = function () {
    dlg.index++;
    EV.Audio.tone(660, 0.12, 'triangle', 0.05);
    if (dlg.index >= dlg.lines.length) {
      EV.HUD.el('dialog').classList.add('hidden');
      state.mode = 'play';
      const done = dlg.done; dlg.done = null;
      if (done) done();
    } else {
      EV.HUD.el('dialogText').textContent = dlg.lines[dlg.index];
    }
  };
  return dlg;
};

/* Villagers wander their home patch, swing their arms, and turn to face and
   wave at the hero when she comes close enough to talk. */
EV.updateSixVillagers = function (actors, state, dt, time) {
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
};
