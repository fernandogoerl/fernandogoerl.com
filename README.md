# fernandogoerl.com

My resume and the place where I put my projects. Plain HTML, CSS and JavaScript with no build step: the repository root is the web root.

- `index.html`: the resume, including the print version
- `games/`: a side page that lists the games, with one folder per game
- `assets/`: styles, font and images
- `assets/ask.js`: "Ask my resume" on the home page, a list of question patterns and answers
- `service-worker.js`: clears files that the old version of this site saved in browsers
- `.htaccess`: https, no www, old addresses, caching (Apache or LiteSpeed)

Run it locally with `python3 -m http.server` and open http://localhost:8000.

## Update the resume

Edit the text in `index.html`. Bars in the career timeline take `--a` (start) and `--w` (length) as a share of 2007 to 2027, so one year is 5%.

When a fact changes, also update the matching answer in `assets/ask.js`. Links like `[Numo](numo)` in an answer light up that job in the timeline.

## Change the styles or scripts

Raise the number in `site.css?v=2` and `ask.js?v=2` in both HTML pages, so browsers don't keep an old copy.

## Add a game

1. Put it in its own folder, for example `games/my-game/`, with an `index.html`.
2. Add a picture to `games/thumbs/` and copy one of the `<li>` blocks in `games/index.html`.
3. To make it a home screen app, copy `manifest.webmanifest`, `sw.js` and the icon tags from `games/last-car-out/`.
