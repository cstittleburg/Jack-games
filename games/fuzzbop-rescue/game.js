// The SCREEN, SOUNDS and CONTROLS for Fuzzbop Rescue. The rules live in rules.js.
import { WIDTH, HEIGHT, PLAYER_X, BERRY_Y, LEVELS, BOSS, newGame, tap, update } from './rules.js';

const SHARP = 2; // draw at double size so it looks crisp on phones
const GROUND = 500;
const TAU = Math.PI * 2;
const canvas = document.querySelector('canvas');
canvas.width = WIDTH * SHARP;
canvas.height = HEIGHT * SHARP;
const pen = canvas.getContext('2d');
pen.scale(SHARP, SHARP);
pen.lineJoin = pen.lineCap = 'round';

const game = newGame();
let clock = 0;
let trail = []; // where the front Fuzzbop was, so the others copy its jumps

// --- Controls: tap anywhere on the game, or press space ---

canvas.addEventListener('pointerdown', () => tap(game));
addEventListener('keydown', (event) => {
  if (event.key !== ' ') return;
  event.preventDefault();
  if (!event.repeat) tap(game);
});

// --- Sounds: little beeps made here. Phones only allow sound after a finger lifts. ---

const Sound = window.AudioContext ?? window.webkitAudioContext;
let sound = null;
function wakeSound() {
  if (!Sound) return;
  sound ??= new Sound();
  if (sound.state !== 'running') sound.resume().catch(() => {});
}
addEventListener('pointerup', wakeSound);
addEventListener('keydown', wakeSound);

const TUNES = {
  jump: [320, 480], berry: [700, 930], bump: [200, 130], splat: [260, 520, 180],
  cleared: [440, 550, 660, 880], won: [440, 550, 660, 550, 660, 880], oops: [330, 260, 200],
};
function playTune(notes) {
  if (sound?.state !== 'running') return;
  notes.forEach((note, i) => {
    const start = sound.currentTime + i * 0.1;
    const beep = sound.createOscillator();
    const volume = sound.createGain();
    beep.type = 'triangle';
    beep.frequency.value = note;
    volume.gain.setValueAtTime(0.15, start);
    volume.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
    beep.connect(volume).connect(sound.destination);
    beep.start(start);
    beep.stop(start + 0.15);
  });
}

// --- Drawing helpers ---

function paint(fill, line, width = 3) {
  if (fill) { pen.fillStyle = fill; pen.fill(); }
  if (line) { pen.strokeStyle = line; pen.lineWidth = width; pen.stroke(); }
}
function circle(x, y, r, fill, line, width) {
  pen.beginPath();
  pen.arc(x, y, r, 0, TAU);
  paint(fill, line, width);
}
function shape(path, fill, line, width) {
  const p = new Path2D(path);
  if (fill) { pen.fillStyle = fill; pen.fill(p); }
  if (line) { pen.strokeStyle = line; pen.lineWidth = width ?? 3; pen.stroke(p); }
}
function at(x, y, size, drawIt) {
  pen.save();
  pen.translate(x, y);
  pen.scale(size, size);
  drawIt();
  pen.restore();
}

// --- The characters. Each is drawn with its feet at 0,0. ---

// The Fuzzbops are banana knights. Each has its own color of pom-poms and boots.
const FRIENDS = [
  { trim: '#ff5c93', edge: '#a8325f' },
  { trim: '#3fcf8e', edge: '#1f7d57' },
  { trim: '#a678ff', edge: '#5f3bb0' },
];
const STEEL = '#cfd8e3';
const STEEL_EDGE = '#66758a';
const BANANA = 'M12-88C-38-80-46-12 2-4Q12-2 17-10C7-28 9-60 24-82Z';

function fuzzbop(x, y, size, { trim, edge }, armor, step = 0) {
  at(x, y, size, () => {
    const swing = Math.sin(step) * 5;
    for (const side of [-1, 1]) {
      pen.beginPath();
      pen.ellipse(side * 10 + side * swing, -3, 9, 6, 0, 0, TAU);
      paint(trim, edge, 2);
    }
    for (const [fromX, toX] of [[-8, -26], [2, -2]]) { // bendy antennas with pom-poms
      shape(`M${fromX}-76Q${toX}-86 ${toX + swing}-102`, null, edge);
      circle(toX + swing, -104, 6, trim, edge, 2);
    }
    shape('M14-82l6-17 10 3-5 17z', '#7a5a1e', '#4d3710', 2); // stem
    shape(BANANA, '#ffd93b', '#a87900', 2.5);
    shape('M2-4Q12-2 17-10L11-16Q4-14-5-8Z', '#7a5a1e'); // brown tip
    shape('M4-80C-28-66-31-28-8-11', null, '#e0ac1c', 2.5); // ridge down the peel

    // Armor comes off one piece at a time: shield, then chest plate, then helmet.
    pen.save();
    pen.clip(new Path2D(BANANA));
    if (armor >= 1) {
      shape('M-50-95h85v35h-85z', STEEL, STEEL_EDGE, 3);
      shape('M-16-66q6-10 16-14', null, 'white', 3);
    }
    if (armor >= 2) shape('M-50-33q40 6 70-1v20q-35 6-70 0z', STEEL, STEEL_EDGE, 3);
    pen.restore();
    if (armor >= 2) circle(-5, -21, 3, 'gold');

    circle(-11, -51, 6, 'white', '#a87900', 1);
    circle(4, -51, 6, 'white', '#a87900', 1);
    circle(-9, -50, 3, '#222');
    circle(6, -50, 3, '#222');
    shape('M-8-41q6 6 12 0', null, '#222', 2.5);
    if (armor >= 3) {
      shape('M14-38h22v13q-2 12-11 16q-9-4-11-16z', '#4d7cff', STEEL_EDGE, 2.5);
      circle(25, -26, 4, 'gold');
    }
  });
}

function kingPickle(x, y, size, hurt) {
  at(x, y, size, () => {
    if (hurt) pen.rotate(Math.sin(clock * 50) * 0.08);
    shape('M-28-105l-26 105h108l-26-105z', '#c62f4b', '#7c1830');
    for (const side of [-1, 1]) {
      pen.beginPath();
      pen.ellipse(side * 16, -4, 15, 8, 0, 0, TAU);
      paint('#33691e');
    }
    shape('M-36-40v-65a36 36 0 0 1 72 0v65a36 36 0 0 1-72 0z', hurt ? '#b6e07a' : '#4f9a3a', '#2c5e1e');
    for (const [bx, by] of [[-22, -40], [20, -30], [2, -22], [24, -58], [-24, -62]]) circle(bx, by, 4, '#3b7a2a');
    shape('M-32-130l-5-36 18 15 19-24 19 24 18-15-5 36z', 'gold', '#a87900');
    circle(0, -140, 5, '#c62f4b');
    for (const side of [-1, 1]) {
      circle(side * 13, -105, 9, 'white');
      circle(side * 13 - 3, -104, 4, '#222');
      shape(`M${side * 24}-121l${side * -18} 8`, null, '#222', 5);
    }
    shape('M-26-82q13 12 26 0q13 12 26 0', null, '#222', 6); // curly mustache
    if (hurt) circle(0, -66, 7, '#222');
    else shape('M-9-64q9-7 18 0', null, '#222', 3);
  });
}

function owl(x, y, size, happy) { // Hoot, the friend who needs saving
  at(x, y, size, () => {
    shape('M-24 0q-12-60 2-72l4 10h36l4-10q14 12 2 72z', '#4d7cff', '#1f3f99');
    shape('M-13-2q-4-30 13-32q17 2 13 32z', '#dbe6ff');
    for (const side of [-1, 1]) {
      const flap = happy ? Math.sin(clock * 14) * 12 - 20 : 12;
      shape(`M${side * 24}-40q${side * 20} 0 ${side * 22} ${flap}`, null, '#1f3f99', 8);
      circle(side * 10, -50, 10, 'white', '#1f3f99', 2);
      circle(side * 10, -50, 4, '#222');
    }
    shape('M-5-43h10l-5 9z', 'orange');
    shape('M0-28l-12-6v12zM0-28l12-6v12z', '#ff7fa8');
  });
}
function cage(x, y, size) {
  at(x, y, size, () => {
    pen.strokeStyle = '#3a3f4d';
    pen.lineWidth = 5;
    pen.strokeRect(-44, -96, 88, 98);
    for (let bar = -26; bar <= 26; bar += 13) shape(`M${bar}-96v98`, null, '#3a3f4d', 3);
  });
}

// --- Places ---

const PLACES = {
  meadow: { sky: '#8fd3ff', far: '#9be0a5', ground: '#58b368', edge: '#2f7d43' },
  cave: { sky: '#31285c', far: '#463a80', ground: '#6b5aa8', edge: '#a996ef' },
  castle: { sky: '#ff9e6d', far: '#c96f62', ground: '#8a8fa3', edge: '#555a6e' },
  throne: { sky: '#4a2545', far: '#6b3562', ground: '#9a5b8c', edge: '#e6b84f' },
};
function place(name, moved) {
  const look = PLACES[name];
  pen.fillStyle = look.sky;
  pen.fillRect(0, 0, WIDTH, HEIGHT);
  const slide = (moved * 0.3) % 240;
  for (let x = -slide; x < WIDTH + 240; x += 240) {
    if (name === 'meadow') {
      circle(x + 60, GROUND + 60, 150, look.far);
      for (const puff of [0, 24, 48]) circle(x + 90 + puff, 170 - (puff === 24 ? 12 : 0), 20, 'white');
    } else if (name === 'cave') {
      shape(`M${x} 0l40 150 40-150zM${x + 110} 0l30 90 30-90zM${x + 20} ${GROUND}l60-170 60 170z`, look.far);
      circle(x + 190, 300, 5, '#ffe27a');
    } else {
      shape(`M${x} ${GROUND}v-230h25v25h25v-25h25v25h25v-25h25v230z`, look.far);
      pen.beginPath();
      pen.arc(x + 62, 340, 16, Math.PI, 0);
      pen.rect(x + 46, 340, 32, 34);
      paint('#ffe27a');
    }
  }
  pen.fillStyle = look.ground;
  pen.fillRect(0, GROUND, WIDTH, HEIGHT - GROUND);
  pen.fillStyle = look.edge;
  pen.fillRect(0, GROUND, WIDTH, 8);
  for (let x = -(moved % 80); x < WIDTH; x += 80) pen.fillRect(x, GROUND + 45, 34, 6);
}

function bump(x, name) {
  at(x, GROUND, 1, () => {
    if (name === 'meadow') {
      shape('M-27 2q0-40 24-42q30 0 30 42z', '#8d99ae', '#4a5568');
    } else if (name === 'cave') {
      shape('M-9 2v-22h18v22z', '#ffe8cf', '#7a4a3a');
      shape('M-28-18q4-28 28-28t28 28z', '#ff5d5d', '#7a1f2b');
      circle(-9, -30, 4, 'white');
      circle(10, -27, 5, 'white');
    } else if (name === 'castle') {
      shape('M-25 2v-38h50v38z', '#a9683a', '#5c3317');
      shape('M-25-25h50M-25-10h50', null, '#5c3317');
    } else { // a rolling pickle slice
      pen.translate(0, -21);
      pen.rotate(-clock * 8);
      circle(0, 0, 21, '#a7d65c', '#3b7a2a', 5);
      for (let i = 0; i < 5; i++) circle(Math.cos(i * 1.257) * 10, Math.sin(i * 1.257) * 10, 2.5, '#e9f7c0');
    }
  });
}
function berry(x, y) {
  circle(x, y, 22, 'rgba(255,255,255,.35)');
  circle(x, y, 14, '#ff3d6e', '#8f1437');
  circle(x - 5, y - 5, 4, 'white');
  shape(`M${x} ${y - 13}q3-10 12-9`, null, '#2f7d43', 4);
}

// --- Signs that need no reading ---

function bigButton(x, y, again) {
  at(x, y, 1 + Math.sin(clock * 5) * 0.06, () => {
    circle(0, 0, 54, '#33c25e', 'white', 7);
    if (again) {
      pen.beginPath();
      pen.arc(0, 0, 24, -0.3, 4.6);
      paint(null, 'white', 9);
      shape('M-4-38l20 14-20 14z', 'white');
    } else {
      shape('M-15-27l44 27-44 27z', 'white');
    }
  });
}
function crowd(y, armor, bounce) { // all three Fuzzbops facing us
  FRIENDS.forEach((friend, i) => {
    const hop = bounce ? Math.abs(Math.sin(clock * 6 + i)) * 35 : 0;
    fuzzbop(95 + i * 90, y - hop, 1.15, friend, armor, clock * 6 + i);
  });
}
function pathToBoss(done) { // one dot for each level, then his crown
  const gap = 90;
  const left = WIDTH / 2 - (LEVELS.length * gap) / 2;
  shape(`M${left} 90h${gap * LEVELS.length}`, null, 'white', 6);
  LEVELS.forEach((_, i) => circle(left + i * gap, 90, 17, i < done ? '#33c25e' : '#8d99ae', 'white', 5));
  at(left + LEVELS.length * gap, 108, 1, () => shape('M-26 0l-5-34 17 14 14-22 14 22 17-14-5 34z', 'gold', '#7a5800'));
}

// --- Whole screens ---

function drawTitle() {
  place('castle', 0);
  owl(345, 290, 1, false);
  cage(345, 290, 1);
  kingPickle(175, 290, 1, false);
  pen.fillStyle = '#555a6e';
  pen.fillRect(90, 290, 320, 18);
  crowd(GROUND + 20, 3, true);
  bigButton(385, 455, false);
}

function drawPlay() {
  const name = game.boss ? 'throne' : LEVELS[game.level].place;
  place(name, game.distance);
  if (!game.boss) {
    const end = PLAYER_X + LEVELS[game.level].length - game.distance; // the finish flag
    shape(`M${end} ${GROUND}v-150`, null, 'white', 7);
    shape(`M${end} ${GROUND - 150}l60 22-60 22z`, 'gold', '#a87900');
  } else {
    owl(420, 250, 0.8, false);
    cage(420, 250, 0.8);
    kingPickle(BOSS.x + 20, GROUND, 1.25, game.boss.hurt > 0);
    for (let i = 0; i < BOSS.hits; i++) { // how many more berries he can take
      circle(60 + i * 34, 60, 12, i < game.boss.hits ? '#4f9a3a' : 'rgba(0,0,0,.35)', 'white');
    }
    for (const shot of game.shots) berry(shot.x, GROUND - BERRY_Y);
  }
  for (const thing of game.things) {
    if (thing.x > WIDTH + 60) continue;
    if (thing.kind === 'bump') bump(thing.x, name);
    else berry(thing.x, GROUND - BERRY_Y + Math.sin(clock * 4 + thing.x / 90) * 5);
  }
  if (game.safe > 0 && Math.floor(clock * 12) % 2) pen.globalAlpha = 0.45;
  for (let i = 2; i >= 0; i--) {
    const before = trail.find((spot) => spot.time >= clock - i * 0.13);
    fuzzbop(PLAYER_X - i * 42, GROUND - (before?.y ?? 0), i ? 0.72 : 1, FRIENDS[i], game.armor, clock * 14 + i);
  }
  pen.globalAlpha = 1;
  if (!game.boss) pathToBoss(game.level);
}

function drawCleared() {
  place(LEVELS[game.level].place, 0);
  pathToBoss(game.level + 1);
  crowd(GROUND, 3, true);
  bigButton(WIDTH - 80, 300, false);
}
function drawOops() {
  place(game.boss ? 'throne' : LEVELS[game.level].place, 0);
  crowd(GROUND, 0, false);
  bigButton(WIDTH / 2, 260, true);
}
function drawWon() {
  place('meadow', 0);
  for (let i = 0; i < 50; i++) {
    pen.fillStyle = ['gold', '#ff7fa8', '#4d7cff', '#33c25e'][i % 4];
    pen.fillRect((i * 97) % WIDTH, (i * 61 + clock * 120) % GROUND, 9, 13);
  }
  owl(WIDTH / 2, 330 - Math.abs(Math.sin(clock * 5)) * 30, 1.6, true);
  crowd(GROUND + 20, 3, true);
  kingPickle(415, GROUND + 20, 0.6, true);
  bigButton(WIDTH / 2, 100, true);
}
const SCREENS = { title: drawTitle, play: drawPlay, cleared: drawCleared, oops: drawOops, won: drawWon };

// --- The game loop ---

let last = performance.now();
function frame(now) {
  // Cap the step so the game doesn't leap ahead after the tab was hidden.
  const seconds = Math.min(Math.max(now - last, 0) / 1000, 0.05);
  last = now;
  clock += seconds;
  update(game, seconds);
  for (const event of game.events.splice(0)) if (TUNES[event]) playTune(TUNES[event]);
  trail = [...trail.filter((spot) => spot.time > clock - 0.5), { time: clock, y: game.y }];
  SCREENS[game.scene]();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
