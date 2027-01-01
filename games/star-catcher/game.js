// The SCREEN and CONTROLS for Star Catcher. The rules live in rules.js.
import { WIDTH, HEIGHT, BASKET, newGame, update } from './rules.js';

const canvas = document.querySelector('canvas');
canvas.width = WIDTH;
canvas.height = HEIGHT;
const pen = canvas.getContext('2d');

let game = newGame();
const keys = { left: false, right: false };

// --- Controls: arrow keys, or touch/click the left or right half of the game ---

const KEY_NAMES = { ArrowLeft: 'left', ArrowRight: 'right' };

addEventListener('keydown', (event) => {
  if (event.key in KEY_NAMES) keys[KEY_NAMES[event.key]] = true;
  if (event.key === ' ') {
    event.preventDefault(); // stop the space bar scrolling the page
    if (game.over) game = newGame();
  }
});
addEventListener('keyup', (event) => {
  if (event.key in KEY_NAMES) keys[KEY_NAMES[event.key]] = false;
});

function release() {
  keys.left = false;
  keys.right = false;
}
canvas.addEventListener('pointerdown', (event) => {
  if (game.over) {
    game = newGame();
    return;
  }
  const box = canvas.getBoundingClientRect();
  const onLeft = event.clientX < box.left + box.width / 2;
  keys.left = onLeft;
  keys.right = !onLeft;
});
addEventListener('pointerup', release);
addEventListener('pointercancel', release);
addEventListener('blur', release);

// --- Drawing ---

function write(text, x, y, size, align = 'center') {
  pen.font = `bold ${size}px system-ui, sans-serif`;
  pen.textAlign = align;
  pen.fillStyle = 'white';
  pen.fillText(text, x, y);
}

function draw() {
  pen.fillStyle = '#14213d';
  pen.fillRect(0, 0, WIDTH, HEIGHT);

  pen.font = '36px system-ui, sans-serif';
  pen.textAlign = 'center';
  pen.fillStyle = 'gold';
  pen.fillText('★', game.star.x, game.star.y);

  pen.fillStyle = '#fca311';
  pen.fillRect(game.basketX - BASKET.width / 2, BASKET.y, BASKET.width, 24);

  write(`Score: ${game.score}`, 16, 34, 22, 'left');
  write(`Lives: ${game.lives}`, WIDTH - 16, 34, 22, 'right');

  if (game.over) {
    write('Game over', WIDTH / 2, HEIGHT / 2, 48);
    write('Press space or tap to play again', WIDTH / 2, HEIGHT / 2 + 40, 20);
  }
}

// --- The game loop: update the rules, draw the result, repeat about 60 times a second ---

let last = performance.now();
function frame(now) {
  // Cap the step so the game doesn't leap ahead after the tab was hidden.
  const seconds = Math.min((now - last) / 1000, 0.05);
  last = now;
  update(game, keys, seconds);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
