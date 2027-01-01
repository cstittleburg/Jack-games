// The SCREEN, SOUNDS and CONTROLS for Turkey Run. The rules live in rules.js.
import { WIDTH, HEIGHT, TURKEY_Y, LENGTH, KINDS, newGame, steer, tap, update } from './rules.js';

const SHARP = 2; // draw at double size so it looks crisp on phones
const TAU = Math.PI * 2;
const canvas = document.querySelector('canvas');
canvas.width = WIDTH * SHARP;
canvas.height = HEIGHT * SHARP;
const pen = canvas.getContext('2d');
pen.scale(SHARP, SHARP);
pen.lineJoin = pen.lineCap = 'round';

const game = newGame();
let clock = 0;
const farmer = { x: WIDTH / 2, y: 560 }; // he glides toward where the rules say he is

// --- Controls: the turkey runs to your finger. Arrow keys and space work too. ---

const keys = { ArrowLeft: false, ArrowRight: false };
function follow(event) {
  const box = canvas.getBoundingClientRect();
  steer(game, ((event.clientX - box.left) / box.width) * WIDTH);
}
canvas.addEventListener('pointerdown', (event) => {
  tap(game);
  follow(event);
});
addEventListener('pointermove', (event) => {
  if (event.buttons) follow(event);
});
addEventListener('keydown', (event) => {
  if (event.key in keys) keys[event.key] = true;
  if (event.key === ' ') {
    event.preventDefault();
    if (!event.repeat) tap(game);
  }
});
addEventListener('keyup', (event) => {
  if (!(event.key in keys)) return;
  keys[event.key] = false;
  steer(game, game.x);
});
addEventListener('blur', () => { keys.ArrowLeft = keys.ArrowRight = false; });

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
  play: [500, 620, 500, 620, 500], // gobble gobble!
  bump: [220, 140], caught: [330, 260, 200], won: [440, 550, 660, 550, 660, 880],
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

function shape(path, fill, line, width = 3) {
  const p = new Path2D(path);
  if (fill) { pen.fillStyle = fill; pen.fill(p); }
  if (line) { pen.strokeStyle = line; pen.lineWidth = width; pen.stroke(p); }
}
function oval(x, y, rx, ry, fill, line, width = 3) {
  pen.beginPath();
  pen.ellipse(x, y, rx, ry, 0, 0, TAU);
  if (fill) { pen.fillStyle = fill; pen.fill(); }
  if (line) { pen.strokeStyle = line; pen.lineWidth = width; pen.stroke(); }
}
function at(x, y, size, drawIt) {
  pen.save();
  pen.translate(x, y);
  pen.scale(size, size);
  drawIt();
  pen.restore();
}

// --- The characters. Each is drawn around its middle. ---

const FEATHERS = ['#e4572e', '#ffb52e', '#e4572e', '#2ea88f', '#e4572e', '#ffb52e', '#e4572e'];
function turkey(x, y, size, { scared = false, step = 0, hat = false } = {}) {
  at(x, y, size, () => {
    pen.rotate(Math.sin(step) * 0.07);
    for (const side of [-1, 1]) {
      const kick = Math.sin(step) * side * 7;
      shape(`M${side * 10} 20v${16 + kick}m-7 5l7-5 7 5`, null, '#f08a24', 4);
    }
    FEATHERS.forEach((color, i) => {
      pen.save();
      pen.translate(0, 8);
      pen.rotate((i - 3) * 0.42);
      oval(0, -36, 10, 22, color, '#5b2e16', 2);
      pen.restore();
    });
    oval(0, 8, 25, 23, '#8a4b25', '#5b2e16');
    for (const side of [-1, 1]) {
      const flap = scared ? Math.sin(step * 2) * 12 : 4;
      shape(`M${side * 20} 2q${side * 20} ${-flap} ${side * 20} ${10 - flap}q${side * -8} 12 ${side * -20} 8z`, '#a9622f', '#5b2e16', 2);
    }
    oval(0, 13, 14, 13, '#c98750');
    oval(0, -16, 15, 16, '#a9622f', '#5b2e16');
    for (const side of [-1, 1]) {
      oval(side * 6, -20, scared ? 7 : 5.5, scared ? 7 : 5.5, 'white', '#5b2e16', 1);
      oval(side * 6, scared ? -18 : -20, 2.6, 2.6, '#222');
    }
    shape('M-6-12h12l-6 9z', '#ffb52e', '#b36b00', 1.5);
    shape('M3-7q9 6 3 13q-7-2-3-13z', '#e23b3b');
    if (hat) shape('M-13-30l13-26 13 26z', '#4d7cff', 'white', 3);
  });
}

function farmerWithNet(x, y, size, { step = 0, sad = false } = {}) {
  at(x, y, size, () => {
    for (const side of [-1, 1]) {
      shape(`M${side * 10} 30v${20 + Math.sin(step) * side * 8}`, null, '#3b5b92', 13);
      shape(`M${side * 10} ${52 + Math.sin(step) * side * 8}h${side * 7}`, null, '#5b3a1e', 11);
    }
    const swing = sad ? 20 : Math.sin(step) * 6;
    shape(`M22 4L44 ${-18 + swing}`, null, '#d1495b', 11);
    shape(`M40 ${4 + swing}L54 ${-52 + swing}`, null, '#8a5a2b', 5);
    at(57, -66 + swing, 1, () => {
      oval(0, 0, 24, 17, 'rgba(255,255,255,.35)', '#8a5a2b', 4);
      shape('M-16-11L8 16M-4-16L19 9M16-11L-8 16M4-16L-19 9', null, 'white', 1.5);
    });
    shape('M-22 4L-38 18', null, '#d1495b', 11);
    shape('M-24-8h48l3 42h-54z', '#d1495b', '#7f2434');
    shape('M-15 6h30v28h-30zM-12 6l-4-14M12 6l4-14', '#3b5b92', '#3b5b92', 5);
    oval(0, -26, 20, 20, '#f2c29b', '#9a6a45');
    for (const side of [-1, 1]) oval(side * 7, -28, 3, 3, '#222');
    oval(0, -21, 5, 4, '#e59a77');
    shape(sad ? 'M-7-9q7-7 14 0' : 'M-9-14q9 9 18 0', null, '#222', 3);
    oval(0, -39, 34, 8, '#f0d070', '#a5853a');
    shape('M-18-40q2-24 18-24t18 24z', '#f0d070', '#a5853a');
    shape('M-18-43h36', null, '#d1495b', 5);
  });
}

// --- The farm ---

const THINGS = {
  pumpkin() {
    oval(-16, 3, 18, 23, '#f0801f', '#a04c0a');
    oval(16, 3, 18, 23, '#f0801f', '#a04c0a');
    oval(0, 3, 16, 25, '#ff9a3c', '#a04c0a');
    shape('M0-22q0-12 9-14', null, '#3f7d32', 7);
  },
  hay() {
    shape('M-38-22h76v46h-76z', '#f2cf5b', '#a5853a');
    shape('M-28-8h22M2-12h26M-18 8h28M16 14h14M-32 16h10', null, '#cda63c');
    shape('M-16-22v46M16-22v46', null, '#b0413e', 4);
  },
  mud() {
    oval(0, 4, 40, 23, '#6b4226', '#4a2c17');
    oval(-10, 0, 14, 6, '#8d6040');
    oval(16, 10, 6, 3, '#8d6040');
  },
  log() {
    shape('M-28-16h56a12 18 0 0 1 0 36h-56z', '#8a5a2b', '#53351a');
    oval(-28, 2, 12, 18, '#d9ab74', '#53351a');
    oval(-28, 2, 5, 8, null, '#8a5a2b', 2);
    shape('M-6-6h22M0 8h26', null, '#53351a', 2);
  },
};
function tree(x, y) {
  shape(`M${x} ${y}v34`, null, '#6b4226', 13);
  oval(x, y - 14, 34, 36, '#2f8f4e', '#1d5e33');
  oval(x - 10, y - 24, 9, 9, '#4bb06a');
}
function farm(moved) {
  pen.fillStyle = '#7cc25b';
  pen.fillRect(0, 0, WIDTH, HEIGHT);
  pen.fillStyle = '#e2bd84';
  pen.fillRect(34, 0, WIDTH - 68, HEIGHT);
  for (let y = (moved % 80) - 80; y < HEIGHT + 80; y += 80) {
    oval(150, y + 20, 7, 4, '#cfa468');
    oval(320, y + 55, 9, 5, '#cfa468');
    for (const x of [22, WIDTH - 22]) { // fences down both sides
      shape(`M${x} ${y}v80`, null, '#f7f1e3', 6);
      shape(`M${x - 9} ${y + 40}h18`, null, '#c9bda2', 10);
    }
  }
}
function woods(y) { // the safe place at the end
  pen.fillStyle = '#4c9f50';
  pen.fillRect(0, y - 700, WIDTH, 700);
  for (let x = 0; x <= WIDTH; x += 60) if (Math.abs(x - WIDTH / 2) > 50) tree(x, y - 20);
}

// --- Signs that need no reading ---

function bigButton(x, y, again) {
  at(x, y, 1 + Math.sin(clock * 5) * 0.06, () => {
    oval(0, 0, 54, 54, '#33c25e', 'white', 7);
    if (again) {
      pen.beginPath();
      pen.arc(0, 0, 24, -0.3, 4.6);
      pen.strokeStyle = 'white';
      pen.lineWidth = 9;
      pen.stroke();
      shape('M-4-38l20 14-20 14z', 'white');
    } else {
      shape('M-15-27l44 27-44 27z', 'white');
    }
  });
}
function wayHome() { // a little turkey moving along a line to the trees
  const left = 70;
  const long = 320;
  shape(`M${left} 46h${long}`, null, 'rgba(0,0,0,.35)', 16);
  shape(`M${left} 46h${long * Math.min(1, game.distance / LENGTH)}`, null, '#33c25e', 10);
  at(left + long + 18, 46, 0.7, () => tree(0, 0));
  turkey(left + long * Math.min(1, game.distance / LENGTH), 44, 0.5);
}

// --- Whole screens ---

function drawTitle() {
  farm(clock * 120);
  KINDS.forEach((kind, i) => at(90 + i * 100, 90, 1, THINGS[kind]));
  turkey(WIDTH / 2 + Math.sin(clock * 2) * 70, 230, 1.7, { scared: true, step: clock * 14 });
  farmerWithNet(WIDTH / 2 + Math.sin(clock * 2 - 0.7) * 70, 400, 1.3, { step: clock * 11 });
  bigButton(WIDTH / 2, 560, false);
}
function drawPlay() {
  farm(game.distance);
  woods(TURKEY_Y - (LENGTH - game.distance));
  for (const thing of game.things) at(thing.x, thing.y, 1, THINGS[thing.kind]);
  farmerWithNet(farmer.x, farmer.y, 1, { step: clock * 11 });
  if (game.safe > 0 && Math.floor(clock * 12) % 2) pen.globalAlpha = 0.45;
  turkey(game.x, TURKEY_Y, 1, { scared: game.lead < 3, step: clock * 16 });
  pen.globalAlpha = 1;
  wayHome();
}
function drawCaught() {
  farm(game.distance);
  farmerWithNet(150, 430, 1.6, { step: clock * 3 });
  turkey(310, 440, 1.3, { scared: true, step: clock * 8 });
  shape('M245 490q0-130 65-130t65 130z', 'rgba(255,255,255,.3)', '#8a5a2b', 5); // in the net!
  shape('M262 420l90 70M285 380l86 70M358 420l-90 70M335 380l-86 70', null, 'white', 2);
  bigButton(WIDTH / 2, 210, true);
}
function drawWon() {
  pen.fillStyle = '#4c9f50';
  pen.fillRect(0, 0, WIDTH, HEIGHT);
  for (let x = 0; x <= WIDTH; x += 60) { tree(x, 200); tree(x + 30, 245); }
  for (let i = 0; i < 40; i++) {
    pen.fillStyle = FEATHERS[i % 4];
    pen.fillRect((i * 97) % WIDTH, (i * 61 + clock * 110) % HEIGHT, 9, 13);
  }
  [95, WIDTH / 2, 385].forEach((x, i) => { // home with his friends
    const hop = Math.abs(Math.sin(clock * 6 + i)) * 28;
    turkey(x, (i === 1 ? 400 : 370) - hop, i === 1 ? 1.5 : 1.1, { step: clock * 6 + i, hat: true });
  });
  farmerWithNet(410, 560, 0.8, { sad: true });
  bigButton(WIDTH / 2, 100, true);
}
const SCREENS = { title: drawTitle, play: drawPlay, caught: drawCaught, won: drawWon };

// --- The game loop ---

let last = performance.now();
function frame(now) {
  // Cap the step so the game doesn't leap ahead after the tab was hidden.
  const seconds = Math.min(Math.max(now - last, 0) / 1000, 0.05);
  last = now;
  clock += seconds;
  const direction = Number(keys.ArrowRight) - Number(keys.ArrowLeft);
  if (direction) steer(game, game.x + direction * 60);
  update(game, seconds);
  const glide = Math.min(1, seconds * 4);
  farmer.x += (game.x - farmer.x) * glide;
  farmer.y += (TURKEY_Y + 75 + game.lead * 50 - farmer.y) * glide;
  for (const event of game.events.splice(0)) if (TUNES[event]) playTune(TUNES[event]);
  SCREENS[game.scene]();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
