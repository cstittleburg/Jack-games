# Our Games

2D browser games we make together with Claude Code.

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
