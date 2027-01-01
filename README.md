# fernandogoerl.com

My resume and the place where I put my projects. Plain HTML, CSS and JavaScript with no build step: the repository root is the web root.

- `index.html`: the resume, including the print version
- `games/`: a side page that lists the games, with one folder per game
- `assets/`: styles, font and images
- `assets/dots.js`: the dots at the top of the home page, which form the portrait, career, skills and projects
- `assets/ask.js`: "Ask my resume" on the home page, a list of question patterns and answers
- `service-worker.js`: clears files that the old version of this site saved in browsers
- `.htaccess`: https, no www, old addresses, caching (Apache or LiteSpeed)

Run it locally with `python3 -m http.server` and open http://localhost:8000.

## Update the resume

Edit the text in `index.html`. The career timeline is the `jobs` list in `assets/dots.js`, with start and length in years counted from 2007.

When a fact changes, also update the matching answer in `assets/ask.js`. Links like `[Numo](numo)` in an answer keep that job's dots at full size.

## Change the styles or scripts

Raise the number in `site.css?v=5`, `dots.js?v=5` and `ask.js?v=5` in both HTML pages, so browsers don't keep an old copy.

## Add a project

1. Put a picture in `assets/projects/`.
2. In `index.html`, copy the `<article class="project">` block under Projects and change its text, picture and link.
3. To show it in the dots too, add it to `projects` in `assets/dots.js` with a small drawing in `shapes`, and to the answers in `assets/ask.js`.

## Add a game

1. Put it in its own folder, for example `games/my-game/`, with an `index.html`.
2. Add a picture to `games/thumbs/` and copy one of the `<li>` blocks in `games/index.html`.
3. To make it a home screen app, copy `manifest.webmanifest`, `sw.js` and the icon tags from `games/last-car-out/`.

## Update Minesweeper

The source is in the `fernandogoerl/minesweeper` repository. `games/minesweeper/static/` is its build from the `gh-pages` branch, with two changes: in the script, `"/minesweeper/"` is `""`, and in the styles the Google Fonts import is gone. `site.css` and `site.js` hold what this site adds: the font, boards that fit the screen, and press and hold to put a flag.

## Update Last Car Out

Copy the new game files into `games/last-car-out/`, but keep the font and home screen tags in `index.html`, the first line of `style.css`, and `sw.js`, the manifest, icons and `fonts/`. Then, in `sw.js`, list any new files and raise the number in `CACHE`. Without that, devices that saved the game never get the update. They show the new version the second time it's opened.
