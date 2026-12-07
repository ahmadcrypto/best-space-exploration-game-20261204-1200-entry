// Every tuning number, colour and planet of Pelayar Bintang in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The survey ship: thrust accelerates it, drag slows it, so it drifts like a real ship. */
export const SHIP = {
  radius: 14,
  accel: 340,
  maxSpeed: 300,
  drag: 0.45,
  thrustFuel: 7,
};

export const FUEL = {
  max: 100,
  start: 100,
  /** Fuel a fuel planet gives when it is surveyed. */
  planetRefuel: 45,
  /** Below this the fuel gauge turns red and the autopilot hunts fuel. */
  lowWarn: 25,
  /** Seconds a ship with an empty tank keeps drifting before it is stranded. */
  driftGrace: 2.5,
};

/** How close the ship must be to a planet to scan it: the planet's own radius plus this. */
export const SCAN = { reach: 80, cooldown: 0.4 };

export const SCORE = {
  survey: 100,
  mineral: 50,
  artifact: 150,
  fuel: 30,
};

/** How many log lines the panel keeps. */
export const LOG_MAX = 6;

/** The planets of the Nusantara star map. `resource` is what a survey finds there:
 * home (the start, already surveyed), fuel, mineral or artifact. */
export const PLANETS = [
  { name: 'Nusantara', x: 180, y: 360, radius: 46, color: '#2ec4b6', ring: '#7fe0d4', resource: 'home', blurb: 'planet asal, pangkalan survei' },
  { name: 'Jawa', x: 520, y: 180, radius: 34, color: '#7fb069', ring: '#a8d08d', resource: 'mineral', blurb: 'dataran hijau, bijih melimpah' },
  { name: 'Sumatra', x: 880, y: 140, radius: 40, color: '#e07a5f', ring: '#f2a48f', resource: 'fuel', blurb: 'danau bahan bakar cair' },
  { name: 'Kalimantan', x: 1080, y: 380, radius: 44, color: '#d9a441', ring: '#f0c268', resource: 'mineral', blurb: 'pegunungan emas dan timah' },
  { name: 'Sulawesi', x: 760, y: 560, radius: 30, color: '#9b7ede', ring: '#c0a9ef', resource: 'artifact', blurb: 'reruntuhan kuno di kawah' },
  { name: 'Papua', x: 1120, y: 600, radius: 38, color: '#e05252', ring: '#f08a8a', resource: 'fuel', blurb: 'geyser bahan bakar panas' },
  { name: 'Bali', x: 420, y: 560, radius: 26, color: '#ef7fa8', ring: '#f7a8c4', resource: 'artifact', blurb: 'kuil terapung di lautan kabut' },
  { name: 'Banda', x: 640, y: 360, radius: 28, color: '#4fa8de', ring: '#8ec8ec', resource: 'mineral', blurb: 'pulau karang kristal' },
];

export const PALETTE = {
  backdrop: '#070a18',
  space: '#0d1230',
  nebulaA: '#1d2a6b',
  nebulaB: '#5b2a6b',
  star: '#ffffff',
  ship: '#ffd166',
  shipBody: '#e8eef7',
  flame: '#ff8c42',
  target: '#ffd166',
  panel: '#141a33',
  panelEdge: '#2c3a6e',
  text: '#eef1f5',
  muted: '#9aa5c4',
  fuel: '#3ddc97',
  fuelLow: '#ff5d5d',
  mineral: '#f2c94c',
  artifact: '#c09aff',
  log: '#b8c4e8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'pelayar-bintang.best';
