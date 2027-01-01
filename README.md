# Jack's Games

2D browser games Jack invents and builds by talking to Claude Code.

## Start a new game

Open a Claude Code session on this repository and say the idea out loud, such as
"I want a game where a shark eats pizza." Claude builds a small version, then you play it
and say what to change.

## Play on your own computer

Install [Node.js](https://nodejs.org) 22 or newer, then in this folder:

    npm start      # then open http://localhost:8080
    npm test       # checks the game rules still work

## Make a change

Open `games/star-catcher/rules.js`, change a number in capitals (try `STAR_SPEED`), save, and
refresh the browser.

## Publish

Every push to `main` runs the tests and, if they pass, updates the website. This needs
**Settings → Pages → Source → GitHub Actions** switched on once.
