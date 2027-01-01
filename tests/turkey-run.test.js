import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WIDTH, EDGE, TURKEY_Y, LENGTH, LEAD, WAIT, SAFE_TIME, CALM_TIME, SLOTS, newGame, steer, tap, update,
} from '../games/turkey-run/rules.js';

const STEP = 1 / 60;
const sameSpot = () => 0.3; // stands in for Math.random: always blocks the same slots

// Repeatable "random" numbers, so a failure can be seen again.
function dice(seed) {
  let n = seed;
  return () => (n = (n * 16807) % 2147483647) / 2147483647;
}
function playing() {
  const game = newGame();
  tap(game);
  return game;
}
function wait(game, seconds) {
  for (let t = 0; t < seconds; t += STEP) update(game, STEP, sameSpot);
}
const inTheWay = (game) => ({ kind: 'hay', x: game.x, y: TURKEY_Y });

test('the game waits on the title until a tap', () => {
  const game = newGame();
  wait(game, 2);
  assert.equal(game.scene, 'title');
  assert.equal(game.distance, 0);
  tap(game);
  assert.equal(game.scene, 'play');
  assert.equal(game.lead, LEAD);
});

test('the turkey runs to the finger and stops there', () => {
  const game = playing();
  const start = game.x;
  steer(game, 100);
  update(game, STEP, sameSpot);
  assert.ok(game.x < start && game.x > 100);
  wait(game, 1);
  assert.equal(game.x, 100);
});

test('the turkey stays on the path', () => {
  const game = playing();
  steer(game, -500);
  wait(game, 1);
  assert.equal(game.x, EDGE);
  steer(game, 5000);
  wait(game, 1.5);
  assert.equal(game.x, WIDTH - EDGE);
});

test('a bump lets the farmer get closer once, then there is a safe moment', () => {
  const game = playing();
  game.things = [inTheWay(game)];
  update(game, STEP, sameSpot);
  update(game, STEP, sameSpot);
  assert.equal(game.lead, LEAD - 1);
  game.things = [];
  game.nextRow = Infinity;
  wait(game, SAFE_TIME + 0.1);
  game.things = [inTheWay(game)];
  update(game, STEP, sameSpot);
  assert.equal(game.lead, LEAD - 2);
});

test('going around something costs nothing', () => {
  const game = playing();
  game.things = [{ kind: 'hay', x: game.x + 100, y: TURKEY_Y }];
  update(game, STEP, sameSpot);
  assert.equal(game.lead, LEAD);
});

test('running well for a while leaves the farmer behind again, but never too far', () => {
  const game = playing();
  game.nextRow = Infinity;
  game.lead = LEAD - 1;
  wait(game, CALM_TIME - 0.5);
  assert.equal(game.lead, LEAD - 1);
  wait(game, 1);
  assert.equal(game.lead, LEAD);
  wait(game, CALM_TIME + 1);
  assert.equal(game.lead, LEAD);
});

test('the farmer catches a turkey that never moves, and a tap tries again', () => {
  const game = playing();
  for (let t = 0; t < 60 && game.scene === 'play'; t += STEP) update(game, STEP, sameSpot);
  assert.equal(game.scene, 'caught');
  tap(game);
  assert.equal(game.scene, 'caught'); // too soon: that tap was an accident
  wait(game, WAIT + 0.1);
  tap(game);
  assert.equal(game.scene, 'play');
  assert.equal(game.lead, LEAD);
  assert.equal(game.distance, 0);
});

test('things come down the path, faster near the end', () => {
  const moved = (distance) => {
    const game = playing();
    game.distance = distance;
    game.things = [{ kind: 'hay', x: 0, y: 0 }];
    update(game, STEP, sameSpot);
    return game.things[0].y;
  };
  assert.ok(moved(0) > 0);
  assert.ok(moved(LENGTH * 0.8) > moved(0));
});

test('there is always a way around, all the way home', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const random = dice(seed);
    const game = playing();
    for (let t = 0; t < 120 && game.scene === 'play'; t += STEP) {
      const coming = game.things.filter((thing) => thing.y < TURKEY_Y + 45);
      const nearest = Math.max(...coming.map((thing) => thing.y));
      const row = coming.filter((thing) => thing.y === nearest);
      const open = SLOTS.filter((x) => row.every((thing) => thing.x !== x));
      assert.ok(open.length > 0, `seed ${seed}: the whole path is blocked`);
      open.sort((a, b) => Math.abs(a - game.x) - Math.abs(b - game.x));
      steer(game, open[0]);
      update(game, STEP, random);
    }
    assert.equal(game.scene, 'won', `seed ${seed}`);
    assert.equal(game.lead, LEAD, `seed ${seed}`);
  }
});

test('after winning, a tap goes back to the title', () => {
  const game = playing();
  game.distance = LENGTH;
  update(game, STEP, sameSpot);
  assert.equal(game.scene, 'won');
  wait(game, WAIT + 0.1);
  tap(game);
  assert.equal(game.scene, 'title');
});
