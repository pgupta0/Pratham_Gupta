# Pratham Gupta: the brick film

Personal portfolio as a short animated film built from modelled toy bricks. The camera flies
through a little brick city; each block is a chapter of Pratham's career and plays its own scene.
Visitors press Play and watch, or scroll, swipe or use the arrow keys to move between shots.
A **Details** button shows the same story as plain text (for recruiters and screen readers).

**Live:** https://prathamgupta.vercel.app

Static site: plain HTML + ES modules, no build step. three.js 0.170 and Lucide icons load from
the jsDelivr CDN. Hosted on Vercel; every push to `main` redeploys.

## Where things are

| Path | What it is |
|---|---|
| `index.html` | The page: loader, top bar, title card, scene rail, contact card, text view |
| `world/content.js` | **All facts and numbers.** The scenes and the text view read from here |
| `world/main.js` | Boot, quality tiers (phone vs desktop), render loop |
| `world/director.js` | The camera: the list of shots, flights between them, autoplay, input |
| `world/render.js` | Renderer, lighting, sky (HDRI), depth of field and colour grade |
| `world/bricks.js` | The brick builder: bricks, plates, tiles, slopes, printed panels |
| `world/figs.js` | The little figures and their poses |
| `world/town.js` | Streets, traffic, the outer city, sea and sky life |
| `world/scenes/*.js` | One file per chapter: `dtu`, `htl` bus depot, `lss` Six Sigma, `bb` store, `bitsom`, `lead`, `ailab` products, `curious`, `team` contact |
| `world/details.js` | The text version of the story |
| `world/sfx.js` | Sound effects (generated, no audio files) |
| `world/film.css` | Overlay styles |
| `world/assets/hdri-day.exr` | Sky lighting (CC0, see the licence file beside it) |
| `images/` | Portrait, product previews; optional photos in `images/curious/` |
| `transit-one-app.html`, `crave-command-center.html`, `chhatri.html` | Product pages linked from the AI Lab scene |

## Common edits

- **Change a number or sentence:** edit `world/content.js`. Title cards for each shot are in the
  `beats` list near the end of each `world/scenes/<id>.js`.
- **Add photos for the text view's "Still curious":** drop `music.jpg`, `pool.jpg`, `cuisines.jpg`,
  `travel.jpg` into `images/curious/`.

## Testing locally

Serve the folder (modules don't run from `file://`):

```bash
python3 -m http.server 8000
```

Open http://localhost:8000. URL options: `?quality=low` (phone tier), `?scene=ailab&beat=1`
(open a shot directly), `?only=htl` (build one chapter), `?nopost` (no post effects),
`?still` (no autoplay), `?shot` (skip the loader and hide the UI, for screenshots).

`/portfolio` opens the AI Lab scene; old URLs `/clean`, `/drive` and `/jump` go to the film (see `vercel.json`).
