// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 star map is scaled to fit the window and centred, the margin filled
// with the backdrop colour. Everything is drawn in code: a seeded starfield,
// nebulae, planets with craters and rings, the survey ship, the HUD with its
// fuel gauge and resource counts, and the discovery log panel.

import { FIELD, FONT, FUEL, PALETTE, PLANETS } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_WIN = 'win';
export const SCREEN_OVER = 'over';

/** The log panel's place on the right of the star map. */
const LOG_PANEL = { x: 956, y: 64, width: 300, line: 22, title: 30 };
const FUEL_BAR = { x: 24, y: 44, width: 220, height: 18 };
const PANEL = { width: 620, top: 150, line: 32, bottom: 76 };

function formatTime(seconds) {
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

function cachedLabel(prefix) {
  let value = null;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas, seed = 20261204) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Skor ');
  const mineralLabel = cachedLabel('Mineral ');
  const artifactLabel = cachedLabel('Artefak ');
  const surveyLabel = cachedLabel('Survei ');
  const timeLabel = cachedLabel('Waktu ');

  // The starfield never moves: one seeded scatter of stars and three soft nebulae.
  const starRandom = createRandom(seed);
  const stars = [];
  for (let index = 0; index < 170; index += 1) {
    stars.push({
      x: starRandom() * FIELD.width,
      y: starRandom() * FIELD.height,
      radius: 0.6 + starRandom() * 1.6,
      phase: starRandom() * Math.PI * 2,
    });
  }
  const nebulae = [
    { x: 300, y: 160, radius: 260, color: PALETTE.nebulaA },
    { x: 1020, y: 520, radius: 300, color: PALETTE.nebulaB },
    { x: 700, y: 640, radius: 220, color: PALETTE.nebulaA },
  ];

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** Client (mouse) coordinates translated into star-map coordinates. */
  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) * (canvas.width / rect.width) - view.x) / view.scale,
      y: ((clientY - rect.top) * (canvas.height / rect.height) - view.y) / view.scale,
    };
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function drawSky(elapsed) {
    context.fillStyle = PALETTE.space;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const nebula of nebulae) {
      const gradient = context.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.radius);
      gradient.addColorStop(0, nebula.color);
      gradient.addColorStop(1, 'rgba(13, 18, 48, 0)');
      context.fillStyle = gradient;
      context.fillRect(nebula.x - nebula.radius, nebula.y - nebula.radius, nebula.radius * 2, nebula.radius * 2);
    }
    for (const star of stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(elapsed * 1.4 + star.phase);
      context.globalAlpha = twinkle;
      context.fillStyle = PALETTE.star;
      context.beginPath();
      context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawPlanet(planet, state) {
    const inReach = !planet.surveyed && Math.hypot(state.ship.x - planet.x, state.ship.y - planet.y) - planet.radius <= 80;
    if (inReach) {
      context.strokeStyle = 'rgba(255, 209, 102, 0.7)';
      context.setLineDash([6, 6]);
      context.beginPath();
      context.arc(planet.x, planet.y, planet.radius + 80, 0, Math.PI * 2);
      context.stroke();
      context.setLineDash([]);
    }
    context.fillStyle = planet.color;
    context.beginPath();
    context.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
    context.fill();
    // Craters: darker dots placed by the planet's own name, so they never move.
    const craterRandom = createRandom(planet.name.length * 7919 + planet.x);
    const craterCount = 3 + craterRandom.int(3);
    context.fillStyle = 'rgba(0, 0, 0, 0.18)';
    for (let index = 0; index < craterCount; index += 1) {
      const angle = craterRandom() * Math.PI * 2;
      const distance = craterRandom() * planet.radius * 0.55;
      context.beginPath();
      context.arc(planet.x + Math.cos(angle) * distance, planet.y + Math.sin(angle) * distance, planet.radius * 0.16, 0, Math.PI * 2);
      context.fill();
    }
    context.strokeStyle = planet.ring;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(planet.x, planet.y, planet.radius + 4, 0, Math.PI * 2);
    context.stroke();
    if (planet.pulse > 0) {
      context.strokeStyle = `rgba(255, 209, 102, ${planet.pulse})`;
      context.lineWidth = 3;
      context.beginPath();
      context.arc(planet.x, planet.y, planet.radius + (1 - planet.pulse) * 46, 0, Math.PI * 2);
      context.stroke();
    }
    text(planet.name, planet.x, planet.y - planet.radius - 10, 18, PALETTE.text, 'center');
    if (planet.surveyed) {
      text('✓', planet.x, planet.y + 7, 22, '#ffffff', 'center');
    } else if (inReach) {
      text('TEKAN E / KLIK UNTUK SCAN', planet.x, planet.y + planet.radius + 22, 13, PALETTE.target, 'center');
    }
  }

  function drawTargetLine(state) {
    if (state.target < 0) return;
    const planet = state.planets[state.target];
    if (planet.surveyed) return;
    context.strokeStyle = PALETTE.target;
    context.setLineDash([4, 8]);
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(state.ship.x, state.ship.y);
    context.lineTo(planet.x, planet.y);
    context.stroke();
    context.setLineDash([]);
    const kilometres = Math.round(Math.hypot(planet.x - state.ship.x, planet.y - state.ship.y) / 10);
    const midX = (state.ship.x + planet.x) / 2;
    const midY = (state.ship.y + planet.y) / 2;
    text(`${planet.name} · ${kilometres} ribu km`, midX, midY - 10, 15, PALETTE.target, 'center');
  }

  function drawShip(state) {
    const ship = state.ship;
    context.save();
    context.translate(ship.x, ship.y);
    context.rotate(ship.angle);
    if (ship.thrusting) {
      context.fillStyle = PALETTE.flame;
      context.beginPath();
      context.moveTo(-12, 7);
      context.lineTo(-26 - Math.random() * 8, 0);
      context.lineTo(-12, -7);
      context.closePath();
      context.fill();
    }
    context.fillStyle = PALETTE.shipBody;
    context.beginPath();
    context.moveTo(18, 0);
    context.lineTo(-12, 10);
    context.lineTo(-6, 0);
    context.lineTo(-12, -10);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.ship;
    context.beginPath();
    context.arc(2, 0, 4, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    text('BAHAN BAKAR', FUEL_BAR.x, 20, 15, PALETTE.muted, 'left');
    const fuelFraction = Math.max(0, state.ship.fuel / 100);
    context.fillStyle = '#0a0f24';
    context.fillRect(FUEL_BAR.x, FUEL_BAR.y, FUEL_BAR.width, FUEL_BAR.height);
    context.fillStyle = fuelFraction * 100 < FUEL.lowWarn ? PALETTE.fuelLow : PALETTE.fuel;
    context.fillRect(FUEL_BAR.x, FUEL_BAR.y, FUEL_BAR.width * fuelFraction, FUEL_BAR.height);
    context.strokeStyle = PALETTE.panelEdge;
    context.strokeRect(FUEL_BAR.x, FUEL_BAR.y, FUEL_BAR.width, FUEL_BAR.height);
    text(`${Math.ceil(state.ship.fuel)}%`, FUEL_BAR.x + FUEL_BAR.width + 10, FUEL_BAR.y, 16, PALETTE.text, 'left');
    text(mineralLabel(state.mineral), FUEL_BAR.x, 74, 18, PALETTE.mineral, 'left');
    text(artifactLabel(state.artifact), FUEL_BAR.x + 130, 74, 18, PALETTE.artifact, 'left');
    text(scoreLabel(state.score), FUEL_BAR.x, 100, 18, PALETTE.text, 'left');
    text(surveyLabel(`${state.surveyed}/${state.planets.length}`), FIELD.width - 24, 20, 20, PALETTE.text, 'right');
    text(timeLabel(formatTime(state.elapsed)), FIELD.width - 24, 44, 16, PALETTE.muted, 'right');
  }

  function drawLog(state) {
    context.fillStyle = 'rgba(20, 26, 51, 0.85)';
    context.fillRect(LOG_PANEL.x, LOG_PANEL.y, LOG_PANEL.width, LOG_PANEL.title + state.log.length * LOG_PANEL.line + 12);
    context.strokeStyle = PALETTE.panelEdge;
    context.strokeRect(LOG_PANEL.x, LOG_PANEL.y, LOG_PANEL.width, LOG_PANEL.title + state.log.length * LOG_PANEL.line + 12);
    text('LOG PENEMUAN', LOG_PANEL.x + 12, LOG_PANEL.y + 8, 15, PALETTE.target, 'left');
    context.textBaseline = 'top';
    for (let index = 0; index < state.log.length; index += 1) {
      const entry = state.log[index];
      const line = entry.text.length > 42 ? entry.text.slice(0, 41) + '…' : entry.text;
      text(line, LOG_PANEL.x + 12, LOG_PANEL.y + LOG_PANEL.title + index * LOG_PANEL.line, 14, PALETTE.log, 'left');
    }
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(20, 26, 51, 0.92)';
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 20, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 22, PALETTE.target, 'center');
  }

  const TITLE_LINES = [
    'Terbangkan kapal survei ke 8 planet Nusantara.',
    'Dorong dengan WASD / panah — tiap dorongan memakai bahan bakar.',
    'Klik planet untuk menandai tujuan, tekan E atau klik saat dekat untuk scan.',
    'Planet bahan bakar mengisi tangki. Survei semua planet untuk menang.',
    '',
  ];
  const PAUSED_LINES = ['Kapal menunggu di tempat. Bahan bakar tidak berkurang.'];
  const WIN_LINES = ['', '', ''];
  const OVER_LINES = ['', ''];

  /** Paint one frame: the star map, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state.elapsed);
    for (const planet of state.planets) drawPlanet(planet, state);
    drawTargetLine(state);
    drawShip(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = `Skor terbaik: ${best}`;
      drawPanel('PELAYAR BINTANG', TITLE_LINES, 'Tekan Spasi atau klik untuk berangkat');
      return;
    }
    drawHud(state);
    drawLog(state);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Jeda', PAUSED_LINES, 'Tekan P untuk lanjut');
    } else if (screen === SCREEN_WIN) {
      WIN_LINES[0] = `Skor ${state.score} · ${state.mineral} mineral · ${state.artifact} artefak`;
      WIN_LINES[1] = `Waktu ${formatTime(state.elapsed)} · Skor terbaik ${best}`;
      WIN_LINES[2] = 'Semua 8 planet Nusantara telah dipetakan.';
      drawPanel('SURVEI SELESAI!', WIN_LINES, 'Tekan Spasi atau klik untuk berlayar lagi');
    } else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = `Survei ${state.surveyed}/8 planet · Skor ${state.score}`;
      OVER_LINES[1] = `Skor terbaik ${best}`;
      drawPanel('KAPAL TERDAMPAR', OVER_LINES, 'Tekan Spasi atau klik untuk mencoba lagi');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField };
}
