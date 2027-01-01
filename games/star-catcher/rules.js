// The RULES of Star Catcher: no drawing and no keyboard, so tests can check them.
// Change the numbers in capitals to change how the game feels!

export const WIDTH = 480;
export const HEIGHT = 640;
export const LIVES = 3;
export const BASKET = { y: 590, width: 90, speed: 420 }; // speed is pixels per second
export const STAR_SPEED = 200;
export const SPEED_UP = 15; // extra star speed for every point scored

const EDGE = 20; // stars never start closer than this to the side

function newStar(random) {
  return { x: EDGE + random() * (WIDTH - 2 * EDGE), y: 0 };
}

export function newGame(random = Math.random) {
  return { score: 0, lives: LIVES, over: false, basketX: WIDTH / 2, star: newStar(random) };
}

// Moves the game forward by `seconds`. `keys` says which directions are held down.
export function update(game, keys, seconds, random = Math.random) {
  if (game.over) return;

  const direction = Number(keys.right) - Number(keys.left);
  const half = BASKET.width / 2;
  const x = game.basketX + direction * BASKET.speed * seconds;
  game.basketX = Math.max(half, Math.min(WIDTH - half, x));

  game.star.y += (STAR_SPEED + SPEED_UP * game.score) * seconds;
  if (game.star.y < BASKET.y) return;

  if (Math.abs(game.star.x - game.basketX) <= half) {
    game.score += 1;
  } else {
    game.lives -= 1;
    if (game.lives === 0) game.over = true;
  }
  game.star = newStar(random);
}
