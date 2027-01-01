// The RULES of Turkey Run: no drawing and no touch, so tests can check them.
// Change the numbers in capitals to change how the game feels!

export const WIDTH = 480;
export const HEIGHT = 640;
export const EDGE = 60; // how close to the side the turkey can go
export const TURKEY_Y = 320; // the turkey stays at this height while the farm slides past
export const TURKEY_SPEED = 520; // how fast he dodges sideways, pixels per second
export const LENGTH = 9000; // how far it is to the woods
export const START_SPEED = 160;
export const END_SPEED = 240;
export const LEAD = 3; // how many bumps until the farmer catches him
export const SAFE_TIME = 1.5; // seconds of blinking after a bump, when nothing can hurt
export const CALM_TIME = 6; // seconds without a bump before the farmer drops back
export const WAIT = 0.8; // seconds before a tap can leave a screen
export const SLOTS = [90, 190, 290, 390]; // where things can sit across the path
export const KINDS = ['pumpkin', 'hay', 'mud', 'log'];

const ROW_GAP = 240; // space between rows, so there is time to dodge
const ONE_EACH = 0.3; // for this much of the way, rows have one thing; after that, two
const CLEAR_END = 700; // nothing in the way just before the woods
const REACH = { x: 52, y: 34 }; // smaller than things look, to be kind

export function newGame() {
  return {
    scene: 'title', // title, play, caught, won
    sceneTime: 0,
    x: WIDTH / 2,
    target: WIDTH / 2, // where the finger wants him to go
    lead: LEAD,
    calm: 0,
    safe: 0,
    distance: 0,
    nextRow: 0,
    rows: 0,
    things: [],
    events: [], // what just happened, so the screen can play sounds
  };
}

function goTo(game, scene) {
  game.scene = scene;
  game.sceneTime = 0;
  game.events.push(scene);
}

// A tap starts the game, or moves on from a resting screen.
export function tap(game) {
  if (game.scene === 'play') return;
  if (game.scene !== 'title' && game.sceneTime < WAIT) return;
  const next = game.scene === 'won' ? 'title' : 'play';
  Object.assign(game, newGame());
  if (next === 'play') goTo(game, 'play');
}

export function steer(game, x) {
  game.target = Math.max(EDGE, Math.min(WIDTH - EDGE, x));
}

// Moves the game forward by `seconds`.
export function update(game, seconds, random = Math.random) {
  game.sceneTime += seconds;
  if (game.scene !== 'play') return;

  const step = TURKEY_SPEED * seconds;
  game.x += Math.max(-step, Math.min(step, game.target - game.x));

  const moved = (START_SPEED + (END_SPEED - START_SPEED) * (game.distance / LENGTH)) * seconds;
  game.distance += moved;
  for (const thing of game.things) thing.y += moved;
  game.things = game.things.filter((thing) => thing.y < HEIGHT + 60);
  game.nextRow -= moved;
  if (game.nextRow <= 0 && game.distance < LENGTH - CLEAR_END) addRow(game, random);

  game.safe = Math.max(0, game.safe - seconds);
  game.calm += seconds;
  if (game.calm >= CALM_TIME) {
    game.calm = 0;
    game.lead = Math.min(LEAD, game.lead + 1);
  }
  if (game.safe === 0 && game.things.some((thing) => touching(game, thing))) bump(game);
  if (game.scene === 'play' && game.distance >= LENGTH) goTo(game, 'won');
}

function addRow(game, random) {
  const open = [...SLOTS];
  const count = game.distance < LENGTH * ONE_EACH ? 1 : 2; // never all four: there is always a way past
  for (let i = 0; i < count; i++) {
    const [x] = open.splice(Math.floor(random() * open.length), 1);
    game.things.push({ kind: KINDS[(game.rows + i) % KINDS.length], x, y: -60 });
  }
  game.rows += 1;
  game.nextRow += ROW_GAP;
}

function touching(game, thing) {
  return Math.abs(thing.x - game.x) < REACH.x && Math.abs(thing.y - TURKEY_Y) < REACH.y;
}

function bump(game) {
  game.lead -= 1;
  game.calm = 0;
  game.safe = SAFE_TIME;
  if (game.lead === 0) goTo(game, 'caught');
  else game.events.push('bump');
}
