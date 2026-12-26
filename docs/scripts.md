# Scripts, styles and how the page is packed

The game's scripts are plain files in `public/`, listed in order in `source/shell.html`. They share one set of top-level names. `npm run dev` and the tests use them as they are. `npm run build` packs them for the live site (`scripts/vite/client-bundle.mjs`).

## Add or change a file

- **Changed a script, a style, `earth3d.wasm` or a map?** Do nothing more. The build puts a digest of the content in the address, so every browser fetches what changed and keeps the rest. Don't raise `?v=` numbers any more. The ones still in the files are ignored and will go.
- **New script:** add `<script src="./name.js"></script>` to the list in `source/shell.html`, after the files it needs while it loads. Other forms of the tag stop the build.
- **New style:** add `<link rel="stylesheet" href="./name.css">` in the head, on its place in the order.
- **New release:** still needs its `<article data-release="N">` at the top of What's new. That number, not a file's, tells open games about a build.
- **A big file fetched at the start** gets the same treatment when its address is written out whole with a number, as in `'drainage.bin?v=1'`. An address put together from pieces is served from its plain name and checked on each visit.
- `/games`, `/simulations`, `/resources`, `/homepage` and workers load plain names from `public/`. Their files are checked on each visit too. Only the films need a new number (HANDOFF.md).

Run `node source/test-client-bundle.mjs` and `node source/test-client-names.mjs`. The second reads all scripts together and names whatever nothing defines, what is defined twice and what sets a constant. Then load the **built** game (`npm run build && npm start`) in a browser.

## What the build does

- Each script is minified alone and keeps its top-level, function and class names, so an error still says where it happened. Then they are joined in their order into about ten files. Where one ends depends on file names, so a small change leaves the other files as they were. Source maps lie beside them.
- Joined files start in ordinary mode. `'use strict'` at the top of a file has no effect in the built game: don't rely on it.
- In a joined file, `typeof laterName` throws while the page loads if `laterName` is a `const` or `let` further down. Inside functions that run later it is fine.
- Styles become one file. Notes older than the newest eight come when someone opens the Changelog.
- `/build/*` may be kept for a year. An address there that no longer exists goes to `worker/packed.js`: an older page gets today's map of that name, a missing script gives 404. If that happens while the game starts, in the minute when old and new servers answer in turn, the page loads itself again, three times at most (`lateFiles`).

## Load something later

First measure: `node source/bench-startup.mjs http://127.0.0.1:3000 home 3` against a running build puts a home line or a phone's in front of the game and prints when the scripts have run and when play begins. On 2026-12-26 all scripts together were 1.7 MB on the line of 16 MB, and most of the wait was maps and building the terrain. So a single small system is not worth a lazy load. A part that is large and rarely used can wait for its first use, as `cinema-orbit.js` and `animal-kinds.js` do.
