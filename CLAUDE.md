# Our Games

Simple 2D browser games made by a parent and their son, neither of them a coder. Learning matters
more than finishing fast. Published as a static site on GitHub Pages.

## Stack

Plain JavaScript (ES modules), HTML and Canvas. No framework, no build step, no dependencies.
Discuss it with them before adding any of those.

- `npm test` runs the tests (Node's built-in test runner)
- `npm start` serves the site at http://localhost:8080 (opening the HTML file directly won't work)

## Layout

- `index.html`: the menu. Every game needs a link here.
- `games/<name>/rules.js`: the game's rules. No drawing, no keyboard, no `document`. Anything
  random is passed in so tests can control it.
- `games/<name>/game.js`: drawing, controls and the game loop. Keep rules out of it.
- `games/<name>/index.html`: the page.
- `tests/<name>.test.js`: tests for the rules.

Use relative links only: the site is served from a subfolder, so links starting with `/` break.

## How we work

1. Before building a new game, ask the son for his ideas, then agree on the smallest playable version.
2. Write the test first and run it to see it fail. Then write the code to make it pass.
   For a test added after the code, break the code on purpose to prove the test catches it.
3. Make one small change at a time, then let them play it.
4. Explain choices in plain words: what the options were, which was picked, and what it costs.
   Offer them numbers to tweak themselves.
5. Play-test drawing and controls in a real browser, because the tests don't cover those.

## Safety

The published site is public. Never put in names, photos, voices, school, location, contact details,
passwords or API keys. No chat, accounts, ads, tracking or data collection. Only use art and sound
that we made or that is licensed for reuse.
