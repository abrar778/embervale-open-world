/* Embervale vehicles: drivable brass cart for land roads and sail boats at Gullrest Harbor, two ways to cross the vale. */
window.EV = window.EV || {};

EV.buildBrassCart = function (scene) {
  const cart = new THREE.Group();
  const brass = EV.mat(0xc9973f, { metalness: 0.55, roughness: 0.35 });
  const body = EV.box(cart, 3.4, 1.15, 5.6, 0x9b2226, 0, 1.35, 0); body.material = EV.mat(0x9b2226, { roughness: 0.5, metalness: 0.15 });
  EV.box(cart, 3.7, 0.35, 5.9, 0x5b3a22, 0, 2.05, 0);
  EV.box(cart, 3, 0.9, 1.5, 0x38618c, 0, 2.35, -1.55);                 // bench seat
  EV.box(cart, 3, 1.5, 0.35, 0x38618c, 0, 3, -2.35);
  const canopy = EV.cyl(cart, 2.25, 2.25, 3.5, 0xf2c14e, 0, 4.15, -1.35, 14);
  canopy.rotation.z = Math.PI / 2; canopy.scale.set(1, 1, 0.62);
  [[-1.65, -1.9], [1.65, -1.9], [-1.65, 0.9], [1.65, 0.9]].forEach(function (p) { EV.cyl(cart, 0.11, 0.11, 2.6, 0x5b3a22, p[0], 3.1, p[1], 6); });
  EV.box(cart, 2.7, 1.15, 1.9, 0xa9743f, 0, 2.55, 1.75);               // cargo crate
  EV.box(cart, 2.85, 0.28, 2.05, 0x7a5230, 0, 3.2, 1.75);
  const boiler = EV.cyl(cart, 0.85, 0.85, 2.4, 0xc9973f, 0, 2.2, 3.15, 14); boiler.material = brass; boiler.rotation.x = Math.PI / 2;
  EV.cyl(cart, 0.28, 0.38, 1.7, 0x343a42, 0.8, 3.6, 3.3, 9);
  const lampL = EV.ball(cart, 0.42, 0xffe29a, -1.45, 2.25, 3.55, { emissive: 0xffb347, emissiveIntensity: 2.6 });
  const lampR = EV.ball(cart, 0.42, 0xffe29a, 1.45, 2.25, 3.55, { emissive: 0xffb347, emissiveIntensity: 2.6 });
  EV.addGlow(cart, -1.45, 2.25, 3.8, 6); EV.addGlow(cart, 1.45, 2.25, 3.8, 6);
  const wheels = [];
  [[-1.95, 2.25, 1.05], [1.95, 2.25, 1.05], [-1.95, -2.05, 1.3], [1.95, -2.05, 1.3]].forEach(function (p) {
    const wheel = new THREE.Group(); wheel.position.set(p[0], p[2], p[1]); cart.add(wheel);
    const tyre = new THREE.Mesh(new THREE.TorusGeometry(p[2], 0.24, 9, 20), EV.mat(0x2b2118, { roughness: 0.95 }));
    tyre.rotation.y = Math.PI / 2; tyre.castShadow = true; wheel.add(tyre);
    for (let i = 0; i < 3; i++) {
      const spoke = EV.box(wheel, 0.16, p[2] * 1.85, 0.16, 0xc9973f, 0, 0, 0);
      spoke.rotation.x = i * Math.PI / 3;
    }
    wheels.push(wheel);
  });
  const flag = EV.box(cart, 1.7, 1, 0.07, 0x2ec4b6, -0.85, 5.6, -2.5);
  EV.cyl(cart, 0.07, 0.07, 2.6, 0x5b3a22, -1.65, 4.9, -2.5, 6);
  // Cargo barrels, spare wheel, painted side boards and a roof lantern.
  EV.cyl(cart, 0.62, 0.7, 1.5, 0x8a5a33, -1.05, 2.95, 1.55, 10);
  EV.cyl(cart, 0.55, 0.62, 1.3, 0x38618c, 0.95, 2.85, 2.05, 10);
  const spare = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.2, 8, 18), EV.sharedMat(0x2b2118, { roughness: 0.95 }));
  spare.position.set(0, 2.7, -3.05); cart.add(spare);
  EV.detailBox(cart, 0.16, 1.1, 4.6, 0xf2c14e, -1.78, 1.5, 0);
  EV.detailBox(cart, 0.16, 1.1, 4.6, 0xf2c14e, 1.78, 1.5, 0);
  EV.ball(cart, 0.4, 0xffe29a, 0, 5.55, -1.35, { emissive: 0xffb347, emissiveIntensity: 2.6 });
  EV.addGlow(cart, 0, 5.55, -1.35, 6);
  cart.userData = { wheels: wheels, flag: flag, lampL: lampL, lampR: lampR };
  cart.position.set(EV.DATA.cartSpawn.x, EV.groundH(EV.DATA.cartSpawn.x, EV.DATA.cartSpawn.z), EV.DATA.cartSpawn.z);
  cart.rotation.y = EV.DATA.cartSpawn.heading;
  scene.add(cart);
  return cart;
};


EV.buildCart = EV.buildBrassCart;

/* Driving the brass cart: throttle, steering, slope pitch, wheel spin and a
   hard refusal to become a boat. */
EV.updateBrassCartDriving = function (ctx, dt) {
  const state = ctx.state, cart = ctx.cart, hero = ctx.hero, keys = ctx.keys;
  const fwdIn = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  const sideIn = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  const throttle = fwdIn;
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
  const resolved = ctx.resolveColliders(nx, nz, 2.6);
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
};

/* Sailing a Gullrest boat: second way to cross the vale, over Mirror Lake
   and around the coast. Shallow water and beaches gently stop the hull. */
EV.updateSailBoat = function (ctx, dt, time) {
  const state = ctx.state, boat = ctx.boat, hero = ctx.hero, keys = ctx.keys;
  const fwdIn = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  const sideIn = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  state.boatSpeed = EV.clamp((state.boatSpeed || 0) + (fwdIn * 11 - (state.boatSpeed || 0) * 0.5) * dt, -7, 21);
  if (Math.abs(state.boatSpeed) > 0.4) {
    state.boatHeading -= sideIn * dt * 0.85 * Math.sign(state.boatSpeed) * Math.min(1, Math.abs(state.boatSpeed) / 10);
  }
  let nx = boat.position.x + Math.sin(state.boatHeading) * state.boatSpeed * dt;
  let nz = boat.position.z + Math.cos(state.boatHeading) * state.boatSpeed * dt;
  if (EV.groundH(nx, nz) > 0.85) {
    state.boatSpeed *= -0.2; nx = boat.position.x; nz = boat.position.z;
    EV.HUD.toast('The hull scrapes the shallows. Steer for deeper water.');
  }
  const r = Math.hypot(nx, nz);
  if (r > 560) { nx *= 560 / r; nz *= 560 / r; }
  boat.position.x = nx; boat.position.z = nz;
  boat.position.y = 0.55 + Math.sin(time * 1.15) * 0.22;
  boat.rotation.set(Math.sin(time * 0.9) * 0.03, state.boatHeading, Math.sin(time * 0.75) * 0.045 - sideIn * Math.abs(state.boatSpeed) * 0.004);
  state.x = boat.position.x; state.z = boat.position.z; state.y = boat.position.y;
  state.heading = state.boatHeading;
  hero.position.set(boat.position.x - Math.sin(state.boatHeading) * 1.2, boat.position.y + 2.1, boat.position.z - Math.cos(state.boatHeading) * 1.2);
  hero.rotation.y = state.boatHeading;
  hero.userData.legL.rotation.x = -0.35; hero.userData.legR.rotation.x = 0.25;
  hero.userData.armL.rotation.x = -0.5; hero.userData.armR.rotation.x = -0.95;
  state.stamina = Math.min(100, state.stamina + dt * 9);
  EV.Audio.setEngine(0, false);
};
