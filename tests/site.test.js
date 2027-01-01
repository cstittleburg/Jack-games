// Checks the menu and the game folders agree, so a game can't be forgotten or broken by a typo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const menu = readFileSync(new URL('index.html', root), 'utf8');
const games = readdirSync(new URL('games/', root), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

test('every game folder has a page and a link on the menu', () => {
  assert.ok(games.length > 0);
  for (const name of games) {
    assert.ok(existsSync(new URL(`games/${name}/index.html`, root)), `${name} has no index.html`);
    assert.ok(menu.includes(`href="games/${name}/"`), `${name} is not on the menu`);
  }
});

test('every menu link goes to a real game', () => {
  const links = [...menu.matchAll(/href="games\/([^"/]+)\/"/g)].map((match) => match[1]);
  assert.ok(links.length > 0);
  for (const name of links) assert.ok(games.includes(name), `no folder for ${name}`);
});

test('every game has a test file', () => {
  for (const name of games) {
    assert.ok(existsSync(new URL(`tests/${name}.test.js`, root)), `${name} has no tests`);
  }
});

test("the title page says Jack's Games", () => {
  assert.match(menu, /<h1>Jack's Games<\/h1>/);
  assert.match(menu, /<title>Jack's Games<\/title>/);
});

test('every game has a picture, and the picture is what you click on the menu', () => {
  for (const name of games) {
    const picture = `games/${name}/picture.svg`;
    assert.ok(existsSync(new URL(picture, root)), `${name} has no picture.svg`);
    const link = menu.split(`href="games/${name}/"`)[1]?.split('</a>')[0] ?? '';
    assert.ok(link.includes(`src="${picture}"`), `${name}'s menu link does not show its picture`);
  }
});
