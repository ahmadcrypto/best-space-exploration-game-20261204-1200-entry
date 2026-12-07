// The game's rules and state, with no drawing and no browser in it: the survey
// ship and its physics, the planets of the Nusantara star map, scanning, fuel,
// resources, the discovery log, and the win and lose conditions. step() advances
// one fixed step and returns what happened as bit flags, so the caller can react
// without the world knowing about screens or sound.

import { FIELD, FUEL, LOG_MAX, PLANETS, SCAN, SCORE, SHIP } from './config.js';

export const EVENT_SCAN = 1;
export const EVENT_WIN = 2;
export const EVENT_STRANDED = 4;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld() {
  const ship = { x: 0, y: 0, vx: 0, vy: 0, angle: 0, fuel: FUEL.start, thrusting: false };
  const planets = PLANETS.map((planet) => ({ ...planet, surveyed: false, pulse: 0 }));
  const state = {
    ship,
    planets,
    score: 0,
    mineral: 0,
    artifact: 0,
    surveyed: 0,
    elapsed: 0,
    scanCooldown: 0,
    target: -1,
    driftTimer: 0,
    log: [],
    over: false,
    won: false,
  };

  function addLog(text) {
    state.log.unshift({ text, time: state.elapsed });
    if (state.log.length > LOG_MAX) state.log.length = LOG_MAX;
  }

  function reset() {
    const home = planets[0];
    ship.x = home.x + home.radius + 60;
    ship.y = home.y;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = 0;
    ship.fuel = FUEL.start;
    ship.thrusting = false;
    for (const planet of planets) {
      planet.surveyed = false;
      planet.pulse = 0;
    }
    home.surveyed = true;
    state.score = 0;
    state.mineral = 0;
    state.artifact = 0;
    state.surveyed = 1;
    state.elapsed = 0;
    state.scanCooldown = 0;
    state.driftTimer = 0;
    state.target = -1;
    state.log = [];
    state.over = false;
    state.won = false;
    addLog('Berangkat dari Nusantara — survei 8 planet dimulai.');
  }

  /** The planet whose scan ring the ship is inside, or null. */
  function planetInReach() {
    for (let index = 0; index < planets.length; index += 1) {
      const planet = planets[index];
      if (planet.surveyed) continue;
      if (distance(ship.x, ship.y, planet.x, planet.y) - planet.radius <= SCAN.reach) return planet;
    }
    return null;
  }

  function survey(planet) {
    planet.surveyed = true;
    planet.pulse = 1;
    state.surveyed += 1;
    state.score += SCORE.survey;
    if (planet.resource === 'fuel') {
      ship.fuel = Math.min(FUEL.max, ship.fuel + FUEL.planetRefuel);
      state.score += SCORE.fuel;
      addLog(`${planet.name} disurvei: bahan bakar +${FUEL.planetRefuel} — ${planet.blurb}.`);
    } else if (planet.resource === 'mineral') {
      state.mineral += 1;
      state.score += SCORE.mineral;
      addLog(`${planet.name} disurvei: +1 mineral — ${planet.blurb}.`);
    } else if (planet.resource === 'artifact') {
      state.artifact += 1;
      state.score += SCORE.artifact;
      addLog(`${planet.name} disurvei: ARTEFAK ditemukan — ${planet.blurb}!`);
    }
    if (state.surveyed === planets.length) {
      state.won = true;
      addLog('Survei lengkap! Semua 8 planet Nusantara telah dipetakan.');
      return EVENT_WIN;
    }
    return EVENT_SCAN;
  }

  /**
   * One fixed step. `thrust` is {x, y} from -1 to 1 in each axis; `scan` asks to
   * scan a planet in reach. With `attract` set (the title screen's backdrop)
   * the ship drifts but burns no fuel and cannot win or strand, so a player
   * who lingers on the title still starts with a full tank.
   */
  function step(dt, thrust, scan, attract = false) {
    if (state.over || state.won) return 0;
    let events = 0;
    state.elapsed += dt;
    if (state.scanCooldown > 0) state.scanCooldown -= dt;
    for (const planet of planets) {
      if (planet.pulse > 0) planet.pulse = Math.max(0, planet.pulse - dt * 1.5);
    }

    const magnitude = Math.hypot(thrust.x, thrust.y);
    ship.thrusting = magnitude > 0.05 && ship.fuel > 0;
    if (ship.thrusting) {
      const nx = thrust.x / Math.max(1, magnitude);
      const ny = thrust.y / Math.max(1, magnitude);
      ship.vx += nx * SHIP.accel * dt;
      ship.vy += ny * SHIP.accel * dt;
      ship.angle = Math.atan2(ny, nx);
      if (!attract) ship.fuel = Math.max(0, ship.fuel - SHIP.thrustFuel * dt);
    }
    const drag = Math.exp(-SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    // The star map's edge is a wall of dark space: the ship bounces off it gently.
    if (ship.x < SHIP.radius) { ship.x = SHIP.radius; ship.vx = Math.abs(ship.vx) * 0.5; }
    if (ship.x > FIELD.width - SHIP.radius) { ship.x = FIELD.width - SHIP.radius; ship.vx = -Math.abs(ship.vx) * 0.5; }
    if (ship.y < SHIP.radius) { ship.y = SHIP.radius; ship.vy = Math.abs(ship.vy) * 0.5; }
    if (ship.y > FIELD.height - SHIP.radius) { ship.y = FIELD.height - SHIP.radius; ship.vy = -Math.abs(ship.vy) * 0.5; }

    if (scan && !attract && state.scanCooldown <= 0) {
      const planet = planetInReach();
      if (planet !== null) {
        state.scanCooldown = SCAN.cooldown;
        events |= survey(planet);
      }
    }

    // Out of fuel: the ship keeps drifting for a short grace period. A fuel
    // planet in reach saves it with an emergency survey; anywhere else, once
    // the grace runs out, the ship is stranded among the stars.
    if (ship.fuel <= 0 && !state.won && !attract) {
      const rescue = planetInReach();
      if (rescue !== null && rescue.resource === 'fuel') {
        state.scanCooldown = SCAN.cooldown;
        state.driftTimer = 0;
        events |= survey(rescue);
        addLog('DARURAT: bahan bakar habis, survei darurat menyelamatkan kapal!');
      } else {
        if (state.driftTimer === 0) addLog('Bahan bakar habis! Capai planet bahan bakar sebelum kapal mati.');
        state.driftTimer += dt;
        if (state.driftTimer > FUEL.driftGrace) {
          state.over = true;
          addLog('Bahan bakar habis — kapal terdampar di antariksa.');
          events |= EVENT_STRANDED;
        }
      }
    }
    return events;
  }

  /** Point the navigation line at a planet, or -1 to clear it. */
  function setTarget(index) {
    state.target = index >= 0 && index < planets.length ? index : -1;
  }

  reset();
  return { state, reset, step, setTarget, planetInReach };
}
