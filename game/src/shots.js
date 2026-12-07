// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed time, steered by a simple
// autopilot (fly toward the nearest unsurveyed planet, preferring a fuel planet
// when the tank runs low, and scan whenever one is in reach), so the frame is
// what a short game really looks like and the same seed always gives the same
// frame.
import { FIELD, SHIP } from './config.js';
import { EVENT_STRANDED, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 4;
/** Short on purpose: the autopilot finishes the whole survey in about 18 s,
 * so the play scene must be taken well before that to show the game mid-flight. */
const PLAY_SECONDS = 10;
const END_LIMIT_SECONDS = 300;
const SAMPLE = 1 / 60;

/** The autopilot's thrust toward the planet it is chasing, with arrival braking. */
function autopilotThrust(state) {
  const ship = state.ship;
  // Hold still while a planet is in scan reach: overshooting wastes fuel.
  if (state.planets.some((planet) => !planet.surveyed
    && Math.hypot(ship.x - planet.x, ship.y - planet.y) - planet.radius <= 80)) {
    return { x: -ship.vx / SHIP.accel, y: -ship.vy / SHIP.accel };
  }
  let target = null;
  for (const planet of state.planets) {
    if (planet.surveyed) continue;
    if (ship.fuel < 40 && planet.resource === 'fuel') {
      target = planet;
      break;
    }
    if (target === null) target = planet;
  }
  if (target === null) return { x: 0, y: 0 };
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const distance = Math.hypot(dx, dy);
  const wanted = Math.min(SHIP.maxSpeed * 0.7, distance * 0.9);
  const desiredX = distance === 0 ? 0 : (dx / distance) * wanted;
  const desiredY = distance === 0 ? 0 : (dy / distance) * wanted;
  let thrustX = (desiredX - ship.vx) / SHIP.accel;
  let thrustY = (desiredY - ship.vy) / SHIP.accel;
  const magnitude = Math.hypot(thrustX, thrustY);
  if (magnitude > 1) {
    thrustX /= magnitude;
    thrustY /= magnitude;
  }
  return { x: thrustX, y: thrustY };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'end') {
    // The title's backdrop: the ship drifts gently away from home, burning no fuel.
    for (let index = 0; index < START_SECONDS / SAMPLE; index += 1) {
      world.step(SAMPLE, { x: 0.25, y: 0.12 }, false, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  let events = 0;
  for (let index = 0; index < limit / SAMPLE; index += 1) {
    const inReach = world.planetInReach();
    events = world.step(SAMPLE, autopilotThrust(state), inReach !== null);
    if (events & EVENT_WIN || events & EVENT_STRANDED) break;
  }
  if (state.won) return { screen: SCREEN_WIN, best: state.score };
  if (state.over) return { screen: SCREEN_OVER, best: state.score };
  return { screen: SCREEN_PLAY, best: state.score };
}
