import test from 'node:test';
import assert from 'node:assert/strict';
import { WIDTH, BASKET, LIVES, newGame, update } from '../games/star-catcher/rules.js';

const still = { left: false, right: false };
const middle = () => 0.5; // stands in for Math.random, so tests never depend on luck

// A game whose star is about to reach the basket's height, `offset` pixels to one side.
function starLanding(offset) {
  const game = newGame(middle);
  game.star = { x: game.basketX + offset, y: BASKET.y - 1 };
  return game;
}

test('a new game starts with no points and full lives', () => {
  const game = newGame(middle);
  assert.equal(game.score, 0);
  assert.equal(game.lives, LIVES);
  assert.equal(game.over, false);
});

test('the star falls as time passes', () => {
  const game = newGame(middle);
  const before = game.star.y;
  update(game, still, 0.1, middle);
  assert.ok(game.star.y > before);
});

test('left and right move the basket', () => {
  const game = newGame(middle);
  const start = game.basketX;
  update(game, { left: true, right: false }, 0.1, middle);
  assert.ok(game.basketX < start);
  update(game, { left: false, right: true }, 0.2, middle);
  assert.ok(game.basketX > start);
});

test('the basket cannot leave the screen', () => {
  const game = newGame(middle);
  for (let i = 0; i < 100; i++) {
    game.star.y = 0; // keep the star away so the game does not end
    update(game, { left: true, right: false }, 0.1, middle);
  }
  assert.equal(game.basketX, BASKET.width / 2);
  for (let i = 0; i < 100; i++) {
    game.star.y = 0;
    update(game, { left: false, right: true }, 0.1, middle);
  }
  assert.equal(game.basketX, WIDTH - BASKET.width / 2);
});

test('catching a star scores a point, costs no life, and drops a new star', () => {
  const game = starLanding(0);
  update(game, still, 0.05, middle);
  assert.equal(game.score, 1);
  assert.equal(game.lives, LIVES);
  assert.ok(game.star.y < BASKET.y);
});

test('missing a star costs a life and scores nothing', () => {
  const game = starLanding(BASKET.width);
  update(game, still, 0.05, middle);
  assert.equal(game.score, 0);
  assert.equal(game.lives, LIVES - 1);
});

test('stars fall faster as the score goes up', () => {
  const slow = newGame(middle);
  const fast = newGame(middle);
  fast.score = 10;
  update(slow, still, 0.1, middle);
  update(fast, still, 0.1, middle);
  assert.ok(fast.star.y > slow.star.y);
});

test('losing the last life ends the game, and then nothing moves', () => {
  const game = starLanding(BASKET.width);
  game.lives = 1;
  update(game, still, 0.05, middle);
  assert.equal(game.over, true);
  const frozen = structuredClone(game);
  update(game, { left: true, right: false }, 0.1, middle);
  assert.deepEqual(game, frozen);
});
