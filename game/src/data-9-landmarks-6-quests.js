/* Embervale data: 9 landmarks, 3 roads, 6 named NPCs, 6 story quests, 30 ember shard spots and 20 coin spots. */
window.EV = window.EV || {};
EV.DATA = {
  worldRadius: 430,
  spawn: { x: -178, z: 138, heading: 2.25 },
  cartSpawn: { x: -150, z: 112, heading: -0.7 },
  landmarks: [
    { id:'village', name:'Lantern Village', icon:'⌂', x:-165, z:122, radius:62, blurb:'Where every road begins with a lit window.' },
    { id:'farm', name:'Amberwind Farm', icon:'✿', x:-252, z:-38, radius:58, blurb:'Wheat, windmills and very opinionated goats.' },
    { id:'market', name:'Crossroads Market', icon:'⚖', x:-42, z:38, radius:52, blurb:'Spice, brass, maps and rumours for sale.' },
    { id:'lake', name:'Mirror Lake', icon:'≈', x:118, z:152, radius:82, blurb:'The mountain keeps a second face here.' },
    { id:'bridge', name:'Bellkeeper Bridge', icon:'⌒', x:72, z:-18, radius:46, blurb:'Ring the bell and the mist lets you pass.' },
    { id:'harbor', name:'Gullrest Harbor', icon:'⚓', x:268, z:238, radius:58, blurb:'Boats that sail the lake and dream of oceans.' },
    { id:'lighthouse', name:'Dawnspire Lighthouse', icon:'✦', x:318, z:96, radius:54, blurb:'Its beam once guided carts through the fog.' },
    { id:'ruins', name:'Sunken Ruins of Aurel', icon:'♜', x:158, z:-104, radius:64, blurb:'A drowned court where wisps still argue.' },
    { id:'shrine', name:'Crystal Shrine', icon:'◆', x:28, z:-292, radius:70, blurb:'The Ninth Lantern sleeps under black stone.' }
  ],
  roads: [
    // The golden story road: village to market to bridge to ruins to shrine.
    [[-165,122],[-128,104],[-92,76],[-42,38],[8,12],[72,-18],[112,-58],[158,-104],[118,-176],[72,-238],[28,-292]],
    // The coast road: market to lake shore, harbor and lighthouse.
    [[-42,38],[18,72],[74,104],[150,92],[218,128],[268,238],[306,168],[318,96]],
    // The farm lane.
    [[-165,122],[-196,64],[-226,8],[-252,-38],[-214,-116],[-142,-168],[-58,-214],[28,-292]]
  ],
  npcs: [
    { id:'mara', name:'Elder Mara', role:'Keeper of the First Lantern', x:-158, z:126, color:0x8e44ad, home:'village',
      lines:['The vale is dimming, Wren. Nine lanterns kept the fog polite, and eight have gone out.',
             'Take my brass cart if your feet complain. Follow the golden route: market, bridge, lighthouse, ruins, shrine.',
             'Gather ember shards on the road. They mend you, and they make your lantern strike bite.'] },
    { id:'pip', name:'Pip the Mapmaker', role:'Cartographer, mostly accurate', x:-48, z:30, color:0x16a085, home:'market',
      lines:['Your map is not wrong, it is merely optimistic. The lake is bigger and the mountain is ruder.',
             'Press M whenever the vale confuses you. The dashed gold line is the road the story wants.'] },
    { id:'sella', name:'Sella Brasshand', role:'Cartwright of Crossroads Market', x:-30, z:48, color:0xd35400, home:'market',
      lines:['That cart? Brass, oak and one heroic spring. She climbs anything except paperwork.',
             'Deliver my crate of beacon oil to the lighthouse and I will pay in honest coin.'] },
    { id:'tomas', name:'Tomas Bellkeeper', role:'Bridge warden', x:66, z:-26, color:0x2471a3, home:'bridge',
      lines:['Wisps gather where old bells stop ringing. Strike them with F and mind their cold little hands.',
             'The ruins road is open. The shrine road is open too, which is not the same as safe.'] },
    { id:'nia', name:'Nia Gullrest', role:'Harbor fisher', x:258, z:228, color:0x1abc9c, home:'harbor',
      lines:['Mirror Lake gave me three fish and one wedding ring today. A good day, by lake standards.',
             'When Dawnspire lights again, every boat in Gullrest will answer with its lantern.'] },
    { id:'orun', name:'Orun the Goatherd', role:'Amberwind Farm', x:-244, z:-30, color:0xb7950b, home:'farm',
      lines:['My goats ate a treasure map once. Now they only walk in circles around something valuable.',
             'Shards glow orange. Goats glow with confidence. Do not confuse the two.'] }
  ],
  quests: [
    { title:"The Elder's Lantern", text:'Speak with Elder Mara beside the village well.', target:[-158,126], reward:40, kind:'talk' },
    { title:'Embers on the Road', text:'Collect 5 ember shards scattered around Lantern Village and the farm lane.', target:[-196,64], reward:60, kind:'shards', need:5 },
    { title:'Beacon Oil, Delivered', text:'Take Sella\'s crate from Crossroads Market and drive the brass cart to Dawnspire Lighthouse.', target:[318,96], reward:120, kind:'deliver' },
    { title:'Relight Dawnspire', text:'Light the 3 braziers around Dawnspire Lighthouse with E.', target:[318,96], reward:100, kind:'braziers', need:3 },
    { title:'Court of Cold Wisps', text:'Cross Bellkeeper Bridge and banish 4 shadow wisps in the Sunken Ruins of Aurel.', target:[158,-104], reward:150, kind:'wisps', need:4 },
    { title:'The Ninth Lantern', text:'Climb to the Crystal Shrine and defeat the Umbral Warden. Dodge the red slam rings.', target:[28,-292], reward:300, kind:'boss' }
  ],
  shardSpots: [
    [-150,96],[-196,64],[-226,8],[-120,142],[-92,76],[-58,20],[-18,66],[18,72],[52,34],[96,118],
    [150,92],[196,150],[244,196],[292,140],[306,60],[238,30],[188,-52],[128,-76],[92,-132],[54,-196],
    [10,-248],[-58,-214],[-118,-168],[-188,-104],[-252,-72],[-286,22],[-238,92],[-96,178],[22,150],[168,196]
  ],
  coinSpots: [
    [-140,116],[-104,92],[-70,54],[-24,24],[24,44],[66,4],[104,-34],[140,-82],[104,-150],[66,-214],
    [38,-262],[120,74],[176,116],[232,164],[282,214],[322,132],[268,64],[206,-8],[150,-140],[84,-240]
  ]
};
EV.landmarkById = function (id) { return EV.DATA.landmarks.find(function (l) { return l.id === id; }); };
EV.nearestLandmark = function (x, z) {
  let best = null, bestD = 1e9;
  for (const l of EV.DATA.landmarks) {
    const d = Math.hypot(x - l.x, z - l.z);
    if (d < bestD) { bestD = d; best = l; }
  }
  return { landmark: best, distance: bestD };
};
