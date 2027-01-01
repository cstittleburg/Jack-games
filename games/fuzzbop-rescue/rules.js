// The RULES of Fuzzbop Rescue: no drawing and no touch, so tests can check them.
// Change the numbers in capitals to change how the game feels!

export const WIDTH = 480;
export const HEIGHT = 640;
export const ARMOR = 3; // pieces of armor: shield, chest plate, helmet
export const PLAYER_X = 130; // the front Fuzzbop stays here while the world slides past
export const JUMP = 800; // how hard a jump pushes up, pixels per second
export const GRAVITY = 1800;
export const BERRY_Y = 130; // how high berries float above the ground
export const SAFE_TIME = 1.5; // seconds of blinking after a bump, when nothing can hurt
export const WAIT = 0.8; // seconds before a tap can leave a screen

// bumps: where the things to jump over are. berries: where extra berries float.
// (Every other bump also gets a berry floating over it, to hint "jump here!")
export const LEVELS = [
  { place: 'meadow', speed: 170, length: 2900, bumps: [650, 1100, 1550, 1950, 2400], berries: [880, 1750] },
  { place: 'cave', speed: 190, length: 3500, bumps: [600, 980, 1360, 1800, 2130, 2560, 2950], berries: [1580, 2340] },
  { place: 'castle', speed: 210, length: 4200, bumps: [600, 950, 1320, 1640, 2060, 2400, 2720, 3130, 3550], berries: [1850, 3340] },
];
export const BOSS = { x: 375, hits: 5, speed: 200, every: 1.9 }; // every: seconds between throws

const BUMP = { reach: 34, height: 30 }; // smaller than it looks, to be kind
const BERRY_REACH = 45;
const SHOT_SPEED = 600;
const EARLY_TAP = 0.18; // a tap this long before landing still jumps

export function newGame() {
  return {
    scene: 'title', // title, play, cleared, oops, won
    sceneTime: 0,
    level: 0, // LEVELS.length means the boss
    berries: 0,
    armor: ARMOR,
    distance: 0,
    y: 0, // height above the ground
    speedUp: 0,
    tapped: 0,
    safe: 0,
    things: [],
    shots: [],
    boss: null,
    events: [], // what just happened, so the screen can play sounds
  };
}

function goTo(game, scene) {
  game.scene = scene;
  game.sceneTime = 0;
  game.events.push(scene);
}

export function startLevel(game, level) {
  Object.assign(game, newGame(), { level, berries: game.berries });
  if (level === LEVELS.length) {
    game.boss = { hits: BOSS.hits, nextThrow: 1.2, throws: 0, hurt: 0 };
  } else {
    const { bumps, berries } = LEVELS[level];
    game.things = [
      ...bumps.map((x) => ({ kind: 'bump', x })),
      ...bumps.filter((_, i) => i % 2 === 0).map((x) => ({ kind: 'berry', x })),
      ...berries.map((x) => ({ kind: 'berry', x })),
    ];
  }
  goTo(game, 'play');
}

// The only control: a tap. It jumps, or moves on from a resting screen.
export function tap(game) {
  if (game.scene === 'play') {
    game.tapped = EARLY_TAP;
  } else if (game.scene === 'title') {
    startLevel(game, 0);
  } else if (game.sceneTime >= WAIT) {
    if (game.scene === 'cleared') startLevel(game, game.level + 1);
    else if (game.scene === 'oops') startLevel(game, game.level);
    else Object.assign(game, newGame());
  }
}

// Moves the game forward by `seconds`.
export function update(game, seconds) {
  game.sceneTime += seconds;
  if (game.scene !== 'play') return;

  jump(game, seconds);
  const speed = game.boss ? BOSS.speed : LEVELS[game.level].speed;
  for (const thing of game.things) thing.x -= speed * seconds;
  if (!game.boss) game.distance += speed * seconds;
  touch(game, seconds);
  if (game.scene !== 'play') return;

  if (game.boss) fight(game, seconds);
  else if (game.distance >= LEVELS[game.level].length) goTo(game, 'cleared');
}

function jump(game, seconds) {
  if (game.tapped > 0 && game.y === 0) {
    game.speedUp = JUMP;
    game.tapped = 0;
    game.events.push('jump');
  }
  game.tapped = Math.max(0, game.tapped - seconds);
  game.y += game.speedUp * seconds;
  game.speedUp -= GRAVITY * seconds;
  if (game.y <= 0) {
    game.y = 0;
    game.speedUp = 0;
  }
}

function touch(game, seconds) {
  game.safe = Math.max(0, game.safe - seconds);
  game.things = game.things.filter((thing) => {
    const gap = Math.abs(thing.x - PLAYER_X);
    if (thing.kind === 'berry') {
      const caught = gap < BERRY_REACH && game.y > BERRY_Y - 80 && game.y < BERRY_Y + 20;
      if (caught) {
        game.berries += 1;
        game.events.push('berry');
        if (game.boss) game.shots.push({ x: PLAYER_X });
      }
      return !caught && thing.x > -60;
    }
    if (gap < BUMP.reach && game.y < BUMP.height && game.safe === 0) bump(game);
    return thing.x > -60;
  });
}

// Armor takes the knock. With none left, it is time to try again.
function bump(game) {
  if (game.armor === 0) {
    goTo(game, 'oops');
    return;
  }
  game.armor -= 1;
  game.safe = SAFE_TIME;
  game.events.push('bump');
}

function fight(game, seconds) {
  const { boss } = game;
  boss.hurt = Math.max(0, boss.hurt - seconds);
  boss.nextThrow -= seconds;
  if (boss.nextThrow <= 0) {
    // He takes turns: something to jump over, then a berry to catch.
    game.things.push({ kind: boss.throws % 2 === 0 ? 'bump' : 'berry', x: BOSS.x - 40 });
    boss.throws += 1;
    boss.nextThrow += BOSS.every;
  }
  game.shots = game.shots.filter((shot) => {
    shot.x += SHOT_SPEED * seconds;
    if (shot.x < BOSS.x) return true;
    boss.hits -= 1;
    boss.hurt = 0.6;
    game.events.push('splat');
    return false;
  });
  if (boss.hits <= 0) goTo(game, 'won');
}
