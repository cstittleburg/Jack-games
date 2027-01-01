import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LEVELS, ARMOR, BOSS, PLAYER_X, BERRY_Y, WAIT, SAFE_TIME, newGame, startLevel, tap, update,
} from '../games/fuzzbop-rescue/rules.js';

const STEP = 1 / 60;

// A game already playing the given level. LEVELS.length means the boss.
function playing(level) {
  const game = newGame();
  startLevel(game, level);
  return game;
}

function wait(game, seconds) {
  for (let t = 0; t < seconds; t += STEP) update(game, STEP);
}

// Plays until the scene changes, tapping whenever shouldTap says so.
function play(game, shouldTap) {
  for (let t = 0; t < 120 && game.scene === 'play'; t += STEP) {
    if (shouldTap(game)) tap(game);
    update(game, STEP);
  }
  return game;
}
const never = () => false;
const jumpWhenClose = (game) =>
  game.y === 0 && game.things.some((thing) => thing.x > PLAYER_X && thing.x < PLAYER_X + 85);

test('the game waits on the title until a tap', () => {
  const game = newGame();
  wait(game, 2);
  assert.equal(game.scene, 'title');
  tap(game);
  assert.equal(game.scene, 'play');
  assert.equal(game.level, 0);
  assert.equal(game.armor, ARMOR);
});

test('a tap jumps, and the helper lands again', () => {
  const game = playing(0);
  tap(game);
  wait(game, 0.1);
  assert.ok(game.y > 0);
  wait(game, 1);
  assert.equal(game.y, 0);
});

test('a tap high in the air does not jump again', () => {
  const game = playing(0);
  tap(game);
  wait(game, 0.3);
  tap(game);
  wait(game, 0.7);
  assert.equal(game.y, 0);
});

test('a tap just before landing still counts', () => {
  const game = playing(0);
  game.y = 20;
  game.speedUp = -500;
  tap(game);
  wait(game, 0.13);
  assert.ok(game.y > 20);
});

test('a bump knocks off one piece of armor, then there is a safe moment', () => {
  const game = playing(0);
  game.things = [{ kind: 'bump', x: PLAYER_X }, { kind: 'bump', x: PLAYER_X + 5 }];
  update(game, STEP);
  update(game, STEP);
  assert.equal(game.armor, ARMOR - 1);
  assert.equal(game.scene, 'play');
});

test('the safe moment runs out', () => {
  const game = playing(0);
  game.things = [{ kind: 'bump', x: PLAYER_X }];
  update(game, STEP);
  game.things = [];
  wait(game, SAFE_TIME + 0.1);
  game.things = [{ kind: 'bump', x: PLAYER_X }];
  update(game, STEP);
  assert.equal(game.armor, ARMOR - 2);
});

test('a bump with no armor left means try again', () => {
  const game = playing(0);
  game.armor = 0;
  game.things = [{ kind: 'bump', x: PLAYER_X }];
  update(game, STEP);
  assert.equal(game.scene, 'oops');
});

test('jumping over a bump costs nothing', () => {
  const game = playing(0);
  game.things = [{ kind: 'bump', x: PLAYER_X }];
  game.y = 100;
  update(game, STEP);
  assert.equal(game.armor, ARMOR);
});

test('berries need a jump to reach', () => {
  const game = playing(0);
  game.things = [{ kind: 'berry', x: PLAYER_X }];
  update(game, STEP);
  assert.equal(game.berries, 0);
  game.y = BERRY_Y - 20;
  update(game, STEP);
  assert.equal(game.berries, 1);
  assert.equal(game.things.length, 0);
});

test('every level can be finished without a bump', () => {
  LEVELS.forEach((_, level) => {
    const game = play(playing(level), jumpWhenClose);
    assert.equal(game.scene, 'cleared', `level ${level + 1}`);
    assert.equal(game.armor, ARMOR, `level ${level + 1}`);
  });
});

test('never jumping loses, and trying again starts the same level in full armor', () => {
  LEVELS.forEach((_, level) => {
    const game = play(playing(level), never);
    assert.equal(game.scene, 'oops');
    wait(game, WAIT + 0.1);
    tap(game);
    assert.equal(game.scene, 'play');
    assert.equal(game.level, level);
    assert.equal(game.armor, ARMOR);
  });
});

test('fast tapping cannot skip the cheering by accident', () => {
  const game = playing(0);
  game.scene = 'cleared';
  game.sceneTime = 0;
  tap(game);
  assert.equal(game.scene, 'cleared');
  wait(game, WAIT + 0.1);
  tap(game);
  assert.equal(game.level, 1);
});

test('the boss comes after the last level', () => {
  const game = playing(LEVELS.length - 1);
  assert.equal(game.boss, null);
  game.scene = 'cleared';
  game.sceneTime = WAIT;
  tap(game);
  assert.equal(game.boss.hits, BOSS.hits);
});

test('catching a berry throws it at the boss', () => {
  const game = playing(LEVELS.length);
  game.things = [{ kind: 'berry', x: PLAYER_X }];
  game.y = BERRY_Y - 20;
  update(game, STEP);
  assert.equal(game.shots.length, 1);
  assert.equal(game.boss.hits, BOSS.hits);
  wait(game, 1);
  assert.equal(game.boss.hits, BOSS.hits - 1);
});

test('the boss can be beaten, and that wins the game', () => {
  const game = play(playing(LEVELS.length), jumpWhenClose);
  assert.equal(game.scene, 'won');
  wait(game, WAIT + 0.1);
  tap(game);
  assert.equal(game.scene, 'title');
});

test('the boss wins if you never jump', () => {
  assert.equal(play(playing(LEVELS.length), never).scene, 'oops');
});
