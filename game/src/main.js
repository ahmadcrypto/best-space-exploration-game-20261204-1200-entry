// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between five screens: title, play,
// paused, survey complete (win) and stranded (game over).
//
// Clicking a planet marks it as the navigation target (a dotted line with its
// distance); clicking one in scan reach scans it at once. E scans, P pauses,
// R restarts, Space or Enter starts.
//
// ?seed=N fixes the game. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createWorld, EVENT_STRANDED, EVENT_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, ACTION_SCAN, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld();
const renderer = createRenderer(canvas, seed);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each scan.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Berlayar. Survei 8 planet Nusantara, jaga bahan bakar.');
  }

  function endGame(won) {
    screen = won ? SCREEN_WIN : SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(won
      ? `Survei selesai! Skor ${world.state.score}. Terbaik ${best}.`
      : `Kapal terdampar. Skor ${world.state.score}. Terbaik ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_RESTART && (screen === SCREEN_PLAY || screen === SCREEN_WIN || screen === SCREEN_OVER)) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_WIN || screen === SCREEN_OVER)) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Berlayar.');
    }
    return actions;
  }

  function handleClicks() {
    if (screen !== SCREEN_PLAY) return false;
    let scanNow = false;
    for (const click of input.takeClicks()) {
      const point = renderer.toField(click.x, click.y);
      let nearest = -1;
      let nearestDistance = Infinity;
      for (let index = 0; index < world.state.planets.length; index += 1) {
        const planet = world.state.planets[index];
        const distance = Math.hypot(point.x - planet.x, point.y - planet.y);
        if (distance < planet.radius + 14 && distance < nearestDistance) {
          nearest = index;
          nearestDistance = distance;
        }
      }
      if (nearest === -1) {
        world.setTarget(-1);
      } else if (world.planetInReach() === world.state.planets[nearest]) {
        scanNow = true;
      } else {
        world.setTarget(nearest);
      }
    }
    return scanNow;
  }

  function step(actions) {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { x: 0.12, y: 0.06 }, false, true);
      return;
    }
    const clickScan = handleClicks();
    const scan = Boolean(actions & ACTION_SCAN) || clickScan;
    const events = world.step(STEP, input.thrust(), scan);
    if (events & EVENT_WIN) endGame(true);
    else if (events & EVENT_STRANDED) endGame(false);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      // One-shot presses belong to the first step of this frame only: later
      // steps in the same frame catch up on time, not on presses.
      let firstStep = true;
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step(firstStep ? actions : 0);
        firstStep = false;
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting fuel burn unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    }
  });

  // A hook for local testing: the loop's world and screen, read-only from outside.
  window.__pelayar = { world, get screen() { return screen; } };

  announce('Pelayar Bintang. Tekan Spasi atau klik untuk berangkat.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
