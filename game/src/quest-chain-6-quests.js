/* Embervale 6-quest story chain: Elder's Lantern, Embers on the Road, Beacon
   Oil delivery by cart, Relight Dawnspire braziers, Court of Cold Wisps and
   the Ninth Lantern boss, with golden routes across all 9 landmarks. */
window.EV = window.EV || {};

EV.SIX_QUEST_ROUTES = [
  [[-178, 138], [-165, 126], [-158, 126]],
  [[-165, 122], [-196, 64], [-226, 8], [-252, -38]],
  [[-42, 38], [18, 72], [74, 104], [150, 92], [218, 128], [282, 150], [318, 96]],
  [[286, 140], [302, 112], [318, 96], [334, 112]],
  [[-42, 38], [8, 12], [72, -18], [112, -58], [158, -104]],
  [[72, -18], [112, -58], [118, -176], [72, -238], [28, -252], [28, -292]]
];

/* Rebuild the golden route from the player to the current quest target and
   move the light pillar marker onto that target. */
EV.refreshSixQuestRoute = function (state, refs) {
  const q = EV.DATA.quests[state.questIndex];
  if (!q) {
    state.routePts = []; state.target = null; refs.marker.visible = false;
    refs.chevrons.forEach(function (c) { c.visible = false; });
    return;
  }
  let route = EV.SIX_QUEST_ROUTES[state.questIndex].slice();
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
};

/* Pay the finished quest, heal, banner the next chapter and reroute. */
EV.completeSixQuestStep = function (state, refs) {
  const q = EV.DATA.quests[state.questIndex];
  if (!q) return;
  state.coins += q.reward;
  state.hp = Math.min(100, state.hp + 22);
  EV.Audio.quest();
  EV.HUD.toast('Quest complete · ' + q.title + '  +' + q.reward + ' coins');
  state.questIndex++; state.questCount = 0;
  const next = EV.DATA.quests[state.questIndex];
  if (next) EV.HUD.banner('CHAPTER ' + (state.questIndex + 1), next.title, next.text);
  EV.HUD.setQuest(state);
  EV.refreshSixQuestRoute(state, refs);
};
