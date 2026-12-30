# fernandogoerl.com

My resume and the place where I put my projects. Plain HTML, CSS and JavaScript with no build step: the repository root is the web root.

- `index.html`: all the text on the site
- `assets/`: styles, the script that draws the road, fonts, images, and the cars in `sprite.svg`
- `games/`: one folder per game, each one stands on its own
- `.htaccess`: https, no www, caching (Apache or LiteSpeed)

Run it locally with `python3 -m http.server` and open http://localhost:8000.

## Add a project

1. Put it in its own folder, for example `games/my-game/`, with an `index.html`.
2. Copy one of the `<li>` blocks under Projects in `index.html` and change the link, text and car.
3. To make it a home screen app, copy `manifest.webmanifest`, `sw.js` and the icon tags from `games/stuck-car/`.
