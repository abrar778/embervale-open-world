/* Embervale codex and collection panel: 9 landmarks discovered, 6 story
   quests, 30 ember shards, 20 vale coins and the 6 named NPCs, toggled
   with C so the scope of the vale is always one key away. */
window.EV = window.EV || {};

EV.CodexCollection = {
  built: false,
  buildCodexPanel: function () {
    if (EV.CodexCollection.built) return;
    EV.CodexCollection.built = true;
    const panel = document.createElement('div');
    panel.id = 'codexPanel';
    panel.className = 'hidden';
    panel.setAttribute('role', 'complementary');
    panel.setAttribute('aria-label', 'Embervale codex: 9 landmarks, 6 story quests, 30 ember shards, 6 people of the vale');
    panel.innerHTML =
      '<div id="codexHead">EMBERVALE CODEX <span>C · CLOSE</span></div>' +
      '<div id="codexCounts"></div>' +
      '<div class="codexSection">9 LANDMARKS</div><div id="codexLandmarks"></div>' +
      '<div class="codexSection">6 STORY QUESTS</div><div id="codexQuests"></div>' +
      '<div class="codexSection">6 PEOPLE OF THE VALE</div><div id="codexPeople"></div>' +
      '<div id="codexFoot">Cross on foot, by brass cart, or sail from Gullrest Harbor. ' +
      'Ember shards push back the umbral fog around the Crystal Shrine.</div>';
    document.body.appendChild(panel);
  },
  renderCodex: function (state) {
    EV.CodexCollection.buildCodexPanel();
    const discovered = EV.DATA.landmarks.filter(function (l) { return state.discovered[l.id]; }).length;
    EV.HUD.el('codexCounts').innerHTML =
      '<span><b>' + discovered + ' / 9</b>landmarks</span>' +
      '<span><b>' + Math.min(state.questIndex, 6) + ' / 6</b>quests done</span>' +
      '<span><b>' + state.shards + ' / 30</b>ember shards</span>' +
      '<span><b>' + state.coins + '</b>vale coins</span>';
    EV.HUD.el('codexLandmarks').innerHTML = EV.DATA.landmarks.map(function (l) {
      const seen = state.discovered[l.id];
      return '<div class="codexRow' + (seen ? ' seen' : '') + '"><i>' + l.icon + '</i>' +
        (seen ? l.name : 'Undiscovered landmark') + '</div>';
    }).join('');
    EV.HUD.el('codexQuests').innerHTML = EV.DATA.quests.map(function (q, i) {
      const mark = i < state.questIndex ? '✓' : (i === state.questIndex ? '◆' : '·');
      return '<div class="codexRow' + (i <= state.questIndex ? ' seen' : '') + '"><i>' + mark + '</i>' + q.title + '</div>';
    }).join('');
    const shortRoles = { mara: 'First Lantern', pip: 'Mapmaker', sella: 'Cartwright', tomas: 'Bridge warden', nia: 'Harbor fisher', orun: 'Goatherd' };
    EV.HUD.el('codexPeople').innerHTML = EV.DATA.npcs.map(function (n) {
      return '<div class="codexRow seen"><i>✦</i>' + n.name + ' <em>' + (shortRoles[n.id] || n.role) + '</em></div>';
    }).join('');
  },
  toggleCodex: function (state, force) {
    EV.CodexCollection.buildCodexPanel();
    const panel = EV.HUD.el('codexPanel');
    const show = force !== undefined ? force : panel.classList.contains('hidden');
    panel.classList.toggle('hidden', !show);
    if (show) EV.CodexCollection.renderCodex(state);
    return show;
  }
};
