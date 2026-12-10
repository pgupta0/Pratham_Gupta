# Pratham Gupta: my story so far

A personal introduction told as a short, narrated brick film. The loading screen builds Pratham's
portrait out of bricks; then the camera flies through a little brick city where each block is a
chapter of his life, played as small moments with narration, subtitles and a soft soundscape.
Visitors press Play and watch, or scroll, swipe, click or use the arrow keys; a Chapters menu jumps
anywhere. **Details** shows the same story as plain text.

**Live:** https://prathamgupta.vercel.app

Static site: plain HTML + ES modules, no build step. three.js 0.170 and Lucide icons load from
the jsDelivr CDN. Hosted on Vercel; every push to `main` redeploys.

## Where things are

| Path | What it is |
|---|---|
| `index.html` | The page: loader, top bar, title card, scene rail, contact card, text view |
| `world/story.js` | **The chapters and the narration.** One line per shot; spoken and shown as subtitles |
| `world/content.js` | **All facts and numbers.** The scenes and the text view read from here |
| `world/narrator.js` | Speaks the lines (your recordings if present; otherwise an optional browser voice) |
| `world/mosaic.js` | The brick portrait on the loading screen |
| `world/main.js` | Boot, quality tiers (phone vs desktop), render loop |
| `world/director.js` | The camera: the list of shots, flights between them, autoplay, input |
| `world/render.js` | Renderer, lighting, sky (HDRI), depth of field and colour grade |
| `world/bricks.js` | The brick builder: bricks, plates, tiles, slopes, printed panels |
| `world/figs.js` | The little figures and their poses |
| `world/town.js` | Streets, traffic, the outer city, sea and sky life |
| `world/scenes/*.js` | One file per chapter: `dtu`, `htl` bus depot, `lss` Six Sigma, `bb` store, `bitsom`, `lead`, `ailab` products, `curious`, `team` contact |
| `world/details.js` | The text version of the story |
| `world/sfx.js` | Sound effects and the soundscape: pad, birds by day, crickets at night (generated, no audio files) |
| `world/film.css` | Overlay styles |
| `world/assets/hdri-day.exr` | Sky lighting (CC0, see the licence file beside it) |
| `images/` | Portrait, product previews; `images/wall/` holds the start page's photo wall |
| `portfolio.html` | **Things I build**: the products page (served at `/portfolio`), linked from the start page and the AI Lab shot. Reads `PRODUCTS` in `world/content.js` |
| `transit-one-app.html`, `crave-command-center.html`, `chhatri.html` | Product pages linked from the products page |

## Common edits

- **Change the story:** edit the lines in `world/story.js`. Each chapter has one line per shot, in order. A chapter can
  choose which of its scene's shots play (`shots`), override captions (`titles`) and show a button (`link`);
  `film: false` keeps a chapter in the text version only. Rule of thumb: numbers go on the caption, the narration tells the story.
- **Narration (off by default):** a narrator tells Pratham's story in the third person, one sentence at a time, as
  captions; the mic button turns on the browser's voice for the same sentences. To use a recorded voice, record each
  sentence listed in `world/assets/voice/SCRIPT.md` as an mp3 with the file name shown (`dtu-0-a.mp3`, `dtu-0-b.mp3` …),
  put them in that folder and list them in `VOICE_FILES` at the top of `world/story.js`. The CC button hides captions.
- **Change a number or sentence:** edit `world/content.js`. Title cards for each shot are in the
  `beats` list near the end of each `world/scenes/<id>.js`.
- **Change the start page's photos:** they live in `images/wall/` (about 640px wide, .webp) and are listed
  in the `.wall` block of `index.html`.

## Testing locally

Serve the folder (modules don't run from `file://`):

```bash
python3 -m http.server 8000
```

Open http://localhost:8000. URL options: `?quality=low` (phone tier), `?scene=ailab&beat=1`
(open a shot directly), `?only=htl` (build one chapter), `?nopost` (no post effects),
`?still` (no autoplay), `?shot` (skip the loader and hide the UI, for screenshots).

`/portfolio` is the products page; old URLs `/clean`, `/drive` and `/jump` go to the film (see `vercel.json`).
`.vercelignore` keeps working folders (`Claude outputs`, `_to_delete`) out of the deploy.
